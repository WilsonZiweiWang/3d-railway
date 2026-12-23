import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm';
import { metres, lengthOf, nearest, simplify, encode } from '../tools/routes/geo.mjs';
import { joinSections, trackGraph, follow, compare } from '../tools/routes/trace.mjs';
import os from 'node:os'; import path from 'node:path';
import { fetchTiles, readWays, ask } from '../tools/routes/overpass.mjs';
import { readOfficial, officialRows } from '../tools/japan/official.mjs';
import { boxesFor, downloadsFolder } from '../tools/japan/fetch.mjs';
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
test('follow prefers track to a gap', () => {
  const g = trackGraph([way(1, straight(0, 1000)), way(2, straight(1100, 2000)), way(3, [[950, 0], [1000, 30], [1100, 30], [1150, 0]])]);
  const r = follow(g, draw([[0, 0], [2000, 0]]));
  assert.deepEqual(r.gaps, []); assert.ok(has(r.points, at(1100, 30)));
});
test('follow gives null when the track is broken for 1 km or missing', () => {
  const piece = draw([[0, 0], [3000, 0]]);
  assert.equal(follow(trackGraph([way(1, straight(0, 1000)), way(2, straight(2000, 3000))]), piece), null);
  assert.equal(follow(trackGraph([]), piece), null);
  assert.equal(follow(trackGraph([way(1, straight(0, 3000, 400))]), piece), null);      // outside the corridor
  assert.equal(follow(trackGraph([way(1, straight(0, 3000))]), draw([[0, 0], [0, 0]])), null);
});
test('follow does not join ways that only cross', () => {
  const up = Array.from({ length: 31 }, (_, i) => [505, -495 + i * 50]), piece = draw([[0, 0], [505, 0], [505, 1005]]);
  assert.equal(follow(trackGraph([way(1, straight(0, 1000)), way(2, up)]), piece), null);
  const joined = follow(trackGraph([way(1, [...straight(0, 500), [505, 5], ...straight(550, 1000)]), way(2, up)]), piece);
  assert.deepEqual(joined.points.at(-1), at(505, 1005));
});
test('follow starts on its own track when another line is nearer', () => {
  const across = Array.from({ length: 41 }, (_, i) => [2, -500 + i * 25]);
  const g = trackGraph([way(1, across, 'theirs'), way(2, straight(100, 3000))]);
  const r = follow(g, draw([[0, 0], [3000, 0]]), { want: ours });
  assert.deepEqual(r.points[0], at(100)); assert.deepEqual(r.gaps, []);
});
test('follow stops short when the track ends up to 400 m early, not more', () => {
  const g = trackGraph([way(1, straight(0, 3000))]);
  assert.deepEqual(follow(g, draw([[0, 0], [3350, 0]])).points.at(-1), at(3000));
  assert.equal(follow(g, draw([[0, 0], [3450, 0]])), null);
});
test('follow never goes up a branch and back', () => {
  // The way on leaves from a sharp fork, so the route would have to go past it and back. The piece does not.
  const fork = [way(1, straight(0, 1000)), way(2, [[800, 0], [500, 40], [0, 100]])], round = draw([[0, 0], [780, 0], [800, 10], [780, 20], [0, 100]]);
  assert.equal(follow(trackGraph(fork), round), null);
  // Nor by jumping between the ends of two tracks side by side.
  const pair = [way(1, straight(0, 1000)), way(2, straight(0, 1000, 60))];
  assert.equal(follow(trackGraph(pair), draw([[0, 0], [980, 0], [1000, 30], [980, 60], [0, 60]])), null);
  // Nor by overshooting a corner and jumping back to a track that starts there, in either direction.
  for (const [x, y] of [[800, 50], [990, 3]]) {
    const corner = [way(1, straight(0, 1000)), way(2, Array.from({ length: 20 }, (_, i) => [x, y + i * 50]))], bend = draw([[0, 0], [x, 0], [x, 950 + y]]);
    assert.equal(follow(trackGraph(corner), bend), null);
    assert.equal(follow(trackGraph(corner), bend.toReversed()), null);
  }
});
for (const kink of [1, 5, 20]) test(`follow does not turn back at a sharp fork with a kink of ${kink} m`, () => {
  const piece = draw([[0, 0], [780, 0], [800, 10], [780, 20], [0, 100]]);
  for (const degrees of [30, 60, 90, 120, 145]) {
    const a = degrees * Math.PI / 180, bent = [800 + kink * Math.cos(a), kink * Math.sin(a)];
    const g = trackGraph([way(1, straight(0, 1000)), way(2, [[800, 0], bent, [500, 40], [0, 100]])]);
    assert.equal(follow(g, piece), null, degrees + ' degrees');
    assert.equal(follow(g, piece.toReversed()), null, degrees + ' degrees, reversed');
  }
});
for (const degrees of [34, 45]) test(`follow does not run past the end to come back over a crossover at ${degrees} degrees`, () => {
  for (const apart of [8, 20]) {
    // The piece moves over from one track to the other, but the only crossover is 50 m past its end and leads back.
    const ways = [way(1, straight(0, 1100)), way(2, straight(0, 1100, apart)), way(3, [[1050, 0], [1050 - apart / Math.tan(degrees * Math.PI / 180), apart]])];
    // The crossover's far end has to be a point of the second track.
    ways[1] = way(2, [...straight(0, 1000, apart), [1050 - apart / Math.tan(degrees * Math.PI / 180), apart], [1100, apart]]);
    const g = trackGraph(ways), piece = draw([[0, 0], [1000, apart]]);
    for (const q of [piece, piece.toReversed()]) {
      const r = follow(g, q);
      about(lengthOf(r.points), 1000, 1); assert.deepEqual(r.gaps, []);
      assert.equal(new Set(r.points.map(p => p[1])).size, 1, 'changes track');
    }
  }
});
test('follow takes a dearer way on when the cheapest one turns back', () => {
  // A sharp fork with a 5 m kink leads on at once; a curve past it reaches the same track without turning back.
  const on = [[800, 0], [800, 5], [500, 40], [400, 60], [0, 100]];
  const curve = [[1000, 0], [1080, 40], [1080, 120], [1000, 160], [600, 150], [400, 60]];
  const piece = draw([[0, 0], [900, 0], [940, 40], [900, 80], [400, 60], [0, 100]]);
  const r = follow(trackGraph([way(1, straight(0, 1000)), way(2, on), way(3, curve)]), piece);
  assert.ok(has(r.points, at(1080, 120))); assert.ok(!has(r.points, at(800, 5)));
});
test('follow may use a switch from its other side, even if the near side is cheaper', () => {
  // From the west the kink after the switch at 800 is a sharp fork. Coming back to the switch from the east, it is a good way on.
  const round = [[1000, 0], [1080, -40], [1080, -120], [1000, -160], [900, -60], [800, 0]], on = [[800, 0], [800, 5], [500, 40], [450, 46]];
  const g = trackGraph([way(1, straight(0, 1000)), way(2, round), way(3, on)]);
  const r = follow(g, draw([[0, 0], ...round, ...on.slice(1)]));
  assert.ok(r); assert.ok(has(r.points, at(1080, -120))); assert.deepEqual(r.points.at(-1), at(450, 46));
});
test('follow copes with many ways drawn twice', () => {
  const list = straight(0, 1000, 0, 2);
  const r = follow(trackGraph([1, 2, 3].map(id => way(id, list))), draw([[0, 0], [1000, 0]]));
  assert.equal(r.points.length, 501);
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
    way(5, [ring[2], [r - 1, 0.2]])];
  for (const turn of [0, 7]) for (const back of [false, true]) {
    const piece = draw(circle(r - 1, 48, turn)); if (back) piece.reverse();
    const got = follow(trackGraph(ways), piece);
    assert.ok(got); assert.deepEqual(got.points[0], got.points.at(-1)); assert.deepEqual(got.gaps, []);
    about(lengthOf(got.points), size, size * 0.03);
    assert.equal(metres(got.points[0], piece[0]), Math.min(...got.points.map(p => metres(p, piece[0]))));
    assert.ok(metres(got.points[6], piece[6]) < r * 0.3, 'goes round the other way');
    assert.equal(new Set(got.points.map(String)).size, got.points.length - 1);
  }
});
test('follow goes round a loop at the end of a line', () => {
  const ring = circle(2000, 60), tail = straight(6000, 2000, 0, 200);
  const r = follow(trackGraph([way(1, tail), way(2, ring)]), draw([...tail, ...ring.slice(1)]));
  about(lengthOf(r.points), 4000 + lengthOf(draw(ring)), 20);
});
test('follow goes round a loop that crosses over its own track', () => {
  // The line climbs round a loop of radius 500 m and passes over itself without a junction. A second track changes over near the crossing.
  const round = Array.from({ length: 41 }, (_, i) => { const a = -Math.PI / 2 + i / 40 * 2 * Math.PI; return [500 * Math.cos(a), 500 + 500 * Math.sin(a)]; });
  const piece = [...straight(-3000, -100), ...round.slice(1, -1), ...straight(100, 3000, 10)], short = [[-150, 0], [0, 6], [150, 10]];
  const g = trackGraph([way(1, piece), way(2, short)]), r = follow(g, draw(piece));
  about(lengthOf(r.points), lengthOf(draw(piece)), 20);
  assert.ok(r.points.some(p => metres(p, at(0, 1000)) < 60));
});
test('follow does not depend on the order of the ways', () => {
  // Two tracks that are exactly as good as each other, one on each side of the piece, and one of them twice.
  const side = x => [[0, 35], [x, 35.001], [x, 35.009], [0, 35.01]], piece = [[0, 34.99], [0, 35.02]];
  const ways = [{ id: 1, points: side(0.00005) }, { id: 1, points: side(-0.00005) }, { id: 1, points: side(-0.00005).reverse() },
    { id: 3, points: [[0, 34.99], [0, 35]] }, { id: 4, points: [[0, 35.02], [0, 35.01]] }];
  const first = follow(trackGraph(ways), piece);
  assert.equal(first.points.length, 6);
  for (const list of orders(ways)) assert.deepEqual(follow(trackGraph(list), piece), first);
});
test('follow does not depend on the direction of the ways', () => {
  // A ring with two sides that are exactly as good as each other: as one way, and as two ways with the same id.
  const left = [[0, 35], [-0.00005, 35.001], [-0.00005, 35.009], [0, 35.01]], right = left.map(([x, y]) => [0 - x, y]);
  const ends = [{ id: 8, points: [[0, 34.99], [0, 35]] }, { id: 9, points: [[0, 35.02], [0, 35.01]] }], piece = [[0, 34.99], [0, 35.02]];
  const ring = [...left, ...right.toReversed().slice(1)], turned = list => list.map(w => ({ ...w, points: w.points.toReversed() }));
  for (const list of [[{ id: 1, points: ring }], [{ id: 1, points: left }, { id: 1, points: right }], [{ id: 1, points: left }, { id: 2, points: right }]]) {
    const first = follow(trackGraph([...list, ...ends]), piece);
    assert.equal(first.points.length, 6);
    for (const other of [[...turned(list), ...ends], [...list, ...turned(ends)], turned([...list, ...ends]), [...turned([list[0]]), ...list.slice(1), ...ends], [...ends, ...turned(list).reverse()]])
      assert.deepEqual(follow(trackGraph(other), piece), first);
  }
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

// Downloads and the official list. Nothing here uses the internet or the downloads folder.
const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rail-test-'));
const good = (...ways) => JSON.stringify({ elements: ways.map(([id, pts]) => ({ type: 'way', id, tags: { railway: 'rail' }, geometry: pts.map(([lon, lat]) => ({ lat, lon })) })) });
const answer = (status, body) => ({ status, text: async () => body });
const BOX_A = [0, 0, 2, 2], BOX_B = [2, 0, 4, 2];

// A clock that never waits: sleep only moves the time on and writes down how long it was asked to sleep.
function fakeClock() {
  const c = { t: 0, waits: [], lastEnd: null, now: () => c.t, sleep: async seconds => { c.waits.push(seconds); c.t += seconds * 1000; } };
  return c;
}
const pretty = value => JSON.stringify(value, null, 2);
const quarterNames = ['tile-0_0_1_1.json', 'tile-0_1_1_2.json', 'tile-1_0_2_1.json', 'tile-1_1_2_2.json'];

test('fetchTiles retries after a 502 and writes one compact file per box', async () => {
  const folder = path.join(tempDir(), 'tiles'), calls = [], clock = fakeClock();
  const get = async (url, opts) => { calls.push(opts); return calls.length === 1 ? answer(502, 'bad gateway') : answer(200, pretty(JSON.parse(good([1, [[0, 0], [1, 1]]])))); };
  const out = await fetchTiles({ query: 'way({{box}});out geom;', boxes: [BOX_A], folder, get, clock });
  assert.equal(calls.length, 2);
  assert.deepEqual(clock.waits, [10]);
  assert.equal(out.files.length, 1);
  assert.equal(decodeURIComponent(calls[1].body), 'data=way(0,0,2,2);out geom;');       // south, west, north, east
  assert.equal(calls[1].headers['User-Agent'], 'rail-map-trial/0.1');
  assert.deepEqual(fs.readdirSync(folder), out.files);
  assert.equal(fs.readFileSync(path.join(folder, out.files[0]), 'utf8'), good([1, [[0, 0], [1, 1]]]));     // compact
});
test('ask and fetchTiles ask the server they are given, and the overpass-api.de server by default', async () => {
  const urls = [], get = async url => (urls.push(url), answer(200, good()));
  await ask('x', { get, clock: fakeClock() });
  await ask('x', { get, clock: fakeClock(), server: 'https://overpass.example.test/api/interpreter' });
  await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder: tempDir(), get, clock: fakeClock(), server: 'https://other.example.test/api/interpreter' });
  assert.deepEqual(urls, ['https://overpass-api.de/api/interpreter', 'https://overpass.example.test/api/interpreter', 'https://other.example.test/api/interpreter']);
});
test('fetchTiles saves and counts what `keep` makes of each answer', async () => {
  const folder = tempDir(), get = async () => answer(200, good([1, [[0, 0], [1, 1]]], [2, [[1, 1], [2, 2]]]));
  const keep = text => JSON.stringify({ elements: JSON.parse(text).elements.filter(e => e.id === 2) });
  const out = await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder, get, clock: fakeClock(), keep });
  assert.deepEqual(readWays(folder).map(w => w.id), [2]);
  assert.equal(out.MB, fs.statSync(path.join(folder, out.files[0])).size / 1e6);
});
test('fetchTiles treats a 200 answer that is not JSON or has a timeout remark as a failure', async () => {
  const answers = ['<html>busy</html>', JSON.stringify({ elements: [], remark: 'runtime error: Query timed out in "query" at line 1' }), good([1, [[0, 0], [1, 1]]])];
  let n = 0;
  const clock = fakeClock();
  const out = await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder: tempDir(), get: async () => answer(200, answers[n++]), clock });
  assert.equal(n, 3); assert.equal(out.files.length, 1); assert.deepEqual(clock.waits, [10, 20]);
});
test('fetchTiles waits 10, 20, 40 and 80 s between the tries', async () => {
  const clock = fakeClock(); let n = 0;
  await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder: tempDir(), get: async () => answer(++n < 5 ? 429 : 200, good()), clock });
  assert.deepEqual(clock.waits, [10, 20, 40, 80]);
});
test('fetchTiles retries a network error, but fails at once on another 4xx answer', async () => {
  let n = 0;
  const out = await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder: tempDir(), clock: fakeClock(), get: async () => { if (n++ === 0) throw new TypeError('fetch failed'); return answer(200, good()); } });
  assert.equal(n, 2); assert.equal(out.files.length, 1);
  n = 0;
  const folder = tempDir(), clock = fakeClock();
  await assert.rejects(fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder, clock, get: async () => (n++, answer(400, 'bad query')) }), /status 400/);
  assert.equal(n, 1); assert.deepEqual(clock.waits, []); assert.deepEqual(fs.readdirSync(folder), []);
});
test('fetchTiles splits a box that keeps failing into four, after waiting 80 s', async () => {
  const boxes = [], folder = tempDir(), clock = fakeClock();
  const get = async (url, opts) => {
    const [s, w, n, e] = decodeURIComponent(opts.body).slice(5).split(',').map(Number);
    boxes.push([w, s, e, n]);
    return n - s > 1 ? answer(504, '') : answer(200, good());
  };
  const out = await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder, get, clock });
  assert.deepEqual(out.files, quarterNames);
  assert.equal(boxes.length, 5 + 4);
  assert.deepEqual(clock.waits, [10, 20, 40, 80, 80, 10, 10, 10]);        // the 80 before the first quarter, the usual pause after
});
test('fetchTiles splits only once: a quarter that fails 5 times stops the run', async () => {
  const folder = tempDir(), clock = fakeClock(); let n = 0;
  const log = [];
  await assert.rejects(fetchTiles({ query: '{{box}}', boxes: [BOX_A, BOX_B], folder, clock, log: m => log.push(m), get: async () => (n++, answer(503, '')) }), /quarter .* of box 0,0,2,2 keeps failing.*503/);
  assert.equal(n, 10);                                                    // 5 for the box, 5 for the first quarter
  assert.ok(clock.waits.includes(80));
  assert.deepEqual(fs.readdirSync(folder), []);
});
test('fetchTiles carries on with the missing quarters of a split box on a rerun', async () => {
  const folder = tempDir(), asked = [];
  for (const f of quarterNames.slice(0, 2)) fs.writeFileSync(path.join(folder, f), good());
  const get = async (url, opts) => { asked.push(decodeURIComponent(opts.body).slice(5)); return answer(200, good()); };
  const out = await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder, get, clock: fakeClock() });
  assert.deepEqual(asked, ['0,1,1,2', '1,1,2,2']);                        // south,west,north,east of the two missing quarters, not of the whole box
  assert.deepEqual(out.files, quarterNames);
});
test('fetchTiles skips a finished file and removes a half-written one', async () => {
  const folder = tempDir(); let n = 0;
  const get = async () => (n++, answer(200, good([1, [[0, 0], [1, 1]]])));
  await fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder, get, clock: fakeClock() });
  fs.writeFileSync(path.join(folder, 'tile-2_0_4_2.json.tmp'), '{"elem');
  const out = await fetchTiles({ query: '{{box}}', boxes: [BOX_A, BOX_B], folder, get, clock: fakeClock() });
  assert.equal(n, 2);                                          // BOX_A was not asked again
  assert.deepEqual(fs.readdirSync(folder), out.files);          // and the .tmp file is gone
});
test('fetchTiles does not keep an answer that would pass the size limit, and says what is there and what is missing', async () => {
  const folder = tempDir(); let n = 0;
  const big = good([1, Array.from({ length: 20000 }, (_, i) => [i / 1e5, 0])]), limitMB = big.length * 1.5 / 1e6;      // room for one file, not two
  const get = async () => (n++, answer(200, big));
  await assert.rejects(fetchTiles({ query: '{{box}}', boxes: [BOX_A, BOX_B, [4, 0, 6, 2]], folder, limitMB, get, clock: fakeClock() }),
    err => /stopped: .*\b0\.\d+ MB are kept.*limit of 0\.\d+ MB.*missing:.*2,0,4,2.*4,0,6,2/s.test(err.message) && !/missing:[^]*0,0,2,2/.test(err.message));
  assert.equal(n, 2);                                          // the second answer came, but it was not kept
  assert.deepEqual(fs.readdirSync(folder), ['tile-0_0_2_2.json']);
});
test('the size limit counts the other files that are kept, such as the station names', async () => {
  const folder = tempDir(), other = path.join(tempDir(), 'names.json');
  fs.writeFileSync(other, good([1, Array.from({ length: 20000 }, (_, i) => [i / 1e5, 0])]));
  const limitMB = fs.statSync(other).size * 1.5 / 1e6;
  await assert.rejects(fetchTiles({ query: '{{box}}', boxes: [BOX_A], folder, limitMB, others: [other], clock: fakeClock(),
    get: async () => answer(200, fs.readFileSync(other, 'utf8')) }), /stopped/);
  assert.deepEqual(fs.readdirSync(folder), []);
});
test('fetchTiles rewrites a file that is not compact, with the same content', async () => {
  const folder = tempDir(), data = JSON.parse(good([5, [[0, 0.1], [1.25, 1]]]));
  fs.writeFileSync(path.join(folder, 'tile-0_0_2_2.json'), pretty(data));
  fs.writeFileSync(path.join(folder, 'tile-2_0_4_2.json'), JSON.stringify(data));
  const before = fs.statSync(path.join(folder, 'tile-2_0_4_2.json')).mtimeMs;
  await fetchTiles({ query: '{{box}}', boxes: [BOX_A, BOX_B], folder, get: async () => assert.fail('no request'), clock: fakeClock() });
  for (const f of fs.readdirSync(folder)) { const text = fs.readFileSync(path.join(folder, f), 'utf8'); assert.equal(text, JSON.stringify(data)); }
  assert.equal(fs.statSync(path.join(folder, 'tile-2_0_4_2.json')).mtimeMs, before);        // a compact file is left alone
  assert.deepEqual(fs.readdirSync(folder).filter(f => f.endsWith('.tmp')), []);
});
test('one clock makes every request, from any caller, start 10 s after the last one ended', async () => {
  const clock = fakeClock(), starts = [], ends = [];
  const get = async () => { starts.push(clock.t); clock.t += 3000; ends.push(clock.t); return answer(200, good()); };
  await ask('names', { get, clock });
  await fetchTiles({ query: '{{box}}', boxes: [BOX_A, BOX_B], folder: tempDir(), get, clock });
  assert.equal(starts.length, 3);
  for (let i = 1; i < 3; i++) assert.ok(starts[i] - ends[i - 1] >= 10000, `${starts[i] - ends[i - 1]}`);
});
test('fetch.mjs takes the downloads folder from the command line', () => {
  assert.equal(downloadsFolder([]), downloadsFolder([]));
  assert.ok(downloadsFolder([]).endsWith(path.join('downloads', 'japan')));
  assert.equal(downloadsFolder(['somewhere']), path.resolve('somewhere'));
});
test('readWays returns a way that is in two tiles once, with the longer copy', () => {
  const folder = tempDir();
  fs.writeFileSync(path.join(folder, 'tile-0_0_2_2.json'), good([7, [[0, 0], [1, 1]]], [3, [[5, 5], [6, 6]]]));
  fs.writeFileSync(path.join(folder, 'tile-2_0_4_2.json'), good([7, [[0, 0], [1, 1], [2, 2]]]) );
  fs.writeFileSync(path.join(folder, 'tile-x.json.tmp'), 'not json');
  const ways = readWays(folder);
  assert.deepEqual(ways.map(w => w.id), [3, 7]);
  assert.equal(ways[1].points.length, 3); assert.deepEqual(ways[1].points[2], [2, 2]); assert.equal(ways[1].tags.railway, 'rail');
});

const feature = (properties, coordinates) => ({ type: 'Feature', properties, geometry: { type: 'LineString', coordinates } });
const collection = features => '\uFEFF' + JSON.stringify({ type: 'FeatureCollection', features });
function officialFolder() {
  const folder = tempDir(), dir = path.join(folder, 'N02-25_GML', 'UTF-8');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'N02-25_RailroadSection.geojson'), collection([
    feature({ N02_001: '11', N02_002: '2', N02_003: '山手線', N02_004: '東日本旅客鉄道' }, [[139.7, 35.6], [139.8, 35.7]])]));
  fs.writeFileSync(path.join(dir, 'N02-25_Station.geojson'), collection([
    feature({ N02_001: '11', N02_002: '2', N02_003: '山手線', N02_004: '東日本旅客鉄道', N02_005: '東京', N02_005c: '001', N02_005g: '001' }, [[139.0, 35.0], [139.2, 35.2]]),
    feature({ N02_001: '11', N02_002: '2', N02_003: 'B線', N02_004: 'A社', N02_005: '駅', N02_005c: '002', N02_005g: '001' }, [[140, 36], [140, 36], [140.2, 36]])]));
  return folder;
}
test('readOfficial reads sections and stations from files that start with a byte order mark', () => {
  const { sections, stations } = readOfficial(officialFolder());
  assert.deepEqual(sections, [{ operator: '東日本旅客鉄道', line: '山手線', kind: '11', owner: '2', points: [[139.7, 35.6], [139.8, 35.7]] }]);
  assert.equal(stations.length, 2);
  assert.deepEqual({ ...stations[0], at: stations[0].at.map(x => +x.toFixed(4)) }, { operator: '東日本旅客鉄道', line: '山手線', name: '東京', code: '001', group: '001', at: [139.1, 35.1] });
  assert.ok(Math.abs(stations[1].at[0] - 140.1) < 1e-9 && stations[1].at[1] === 36);        // halfway along the line, repeated points included
});
test('officialRows are sorted by code point, one per record, tab separated', () => {
  const rows = officialRows([
    { operator: 'b', line: 'l', group: '2', name: 'x' }, { operator: 'a', line: 'l', group: '1', name: '\u{1F682}' },
    { operator: 'a', line: 'l', group: '1', name: '\uFF21' }, { operator: 'b', line: 'l', group: '2', name: 'x' }]);
  assert.deepEqual(rows, ['a\tl\t1\t\uFF21', 'a\tl\t1\t\u{1F682}', 'b\tl\t2\tx', 'b\tl\t2\tx']);      // U+FF21 comes before U+1F682, though not in UTF-16 order
});
test('official.tsv is sorted, has LF endings and one row for each of the 10,234 station records', () => {
  const bytes = fs.readFileSync(new URL('../tools/japan/official.tsv', import.meta.url));
  assert.notEqual(bytes[0], 0xEF);                                          // no byte order mark
  const text = bytes.toString('utf8');
  assert.ok(!text.includes('\r') && text.endsWith('\n'));
  const rows = text.slice(0, -1).split('\n');
  assert.equal(rows.length, 10234);
  assert.ok(rows.every(r => r.split('\t').length === 4));
  assert.deepEqual(rows, officialRows(rows.map(r => { const [operator, line, group, name] = r.split('\t'); return { operator, line, group, name }; })));
});
test('boxesFor gives one 2-degree box for each grid cell that has a section in it', () => {
  const boxes = boxesFor([{ points: [[139.7, 35.6], [140.5, 35.7]] }, { points: [[141.0, 35.9], [141.5, 36.1]] }, { points: [[127.7, 26.2]] }]);
  assert.deepEqual(boxes, [[126, 26, 128, 28], [138, 34, 140, 36], [140, 34, 142, 36], [140, 36, 142, 38]]);
});
