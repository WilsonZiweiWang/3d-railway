import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { landProblems, offLand, outlinesFor } from '../tools/japan/outlines.mjs';
import { areas as names, leftOut } from '../tools/japan/tables/outlines.mjs';
import { offLand as known } from '../tools/japan/tables/known.mjs';

// A small made-up country at 35 north. 0.1 degrees are 11.1 km north and 9.1 km east.
const NAMES = { A: { en: 'Aa', zh: 'a' }, B: { en: 'Bb', zh: 'b' }, C: { en: 'Cc', zh: 'c' } };
const box = (w, s, e, n) => [[w, s], [e, s], [e, n], [w, n], [w, s]];
const feature = (name, ...rings) => ({ type: 'Feature', properties: { N03_001: name }, geometry: rings.length === 1 ? { type: 'Polygon', coordinates: rings } : { type: 'MultiPolygon', coordinates: rings.map(r => [r]) } });
const draw = (features, stations = [], more) => outlinesFor({ features }, stations.map(at => ({ at })), { areas: NAMES, leftOut: [], tolerance: { coast: 100, inland: 100 }, ...more });
const edges = lines => lines.flatMap(l => l.slice(1).map((p, i) => [l[i].join(), p.join()].sort().join(' ')));
const A = box(139, 35, 139.1, 35.1), B = box(139.1, 35, 139.2, 35.1);

test('two squares that share a side give it once, with identical points', () => {
  // The side has a bay in it and small steps of 10 m, and the two squares go round in opposite directions.
  const side = [[139.1, 35], [139.1001, 35.02], [139.12, 35.05], [139.1001, 35.08], [139.1, 35.1]];
  const { areas, borders } = draw([feature('A', [[139, 35], ...side, [139, 35.1], [139, 35]]), feature('B', [[139.2, 35], ...side, [139.2, 35.1], [139.2, 35]])]);
  const [a, b] = areas.map(x => x.rings[0]), both = a.slice(1).filter(p => b.some(q => q.join() === p.join()));
  assert.deepEqual(both.map(p => p.join()).sort(), ['139.1,35', '139.1001,35.02', '139.12,35.05', '139.1001,35.08', '139.1,35.1'].sort());
  const all = edges(borders);
  assert.equal(new Set(all).size, all.length, 'no edge twice');
  assert.deepEqual(new Set(all), new Set(edges([a, b])));
  assert.equal(borders.length, 1, 'all edges in one long line');
});
test('a shared border is simplified once, and a ring is closed and in steps of 0.0001 degree', () => {
  const side = Array.from({ length: 101 }, (_, i) => [139.1 + (i % 2) * 0.0004, 35 + i / 1000]);
  const { areas } = draw([feature('A', [[139, 35], ...side, [139, 35.1], [139, 35]]), feature('B', [...side.toReversed(), [139.2, 35], [139.2, 35.1], [139.1, 35.1]])]);
  for (const { rings: [ring] } of areas) {
    assert.deepEqual(ring[0], ring.at(-1)); assert.equal(ring.length, 5);
    assert.ok(ring.flat().every(x => x === Math.round(x * 10000) / 10000));
  }
});
test('a coast keeps more detail than a border between two areas', () => {
  const bay = (x, y) => [[x, y], [x + 0.003, y + 0.05], [x, y + 0.1]];        // 270 m deep
  const { areas } = draw([feature('A', [...bay(139, 35), ...bay(139.1, 35).reverse(), [139, 35]]), feature('B', [...bay(139.1, 35), [139.2, 35.1], [139.2, 35], [139.1, 35]])], [], { tolerance: { coast: 100, inland: 500 } });
  assert.deepEqual(areas.map(a => a.rings[0].length), [6, 5]);
});
test('a small island goes, unless it has a station; the box holds only rings with stations', () => {
  const island = box(139.3, 35, 139.31, 35.01), large = box(139.4, 35, 139.5, 35.1);
  const bare = draw([feature('A', island, A, large)], [[139.05, 35.05]]);
  assert.equal(bare.areas[0].rings.length, 2); assert.deepEqual(bare.areas[0].box, [139, 35, 139.1, 35.1]);
  assert.ok(!edges(bare.borders).some(e => e.includes('139.3')));
  const served = draw([feature('A', island, A, large)], [[139.05, 35.05], [139.305, 35.005]]);
  assert.equal(served.areas[0].rings.length, 3); assert.deepEqual(served.areas[0].box, [139, 35, 139.31, 35.1]);
  assert.equal(Math.min(...served.areas[0].rings[0].map(p => p[0])) < 139.3 || Math.min(...served.areas[0].rings[0].map(p => p[0])) === 139.4, true, 'the largest ring comes first');
});
test('a small part of an area that borders on others stays, or the land would have a hole; a small island that two areas share goes', () => {
  const part = box(139.1, 35, 139.11, 35.01), rest = [[139.11, 35], [139.2, 35], [139.2, 35.1], [139.1, 35.1], [139.1, 35.01], [139.11, 35.01], [139.11, 35]];
  const { areas } = draw([feature('A', A), feature('B', rest, box(139.5, 35, 139.51, 35.01)), feature('C', part, box(139.51, 35, 139.52, 35.01))]);
  assert.deepEqual(areas.map(a => a.rings.length), [1, 1, 1]);
});
test('a ring in the left-out list goes, however large it is and even with a station', () => {
  const far = box(140, 35, 140.2, 35.2);
  const { areas, borders } = draw([feature('A', A, far)], [[139.05, 35.05]], { leftOut: [{ name: 'Far', box: [139.9, 34.9, 140.3, 35.3], why: 'Test.' }] });
  assert.equal(areas[0].rings.length, 1); assert.ok(borders.flat().every(p => p[0] < 139.9));
  assert.equal(draw([feature('A', A, far)], [], { leftOut: [{ name: 'Part', box: [139.9, 34.9, 140.1, 35.3], why: 'Test.' }] }).areas[0].rings.length, 2, 'only whole rings');
});
test('names come from the table; an unknown area and a hole stop the run', () => {
  const { areas: [a] } = draw([feature('A', A)], [], { areas: { A: { en: 'Aa', zh: 'a', labelAt: [139.02, 35.02] } } });
  assert.deepEqual(a.name, { en: 'Aa', ja: 'A', zh: 'a' }); assert.deepEqual(a.labelAt, [139.02, 35.02]);
  assert.throws(() => draw([feature('X', A)]), /X/);
  assert.throws(() => draw([{ ...feature('A', A), geometry: { type: 'Polygon', coordinates: [A, box(139.02, 35.02, 139.03, 35.03)] } }]), /hole/);
});
test('the order of the areas and the direction of the rings decide nothing about the shapes', () => {
  const list = [feature('A', A), feature('B', B)], other = [feature('B', B.toReversed()), feature('A', A)];
  assert.deepEqual(new Set(edges(draw(list).borders)), new Set(edges(draw(other).borders)));
  assert.deepEqual(draw(list), draw(list));
});

// 0.001 degrees of latitude are 111 m.
const stations = [{ key: 's1', ja: 'In', at: [139.05, 35.05] }, { key: 's2', ja: 'Near', at: [139.05, 34.998] }, { key: 's3', ja: 'Far', at: [139.05, 34.99] }];
test('stations off the land: over 300 m from every ring, and not inside one', () => {
  assert.deepEqual(offLand([A, B], stations).map(s => [s.ja, Math.round(s.away / 10) * 10]), [['Far', 1110]]);
});
test('a station off the land needs an entry, and an entry needs its station', () => {
  assert.deepEqual(landProblems([A, B], stations, [{ station: 's3', ja: 'Far', why: 'Test.' }]), []);
  assert.match(landProblems([A, B], stations, []).join(), /Far is 1112 m from land/);
  const wrong = landProblems([A, B], stations, [{ station: 's3', ja: 'Far', why: 'Test.' }, { station: 's1', ja: 'In', why: 'Test.' }]);
  assert.equal(wrong.length, 1); assert.match(wrong[0], /In .*not needed/);
  assert.match(landProblems([A, B], stations, [{ station: 's3', ja: 'Other', why: 'Test.' }]).join(), /s3 is Far, not Other/);
});

test('every prefecture has names that can be used as keys, and every entry says why', () => {
  const list = Object.entries(names);
  assert.equal(list.length, 47);
  for (const [ja, n] of list) { assert.match(ja, /[都道府県]$/); assert.match(n.zh, /[都道府县]$/); assert.match(n.en, /^[A-Z][a-z]+$/); }
  assert.equal(new Set(list.map(([, n]) => n.en)).size, 47); assert.equal(new Set(list.map(([, n]) => n.zh)).size, 47);
  for (const x of [...leftOut, ...known]) assert.ok(x.why.length > 10);
});

const source = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'downloads', 'japan', 'prefectures.json');
test('the real outlines: 47 areas, and none of the disputed islands', { skip: !fs.existsSync(source) && 'the downloads are not here' }, () => {
  const { areas, borders } = outlinesFor(JSON.parse(fs.readFileSync(source, 'utf8')), []);
  assert.equal(areas.length, 47);
  for (const { name, labelAt, rings } of areas) if (labelAt) assert.equal(offLand([rings[0]], [{ at: labelAt }]).length, 0, name.en);
  const points = [...areas.flatMap(a => a.rings.flat()), ...borders.flat()];
  assert.ok(points.every(([x, y]) => x <= 145.9 && !(x > 145.5 && y > 43.5)), 'the Northern Territories');
  assert.ok(points.every(([x, y]) => !(x > 131.5 && x < 132.2 && y > 37) && !(x > 123.3 && x < 124.7 && y > 25.5 && y < 26.1)), 'Takeshima and the Senkaku Islands');
  const all = edges(borders);
  assert.equal(new Set(all).size, all.length); assert.deepEqual(new Set(all), new Set(edges(areas.flatMap(a => a.rings))));
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const { name, rings } of areas) for (let r = 0; r < rings.length; r++) {
    const ring = rings[r], n = ring.length - 1;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const a = cross(ring[i], ring[i + 1], ring[j]), b = cross(ring[i], ring[i + 1], ring[j + 1]);
      const c = cross(ring[j], ring[j + 1], ring[i]), d = cross(ring[j], ring[j + 1], ring[i + 1]);
      assert.ok(!(a * b < 0 && c * d < 0), `${name.en} ring ${r + 1} crosses between segments ${i + 1} and ${j + 1}`);
    }
  }
});
