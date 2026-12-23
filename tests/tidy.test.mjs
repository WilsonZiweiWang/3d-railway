import test from 'node:test'; import assert from 'node:assert/strict';
import { lengthOf, metres } from '../tools/routes/geo.mjs';
import { dropDeadEnds, joinEnds, mergeStretches, trimEnds } from '../tools/routes/tidy.mjs';

// Made-up track on a flat sheet at the equator: x metres east, y metres north.
const at = (x, y = 0) => [x / 111195, y / 111195];
const line = (...spots) => spots.map(([x, y]) => at(x, y));
const edge = (a, b) => [a, b].map(String).sort().join('|');
const stretch = (id, services, points, layer = 'cr') => ({ id, layer, services, points, edges: points.slice(1).map((p, i) => edge(points[i], p)) });
const loose = (stretches, service) => {
  const count = new Map();
  for (const s of stretches.filter(s => s.services.includes(service))) for (const p of [s.points[0], s.points.at(-1)]) count.set(String(p), (count.get(String(p)) ?? 0) + 1);
  return [...count].filter(([, n]) => n === 1).map(([k]) => k.split(',').map(Number));
};

test('ends of a service a few metres apart become one, and a sliver between them goes', () => {
  const list = [stretch(0, ['A', 'B'], line([0, 0], [500, 0], [1000, 0])), stretch(1, ['B'], line([1000, 0], [1010, 3])), stretch(2, ['A', 'B'], line([1010, 3], [1500, 3], [2000, 3]))];
  const r = joinEnds(list, 30);
  assert.deepEqual(r.map(s => s.id), [0, 2]);
  for (const s of ['A', 'B']) assert.equal(loose(r, s).length, 2, s);
  assert.equal(loose(list, 'A').length, 4, 'the input stays as it was');
});
test('an end beside the middle of the own track of the service meets it there; farther ends and other services stay', () => {
  const main = stretch(0, ['A'], line([0, 0], [900, 0], [1100, 0], [2000, 0])), branch = stretch(1, ['A'], line([1000, 20], [1000, 900])), other = stretch(2, ['B'], line([1000, -20], [1000, -900]));
  const r = joinEnds([main, branch, other], 30);
  assert.equal(r.length, 4);
  assert.equal(loose(r, 'A').length, 3);
  assert.equal(new Set(r.flatMap(s => s.id)).size, 4);
  assert.deepEqual(r.find(s => s.id === 2).points, other.points);
  assert.deepEqual(r.filter(s => s.id === 0 || s.id === 3).flatMap(s => s.edges).sort(), main.edges.slice().sort());
  assert.equal(joinEnds([main, stretch(1, ['A'], line([1000, 60], [1000, 900]))], 30).length, 2);
});
test('a short dead end goes for the service that has other track there, unless it is kept', () => {
  const list = [stretch(0, ['A', 'B'], line([0, 0], [5000, 0])), stretch(1, ['A', 'B'], line([5000, 0], [9000, 0])), stretch(2, ['A', 'C'], line([5000, 0], [5000, 300])), stretch(3, ['A'], line([5000, 300], [5000, 700]))];
  const { stretches, dropped } = dropDeadEnds(list, 1000, () => false);
  assert.deepEqual(stretches.map(s => [s.id, s.services]), [[0, ['A', 'B']], [1, ['A', 'B']], [2, ['C']]]);
  assert.equal(dropped.length, 1); assert.equal(dropped[0].service, 'A'); assert.deepEqual(dropped[0].at, at(5000, 700)); assert.ok(Math.abs(dropped[0].metres - 700) < 1);
  assert.equal(dropDeadEnds(list, 600, () => false).dropped.length, 0);
  assert.equal(dropDeadEnds(list, 1000, (service, way, end) => metres(end, at(5000, 700)) < 1).dropped.length, 0);
});
test('a line never loses all its track as a dead end', () => {
  assert.equal(dropDeadEnds([stretch(0, ['A'], line([0, 0], [300, 0]))], 1000, () => false).stretches.length, 1);
});
test('two stretches with the same services become one, but not at a junction', () => {
  const a = stretch(0, ['A'], line([0, 0], [500, 0])), b = stretch(1, ['A'], line([1000, 0], [500, 0])), c = stretch(2, ['B'], line([500, 0], [500, 800]));
  const [one, ...rest] = mergeStretches([a, b]);
  assert.equal(rest.length, 0); assert.ok(Math.abs(lengthOf(one.points) - 1000) < 1); assert.equal(one.edges.length, 2);
  assert.equal(mergeStretches([a, b, c]).length, 3);
  assert.equal(mergeStretches([a, { ...b, layer: 'icr' }]).length, 2);
});
test('track that runs on past the last station of a service is cut there, for that service only', () => {
  const list = [stretch(0, ['A', 'B'], line([0, 0], [4000, 0], [8000, 0])), stretch(1, ['A', 'B'], line([8000, 0], [10000, 0]))];
  const stations = service => service === 'A' ? [at(0, 20), at(7000, 50)] : [at(0), at(10000)];
  const { stretches, trimmed } = trimEnds(list, stations, { far: 400, reach: 100, longest: () => 5000 });
  const own = name => stretches.filter(s => s.services.includes(name)).reduce((sum, s) => sum + lengthOf(s.points), 0);
  assert.ok(Math.abs(own('A') - 7000) < 1, String(own('A'))); assert.ok(Math.abs(own('B') - 10000) < 1);
  assert.equal(trimmed.length, 1); assert.equal(trimmed[0].service, 'A'); assert.ok(Math.abs(trimmed[0].metres - 3000) < 1);
  assert.equal(new Set(stretches.map(s => s.id)).size, stretches.length);
  const whole = trimEnds(list, service => service === 'A' ? [at(0), at(8000, 20)] : [at(0), at(10000)], { far: 400, reach: 100, longest: () => 5000 });
  assert.deepEqual(whole.stretches.map(s => s.services), [['A', 'B'], ['B']], 'a station at the end of a stretch takes all of it');
  assert.equal(trimEnds(list, stations, { far: 400, reach: 100, longest: () => 2000 }).trimmed.length, 0, 'the station is too far back');
  const parted = [stretch(0, ['A'], list[0].points), stretch(1, ['A'], line([9000, 0], [12000, 0]))];
  assert.equal(trimEnds(parted, () => [at(0), at(7000), at(12000)], { far: 400, reach: 100, longest: () => 5000 }).trimmed.length, 0, 'an end at a break is no overrun');
  assert.equal(trimEnds(list, stations, { far: 4000, reach: 100, longest: () => 5000 }).trimmed.length, 0, 'the end is near enough');
  assert.equal(trimEnds([list[0], list[1], stretch(2, ['A'], line([8000, 0], [8000, 900]))], stations, { far: 400, reach: 100, longest: () => 5000 }).trimmed.length, 0, 'nothing is cut past a junction');
});
