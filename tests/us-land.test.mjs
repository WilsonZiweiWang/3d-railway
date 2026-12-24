import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { insetOf, moveInset, outlinesFor, unmoveInset } from '../tools/us/outlines.mjs';
import { insets, leftOut } from '../tools/us/tables/outlines.mjs';
import { readOfficial, readStates, STATES } from '../tools/us/official.mjs';
import { metres } from '../tools/routes/geo.mjs';
import { selfCrosses } from '../tools/routes/land.mjs';

// Made-up states at 40 north, with rings clockwise as in the Census shapefile. 0.1 degrees are 11.1 km north and 8.5 km east.
const box = (w, s, e, n) => [[w, s], [w, n], [e, n], [e, s], [w, s]];
const state = (name, ...rings) => ({ name, rings });
const ISLE = { name: 'Isle', states: ['I'], centre: [-150, 60], to: [-110, 30] };
const draw = (states, stations = [], more) => outlinesFor(states, stations.map(at => ({ at })), { insets: [], leftOut: [], tolerance: { coast: 100, inland: 100 }, ...more });
const edges = lines => lines.flatMap(l => l.slice(1).map((p, i) => [l[i].join(), p.join()].sort().join(' ')));
const A = box(-100, 40, -99.9, 40.1), B = box(-99.9, 40, -99.8, 40.1);
const COS38 = Math.cos(38 * Math.PI / 180);

test('two squares that share a side give it once, in steps of 0.001 degree', () => {
  const side = [[-99.9, 40], [-99.89, 40.05], [-99.9, 40.1]];
  const { areas, borders } = draw([state('A', [[-100, 40], [-100, 40.1], ...side.toReversed(), [-100, 40]]), state('B', [...side, [-99.8, 40.1], [-99.8, 40], [-99.9, 40]])]);
  assert.deepEqual(areas.map(a => a.name), [{ en: 'A' }, { en: 'B' }]);
  const all = edges(borders);
  assert.equal(new Set(all).size, all.length, 'no edge twice');
  assert.deepEqual(new Set(all), new Set(edges(areas.flatMap(a => a.rings))));
  assert.equal(all.filter(e => e.includes('-99.89,40.05')).length, 2, 'the shared side once');
  for (const { rings: [ring] } of areas) { assert.deepEqual(ring[0], ring.at(-1)); assert.ok(ring.flat().every(x => x === Math.round(x * 1000) / 1000)); }
});
test('a small island goes, unless it has a station; a left-out ring or area goes', () => {
  const island = box(-99.5, 40, -99.49, 40.01), far = box(-98, 40, -97.8, 40.2);
  assert.equal(draw([state('A', A, island)]).areas[0].rings.length, 1);
  assert.equal(draw([state('A', A, island)], [[-99.495, 40.005]]).areas[0].rings.length, 2);
  assert.equal(draw([state('A', A, far)], [], { leftOut: [{ name: 'Far', box: [-98.1, 39.9, -97.7, 40.3], why: 'Test.' }] }).areas[0].rings.length, 1);
  assert.deepEqual(draw([state('A', A), state('B', B)], [], { leftOut: [{ name: 'B', why: 'Test.' }] }).areas.map(a => a.name.en), ['A']);
});
test('a hole, or an inset naming a state that is not there, stops the run', () => {
  assert.throws(() => draw([state('A', A, box(-99.98, 40.02, -99.97, 40.03).toReversed())]), /A has a hole/);
  assert.throws(() => draw([state('A', A)], [], { insets: [ISLE] }), /Isle.*I/);
});

test('moveInset puts the centre at `to`, and keeps the shape true at the centre at the mainland\'s scale', () => {
  assert.deepEqual(moveInset(ISLE.centre, ISLE), ISLE.to);
  assert.ok(metres(unmoveInset(moveInset([-151, 61], ISLE), ISLE), [-151, 61]) < 0.01, 'unmoveInset takes it back');
  const alaska = insets.find(i => i.name === 'Alaska'), anchorage = [-149.9, 61.22];
  const east = [anchorage[0] + 1 / (111.195 * Math.cos(anchorage[1] * Math.PI / 180)), anchorage[1]], north = [anchorage[0], anchorage[1] + 1 / 111.195];
  assert.ok(Math.abs(metres(anchorage, east) - 1000) < 5 && Math.abs(metres(anchorage, north) - 1000) < 5, 'both steps are 1 km');
  const [x0, y0] = moveInset(anchorage, alaska), [x1] = moveInset(east, alaska), [, y2] = moveInset(north, alaska);
  const ratio = (x1 - x0) * COS38 / (y2 - y0);       // drawn east step over drawn north step
  assert.ok(Math.abs(ratio - 1) < 0.01, `ratio ${ratio}`);
});
test('an inset is moved last, framed, and its true box finds its points', () => {
  const isle = box(-150.1, 59.9, -149.9, 60.1);
  const { areas, insets: [frame] } = draw([state('A', A), state('I', isle)], [], { insets: [ISLE] });
  const ring = areas.find(a => a.name.en === 'I').rings[0], k = Math.cos(Math.PI / 3) / COS38;
  assert.ok(ring.flat().every(x => x === Math.round(x * 1000) / 1000));
  const near = points => new Set(points.map(p => p.map(x => Math.round(x * 100) / 100).join()));
  assert.deepEqual(near(ring), near([[-110 - 0.1 * k, 29.9], [-110 - 0.1 * k, 30.1], [-110 + 0.1 * k, 30.1], [-110 + 0.1 * k, 29.9]]));
  assert.deepEqual(near(areas.find(a => a.name.en === 'A').rings[0]), near(A), 'the mainland stays');
  assert.equal(frame.name, 'Isle'); assert.deepEqual(frame.from, [-150.1, 59.9, -149.9, 60.1]);
  const [w, s, e, n] = frame.box;
  assert.ok(ring.every(([x, y]) => x > w && x < e && y > s && y < n), 'the frame holds the moved island');
  assert.equal(insetOf([-150, 60], [frame]), frame); assert.equal(insetOf([-99.95, 40.05], [frame]), undefined);
});

test('every inset and left-out entry says why or where', () => {
  assert.deepEqual(insets.map(i => i.name), ['Alaska', 'Hawaii', 'Puerto Rico']);
  for (const i of insets) { assert.equal(i.centre.length, 2); assert.equal(i.to.length, 2); assert.ok(i.states.length); }
  for (const x of leftOut) assert.ok(x.why.length > 10);
});

const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'downloads', 'us');
test('the real outlines: 52 areas, Alaska without its islands west of 180°, insets clear of the mainland and of each other',
  { skip: !fs.existsSync(path.join(folder, STATES + '.shp')) && 'the downloads are not here' }, () => {
    const official = readOfficial(folder), stations = [...official.stops, ...official.amtrakStations];
    const { areas, borders, insets: frames } = outlinesFor(readStates(folder), stations);
    assert.equal(areas.length, 52);
    assert.ok(['Alaska', 'Hawaii', 'Puerto Rico', 'District of Columbia', 'California'].every(n => areas.some(a => a.name.en === n)));
    for (const { name, rings } of areas) for (const [r, ring] of rings.entries()) {
      const lons = ring.map(p => p[0]);
      assert.ok(Math.max(...lons) - Math.min(...lons) <= 60, `${name.en} ring ${r + 1} spans over 60° of longitude`);
      assert.ok(!selfCrosses(ring), `${name.en} ring ${r + 1} crosses itself`);
      assert.ok(ring.flat().every(x => x === Math.round(x * 1000) / 1000));
    }
    const alaska = frames.find(f => f.name === 'Alaska');
    assert.ok(alaska.from[0] > -180 && alaska.from[2] < 0, 'no part of Alaska west of 180°');
    const all = edges(borders);
    assert.equal(new Set(all).size, all.length); assert.deepEqual(new Set(all), new Set(edges(areas.flatMap(a => a.rings))));

    // The mainland: every area that is in no inset. A frame overlaps it if a mainland point is inside, or the edges cross.
    const moved = new Set(frames.flatMap(f => f.states)), mainland = areas.filter(a => !moved.has(a.name.en)).flatMap(a => a.rings);
    const inBox = ([x, y], [w, s, e, n]) => x >= w && x <= e && y >= s && y <= n;
    const crosses = (p, q, a, b) => { const c = (u, v, w) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])); return c(p, q, a) * c(p, q, b) < 0 && c(a, b, p) * c(a, b, q) < 0; };
    const sides = ([w, s, e, n]) => [[[w, s], [e, s]], [[e, s], [e, n]], [[e, n], [w, n]], [[w, n], [w, s]]];
    for (const f of frames) {
      assert.ok(areas.filter(a => f.states.includes(a.name.en)).every(a => a.rings.flat().every(p => inBox(p, f.box))), `${f.name}: the frame holds it`);
      assert.ok(!mainland.some(ring => ring.some(p => inBox(p, f.box))), `${f.name}: a mainland point is inside the frame`);
      assert.ok(!mainland.some(ring => ring.slice(1).some((p, i) => sides(f.box).some(([a, b]) => crosses(ring[i], p, a, b)))), `${f.name}: the frame crosses the mainland`);
      for (const g of frames) if (g !== f) assert.ok(f.box[0] > g.box[2] || g.box[0] > f.box[2] || f.box[1] > g.box[3] || g.box[1] > f.box[3], `${f.name} and ${g.name} overlap`);
      assert.ok(!mainland.some(ring => ring.some(p => inBox(p, f.from))), `${f.name}: its true box holds no mainland point`);
    }
    for (const [at, name] of [[[-149.9, 61.22], 'Alaska'], [[-157.86, 21.31], 'Hawaii'], [[-66.06, 18.45], 'Puerto Rico'], [[-74, 40.7], undefined]]) assert.equal(insetOf(at, frames)?.name, name);
  });
