import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm';
import { metres, lengthOf, nearest, simplify, encode } from '../tools/routes/geo.mjs';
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
