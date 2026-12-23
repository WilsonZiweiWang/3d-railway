import test from 'node:test'; import assert from 'node:assert/strict';
import { lengthOf, metres, nearest } from '../tools/routes/geo.mjs';
import { entriesFor, joinShapes, offTrack, relationsFor, routesFor, wantFor } from '../tools/us/routes.mjs';
import { reportText } from '../tools/us/report.mjs';
import * as realKnown from '../tools/us/tables/known.mjs';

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

test('a track end far from a station is a problem, unless it is known', () => {
  const lines = [train('Main', [straight])], official = federal([], { amtrakStations: [ends[0], station('East', 9000)] }), ways = [way(1, straight)];
  const { problems } = routesFor(lines, official, ways, {});
  assert.equal(problems.length, 1); problem(problems, 'Main', 'track ends', '1000 m');
  const known = { type: 'cr', en: 'Main', at: at(10000), why: 'The train turns here.' };
  assert.deepEqual(routesFor(lines, official, ways, { trackEnds: [known] }).problems, []);
  problem(routesFor(lines, official, ways, { trackEnds: [known, { ...known, at: at(0) }] }).problems, 'known.mjs', 'Main', 'no far track end');
  problem(routesFor(lines, official, ways, { trackEnds: [{ ...known, type: 'icr' }] }).problems, 'Main', 'track ends');
});
test('known breaks join, and known spurs remove, track of the shape of a line', () => {
  const lines = [train('Main', [track([[0, 0], [4000, 0]]), track([[4600, 0], [10000, 0]])])], official = federal([], { amtrakStations: [ends[0], station('East', 9000)] }), ways = [way(1, straight)];
  const line = { type: 'cr', en: 'Main', why: 'Settled.' }, breaks = [{ ...line, from: at(4000), to: at(4600) }], spurs = [{ ...line, at: at(10000), to: at(9000) }];
  assert.equal(routesFor(lines, official, ways, {}).problems.length, 3);
  const r = routesFor(lines, official, ways, { breaks, spurs });
  assert.deepEqual(r.problems, []);
  assert.equal(r.pieces.get(0).length, 1); about(lengthOfEntry(r, 0), 9000, 60);
  problem(routesFor(lines, official, ways, { breaks: [{ ...breaks[0], from: at(100, 100) }] }).problems, 'known.mjs', 'Main', 'no section ends');
  problem(routesFor(lines, official, ways, { spurs: [{ ...spurs[0], en: 'Gone' }] }).problems, 'known.mjs', 'Gone', 'not a line');
});
test('a straight section over 2 km is a problem, unless it is known', () => {
  const sparse = draw([[0, 0], [3000, 0], [3500, 200], [10000, 200]].flatMap(([x, y], i) => i === 3 ? [[5000, 200], [6500, 200], [8000, 200], [x, y]] : [[x, y]]));
  const lines = [tram('Tram', [sparse])], stops = [{ agency: 'City', at: at(0) }, { agency: 'City', at: at(10000, 200) }];
  const { problems } = routesFor(lines, federal([], { stops }), [way(1, sparse)], {});
  assert.equal(problems.length, 1); problem(problems, 'Tram', 'straight', '3000 m');
  assert.deepEqual(routesFor(lines, federal([], { stops }), [way(1, sparse)], { straight: [{ near: at(1500), why: 'A bridge.' }] }).problems, []);
  problem(routesFor(lines, federal([], { stops }), [way(1, sparse)], { straight: [{ near: at(1500), why: 'A bridge.' }, { near: at(7000, 200), why: 'x.' }] }).problems, 'known.mjs', 'straight');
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
test('every accepted exception has a place and a reason', () => {
  for (const name of ['breaks', 'spurs', 'straight', 'trackEnds', 'offLand', 'sources']) for (const k of realKnown[name]) {
    assert.match(k.why, /^[A-Z].*\.$/); assert.equal((k.near ?? k.at ?? k.from).length, 2);
  }
});
