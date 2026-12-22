import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { boxesFor, fetchAll, TRACKS } from '../tools/china/fetch.mjs';
import { readChinaMap } from '../tools/china/routes.mjs';
import { build, routesSource, reportText, withOverrides } from '../tools/china/build.mjs';

// Made-up tracks on a flat sheet near 30 degrees north: at(x, y) is x metres east and y metres north of one spot.
const at = (x, y = 0) => [110 + x / (111195 * Math.cos(30 * Math.PI / 180)), 30 + y / 111195];
const track = (...spots) => spots.flatMap(([x, y], i) => {
  if (!i) return [at(x, y)];
  const [a, b] = spots[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 50));
  return Array.from({ length: n }, (_, k) => at(a + (x - a) * (k + 1) / n, b + (y - b) * (k + 1) / n));
});
const record = () => ({
  id: 'china', title: 'T', view: readChinaMap().view,
  places: { a: [...at(0), 'A', 0], b: [...at(10000), 'B', 0], c: [...at(0, 20000), 'C', 0], d: [...at(10000, 20000), 'D', 0] },
  lines: [
    { type: 'hsr', name: 'Found Line', note: 'n', points: ['a', 'b'] },
    { type: 'hsr', name: 'Missing Line', note: 'n', points: ['c', 'd'] },
  ],
});
const scratch = () => { const base = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'downloads'); fs.mkdirSync(base, { recursive: true }); return fs.mkdtempSync(path.join(base, 'china-test-')); };
const tile = ways => JSON.stringify({ elements: ways.map(([id, pts]) => ({ type: 'way', id, tags: { railway: 'rail' }, geometry: pts.map(([lon, lat]) => ({ lon, lat })) })) });
const folderWith = () => {
  const dir = scratch();
  fs.writeFileSync(path.join(dir, 'tile-110_30_112_32.json'), tile([[1, track([0, 5], [5000, 5], [10000, 5])]]));
  return dir;
};

test('boxesFor gives sorted, unique two-degree cells, including negative coordinates', () => {
  const r = { places: { a: [-0.5, -0.5, 'A'], b: { at: [3.9, 5.1], name: 'B' }, c: [3.1, 5.9, 'C'], d: [0.5, 0.5, 'D'] }, lines: [{ name: 'L', points: ['a', 'b', 'c', 'd', [-3, 1]] }] };
  assert.deepEqual(boxesFor(r), [[-4, 0, -2, 2], [-2, -2, 0, 0], [-2, 0, 0, 2], [0, 0, 2, 2], [0, 2, 2, 4], [2, 2, 4, 4], [2, 4, 4, 6]]);
  const fine = boxesFor(r, 1).map(String);
  for (const box of [[-1, -1, 0, 0], [3, 5, 4, 6], [0, 0, 1, 1], [-3, 1, -2, 2]]) assert.ok(fine.includes(String(box)), String(box));
  assert.ok(fine.length > 4);
});

test('boxesFor covers every cell a long segment crosses, in both directions and across zero', () => {
  const one = (a, b) => boxesFor({ places: { a: [...a, 'A'], b: [...b, 'B'] }, lines: [{ name: 'L', points: ['a', 'b'] }] });
  // West to east along one row: the cells between the end cells are included.
  assert.deepEqual(one([0.5, 0.5], [6.5, 0.5]), [[0, 0, 2, 2], [2, 0, 4, 2], [4, 0, 6, 2], [6, 0, 8, 2]]);
  // Across zero, diagonally, drawn from either end, gives the same cells.
  const diagonal = one([-1, -1], [3, 3]);
  assert.deepEqual(diagonal, [[-2, -2, 0, 0], [0, 0, 2, 2], [2, 2, 4, 4]]);
  assert.deepEqual(one([3, 3], [-1, -1]), diagonal);
  // A shallow segment that climbs one row midway takes a cell above its start.
  assert.deepEqual(one([-3.5, 0.5], [3.5, 3]), [[-4, 0, -2, 2], [-2, 0, 0, 2], [0, 0, 2, 2], [0, 2, 2, 4], [2, 2, 4, 4]]);
  // A segment with endpoints on grid boundaries covers each crossed cell.
  assert.deepEqual(one([2, 1], [6, 1]), [[2, 0, 4, 2], [4, 0, 6, 2], [6, 0, 8, 2]]);
});

test('the track query takes the rail kinds and leaves out service ways', () => {
  assert.match(TRACKS, /railway.*rail\|subway\|light_rail\|tram\|monorail\|narrow_gauge\|funicular\|construction/);
  assert.match(TRACKS, /\[!"service"\]/);
  assert.match(TRACKS, /\{\{box\}\}/);
});

test('routesSource registers deterministic overrides', () => {
  const text = routesSource({ 'A Line': { path: '1,2,3,4', stops: ['a', 'b'] } });
  let seen;
  vm.runInNewContext(text, { RailMaps: { addRoutes: (id, o) => { seen = [id, o]; } } });
  assert.equal(JSON.stringify(seen), JSON.stringify(['china', { 'A Line': { path: '1,2,3,4', stops: ['a', 'b'] } }]));
  assert.equal(routesSource({ 'A Line': { path: '1,2,3,4', stops: ['a', 'b'] } }), text);
});

test('build keeps the fallback line out of the overrides and reports each line', () => {
  const dir = folderWith(), map = record(), before = JSON.stringify(map);
  try {
    const result = build(dir, map);
    assert.equal(JSON.stringify(map), before);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(Object.keys(result.overrides), ['Found Line']);
    assert.match(result.report, /osm\s+Found Line/);
    assert.match(result.report, /fallback\s+Missing Line.*no OSM track/);
    const merged = withOverrides(map, result.overrides);
    assert.equal(merged.lines[0].points, undefined);
    assert.equal(typeof merged.lines[0].path, 'string');
    assert.deepEqual(merged.lines[1].points, ['c', 'd']);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('build is byte-stable across repeated runs', () => {
  const dir = folderWith();
  try { assert.equal(build(dir, record()).source, build(dir, record()).source); } finally { fs.rmSync(dir, { recursive: true }); }
});

test('build with no tracks falls back for every line', () => {
  const dir = scratch();
  try {
    const result = build(dir, record());
    assert.deepEqual(result.overrides, {});
    assert.equal((result.report.match(/^fallback/gm) || []).length, 2);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('build reports a map that fails the checks, instead of passing it', () => {
  const dir = folderWith(), map = record();
  map.lines[0].points = ['a', 'nowhere'];
  try { assert.throws(() => build(dir, map), /nowhere/); } finally { fs.rmSync(dir, { recursive: true }); }
});

test('reportText counts lines by source', () => {
  const text = reportText([{ name: 'X', source: 'osm', reason: 'OSM track', km: 1 }, { name: 'Y', source: 'fallback', reason: 'fallback: nope' }]);
  assert.match(text, /1 OSM, 1 fallback/);
});

// A server that is busy for every box wider than `limit` degrees; no network is used.
const busyAbove = limit => {
  const asked = [];
  const get = async (url, { body }) => {
    const [s, w, n, e] = /\((-?[\d.]+,-?[\d.]+,-?[\d.]+,-?[\d.]+)\)/.exec(decodeURIComponent(body))[1].split(',').map(Number);
    asked.push([w, s, e, n]);
    if (e - w > limit) return { status: 502, text: async () => '' };
    return { status: 200, text: async () => JSON.stringify({ elements: [] }) };
  };
  return { get, asked };
};
const fakeClock = () => { let t = 0; return { lastEnd: null, now: () => t++, sleep: async () => {} }; };

test('fetchAll removes stale tile temp files without deleting unrelated temp files', async () => {
  const folder = scratch(), { get } = busyAbove(2);
  const unrelated = path.join(folder, 'notes.tmp');
  const staleTile = path.join(folder, 'tile-0_0_2_2.json.tmp');
  fs.writeFileSync(unrelated, 'keep');
  fs.writeFileSync(staleTile, 'partial tile');
  try {
    await fetchAll({ boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), pause: 0, limitMB: 1 });
    assert.equal(fs.readFileSync(unrelated, 'utf8'), 'keep');
    assert.equal(fs.existsSync(staleTile), false);
  } finally { fs.rmSync(folder, { recursive: true }); }
});

test('fetchAll splits a box whose quarters keep failing, down to boxes the server answers', async () => {
  const folder = scratch(), { get, asked } = busyAbove(0.5);
  try {
    const result = await fetchAll({ boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), pause: 0, limitMB: 1 });
    assert.equal(result.files.length, 16);
    assert.ok(result.files.includes('tile-0_0_0.5_0.5.json') && result.files.includes('tile-1.5_1.5_2_2.json'));
    assert.ok(asked.length > 16);
  } finally { fs.rmSync(folder, { recursive: true }); }
});

test('fetchAll stops at the floor and never asks for a narrower box', async () => {
  const folder = scratch(), { get, asked } = busyAbove(0);
  try {
    await assert.rejects(fetchAll({ boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), pause: 0, limitMB: 1, minSize: 0.5 }), /keeps failing.*down to 0.5/);
    assert.ok(asked.length > 1);
    assert.ok(asked.every(([w, , e]) => e - w >= 0.5), JSON.stringify(asked));
  } finally { fs.rmSync(folder, { recursive: true }); }
});

test('fetchAll checks both dimensions before requesting an initial box or splitting a failed one', async () => {
  const folder = scratch(), { get, asked } = busyAbove(0);
  const options = { folder, get, clock: fakeClock(), pause: 0, minSize: 0.5 };
  try {
    await assert.rejects(fetchAll({ ...options, boxes: [[0, 0, 0.25, 1]] }), /minSize/);
    assert.deepEqual(asked, []);
    await assert.rejects(fetchAll({ ...options, boxes: [[0, 0, 2, 0.75]] }), /keeps failing/);
    assert.ok(asked.length > 0);
    assert.ok(asked.every(([w, s, e, n]) => e - w >= 0.5 && n - s >= 0.5), JSON.stringify(asked));
  } finally { fs.rmSync(folder, { recursive: true }); }
});

function cacheGrandchildren(folder) {
  for (let x = 0; x < 2; x += 0.5) for (let y = 0; y < 2; y += 0.5) {
    fs.writeFileSync(path.join(folder, `tile-${x}_${y}_${x + 0.5}_${y + 0.5}.json`), tile([]));
  }
}

test('a restarted fetchAll asks nothing for a box that grandchildren already fill, and only the rest of a partly filled one', async () => {
  const folder = scratch(), { get, asked } = busyAbove(0.5);
  try {
    cacheGrandchildren(folder);
    const result = await fetchAll({ boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), pause: 0, limitMB: 1 });
    assert.deepEqual(asked, []);
    assert.equal(result.files.length, 16);
    fs.rmSync(path.join(folder, 'tile-1.5_1.5_2_2.json'));
    const again = await fetchAll({ boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), pause: 0, limitMB: 1 });
    assert.equal(again.files.length, 16);
    assert.deepEqual(asked, [[1.5, 1.5, 2, 2]]);
  } finally { fs.rmSync(folder, { recursive: true }); }
});

test('raising minSize preserves finer cached descendants and requests only a missing quarter', async () => {
  const folder = scratch(), { get, asked } = busyAbove(2);
  const options = { boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), pause: 0, minSize: 1 };
  try {
    cacheGrandchildren(folder);
    assert.equal((await fetchAll(options)).files.length, 16);
    assert.deepEqual(asked, []);
    for (const x of [1, 1.5]) for (const y of [1, 1.5]) {
      fs.rmSync(path.join(folder, `tile-${x}_${y}_${x + 0.5}_${y + 0.5}.json`));
    }
    const result = await fetchAll(options);
    assert.deepEqual(asked, [[1, 1, 2, 2]]);
    assert.equal(result.files.length, 13);
    assert.deepEqual(result.files, fs.readdirSync(folder).sort());
    fs.rmSync(path.join(folder, 'tile-0_0_0.5_0.5.json'));
    await assert.rejects(fetchAll(options), /minSize/);
    assert.deepEqual(asked, [[1, 1, 2, 2]]);
  } finally { fs.rmSync(folder, { recursive: true }); }
});

test('fetchAll checks the cached size at startup and counts other files before saving', async () => {
  const folder = scratch(), { get, asked } = busyAbove(2);
  const cached = 'tile-0_0_2_2.json', other = path.join(folder, 'names.json');
  const options = { boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), pause: 0 };
  const mb = Buffer.byteLength(tile([])) / 1e6;
  try {
    fs.writeFileSync(path.join(folder, cached), tile([]));
    await assert.rejects(fetchAll({ ...options, limitMB: mb / 2 }), /stopped:.*limit/);
    fs.writeFileSync(other, tile([]));
    await assert.rejects(fetchAll({ ...options, limitMB: mb * 1.5, others: [other] }), /stopped:.*limit/);
    assert.deepEqual(asked, []);
    await assert.rejects(fetchAll({ ...options, boxes: [[2, 0, 4, 2]], limitMB: mb * 2.5, others: [other] }), /stopped:.*limit/);
    assert.deepEqual(asked, [[2, 0, 4, 2]]);
    assert.deepEqual(fs.readdirSync(folder).sort(), ['names.json', cached]);
  } finally { fs.rmSync(folder, { recursive: true }); }
});

test('fetchAll propagates a local write error without subdividing or blaming the server', async t => {
  const folder = scratch(), { get, asked } = busyAbove(2), logs = [];
  const error = new Error('disk full');
  t.mock.method(fs, 'writeFileSync', () => { throw error; });
  try {
    await assert.rejects(fetchAll({ boxes: [[0, 0, 2, 2]], folder, get, clock: fakeClock(), log: msg => logs.push(msg) }), err => err === error);
    assert.deepEqual(asked, [[0, 0, 2, 2]]);
    assert.deepEqual(logs, []);
  } finally { fs.rmSync(folder, { recursive: true }); }
});