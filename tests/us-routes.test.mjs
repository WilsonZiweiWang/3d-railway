import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lengthOf, metres, nearest } from '../tools/routes/geo.mjs';
import { entriesFor, hairpins, joinShapes, offMapped, offTrack, relationsFor, routesFor, strays, wantFor } from '../tools/us/routes.mjs';
import { reportText } from '../tools/us/report.mjs';
import { DOWNLOADS } from '../tools/us/fetch.mjs';
import { FILES, readRelations } from '../tools/us/official.mjs';
import * as realKnown from '../tools/us/tables/known.mjs';
import { lines as realLines } from '../tools/us/tables/lines.mjs';

// Made-up tracks on a flat sheet near 40 degrees north: at(x, y) is x metres east and y metres north of one spot.
const at = (x, y = 0) => [-75 + x / (111195 * Math.cos(40 * Math.PI / 180)), 40 + y / 111195], draw = list => list.map(([x, y]) => at(x, y));
const eastOf = p => (p[0] + 75) * 111195 * Math.cos(40 * Math.PI / 180);
// A track through the spots, with a point about every `step` metres.
const track = (spots, step = 50) => draw(spots.flatMap(([x, y], i) => {
  if (!i) return [[x, y]];
  const [a, b] = spots[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / step));
  return Array.from({ length: n }, (_, k) => [a + (x - a) * (k + 1) / n, b + (y - b) * (k + 1) / n]);
}));
const way = (id, points, tags = {}) => ({ id, points, tags: { railway: 'rail', ...tags } });
const station = (city, x, state = 'NY', y = 0) => ({ code: city.slice(0, 3).toUpperCase(), name: '', city, state, at: at(x, y) });
// Entries as assign gives them.
const train = (en, shape, more = {}) => ({ en, type: 'cr', osm: [], services: [{ agency: 'Amtrak', route: en, mode: 'amtrak', shape }], ...more });
const tram = (en, shape, more = {}) => ({ en, type: 'testtram', osm: [], services: [{ agency: 'City', route: en, mode: 'tram', shape }], ...more });
const federal = (network = [], more = {}) => ({ services: [], stops: [], amtrakStations: [], relations: [], network: network.map((points, id) => ({ id, owner: '', points })), ...more });
const problem = (problems, ...words) => assert.ok(problems.some(p => words.every(w => p.includes(w))), `no problem naming ${words.join(', ')} in ${JSON.stringify(problems)}`);
const about = (value, want, slack) => assert.ok(Math.abs(value - want) <= slack, `${value} is not ${want} \u00b1 ${slack}`);
const pointsOf = (r, i) => r.pieces.get(i).flat().flatMap(id => r.stretches[id].points);
const lengthOfEntry = (r, i) => r.pieces.get(i).flat().reduce((sum, id) => sum + lengthOf(r.stretches[id].points), 0);

const straight = track([[0, 0], [10000, 0]]), ends = [station('West', 0), station('East', 10000)];

// A train from West to North over the made-up border at x = 6000. Its end is Border Town, at x = 5000.
const crossing = { amtrakStations: [station('West', 0), station('Border Town', 5000, 'NY', 30), station('North', 10000, 'QC')] };
const international = (shape, more) => train('Northerner', shape, { end: 'Border Town', ...more });

test('a service that crosses the border is cut at its end station and keeps nothing beyond', () => {
  for (const shape of [[straight], [straight.toReversed()]]) {
    const r = routesFor([international(shape)], federal([straight], crossing), [way(1, straight)], {});
    assert.deepEqual(r.problems, []);
    const xs = pointsOf(r, 0).map(eastOf);
    about(Math.max(...xs), 5000, 2); about(Math.min(...xs), 0, 2);
  }
});
test('the cut falls at the end station even where the track has no point near it', () => {
  const sparse = track([[0, 0], [700, 0], [4400, 0], [5300, 0], [10000, 0]], 1900);
  const r = routesFor([international([straight])], federal([sparse], crossing), [way(1, sparse)], {});
  about(Math.max(...pointsOf(r, 0).map(eastOf)), 5000, 2);
});
test('parts of a service that lie wholly beyond its end station go, also where they do not pass it', () => {
  const shape = [track([[0, 0], [7000, 0]]), track([[7000, 0], [10000, 0]]), track([[7000, 0], [7000, 3000]]), track([[12000, 0], [15000, 0]])];
  const r = routesFor([international(shape)], federal([], crossing), shape.map((points, i) => way(i, points)), {});
  assert.deepEqual(r.problems, []);
  about(Math.max(...pointsOf(r, 0).map(eastOf)), 5000, 2);
  about(lengthOfEntry(r, 0), 5000, 5);
});
test('a branch before the end station stays', () => {
  const branch = track([[3000, 0], [3500, 400], [3500, 3000]]), r = routesFor([international([straight, branch])],
    federal([], { amtrakStations: [...crossing.amtrakStations, station('Branch End', 3500, 'NY', 3000)] }), [way(1, straight), way(2, branch)], {});
  about(Math.max(...pointsOf(r, 0).map(eastOf)), 5000, 2);
  assert.ok(pointsOf(r, 0).some(p => metres(p, at(3500, 3000)) < 5));
});
test('a service whose end station is not found is not drawn, and is a problem', () => {
  const r = routesFor([international([straight], { end: 'Nowhere' })], federal([], crossing), [way(1, straight)], {});
  problem(r.problems, 'Northerner', 'Nowhere');
  assert.deepEqual(r.pieces.get(0), []);
  assert.deepEqual(r.stretches, []);
});

const beside = y => track([[0, y], [10000, y]]);
test('a long line takes the federal rail network and a city line OpenStreetMap', () => {
  const lines = [train('Express', [straight]), tram('Tram', [straight])];
  const r = routesFor(lines, federal([beside(8)], { amtrakStations: ends, stops: ends.map(s => ({ ...s, agency: 'City' })) }), [way(1, straight)], {});
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.stretches.map(s => [s.layer, s.source, s.services]), [['cr', 'official', [0]], ['testtram', 'osm', [1]]]);
  assert.ok(r.stretches[0].points.some(p => metres(p, at(5000, 8)) < 2100));
  about(nearest(at(5000, 8), r.stretches[0].points).metres, 0, 1);
  about(nearest(at(5000, 0), r.stretches[1].points).metres, 0, 1);
});
test('a stretch the federal network lacks, and a city stretch, are compared with the timetable shape', () => {
  const r = routesFor([tram('Tram', [beside(40)])], federal([]), [way(1, straight)], {});
  about(r.stretches[0].stats.median, 40, 1); about(r.stretches[0].stats.worst, 40, 1);
  assert.equal(r.stretches[0].stats.against, 'timetable shape');
});
test('a known entry forces the source of the stretch it names, and only of that one', () => {
  const branch = track([[5000, 0], [5500, 400], [5500, 5000]]), lines = [train('Main', [straight]), train('Branch', [[...straight.slice(0, 101), ...branch.slice(1)]])];
  const official = federal([beside(8)], { amtrakStations: [...ends, station('Up', 5500, 'NY', 5000)] }), ways = [way(1, straight), way(2, branch)];
  const sourceAt = (r, p) => r.stretches.find(s => nearest(p, s.points).metres < 12);
  assert.equal(sourceAt(routesFor(lines, official, ways, {}), at(8000)).source, 'official');
  const r = routesFor(lines, official, ways, { sources: [{ near: at(8000), use: 'osm', why: 'The federal track is old here.' }] });
  assert.deepEqual(r.problems, []);
  assert.equal(sourceAt(r, at(8000)).source, 'osm'); assert.equal(sourceAt(r, at(8000)).why, 'The federal track is old here.');
  assert.equal(sourceAt(r, at(2000)).source, 'official');
});
test('a city stretch forced to the official source takes the timetable shape', () => {
  const r = routesFor([tram('Tram', [beside(40)])], federal([]), [way(1, straight)], { sources: [{ near: at(5000), use: 'official', why: 'The mapped track moved.' }] });
  assert.equal(r.stretches[0].source, 'official');
  about(nearest(at(5000, 40), r.stretches[0].points).metres, 0, 1);
});
test('the source is chosen between stations, so that one bad spot does not decide for the whole line', () => {
  const swerve = track([[0, 8], [8000, 8], [8500, 250], [9000, 8], [10000, 8]]), stations = [...ends, station('Middle', 5000)];
  const r = routesFor([train('Main', [straight])], federal([swerve], { amtrakStations: stations }), [way(1, straight)], { sources: [{ near: at(8000), use: 'osm', most: 260, why: 'The federal track is old here.' }] });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.stretches.map(s => s.source).sort(), ['official', 'osm']);
  assert.deepEqual(r.pieces.get(0).length, 1); about(lengthOfEntry(r, 0), 10000, 20);
  assert.equal(routesFor([train('Main', [straight])], federal([beside(8)], { amtrakStations: stations }), [way(1, straight)], {}).stretches[0].parts.length, 2);
});
test('a known source may count for only a part of the way between two stations', () => {
  const near = draw([[0, 40], [10000, 40]]), go = source => routesFor([train('Main', [straight])], federal([near], { amtrakStations: ends }), [way(1, straight)], { sources: [source] }), entry = { near: at(5000), use: 'official', why: 'The bend is there.' };
  const all = go(entry), part = go({ ...entry, cuts: [at(4000), at(6000)] }), away = (r, x) => Math.min(...r.stretches.map(s => nearest(at(x), s.points).metres));
  about(away(all, 5000), 40, 2); about(away(all, 2000), 40, 2);
  about(away(part, 5000), 40, 2); about(away(part, 2000), 0, 2); about(away(part, 8000), 0, 2); assert.deepEqual(part.problems, []);
});
test('a known source that names no stretch, or gives no reason, is a problem', () => {
  const go = source => routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), [way(1, straight)], { sources: [source] }).problems;
  problem(go({ near: at(5000, 900), use: 'osm', why: 'Old.' }), 'known.mjs', 'no stretch');
  problem(go({ near: at(5000), use: 'osm' }), 'known.mjs', 'reason');
});

test('a known source that cannot be used is a problem', () => {
  const r = routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), [way(1, straight)], { sources: [{ near: at(5000), use: 'official', why: 'The mapped track moved.' }] });
  assert.equal(r.stretches[0].source, 'osm');
  problem(r.problems, 'known.mjs', 'Main', 'official', 'not used');
});
test('offTrack measures how far the stretches of a line are from its own mapped track, both ways', () => {
  const edges = points => points.slice(1).map((p, i) => [points[i], p].map(String).sort().join('|')), route = { ways: edges(straight) };
  about(offTrack(route, [{ points: beside(7) }]).worst, 7, 0.1);
  const loop = offTrack(route, [{ points: track([[0, 0], [5000, 0], [5000, 280], [5000, 0], [10000, 0]]) }]);
  about(loop.worst, 280, 1); assert.ok(metres(loop.worstAt, at(5000, 280)) < 30);
  about(offTrack(route, [{ points: track([[0, 0], [4000, 0]]) }, { points: track([[4500, 0], [10000, 0]]) }]).worst, 250, 26);
});

test('merging may put a line up to 25 m, or 45 m on a long line, from its own track, and past the usual limit for 250 m counted whole', () => {
  // Three trams side by side: the third ends up 15 m from its own track, for as long as the first runs beside it.
  const go = end => { const tracks = [[[0, 14], [end, 14 + end * 7 / 7500]], [[1000, 28], [8000, 32]], [[1500, 39], [10000, 38]]].map(l => track(l)); return routesFor(tracks.map((t, i) => tram(`T${i}`, [t])), federal(), tracks.map((t, i) => way(i, t, { railway: 'tram' })), {}).problems.filter(p => p.includes('own mapped track')); };
  assert.deepEqual(go(2000), []); assert.equal(go(7500).length, 1); problem(go(7500), 'T2', '14.7 m from its own mapped track', 'more than 10 m for 3451 m');
  for (const [kind, worst] of [['city', 25], ['long', 45]]) {
    assert.equal(strays(kind, { worst, over: 250 }), false); assert.equal(strays(kind, { worst: worst + 0.1, over: 0 }), true);
    assert.equal(strays(kind, { worst: 0, over: 250.27 }), false); assert.equal(strays(kind, { worst: 0, over: 250.5 }), true);
  }
});
test('two sources over 100 m apart are a problem, unless known.mjs says which one is right up to that distance', () => {
  const swerve = track([[0, 8], [4500, 8], [5000, 250], [5500, 8], [10000, 8]]), decided = { near: at(3000), use: 'osm', most: 260, why: 'The federal track is old here.' };
  const go = sources => routesFor([train('Main', [straight])], federal([swerve], { amtrakStations: ends }), [way(1, straight)], { sources }).problems;
  problem(go([]), 'Main', 'm apart', 'does not say'); assert.deepEqual(go([decided]), []); problem(go([{ ...decided, most: 240 }]), 'Main', 'accepts 240 m');
});
test('a track end far from a station is a problem, unless it is known', () => {
  const lines = [train('Main', [straight])], official = federal([], { amtrakStations: [ends[0], { ...station('East', 9000), at: at(9000, 200) }] }), ways = [way(1, straight)];
  const { problems } = routesFor(lines, official, ways, {});
  assert.equal(problems.length, 1); problem(problems, 'Main', 'track ends', '1020 m');
  const known = { type: 'cr', en: 'Main', at: at(10000), why: 'The train turns here.' };
  assert.deepEqual(routesFor(lines, official, ways, { trackEnds: [known] }).problems, []);
  problem(routesFor(lines, official, ways, { trackEnds: [known, { ...known, at: at(0) }] }).problems, 'known.mjs', 'Main', 'no far track end');
  problem(routesFor(lines, official, ways, { trackEnds: [{ ...known, type: 'icr' }] }).problems, 'Main', 'track ends');
});
// The mapped track has a hole of 1 km, or stops 1 km short of the station.
const hole = [way(1, straight.slice(0, 81)), way(2, straight.slice(100))], short = [way(1, straight.slice(0, 181))], rails = federal([straight], { amtrakStations: ends });
test('where the mapped track has a hole or stops short, the shape is right if it runs along the federal network, or if that is known', () => {
  for (const ways of [hole, short]) {
    const lines = [train('Main', [straight])], known = { type: 'cr', en: 'Main', near: at(ways === hole ? 4500 : 9500), why: 'New track.' };
    const r = routesFor(lines, rails, ways, {});
    assert.deepEqual(r.problems, []); about(lengthOfEntry(r, 0), 10000, 10); assert.equal(r.gaps.get(0)[0].filled, 'shape');
    const bare = routesFor(lines, federal([], { amtrakStations: ends }), ways, {}).problems;
    assert.equal(bare.length, 1); problem(bare, 'Main', 'no mapped track');
    assert.deepEqual(routesFor(lines, federal([], { amtrakStations: ends }), ways, { fills: [known] }).problems, []);
    problem(routesFor(lines, rails, ways, { fills: [known] }).problems, 'known.mjs', 'Main', 'no break');
  }
});
test('a line whose official shape is known to be wrong follows its route relation', () => {
  const stops = [0, 5000, 10000].map((x, i) => ({ name: `S${i}`, at: at(x) })), relations = [{ id: 7, name: 'City Tram', ref: '', network: 'City', operator: '', route: 'tram', stops }];
  const official = { ...federal([], { stops: stops.map(s => ({ agency: 'City', at: s.at })) }), relations }, wrong = [track([[0, 0], [5000, 0], [5000, 3000]])], ways = [way(1, straight), way(2, track([[5000, 0], [5000, 3000]]))];
  const known = { type: 'citytram', en: 'Tram', take: { name: 'City Tram' }, why: 'It has runs to the depot.' }, entry = { ...tram('Tram', wrong) };
  const r = routesFor([entry], official, ways, { shapes: [{ ...known, type: entry.type }] });
  assert.deepEqual(r.problems, []); about(lengthOfEntry(r, 0), 10000, 10);
});
test('a run of the timetable that is known to be wrong is left out', () => {
  const run = track([[0, 0], [3000, 200], [7000, 200], [10000, 0]]), known = { type: 'icr', en: 'Main', near: at(5000, 200), why: 'It lies on a heritage line.' };
  const line = { ...tram('Main', [straight, run]), type: 'icr' }, stops = [0, 10000].map(x => ({ agency: 'City', at: at(x) })), ways = [way(1, straight), way(2, run)], go = near => routesFor([line], federal([], { stops }), ways, near ? { runs: [{ ...known, near }] } : {});
  assert.ok(lengthOfEntry(go(null), 0) > 15000);
  assert.deepEqual(go(known.near).problems, []); about(lengthOfEntry(go(known.near), 0), 10000, 10);
  problem(go(at(5000, 900)).problems, 'known.mjs', 'Main', 'no run passes');
});
test('a section of Amtrak\'s shape that is known to be old is left out, and the train takes the other one', () => {
  const old = track([[0, 0], [3000, 2000], [7000, 2000], [10000, 0]]), near = at(5000, 2000), known = { type: 'cr', en: 'Main', near, why: 'The train has moved.' };
  const go = runs => routesFor([train('Main', [straight, old])], federal([], { amtrakStations: [station('West', 0), station('East', 10000)] }), [way(1, straight), way(2, old)], { runs });
  assert.ok(lengthOfEntry(go([]), 0) > 20000);
  assert.deepEqual(go([known]).problems, []); about(lengthOfEntry(go([known]), 0), 10000, 10);
});
test('a line stays on the broken track along its shape, not on the unbroken track of another line 270 m away', () => {
  // The other line comes within reach at both ends, as Seventh Avenue does beside Eighth Avenue. The own track is broken by a crossover that is not mapped.
  const own = [way(1, track([[0, 0], [6000, 0]])), way(2, track([[5950, 15], [12000, 15]]))], other = way(3, track([[0, 0], [600, 270], [11400, 270], [12000, 15]]));
  const shape = track([[0, 0], [12000, 0]]), stations = [station('West', 0), station('East', 12000)];
  const r = routesFor([train('Main', [shape])], federal([], { amtrakStations: stations }), [...own, other], {});
  assert.deepEqual(r.problems, []);
  for (const p of pointsOf(r, 0)) assert.ok(nearest(p, shape).metres < 40, `${nearest(p, shape).metres} m off`);
});
test('two lines in tunnels beside each other, each broken where a crossover is not mapped, both stay in their own', () => {
  // The tracks meet at both ends, and between them they are as far apart as `apart`. Each shape lies a little beside its own track.
  for (const apart of [45, 75, 95]) {
    const north = [way(1, track([[0, 0], [600, apart], [5000, apart]])), way(2, track([[4950, apart + 12], [11400, apart + 12], [12000, 0]]))];
    const south = [way(3, track([[0, 0], [600, -5], [7000, -5]])), way(4, track([[6950, -17], [11400, -17], [12000, 0]]))];
    const shapes = [track([[0, 0], [600, apart + 6], [11400, apart + 6], [12000, 0]]), track([[0, 0], [600, 4], [11400, 4], [12000, 0]])];
    const r = routesFor(shapes.map((shape, i) => train(`Main ${i}`, [shape])), federal([], { amtrakStations: [station('West', 0), station('East', 12000)] }), [...north, ...south], {});
    assert.deepEqual(r.problems, []);
    shapes.forEach((shape, i) => { for (const p of pointsOf(r, i)) assert.ok(nearest(p, shape).metres < 30, `${apart} m apart: Main ${i} is ${nearest(p, shape).metres} m off`); });
  }
});
test('a line stays on its track where the shape drifts away over unbroken track beside it, up to where the two meet', () => {
  // Each track is broken near the west end, where the crossover is not mapped. The shape runs beside the south track and then drifts off past the north one.
  const ways = [way(1, track([[0, 0], [1000, 0]])), way(2, track([[1000, 12], [1600, 0], [7000, 0], [7600, 12]])), way(3, track([[1000, 40], [1600, 60], [7000, 60], [7600, 12], [12000, 12]]))];
  const shape = track([[0, 0], [5000, 5], [5500, 95], [7000, 95], [7600, 12], [12000, 12]]);
  const r = routesFor([train('Main', [shape])], federal([], { amtrakStations: [station('West', 0), station('East', 12000)] }), ways, {}), points = pointsOf(r, 0);
  assert.deepEqual(r.problems, []); assert.deepEqual(r.gaps.get(0).filter(g => g.filled === 'shape'), []);
  assert.ok(Math.min(...[ways[1], ways[2]].map(w => Math.max(...points.filter(p => eastOf(p) > 2000 && eastOf(p) < 6900).map(p => nearest(p, w.points).metres)))) < 11, 'it changes tracks');
});
test('an Amtrak train is never led over subway track', () => {
  // The mapped track has a hole of 400 m, beside which a subway runs.
  const r = routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), [way(1, track([[0, 0], [4000, 0]])), way(2, track([[4400, 0], [10000, 0]])), way(3, track([[3000, 0], [3500, 90], [5000, 90], [5500, 0]]), { railway: 'subway' })], {});
  assert.deepEqual(r.problems, []); for (const p of pointsOf(r, 0)) assert.ok(nearest(p, straight).metres < 11, `${nearest(p, straight).metres} m off`);
  assert.equal(wantFor(['amtrak'])({ tags: { railway: 'subway' } }), Infinity);
});
test('a line from OpenStreetMap that is drawn off mapped track of its kind, outside its fills, is a problem', () => {
  const lines = [train('Main', [straight])], drawn = track([[0, 0], [4000, 0], [4200, 80], [4400, 0], [10000, 0]]), stretch = { services: [0], layer: 'cr', source: 'osm', points: drawn };
  const go = (more, ways = [way(1, straight)], fills = []) => offMapped(lines, [{ ...stretch, ...more }], ways, new Map([[0, fills]]), [['amtrak']]);
  assert.equal(go({}).length, 1); problem(go({}), 'Main', 'up to 80 m from mapped track', '40.0');
  assert.deepEqual(go({ points: straight }), []); assert.deepEqual(go({ source: 'official' }), []);
  assert.deepEqual(go({}, undefined, [{ filled: 'shape', points: drawn.filter(p => eastOf(p) > 3900 && eastOf(p) < 4500) }]), []);
  assert.equal(go({}, undefined, [{ filled: 'shape', points: track([[7000, 0], [7500, 0]]) }]).length, 1);
  assert.equal(go({}, [way(1, straight), way(2, drawn, { railway: 'subway' })]).length, 1); assert.deepEqual(go({}, [way(1, drawn)]), []);
});
test('a line far from its own shape is a problem that says where, unless it is known', () => {
  // Only track 280 m away is mapped, for 4 km.
  const shape = straight, ways = [way(1, track([[0, 0], [3000, 0], [3300, 280], [7000, 280], [7300, 0], [10000, 0]]))], known = { type: 'cr', en: 'Main', near: at(5000), most: 285, why: 'The line was moved.' };
  const go = more => routesFor([train('Main', [shape])], federal([], { amtrakStations: ends }), ways, { sources: [{ near: at(2000), use: 'osm', most: 290, why: 'The line was moved.' }], ...more }).problems;
  assert.equal(go({}).length, 2); problem(go({}), 'Main', '280 m from its own shape'); problem(go({}), 'Main', 'its shape is up to 280 m');
  assert.deepEqual(go({ moved: [known, { ...known, near: at(5000, 280) }] }), []); assert.deepEqual(go({ moved: [{ ...known, near: undefined, whole: true }] }), []);
  problem(go({ moved: [{ ...known, near: at(1000) }] }), 'known.mjs', 'Main', 'not far from its shape');
  problem(go({ moved: [{ ...known, most: 250 }] }), 'Main', '280 m from its own shape');
});
test('track that stops far short of the end of the shape is a problem', () => {
  const shape = track([[0, 0], [30000, 0]]), stations = [station('West', 0), station('Mid', 20000), station('East', 30000)];
  const r = routesFor([train('Main', [shape])], federal([], { amtrakStations: stations }), [way(1, shape.slice(0, 401))], {});
  problem(r.problems, 'Main', 'no mapped track for 10.0 km');
});
test('a loop where the trains turn round at a terminus is drawn where it is mapped, and listed where it is not', () => {
  // Beside the tracks into the loop and out of it there is a way across.
  const loop = [[6000, 0], [6200, 0], [6200, 200], [6000, 200]], shape = track([[0, 0], ...loop, [6000, 15], [0, 15]]), stations = [station('West', 0), station('East', 6000)];
  const go = ways => routesFor([tram('Tram', [shape])], federal([], { stops: stations.map(s => ({ ...s, agency: 'City' })) }), [way(1, track([[0, 0], [6000, 0], [6000, 15], [0, 15]]), { railway: 'tram' }), ...ways], {});
  const mapped = go([way(2, track([...loop, [6000, 15]]), { railway: 'tram' })]), bare = go([]);
  assert.deepEqual(mapped.problems, []); assert.deepEqual(mapped.undrawn.get(0), []); about(nearest(at(6200, 200), pointsOf(mapped, 0)).metres, 0, 30);
  assert.equal(bare.undrawn.get(0).length, 1); about(bare.undrawn.get(0)[0].worst, 270, 30);
});
test('a line that leaves mapped track along its own shape is a problem, unless that is known up to a distance', () => {
  // The track along the shape is broken by 300 m twice, so the line takes the unbroken track 80 m away.
  const ways = [way(1, track([[0, 0], [300, 80], [9700, 80], [10000, 0]])), way(2, track([[2000, 0], [2700, 0]])), way(3, track([[3200, 0], [3900, 0]]))], known = { type: 'cr', en: 'Main', near: at(2400), most: 90, why: 'A siding.' };
  const go = moved => routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), ways, { moved }).problems, second = { ...known, near: at(3600) };
  assert.equal(go([]).length, 2); problem(go([]), 'Main', 'mapped track', '80 m');
  assert.deepEqual(go([known, second]), []);
  problem(go([{ ...known, most: 70 }, second]), 'Main', 'mapped track', '80 m');
});
test('slips that are closed are listed, and one closed by a straight section is a problem', () => {
  const parts = [track([[0, 0], [4000, 0]]), track([[4900, 0], [10000, 0]])], go = ways => routesFor([train('Main', parts)], federal([], { amtrakStations: ends }), ways, {});
  const closed = go([way(1, straight)]);
  assert.deepEqual(closed.problems, []); about(closed.slips.get(0)[0].metres, 900, 5);
  const bare = go(parts.map((p, i) => way(i, p)));
  problem(bare.problems, 'Main', 'straight', '900 m'); assert.equal(bare.slips.get(0).length, 1);
});
test('a line does not go on up a branch and come back beside it to get past a break', () => {
  // From the eastern track a branch leads on past the break, 40 m beside the line, to a tip where another one leads back to the western track.
  const tip = [4300, 110], ways = [way(1, track([[0, 0], [4240, 0], [5000, 0]])), way(2, track([[5100, 0], [10000, 0]])), way(3, track([[5100, 0], [5000, 40], [4340, 40], tip])), way(4, track([tip, [4310, 40], [4240, 0]]))];
  const r = routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), ways, {});
  for (const p of pointsOf(r, 0)) assert.ok(nearest(p, straight).metres < 31, `${nearest(p, straight).metres} m off`);
  assert.deepEqual(r.problems, []); assert.deepEqual(r.hairpins, []);
});
test('where two tracks beside each other overlap at a break, the line changes over without going back', () => {
  // The points of the tracks are 150 m apart, so none is close to where the other track starts.
  const tag = { railway: 'tram' }, r = routesFor([tram('Tram', [straight])], federal([], { stops: ends.map(s => ({ ...s, agency: 'City' })) }), [way(1, track([[0, 22], [5074, 22]], 150), tag), way(2, track([[5000, 0], [10000, 0]], 150), tag)], {});
  about(lengthOfEntry(r, 0), 10022, 5); assert.deepEqual(r.problems, []); assert.deepEqual(r.hairpins, []);
  // Here one is close, but past the start of the other track.
  const past = routesFor([tram('Tram', [straight])], federal([], { stops: ends.map(s => ({ ...s, agency: 'City' })) }), [way(1, track([[0, 12], [5025, 12]], 150), tag), way(2, track([[5000, 0], [10000, 0]], 150), tag)], {});
  about(lengthOfEntry(past, 0), 10012, 5); assert.deepEqual(past.hairpins, []);
});
test('a loop through two streets is followed through both, not twice through one', () => {
  // The way in is by the northern street and the way out by the southern one, on tracks that meet only in the west.
  const north = [[1500, 1000], [43, 56], [31, 55], [-29, 141], [-176, 57], [-292, -14], [-462, -172], [-573, -280], [-500, -428]], south = [[-500, -428], [-352, -282], [-207, -142], [-215, -100], [0, 0], [38, 17], [41, 47], [1500, 990]];
  const runs = [[[1500, 1000], [33, 46], [-32, 150], [-277, -2], [-577, -277], [-498, -429]], [[-498, -429], [-198, -133], [-220, -98], [49, 20], [33, 46], [1500, 1000]]].map(draw), stops = [[1500, 1000], [-500, -428]].map(([x, y]) => ({ agency: 'City', at: at(x, y) }));
  const r = routesFor([tram('Tram', runs)], federal([], { stops }), [north, south].map((spots, i) => way(i, track(spots), { railway: 'tram' })), {});
  for (const [x, y] of [[-29, 141], [-100, 100], [-176, 57], [-100, -47], [0, 0]]) assert.ok(Math.min(...r.stretches.map(s => nearest(at(x, y), s.points).metres)) < 30, `(${x}, ${y}) is not drawn`);
  assert.ok(Math.min(...r.stretches.map(s => nearest(at(-88, 28), s.points).metres)) > 30, 'nothing runs across between the streets');
});
test('a short ring whose shape stops just short of its start is drawn all the way round', () => {
  // A streetcar that goes round four streets. Its shape leaves 12 m open, and the track has no point for 80 m there.
  const ring = track([[40, 0], [900, 0], [900, 250], [-300, 250], [-300, 0], [-40, 0]]), shape = track([[-6, 0], [-300, 0], [-300, 250], [900, 250], [900, 0], [6, 0]]);
  const r = routesFor([tram('Tram', [shape])], federal([], { stops: [{ agency: 'City', at: at(0) }] }), [way(1, [...ring, ring[0]], { railway: 'tram' })], {});
  assert.deepEqual(r.problems, []);
  about(lengthOfEntry(r, 0), 2900, 5);
  assert.ok(Math.min(...r.stretches.map(s => nearest(at(0), s.points).metres)) < 1, 'the ring is open at its stop');
});
test('a known link takes a line over to the track beside it, where the crossover is not in the mapped track', () => {
  // From the west to the south: the curve leads on to the western of two tracks, and the line runs on from the eastern one, which only crosses.
  const main = track([[-2000, 0], [0, 0], [1000, 0]]), curve = track([[-150, 0], [-60, -40], [-10, -150], [-10, -1500]]), east = track([[0, 1000], [0, 0], [0, -300], [0, -1000], [800, -2500]]);
  const ways = [main, curve, east].map((points, i) => way(i, points)), spots = [[-2000, 0], [800, -2500]].map(([x, y]) => ({ name: '', at: at(x, y) }));
  const line = { en: 'Main', type: 'icr', osm: [{ name: 'Main' }], services: [] }, official = federal([], { relations: [{ id: 1, name: 'Main', operator: '', network: '', ref: '', route: 'train', stops: spots }] });
  const link = { from: curve.at(-10), to: east[east.findIndex(p => metres(p, at(0, -1100)) < 100)], why: 'The federal line changes over there.' }, go = links => routesFor([line], official, ways, { links });
  const corner = r => Math.min(...r.stretches.map(s => nearest(at(0), s.points).metres));
  assert.ok(corner(go([])) < 5); assert.ok(corner(go([link])) > 30, 'it still goes to the crossing'); assert.deepEqual(go([link]).problems, []);
  problem(go([{ ...link, to: at(300, -900) }]).problems, 'known.mjs', 'no mapped track');
  problem(go([link, { ...link, from: at(1000), to: at(950) }]).problems, 'known.mjs', 'no line');
});
test('a line that turns back on itself is a problem, except at a station or where its shape does so too', () => {
  const spur = size => track([[0, 0], [5000, 0], [5000 + size, 5], [5000, 10], [5000, 3000]]), stretch = points => [{ services: [0], layer: 'cr', points }], line = [train('Main', [])];
  const go = (points, shape = straight, stations = [], timetable = true) => hairpins(line, stretch(points), [{ pieces: [shape], stations, timetable }]);
  assert.deepEqual(go(straight), []); assert.deepEqual(go(track([[0, 0], [5000, 0], [5000, 3000]])), [], 'a corner');
  const [found] = go(spur(400)); assert.equal(found.line, 0); assert.equal(found.large, true); about(found.metres, 400, 40); about(metres(found.at, at(5400, 5)), 0, 1);
  assert.equal(go(spur(35))[0].large, false);
  assert.equal(go(spur(35).map(([x, y]) => [x, y + 60 / 111195]))[0].large, true, 'it turns 60 m off its shape');
  assert.deepEqual(go(spur(400), spur(400)), []); assert.deepEqual(go(spur(400), straight, [at(5450)]), []);
  assert.equal(go(spur(400), spur(400), [], false).length, 1, 'a shape made from mapped track proves nothing');
  // Also where two stretches meet.
  const [a, b] = [spur(400).slice(0, 109), spur(400).slice(108)];
  assert.equal(hairpins(line, [...stretch(a), ...stretch(b)], [{ pieces: [straight], stations: [], timetable: true }]).length, 1);
  const known = { type: 'cr', en: 'Main', near: at(200), why: 'Settled.' };
  problem(routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), [way(1, straight)], { turns: [known] }).problems, 'known.mjs', 'does not double back');
});
test('the federal line is not taken for a part whose ends it does not come near', () => {
  // The track was moved 60 m, and the federal line still has the old place for a part that is too short to be plainly wrong.
  const old = track([[0, 0], [4950, 0], [5000, 60], [5150, 60], [5200, 0], [10000, 0]]), up = track([[5075, 0], [5275, 300], [5275, 5000]]);
  const stations = [...ends, station('Up', 5275, 'NY', 5000)], lines = [train('Main', [straight]), train('Up', [[...straight.slice(0, 102), ...up]])];
  const r = routesFor(lines, federal([old], { amtrakStations: stations }), [way(1, [...straight.slice(0, 102), at(5075), ...straight.slice(102)]), way(2, up)], {});
  assert.deepEqual(r.problems, []);
  for (const id of r.pieces.get(0).flat()) for (const p of r.stretches[id].points) assert.ok(nearest(p, straight).metres < 31, `${nearest(p, straight).metres} m off`);
});
test('every stretch of a line is in one of its pieces', () => {
  // The two halves lie 25 m apart in the middle, so that a link joins them.
  const halves = [track([[0, 0], [5000, 0]]), track([[5000, 25], [10000, 25]])], r = routesFor([train('Main', halves)], federal([], { amtrakStations: ends }), halves.map((p, i) => way(i, p)), {});
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.pieces.get(0).flat().toSorted((a, b) => a - b), r.stretches.map(s => s.id));
});
test('a dead end stays where it alone passes a station that stands 100 m from the track', () => {
  const stub = track([[5000, 0], [5000, 1500]]), stations = [...ends, station('Mid', 5100, 'NY', 700)];
  const r = routesFor([train('Main', [straight, stub])], federal([], { amtrakStations: stations }), [way(1, straight), way(2, stub)], { trackEnds: [] });
  about(lengthOfEntry(r, 0), 10700, 10);
});
test('track up to 1.5 km past the last station of a line is cut there and listed', () => {
  const r = routesFor([train('Main', [straight])], federal([], { amtrakStations: [ends[0], station('East', 9000)] }), [way(1, straight)], {});
  assert.deepEqual(r.problems, []); about(lengthOfEntry(r, 0), 9000, 5);
  assert.equal(r.dropped.get(0).length, 1); assert.equal(r.dropped.get(0)[0].past, true);
  const far = overruns => routesFor([train('Main', [straight])], federal([], { amtrakStations: [ends[0], station('East', 7000)] }), [way(1, straight)], { overruns }), known = { type: 'cr', en: 'Main', at: at(10000), why: 'It runs on to a yard.' };
  problem(far([]).problems, 'Main', 'track ends'); assert.deepEqual(far([known]).problems, []); about(lengthOfEntry(far([known]), 0), 7000, 5);
  problem(far([known, { ...known, at: at(0) }]).problems, 'known.mjs', 'no end past');
});
test('known breaks join, and known spurs remove, track of the shape of a line', () => {
  const lines = [train('Main', [track([[0, 0], [4000, 0]]), track([[6600, 0], [10000, 0]])])], official = federal([], { amtrakStations: [ends[0], { ...station('East', 9000), at: at(9000, 200) }] }), ways = [way(1, straight)];
  const line = { type: 'cr', en: 'Main', why: 'Settled.' }, breaks = [{ ...line, from: at(4000), to: at(6600) }], spurs = [{ ...line, at: at(10000), to: at(9000) }];
  assert.equal(routesFor(lines, official, ways, {}).problems.length, 3);
  const r = routesFor(lines, official, ways, { breaks, spurs });
  assert.deepEqual(r.problems, []);
  assert.equal(r.pieces.get(0).length, 1); about(lengthOfEntry(r, 0), 9000, 60);
  problem(routesFor(lines, official, ways, { breaks: [{ ...breaks[0], from: at(100, 100) }] }).problems, 'known.mjs', 'Main', 'no section ends');
  problem(routesFor(lines, official, ways, { spurs: [{ ...spurs[0], en: 'Gone' }] }).problems, 'known.mjs', 'Gone', 'not a line');
});
// A tram track with a section of 3 km without a point; the timetable shape bends away from it, or runs along it.
const sparse = draw([[0, 0], [3000, 0], [3500, 200], [5000, 200], [6500, 200], [8000, 200], [10000, 200]]), bent = draw([[0, 0], [1500, 100], [3000, 0], [3500, 200], [10000, 200]]);
const alone = (shape, known) => routesFor([tram('Tram', [shape])], federal([], { stops: [{ agency: 'City', at: at(0) }, { agency: 'City', at: at(10000, 200) }] }), [way(1, sparse)], known);
test('a straight section over 2 km that the other source does not follow is a problem, unless it is known', () => {
  const { problems } = alone(bent, {});
  assert.equal(problems.length, 1); problem(problems, 'Tram', 'straight', '3000 m');
  assert.deepEqual(alone(bent, { straight: [{ near: at(1500), why: 'A bridge.' }] }).problems, []);
  problem(alone(bent, { straight: [{ near: at(1500), why: 'A bridge.' }, { near: at(7000, 200), why: 'x.' }] }).problems, 'known.mjs', 'straight');
});
test('a straight section over 2 km that both sources have is right, and no two points of a route are farther apart than that', () => {
  const r = alone(sparse, {});
  assert.deepEqual(r.problems, []);
  assert.deepEqual(alone(draw([[0, 40], [3000, 40], [3500, 240], [10000, 240]]), {}).problems, [], 'side by side counts too');
  for (const { points } of [...r.stretches, ...alone(bent, {}).stretches]) for (let i = 1; i < points.length; i++) assert.ok(metres(points[i - 1], points[i]) <= 2002);
});
test('the federal network loses where it has no point for over 2 km and OpenStreetMap has a bend there', () => {
  const bare = draw([[0, 8], [10000, 8]]), go = mapped => routesFor([train('Main', [straight])], federal([bare], { amtrakStations: ends }), [way(1, mapped)], {});
  const right = go(straight), wrong = go(track([[0, 0], [4800, 0], [5000, 60], [5200, 0], [10000, 0]]));
  assert.deepEqual(right.problems, []); assert.equal(right.stretches[0].source, 'official');
  assert.deepEqual(wrong.problems, []); assert.equal(wrong.stretches[0].source, 'osm'); assert.match(wrong.stretches[0].why, /leaves out a bend.*10000 m.*50 m/);
});
test('two loose ends of an Amtrak shape near each other, away from stations, are a slip that the mapped track closes', () => {
  const parts = [track([[0, 0], [4000, 0]]), track([[4900, 0], [10000, 0]])], official = federal([], { amtrakStations: ends }), ways = [way(1, straight)];
  const r = routesFor([train('Main', parts)], official, ways, {});
  assert.deepEqual(r.problems, []);
  assert.equal(r.pieces.get(0).length, 1); about(lengthOfEntry(r, 0), 10000, 10);
  const apart = routesFor([train('Main', [track([[0, 0], [3000, 0]]), parts[1].slice(12)])], official, ways, {});
  assert.equal(apart.problems.length, 2, 'ends farther apart stay'); problem(apart.problems, 'Main', 'track ends');
});
test('a line that changes to the track beside it, without a mapped crossover, stays one piece', () => {
  const north = track([[0, 8], [5000, 8], [5400, 900]]), south = track([[4000, -900], [4400, 0], [10000, 0]]);
  const r = routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), [way(1, north), way(2, south)], {});
  assert.deepEqual(r.problems, []);
  assert.equal(r.pieces.get(0).length, 1); about(lengthOfEntry(r, 0), 10000, 20);
});
test('a short break in the mapped track is filled by the shape and listed, not a hole', () => {
  const r = routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), [way(1, track([[0, 0], [4000, 0]])), way(2, track([[4300, 0], [10000, 0]]))], {});
  assert.deepEqual(r.problems, []);
  assert.equal(r.pieces.get(0).length, 1); about(lengthOfEntry(r, 0), 10000, 10);
  assert.equal(r.gaps.get(0).length, 1); about(r.gaps.get(0)[0].metres, 300, 10);
});
test('where the shape is far from the track, the line takes the mapped track between the spots where it comes back, and lists it', () => {
  const real = track([[0, 0], [4000, 0], [5000, 700], [6000, 0], [10000, 0]]), r = routesFor([train('Main', [straight])], federal([], { amtrakStations: ends }), [way(1, real)], { moved: [{ type: 'cr', en: 'Main', whole: true, why: 'The shape is wrong.' }], sources: [{ near: at(2000), use: 'osm', most: 710, why: 'The shape is wrong.' }] });
  assert.deepEqual(r.problems, []); about(lengthOfEntry(r, 0), lengthOf(real), 30);
  assert.equal(r.gaps.get(0).length, 1); assert.equal(r.gaps.get(0)[0].filled, 'mapped track');
});
test('a known extension leads a line whose shape stops short on along the mapped track to its station', () => {
  const lines = [train('Main', [straight.slice(0, 161)])], official = federal([], { amtrakStations: ends }), entry = { type: 'cr', en: 'Main', from: at(8000), to: at(10000, 60), why: 'The shape stops short.' };
  assert.equal(routesFor(lines, official, [way(1, straight)], {}).problems.length, 1);
  const r = routesFor(lines, official, [way(1, straight)], { extensions: [entry] });
  assert.deepEqual(r.problems, []); about(lengthOfEntry(r, 0), 10000, 10);
  problem(routesFor(lines, official, [way(1, straight)], { extensions: [{ ...entry, from: at(3000) }] }).problems, 'known.mjs', 'Main', 'no track ends');
});
test('a short dead end away from every station is left out and listed', () => {
  const spur = [...straight.slice(0, 101), ...track([[5000, 0], [5300, 300], [5300, 1200]]).slice(1)], lines = [train('Main', [straight, spur])], ways = [way(1, straight), way(2, spur.slice(100))];
  const r = routesFor(lines, federal([], { amtrakStations: ends }), ways, {});
  assert.deepEqual(r.problems, []); about(lengthOfEntry(r, 0), 10000, 10); assert.equal(r.dropped.get(0).length, 1);
  assert.equal(routesFor(lines, federal([], { amtrakStations: [...ends, station('Up', 5300, 'NY', 1200)] }), ways, {}).dropped.get(0).length, 0);
});

test('two lines of a layer share a stretch, and a branch does not use a stretch twice', () => {
  const branch = [...straight.slice(0, 101), ...track([[5000, 0], [5500, 400], [5500, 5000]]).slice(1)];
  const all = federal([], { amtrakStations: [...ends, station('Up', 5500, 'NY', 5000)] }), ways = [way(1, straight), way(2, branch.slice(100))];
  const r = routesFor([train('Both', [straight, branch]), train('Main', [straight])], all, ways, {});
  assert.deepEqual(r.problems, []);
  const ids = r.pieces.get(0).flat();
  assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, 3);
  assert.equal(r.pieces.get(1).flat().length, 2);
  assert.ok(r.pieces.get(1).flat().every(id => ids.includes(id)));
  about(lengthOfEntry(r, 0), lengthOf(straight) + lengthOf(branch.slice(100)), 10);
});
test('timetable shapes of many runs over one track make one piece', () => {
  // A winding track with a point every 500 m. The runs have different lengths and directions, and each has only every first, second or third point.
  const winding = draw(Array.from({ length: 61 }, (_, i) => [i * 500, 300 * Math.sin(i / 3)]));
  const run = (from, to, every) => winding.filter((_, i) => i >= from && i <= to && (i === from || i === to || i % every === 0));
  const shape = [run(0, 60, 1), run(0, 60, 2).toReversed(), run(10, 60, 3), run(0, 45, 2), run(5, 50, 3).toReversed()];
  assert.equal(joinShapes([], shape).length, 1);
});
test('sections that meet make one piece', () => {
  const halves = [track([[0, 0], [5000, 0]]), track([[10000, 0], [5000, 0]])];
  assert.equal(joinShapes(halves, []).length, 1);
});
test('tracks 25 m apart are one stretch on a long line and two on a city line', () => {
  const ways = [way(1, straight), way(2, beside(25))], count = make => routesFor([make('A', [straight]), make('B', [beside(25)])], federal(), ways, {}).stretches.length;
  assert.equal(count(train), 1); assert.equal(count(tram), 2);
});

test('want prefers track of the right kind, and track that is no siding, industrial or abandoned', () => {
  const want = wantFor(['tram']), cost = tags => want({ tags });
  assert.equal(cost({ railway: 'tram' }), 1); assert.equal(cost({ railway: 'light_rail' }), 1);
  for (const tags of [{ railway: 'rail' }, { railway: 'tram', service: 'yard' }, { railway: 'tram', usage: 'industrial' }, { railway: 'abandoned' }]) assert.ok(cost(tags) > 1, JSON.stringify(tags));
  assert.equal(cost({ railway: 'construction' }), Infinity);
  assert.equal(wantFor(['amtrak'])({ tags: { railway: 'rail' } }), 1);
});
test('a line follows its own kind of track beside another', () => {
  const r = routesFor([tram('Tram', [straight])], federal(), [way(1, straight), way(2, beside(12), { railway: 'tram' })], {});
  about(nearest(at(5000, 12), r.stretches[0].points).metres, 0, 1);
});
test('track that is not mapped is a problem that says where, and the rest of the line stays', () => {
  const long = track([[0, 0], [60000, 0]]), r = routesFor([train('Main', [long])], federal([], { amtrakStations: [station('West', 0), station('East', 60000)] }),
    [way(1, track([[0, 0], [20000, 0]])), way(2, track([[22000, 0], [60000, 0]]))], {});
  problem(r.problems, 'Main', 'no mapped track');
  assert.ok(lengthOfEntry(r, 0) > 50000, String(lengthOfEntry(r, 0)));
});

// A line that only OpenStreetMap has. Its track makes a wide bend that the stops don't show.
const bend = track([[0, 0], [0, 20000], [30000, 20000]]);
const relation = (id, name, more = {}) => ({ id, route: 'train', ref: '', name, operator: 'Sun Rail Co', network: 'Sun', stops: [{ name: 'South', at: at(8, 0) }, { name: 'East', at: at(30000, 20010) }], ...more });
const sunny = (take = { name: 'Sun Line', operator: 'Sun Rail Co' }) => ({ en: 'Sun Line', type: 'cr', osm: [take] });

test('a take from OpenStreetMap finds its relations by whole words of the name, and by operator, network and ref', () => {
  const relations = [relation(1, 'Sun Line: South => East'), relation(2, 'Sun Liner'), relation(3, 'Sun Line', { operator: 'Other' }), relation(4, 'sun line: East => South')];
  const ids = take => relationsFor(take, relations).map(r => r.id);
  assert.deepEqual(ids({ name: 'Sun Line', operator: 'Sun Rail Co' }), [1, 4]);
  assert.deepEqual(ids({ name: 'Sun Line' }), [1, 3, 4]);
  assert.deepEqual(ids({ name: 'Sun Line', network: 'Moon' }), []);
  assert.deepEqual(ids({ name: 'Sun Line', ref: 'S' }), []);
});
test('a take without a name finds relations by ref and network', () => {
  const relations = [relation(1, '', { ref: 'S' }), relation(2, 'Loop', { ref: 'S' }), relation(3, '', { ref: 'T' })];
  assert.deepEqual(relationsFor({ name: '', ref: 'S', network: 'Sun' }, relations).map(r => r.id), [1, 2]);
});
test('a funicular whose relation has no stops takes the track of its name', () => {
  const up = track([[0, 0], [0, 190]]), cable = { railway: 'funicular', name: 'Sun Incline' };
  const r = routesFor([{ en: 'Sun Incline', type: 'incline', osm: [{ name: 'Sun Incline' }] }], federal([], { relations: [relation(1, 'Sun Incline', { route: 'funicular', stops: [] })] }),
    [way(1, up.slice(0, 3), cable), way(2, up.slice(2), cable), way(3, beside(10))], {});
  assert.deepEqual(r.problems, []); about(lengthOfEntry(r, 0), 190, 3);
});
test('a line that only OpenStreetMap has runs along the track between the stops of its relation', () => {
  const relations = [relation(1, 'Sun Line: South => East'), relation(2, 'Sun Line: East => South', { stops: relation(1, '').stops.toReversed() })];
  const r = routesFor([sunny()], federal([], { relations }), [way(1, bend), way(2, track([[-5000, 0], [0, 0]]))], {});
  assert.deepEqual(r.problems, []);
  assert.equal(r.stretches.length, 1);
  about(lengthOfEntry(r, 0), 50000, 120);       // the sheet is not quite flat 20 km north
  assert.equal(r.stretches[0].source, 'osm'); assert.equal(r.stretches[0].stats, null);
});
test('a take from OpenStreetMap without a relation, without stops or without track is a problem', () => {
  const go = (relations, ways = [way(1, bend)]) => routesFor([sunny()], federal([], { relations }), ways, {}).problems;
  problem(go([]), 'Sun Line', 'no OpenStreetMap route relation');
  problem(go([relation(1, 'Sun Line', { stops: [] })]), 'Sun Line', 'stops');
  problem(go([relation(1, 'Sun Line')], [way(1, bend.slice(0, 100))]), 'Sun Line', 'East');
});

test('routes stay near their source when simplified, and carry no edges', () => {
  const arc = draw(Array.from({ length: 200 }, (_, i) => [3000 * Math.sin(i / 100), 3000 - 3000 * Math.cos(i / 100)])), r = routesFor([tram('Tram', [arc])], federal(), [way(1, arc)], {});
  const { points } = r.stretches[0];
  assert.ok(points.length < 60, String(points.length));
  for (const p of arc) assert.ok(nearest(p, points).metres < 4);
  assert.equal('edges' in r.stretches[0], false);
  for (const p of points) assert.deepEqual(p, p.map(x => Math.round(x * 1e5) / 1e5));
});

test('entriesFor puts the entries of assign back in the order of the table', () => {
  const table = [{ en: 'A', type: 'cr' }, { en: 'Blue', type: 'x' }, { en: 'Blue', type: 'y' }];
  const placed = { lines: [{ ...table[0], services: [], osm: [] }, { ...table[2], services: [], osm: [] }], osmOnly: [{ ...table[1], osm: [] }] };
  assert.deepEqual(entriesFor(table, placed).map(e => [e.en, e.type]), [['A', 'cr'], ['Blue', 'x'], ['Blue', 'y']]);
});
test('the report gives each stretch and line, the problems and the differences over 100 m', () => {
  const lines = [train('Main', [straight]), tram('Tram', [beside(150)])];
  const text = reportText(lines, routesFor(lines, federal([beside(8)], { amtrakStations: ends }), [way(1, straight)], {}));
  assert.match(text, /## Problems\n\n- .*Tram/);
  assert.match(text, /\| 0 \| cr \| Main \| official \| 8\.0 \| 8 \|/);
  assert.match(text, /\| Main \| cr \| 10\.0 \| 1 \|/);
  assert.match(text.split('## Worst difference over 100 m')[1], /Tram.*150 m/);
});
test('the report lists what the shape or other track fills, what is left out, and the sources of the parts of a stretch', () => {
  const r = { stretches: [{ id: 0, layer: 'cr', services: [0], points: straight, source: 'official', why: 'near', stats: null, parts: [{ source: 'official', why: 'near', stats: null, metres: 6000 }, { source: 'osm', why: 'far', stats: null, metres: 4000 }] }],
    pieces: new Map([[0, [[0]]]]), gaps: new Map([[0, [{ metres: 700, from: at(0), to: at(700), filled: 'shape' }]]]), dropped: new Map([[0, [{ at: at(9000), metres: 800 }, { at: at(0), metres: 650, past: true }]]]), slips: new Map([[0, [{ metres: 900, from: at(4000), to: at(4900), filled: 'mapped track' }]]]), undrawn: new Map([[0, [{ metres: 420, worst: 260, at: at(9900) }]]]), hairpins: [{ line: 0, at: at(3000), metres: 32, large: false }], problems: [] };
  const text = reportText([train('Main', [straight])], r);
  assert.match(text.split('## To look at on the map')[1], /- Main \(cr\): 32 m at/); assert.match(text, /700 at .* by the shape/); assert.match(text, /slip of the shape: 900 at .* by the mapped track/); assert.match(text, /800 m dead end at/); assert.match(text, /650 m past the last station at/); assert.match(text, /420 m of the shape, up to 260 m away, at/); assert.match(text, /official 6\.0 km, osm 4\.0 km/);
});
test('every line taken from OpenStreetMap is found among the real route relations', { skip: !fs.existsSync(path.join(DOWNLOADS, FILES.relations)) && 'needs the downloads' }, () => {
  const relations = readRelations(path.join(DOWNLOADS, FILES.relations)), takes = [...realLines.flatMap(l => l.take.filter(t => t.osm).map(t => [l.en, t.osm])), ...realKnown.shapes.map(k => [k.en, k.take])];
  assert.deepEqual(takes.filter(([, take]) => !relationsFor(take, relations).length).map(([en]) => en), []);
});
test('every accepted exception has a place and a reason', () => {
  for (const name of ['breaks', 'spurs', 'extensions', 'runs', 'shapes', 'fills', 'moved', 'overruns', 'turns', 'straight', 'trackEnds', 'offLand', 'sources']) for (const k of realKnown[name]) {
    assert.match(k.why, /^[A-Z].*\.$/); if (name === 'shapes' || k.whole) assert.ok(k.take ?? k.whole); else assert.equal((k.near ?? k.at ?? k.from).length, 2);
    if (name === 'moved' && !k.whole) assert.ok(k.most > 0, `${k.en} has no greatest distance`);
  }
});
