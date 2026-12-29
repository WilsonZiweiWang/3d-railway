import assert from 'node:assert/strict';
import test from 'node:test';
import { align, borderOf, boundaryOf, splitHops } from '../tools/germany/align.mjs';

// Germany is the box 8-10 E, 50-54 N with a foreign bite from 8.9 to 9.1 E below 50.5 N, and an exclave at 7.4-7.5 E.
const ring = [[8, 50], [8.9, 50], [8.9, 50.5], [9.1, 50.5], [9.1, 50], [10, 50], [10, 54], [8, 54], [8, 50]];
const exclave = [[7.4, 51.5], [7.5, 51.5], [7.5, 51.6], [7.4, 51.6], [7.4, 51.5]];
const way = (role, points) => ({ type: 'way', role, geometry: points.map(([lon, lat]) => ({ lon, lat })) });
const relation = [{ type: 'relation', members: [
  way('outer', ring.slice(0, 4)), way('outer', exclave), way('outer', ring.slice(6).reverse()), way('outer', ring.slice(3, 7)),
  way('inner', [[9.4, 53], [9.5, 53], [9.5, 53.1], [9.4, 53]]), { type: 'node', role: 'label' },
] }];
const border = borderOf(boundaryOf(relation));

const line = (from, to, n = 40) => Array.from({ length: n + 1 }, (_, i) => [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n]);
function feedOf(points, stops) {
  const all = new Map(Object.entries(stops).map(([id, [name, point]]) => [id, { name, point, parent: null }]));
  const ids = Object.keys(stops);
  return { feed: { stops: all, shapes: new Map([['s', points]]) },
    pattern: { id: 'p', category: 'regional', stopIds: ids, shapeIds: points ? ['s'] : [], candidates: new Map(points ? [['s', new Map([['x', ids]])]] : []) } };
}
const run = (points, stops) => { const { feed, pattern } = feedOf(points, stops); return align(pattern, feed, border); };

test('represents a domestic pattern whose stops lie along its shape in order', () => {
  const found = run(line([8.2, 51], [8.6, 51]), { a: ['A', [8.2, 51.0005]], b: ['B', [8.4, 51]], c: ['C', [8.6, 51]] });
  assert.equal(found.eligible, true);
  assert.equal(found.reason, null);
  assert.deepEqual(found.stops.map(stop => stop.id), ['a', 'b', 'c']);
  assert.equal(found.parts.length, 1);
});

test('keeps separate pieces where a route leaves and re-enters, without foreign or border stops', () => {
  const found = run(line([7.8, 50.2], [9.4, 50.2]), { x: ['X', [7.8, 50.2]], g: ['Kehl(Gr)', [8.001, 50.2]], a: ['A', [8.4, 50.2]], f: ['F', [9, 50.2]], b: ['B', [9.4, 50.2]] });
  assert.equal(found.reason, null);
  assert.deepEqual(found.stops.map(stop => stop.id), ['a', 'b']);
  assert.equal(found.parts.length, 2);
  assert.ok(Math.abs(found.parts[0].at(-1)[0] - 8.9) < 1e-6 && Math.abs(found.parts[1][0][0] - 9.1) < 1e-6);
});

test('leaves out patterns wholly abroad and counts a train that crosses without stopping', () => {
  assert.equal(run(line([6.2, 51], [7.8, 51]), { a: ['A', [6.2, 51]], b: ['B', [7.8, 51]] }).eligible, false);
  const through = run(line([7.8, 51], [8.4, 51]).concat(line([8.4, 51], [7.8, 51.4]).slice(1)), { a: ['A', [7.8, 51]], b: ['B', [7.8, 51.4]] });
  assert.equal(through.eligible, true);
  assert.deepEqual(through.stops, []);
  assert.equal(run(line([7.99, 51], [8.005, 51], 2), { a: ['A', [7.99, 51]], b: ['X', [7.995, 51]] }).eligible, false);
});

test('joins the boundary from its ways, with exclaves and enclaves', () => {
  assert.equal(border.inside([7.45, 51.55]), true);
  assert.equal(border.inside([7.6, 51.55]), false);
  assert.equal(border.inside([9.48, 53.03]), false);
  assert.equal(border.inside([9.45, 53.2]), true);
  assert.throws(() => boundaryOf([{ members: [way('outer', ring.slice(0, 4))] }]), /closed/);
});

test('gives a reason when the shape is missing, too far from a stop, or out of order', () => {
  const stops = { a: ['A', [8.2, 51]], b: ['B', [8.6, 51]] };
  assert.match(run(null, stops).reason, /no shape/i);
  assert.match(run(line([8.2, 51], [8.6, 51]), { a: ['A', [8.2, 51]], b: ['B', [8.4, 51.01]], c: ['C', [8.6, 51]] }).reason, /B .*from the shape/);
  assert.match(run(line([8.2, 51], [8.6, 51]), { a: ['A', [8.2, 51]], c: ['C', [8.5, 51]], b: ['B', [8.3, 51]] }).reason, /order/i);
});

test('splits a shape at a sharp straight hop but keeps long straights, tight curves and reversals', () => {
  const straight = line([8.2, 51], [8.3, 51], 1).concat([[8.33, 51.0005]]);
  assert.equal(splitHops(straight).parts.length, 1);
  const hop = line([8.2, 51], [8.21, 51], 10).concat(line([8.215, 51.005], [8.235, 51.005], 20));
  const { parts, hops } = splitHops(hop);
  assert.equal(hops.length, 1);
  assert.deepEqual(parts, [hop.slice(0, 11), hop.slice(11)]);
  assert.equal(splitHops([[8.2, 51], [8.22, 51], [8.2, 51.00001]]).hops.length, 0);
  assert.equal(splitHops([[8.2, 51], [8.4, 51], [8.41, 51]]).hops.length, 1);     // 14 km without a point
  const found = run(hop, { a: ['A', [8.2, 51]], b: ['B', [8.235, 51.005]] });
  assert.match(found.reason, /gap/i);
  assert.equal(found.parts.length, 2);
});

test('places a stop in the country of its station, whatever its platform says', () => {
  const { feed, pattern } = feedOf(line([7.9, 51], [8.6, 51]), { p: ['Abroad Gl. 1', [8.004, 51]], b: ['B', [8.3, 51]], c: ['C', [8.6, 51]] });
  feed.stops.set('station', { name: 'Abroad', point: [7.99, 51], parent: null });
  feed.stops.get('p').parent = 'station';
  assert.deepEqual(align(pattern, feed, border).stops.map(stop => stop.id), ['b', 'c']);
});

test('takes the candidate shape without a long straight end, when another serves the same stops', () => {
  const good = line([8.2, 51], [8.3, 51.02], 60).concat(line([8.3, 51.02], [8.5, 51.02], 60).slice(1)), bad = [[8.203, 51.0005], ...good.slice(50)];
  const { feed, pattern } = feedOf(bad, { a: ['A', [8.2, 51]], b: ['B', [8.5, 51.02]] });
  feed.shapes.set('t', good);
  pattern.shapeIds.push('t');
  pattern.candidates.set('t', pattern.candidates.get('s'));
  const found = align(pattern, feed, border);
  assert.equal(found.reason, null);
  assert.equal(found.shapeId, 't');
});

test('sees a hop that crosses the border by its bend abroad', () => {
  const found = run([[7.9, 51.1], [7.95, 51], [8.05, 51.002], ...line([8.06, 51.004], [8.3, 51.05])], { a: ['A', [8.06, 51.004]], b: ['B', [8.3, 51.05]] });
  assert.match(found.reason ?? '', /gap/i);
  assert.ok(found.parts.flat().every(([x]) => x >= 8.05));
});
