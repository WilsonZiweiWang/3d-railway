import test from 'node:test'; import assert from 'node:assert/strict';
import { metres, nearest } from '../tools/routes/geo.mjs';
import { readChinaMap, guidePoints, routesFor } from '../tools/china/routes.mjs';

// Made-up tracks on a flat sheet near 30 degrees north: at(x, y) is x metres east and y metres north of one spot.
const at = (x, y = 0) => [110 + x / (111195 * Math.cos(30 * Math.PI / 180)), 30 + y / 111195];
const track = (...spots) => spots.flatMap(([x, y], i) => {
  if (!i) return [at(x, y)];
  const [a, b] = spots[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 50));
  return Array.from({ length: n }, (_, k) => at(a + (x - a) * (k + 1) / n, b + (y - b) * (k + 1) / n));
});
const way = (id, points) => ({ id, points, tags: { railway: 'rail' } });
const record = (lines, places = {}) => ({ places: { a: [...at(0), 'A', 0], b: [...at(10000), 'B', 0], c: { city: 'C', name: 'C Metro', at: at(5000) }, ...places }, lines });
const line = (points, more = {}) => ({ type: 'hsr', name: 'Test Line', note: 'n', points, ...more });
const decode = text => { const n = text.split(',').map(Number), out = []; let x = 0, y = 0; for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; out.push([x / 1e5, y / 1e5]); } return out; };

test('the real China map is read without running in a browser', () => {
  const map = readChinaMap();
  assert.equal(map.id, 'china'); assert.ok(map.lines.length > 0);
  for (const l of map.lines) if (l.points) assert.ok(guidePoints(l, map.places).length >= 2, l.name);
});

test('guidePoints resolves keys, object places and inline coordinates, and names what is missing', () => {
  const r = record([]);
  assert.deepEqual(guidePoints(line(['a', 'c', [110.5, 30.5], 'b']), r.places), [[r.places.a[0], r.places.a[1]], r.places.c.at, [110.5, 30.5], [r.places.b[0], r.places.b[1]]]);
  assert.throws(() => guidePoints(line(['a', 'nowhere'], { name: 'Odd Line' }), r.places), /Odd Line.*nowhere/);
  assert.throws(() => guidePoints(line(['a', ['x', 1]], { name: 'Bad Line' }), r.places), /Bad Line/);
});

test('an OSM route along the guide is accepted, with stops, and the map is not changed', () => {
  const r = record([line(['a', 'b'])]), before = JSON.stringify(r);
  const { overrides, report } = routesFor(r, [way(1, track([0, 5], [5000, 5], [10000, 5]))]);
  assert.equal(JSON.stringify(r), before);
  assert.deepEqual(Object.keys(overrides), ['Test Line']);
  assert.deepEqual(overrides['Test Line'].stops, ['a', 'b']);
  assert.equal(typeof overrides['Test Line'].path, 'string');
  assert.equal(report.length, 1); assert.equal(report[0].name, 'Test Line'); assert.equal(report[0].source, 'osm');
  const path = decode(overrides['Test Line'].path);
  assert.ok(path.every(p => nearest(p, track([0, 5], [10000, 5])).metres <= 10));
});

test('parallel and branch tracks do not pull the route off the guide', () => {
  const ways = [way(1, track([0, 5], [10000, 5])), way(2, track([0, 400], [10000, 400])), way(3, track([4000, 5], [5000, 900]))];
  const { overrides } = routesFor(record([line(['a', 'b'])]), ways);
  const path = decode(overrides['Test Line'].path);
  assert.ok(path.every(p => nearest(p, track([0, 5], [10000, 5])).metres <= 10));
});

test('simplified output stays within 10 m of the traced track and is deterministic', () => {
  const wavy = track([0, 0], ...Array.from({ length: 40 }, (_, i) => [250 * (i + 1), i % 2 ? 6 : -6]));
  const ways = [way(1, wavy)], r = record([line(['a', 'b'])]);
  const one = routesFor(r, ways), two = routesFor(r, ways.slice());
  assert.deepEqual(one, two);
  const path = decode(one.overrides['Test Line'].path);
  assert.ok(path.length < wavy.length);
  assert.ok(wavy.every(p => nearest(p, path).metres <= 10 + 1.5));
});

test('lines without reliable OSM keep their points, with the reason reported', () => {
  const lines = [line(['a', 'b'], { name: 'None' }), line(['a', 'b'], { name: 'Gappy' })];
  const gappy = [way(1, track([0, 0], [4000, 0])), way(2, track([6000, 0], [10000, 0]))];
  const none = routesFor(record([lines[0]]), []);
  assert.deepEqual(none.overrides, {}); assert.equal(none.report[0].source, 'fallback'); assert.match(none.report[0].reason, /no OSM track/);
  const g = routesFor(record([lines[1]]), gappy);
  assert.deepEqual(g.overrides, {}); assert.match(g.report[0].reason, /fallback/);
  // a gap under 10% is acceptable
  const small = routesFor(record([line(['a', 'b'])]), [way(1, track([0, 0], [4800, 0])), way(2, track([5190, 0], [10000, 0]))]);
  assert.deepEqual(Object.keys(small.overrides), ['Test Line']);
});

test('a named stop more than 50 m from the traced path rejects the line', () => {
  const r = record([line(['a', 'c', 'b'])], { c: [...at(5000, 80), 'Far', 2] });
  const { overrides, report } = routesFor(r, [way(1, track([0, 0], [10000, 0]))]);
  assert.deepEqual(overrides, {}); assert.equal(report[0].source, 'fallback'); assert.match(report[0].reason, /stop "c"/);
  const near = routesFor(record([line(['a', 'c', 'b'])], { c: [...at(5000, 30), 'Near', 2] }), [way(1, track([0, 0], [10000, 0]))]);
  assert.deepEqual(Object.keys(near.overrides), ['Test Line']);
});

test('an invalid guide fails with the line name instead of producing partial overrides', () => {
  const r = record([line(['a', 'b']), line(['a', 'missing'], { name: 'Broken' })]);
  assert.throws(() => routesFor(r, [way(1, track([0, 0], [10000, 0]))]), /Broken.*missing/);
});

// A curve through the given spots, one point every `step` metres.
const bend = (step, ...spots) => track2(step, spots);
function track2(step, spots) {
  return spots.flatMap(([x, y], i) => {
    if (!i) return [at(x, y)];
    const [a, b] = spots[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / step));
    return Array.from({ length: n }, (_, k) => at(a + (x - a) * (k + 1) / n, b + (y - b) * (k + 1) / n));
  });
}

test('a coarse guide follows a curved OSM route far from its straight segments, not a nearby competitor', () => {
  const curve = [[0, 0], [30000, 9000], [60000, 15000], [100000, 15000], [140000, 9000], [170000, 2000], [200000, 0]];
  const places = { a: [...at(0), 'A', 0], m: [...at(100000, 15000), 'M', 2], b: [...at(200000), 'B', 0], w: at(60000, 15000) };
  const guide = line(['a', 'm', 'b'], { name: 'Coarse' }), r = record([guide], places);
  const intended = bend(200, ...curve);
  // a competitor 300 m off the intended track, and a straight shortcut that serves neither stop in the middle
  const ways = [way(1, intended), way(2, bend(200, ...curve.map(([x, y]) => [x, y + 300]))), way(3, bend(200, [0, 0], [200000, 0]))];
  const one = routesFor(r, ways), two = routesFor(r, ways.toReversed());
  assert.equal(one.report[0].source, 'osm', one.report[0].reason);
  assert.deepEqual(one, two);
  const path = decode(one.overrides.Coarse.path);
  assert.ok(path.every(p => nearest(p, intended).metres <= 12), 'the route stays on the intended track');
  assert.ok(nearest(at(100000, 15000), path).metres <= 50);
  assert.ok(intended.every(p => nearest(p, path).metres <= 12 + 1.5), 'the whole curve is followed');
});

test('a coarse guide is rejected, with the reason, if the only track leaves its corridor', () => {
  const r = record([line(['a', 'b'], { name: 'Detour' })]);
  const ways = [way(1, bend(250, [0, 0], [0, 5000], [10000, 5000], [10000, 0]))];
  const { overrides, report } = routesFor(r, ways);
  assert.deepEqual(overrides, {}); assert.match(report[0].reason, /^fallback: .*fallback guide/);
});
