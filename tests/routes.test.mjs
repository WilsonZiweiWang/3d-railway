import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm';
import { metres, lengthOf, nearest, simplify, encode } from '../tools/routes/geo.mjs';
import { joinSections, trackGraph, follow, compare } from '../tools/routes/trace.mjs';
const ctx = vm.createContext({ URLSearchParams });
vm.runInContext(fs.readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8') + ';globalThis.R=RailMaps', ctx);
const R = ctx.R, plain = x => JSON.parse(JSON.stringify(x));

test('one degree of latitude is 111.2 km', () => {
  assert.ok(Math.abs(metres([0, 0], [0, 1]) - 111200) < 200);
  assert.ok(Math.abs(lengthOf([[0, 0], [0, 1], [0, 2]]) - 222400) < 400);
});
test('a degree of longitude shrinks with latitude', () => assert.ok(Math.abs(metres([0, 60], [1, 60]) - 55600) < 200));
test('nearest finds a point in the middle of a segment', () => {
  const line = [[0, 0], [0.02, 0], [0.02, 0.02]];
  const n = nearest([0.01, 0.0005], line);
  assert.ok(Math.abs(n.metres - 55.6) < 1, String(n.metres));
  assert.ok(Math.abs(n.point[0] - 0.01) < 1e-9 && Math.abs(n.point[1]) < 1e-9);
  assert.ok(Math.abs(n.along - metres([0, 0], [0.01, 0])) < 1);
});
test('nearest on the second segment counts the length before it', () => {
  const n = nearest([0.0205, 0.01], [[0, 0], [0.02, 0], [0.02, 0.02]]);
  assert.ok(Math.abs(n.along - (metres([0, 0], [0.02, 0]) + metres([0.02, 0], [0.02, 0.01]))) < 1);
});
test('simplify drops a 1 m wiggle and keeps a 20 m corner', () => {
  const m = 1 / 111195;                       // one metre in degrees of latitude
  const wiggle = [[0, 0], [0.005, m], [0.01, 0]], corner = [[0, 0], [0.005, 20 * m], [0.01, 0]];
  assert.deepEqual(plain(simplify(wiggle, 5)), [[0, 0], [0.01, 0]]);
  assert.equal(simplify(corner, 5).length, 3);
});
test('simplify keeps a point at least every 2 km on a long straight line', () => {
  const line = Array.from({ length: 101 }, (_, i) => [0, i * 100 / 111195]);    // 10 km, a point every 100 m
  const out = simplify(line, 5);
  assert.ok(out.length >= 6);
  for (let i = 1; i < out.length; i++) assert.ok(metres(out[i - 1], out[i]) <= 2000.5, String(metres(out[i - 1], out[i])));
  assert.deepEqual(out[0], line[0]); assert.deepEqual(out.at(-1), line.at(-1));
});
test('simplify leaves a gap that the source has', () => assert.equal(simplify([[0, 0], [0.5, 0], [1, 0]], 5).length, 3));
test('decodePath reads what encode writes', () => {
  const p = [[139.7671, 35.6812], [139.76712, 35.68125], [139.5, 35.9], [140.01234, 35.12345]];
  const back = R.decodePath(encode(p));
  assert.equal(back.length, p.length);
  back.forEach((q, i) => { assert.ok(Math.abs(q[0] - p[i][0]) <= 1e-5 && Math.abs(q[1] - p[i][1]) <= 1e-5, i + ''); });
});

// The route tests draw on a flat sheet near 35 degrees north: at(x, y) is x metres east and y metres north of one spot.
const at = (x, y = 0) => [139 + x / (111195 * Math.cos(35 * Math.PI / 180)), 35 + y / 111195];
const draw = list => list.map(([x, y]) => at(x, y));
const way = (id, list, name = 'ours') => ({ id, tags: { name }, points: draw(list) });
// A straight track with a point every `step` metres.
const straight = (from, to, y = 0, step = 50) => Array.from({ length: Math.round(Math.abs(to - from) / step) + 1 }, (_, i) => [from + Math.sign(to - from) * i * step, y]);
const circle = (r, n, from = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + i % n) / n * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a)]; });
const ours = w => w.tags.name === 'ours' ? 1 : 3;
const has = (points, p) => points.some(q => metres(p, q) < 1);
const about = (value, want, slack) => assert.ok(Math.abs(value - want) <= slack, `${value} is not ${want} \u00b1 ${slack}`);
// Every way to hand over the same list, for three or four items.
const orders = list => list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [x, ...rest]));

test('joinSections joins shuffled and reversed sections into one piece', () => {
  const a = draw([[0, 0], [100, 0]]), b = draw([[100, 0], [200, 10], [300, 10]]), c = draw([[300, 10], [400, 0]]);
  const whole = draw([[0, 0], [100, 0], [200, 10], [300, 10], [400, 0]]);
  for (const list of orders([a, b.toReversed(), c])) assert.deepEqual(joinSections(list), [whole]);
});
test('joinSections keeps the straight pair of a Y together', () => {
  const left = draw([[-500, 0], [0, 0]]), right = draw([[0, 0], [500, 0]]), branch = draw([[0, 0], [400, 300]]);
  const first = joinSections([left, right, branch]);
  assert.deepEqual(first, [draw([[-500, 0], [0, 0], [500, 0]]), branch]);
  for (const list of orders([left, right.toReversed(), branch.toReversed()])) assert.deepEqual(joinSections(list), first);
});
test('joinSections judges a junction by its next 30 m, not by one short kink', () => {
  const left = draw([[-500, 0], [0, 0]]), right = draw([[0, 0], [0.5, 1], [500, 0]]), branch = draw([[0, 0], [400, 100]]);
  assert.equal(joinSections([left, right, branch])[0].length, 4);
});
test('joinSections closes a ring', () => {
  const p = draw([[0, 0], [1000, 0], [1000, 1000], [0, 1000]]);
  const sides = p.map((q, i) => [q, p[(i + 1) % 4]]), first = joinSections(sides);
  assert.equal(first.length, 1); assert.equal(first[0].length, 5); assert.deepEqual(first[0][0], first[0][4]);
  for (const list of orders(sides.map((s, i) => i % 2 ? s.toReversed() : s))) assert.deepEqual(joinSections(list), first);
});
test('joinSections gives two pieces at a switchback', () => {
  const up = draw([[0, 0], [900, 0]]), stub = draw([[900, 0], [1000, 0]]), on = draw([[900, 0], [0, 150]]);
  assert.equal(joinSections([up, stub, on]).length, 2);
  assert.equal(joinSections([up, on]).length, 2);
});
test('joinSections copes with repeated points and sections', () => {
  const a = draw([[0, 0], [0, 0], [100, 0]]), b = draw([[100, 0], [200, 0], [200, 0]]);
  assert.deepEqual(joinSections([a, b, a.toReversed(), draw([[50, 50], [50, 50]]), []]), [draw([[0, 0], [100, 0], [200, 0]])]);
  assert.deepEqual(joinSections([]), []);
});

test('follow picks the matching track of two 15 m apart', () => {
  const piece = draw([[0, 7], [3000, 7]]);       // nearer to the other line's track
  const theirs = way(1, straight(0, 3000, 8), 'theirs'), mine = way(2, straight(3000, 0, -7));
  for (const ways of [[theirs, mine], [mine, theirs]]) {
    const r = follow(trackGraph(ways), piece, { want: ours });
    assert.deepEqual(r, { points: mine.points.toReversed(), gaps: [] });
  }
  assert.deepEqual(follow(trackGraph([theirs, mine]), piece).points, theirs.points);
});
test('follow crosses a 100 m gap and reports it', () => {
  const g = trackGraph([way(1, straight(0, 1000)), way(2, straight(2000, 1100))]);
  const r = follow(g, draw([[0, 5], [2000, 5]]));
  about(lengthOf(r.points), 2000, 1);
  assert.equal(r.gaps.length, 1); about(r.gaps[0].metres, 100, 0.5);
  assert.deepEqual([r.gaps[0].from, r.gaps[0].to], [at(1000), at(1100)]);
});
test('follow gives null when the track is broken for 1 km or missing', () => {
  const piece = draw([[0, 0], [3000, 0]]);
  assert.equal(follow(trackGraph([way(1, straight(0, 1000)), way(2, straight(2000, 3000))]), piece), null);
  assert.equal(follow(trackGraph([]), piece), null);
  assert.equal(follow(trackGraph([way(1, straight(0, 3000, 400))]), piece), null);      // outside the corridor
  assert.equal(follow(trackGraph([way(1, straight(0, 3000))]), draw([[0, 0], [0, 0]])), null);
});
test('follow does not join ways that only cross', () => {
  const g = trackGraph([way(1, [[0, 0], [1010, 0]]), way(2, [[505, -500], [505, 500]])]);
  assert.equal(follow(g, draw([[0, 0], [500, 0], [505, 250]]))?.points.some(p => has([p], at(505, 500))) ?? false, false);
});
test('follow never goes out on a branch and back', () => {
  // The main track is broken for 300 m. A double-track branch beside the break ends in two stubs 4 m apart.
  const main = [way(1, straight(0, 1000)), way(2, straight(1300, 2500))];
  const branch = [way(3, [[900, 0], [1000, 15], [1050, 20]]), way(4, [[1000, 0], [1050, 16]])];
  const r = follow(trackGraph([...main, ...branch]), draw([[0, 0], [2500, 0]]));
  for (let i = 1; i < r.points.length; i++) assert.ok(r.points[i][0] > r.points[i - 1][0], 'runs back at ' + i);
  // The piece ends on the branch's side of a sharp fork: the track would have to reverse, and the piece does not.
  const fork = trackGraph([way(1, straight(0, 1000)), way(2, [[1000, 0], [500, 60], [0, 120]])]);
  assert.equal(follow(fork, draw([[500, 0], [900, 0], [900, 40], [500, 60]])), null);
});
test('follow turns back where the piece does', () => {
  const g = trackGraph([way(1, straight(0, 2000)), way(2, [[1500, 0], [1000, 70], [500, 140], [0, 210]])]);
  const r = follow(g, draw([[0, 0], [2000, 0], [1500, 5], [0, 210]]));
  assert.ok(has(r.points, at(2000))); assert.deepEqual(r.points.at(-1), at(0, 210));
  about(lengthOf(r.points), 2000 + 500 + Math.hypot(1500, 210), 5);
});
for (const r of [60, 400, 5000]) test(`follow goes all the way round a loop of radius ${r} m`, () => {
  const ring = circle(r, 48), outer = circle(r + 4, 48), size = lengthOf(draw(ring));
  // Two tracks, each in two ways, and a siding whose stub is the point nearest the start.
  const ways = [way(1, ring.slice(0, 20)), way(2, ring.slice(19)), way(3, outer.slice(0, 30).reverse()), way(4, outer.slice(29)),
    way(5, [ring[2], [r - 1, 3]])];
  for (const turn of [0, 7]) for (const back of [false, true]) {
    const piece = draw(circle(r - 1, 48, turn)); if (back) piece.reverse();
    const got = follow(trackGraph(ways), piece);
    assert.ok(got); assert.deepEqual(got.points[0], got.points.at(-1)); assert.deepEqual(got.gaps, []);
    about(lengthOf(got.points), size, size * 0.03);
    assert.ok(metres(got.points[0], piece[0]) < r * 0.2);
    assert.ok(metres(got.points[6], piece[6]) < r * 0.3, 'goes round the other way');
    assert.equal(new Set(got.points.map(String)).size, got.points.length - 1);
  }
});
test('follow goes round a loop at the end of a line', () => {
  const ring = circle(2000, 60), tail = straight(6000, 2000, 0, 200);
  const r = follow(trackGraph([way(1, tail), way(2, ring)]), draw([...tail, ...ring.slice(1)]));
  about(lengthOf(r.points), 4000 + lengthOf(draw(ring)), 20);
});
test('follow does not depend on the order of the ways', () => {
  const ways = [way(1, straight(0, 1000, 4)), way(2, straight(0, 1000, -4)), way(3, [[1000, 4], [1050, 0]]), way(4, [[1000, -4], [1050, 0]]), way(5, straight(1050, 2000))];
  const first = follow(trackGraph(ways), draw([[0, 0], [2000, 0]]));
  for (const list of orders(ways)) assert.deepEqual(follow(trackGraph(list), draw([[0, 0], [2000, 0]])), first);
});

test('compare measures a line moved 20 m', () => {
  const c = compare(draw([[0, 20], [5000, 20]]), draw([[-100, 0], [5100, 0]]));
  about(c.median, 20, 1); about(c.worst, 20, 1); assert.equal(c.within30, 100); assert.equal(c.within10, 0); assert.equal(c.longestOver30, 0);
});
test('compare finds a 600 m bulge of 50 m', () => {
  const c = compare(draw([[0, 0], [2000, 0], [2010, 50], [2600, 50], [2610, 0], [10000, 0]]), draw([[0, 0], [10000, 0]]));
  about(c.longestOver30, 600, 50); about(c.worst, 50, 1); about(c.median, 0, 0.1);
  assert.ok(c.worstAt[0] > at(2000)[0] && c.worstAt[0] < at(2610)[0]);
  about(c.within30, 94, 1); about(c.within10, 93, 1);
});
test('compare copes with lines far apart', () => about(compare(draw([[0, 9000], [1000, 9000]]), draw(straight(0, 1000))).median, 9000, 20));
