import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { compile, writeAssets } from '../tools/passenger/build.mjs';
import { checkMap } from './check-data.mjs';
import { fixture } from './fixtures/passenger.mjs';

function load({ files, report }) {
  assert.deepEqual(report.validation, []);
  const texts = {};
  let data;
  const RailMaps = {
    add(map) { data = map; },
    addText(id, lang, text) { assert.equal(id, 'test'); texts[lang] = text; },
  };
  for (const file of ['map.js', 'zh.js', 'ja.js']) vm.runInNewContext(files[file], { RailMaps });
  assert.deepEqual(Object.keys(texts), ['zh', 'ja']);
  assert.deepEqual(checkMap(data, 'test', texts), { errors: [], warnings: [] });
  return structuredClone(data);
}

test('shared track survives reverse running, different stop cuts and layer selection', () => {
  const input = fixture(), result = compile(input);
  assert.deepEqual(result, compile(input));
  const map = load(result);
  assert.equal(result.report.eligible, true);
  const totals = result.report.figures;
  assert.equal(totals.operatingKm, 1);
  assert.equal(totals.stations, 3);
  assert.equal(totals.regions.west.operatingKm, .5);
  assert.equal(totals.regions.west.stations, 1);
  assert.deepEqual(map.lines.map(l => l.type), ['cr','icr','uc','cr']);
  assert.deepEqual(map.lines[0].stops, ['a','c','b']);
  assert.ok(map.lines[0].path.some(k => Number.isInteger(k) && map.lines[1].path.includes(k)));
  assert.equal(map.lines[3].status, 'suspended');
  input.insets[0].offset = [-15,-15];
  const moved = compile(input);
  assert.deepEqual(moved.report.figures, totals);
  assert.equal(load(moved).places.d[0], 5);
});

test('dateline crossing is short on screen and in geographic totals', () => {
  const input = fixture();
  Object.assign(input.places.a.point, [179.9,0]);
  Object.assign(input.places.b.point, [-179.9,0]);
  Object.assign(input.places.c.point, [180,0]);
  input.regions = [];
  const result = compile(input), { places } = load(result);
  assert.ok(Math.abs(places.a[0] - places.b[0]) < 1);
  assert.ok(Math.abs(result.report.figures.operatingKm - 22.24) < .1);
});

test('unmatched corridors block release, documented translations allow preview', () => {
  const input = fixture();
  input.ways[0].serviceIds.pop();
  const invalid = compile(input);
  assert.deepEqual(invalid.files, {});
  assert.deepEqual(invalid.report.audit.missing, ['fast']);
  assert.ok(invalid.report.issues.some(i => i.serviceId === 'fast'));
  input.omissions.fast = 'No alignment yet';
  const preview = compile(input);
  assert.equal(preview.report.eligible, false);
  assert.equal(load(preview).lines.length, 3);
  assert.match(preview.files['ja.js'], /プレビュー/);
});

test('broken coordinates, translations and references suppress output', () => {
  for (const mutate of [
    i => i.places.a.point[0] = Infinity,
    i => delete i.text.zh.ui.West,
    i => delete i.text.ja.about,
    i => i.services[0].id = 'fast',
    i => i.services[0].inventoryIds = ['unknown'],
    i => delete i.places.b,
    i => i.id = '../test',
  ]) {
    const input = fixture();
    mutate(input);
    const result = compile(input);
    assert.ok(result.report.validation.length);
    assert.deepEqual(result.files, {});
  }
});

test('construction anchors stay anonymous and disconnected fragments remain separate', () => {
  const input = fixture();
  const first = input.services[2];
  first.lineId = 'works';
  first.stops = [{ id: 'p', point: [20,20] }, { id: 'q', point: [21,20] }];
  const stops = [{ id: 'r', point: [24,20] }, { id: 's', point: [23,20] }];
  input.services.push({ ...first, id: 'extension', stops });
  input.ways.push({ id: 4, serviceIds: ['extension'], tags: { railway: 'construction' }, points: stops.map(s => s.point) });
  const map = load(compile(input));
  assert.equal(map.lines.length, 4);
  assert.deepEqual(map.lines[2].stops, []);
  assert.equal(map.lines[2].path.length, 2);
});

test('foreign stops do not become domestic stations', () => {
  const input = fixture();
  input.rules.boundaryPolygons = input.regions[0].polygons;
  input.omissions = { paused: 'Offshore', future: 'Offshore' };
  const result = compile(input);
  assert.deepEqual(Object.keys(load(result).places), ['a']);
  assert.equal(result.report.figures.stations, 1);
});

test('a non-passenger mode cannot enter displayed lines or totals', () => {
  const input = fixture();
  input.services[0].mode = 'freight';
  input.omissions.slow = 'No service';
  assert.deepEqual(compile(input).files, {});
});

test('a large shared trace remains compact and matches a full regional polygon', () => {
  const input = fixture();
  input.places.b.point[0] = 9;
  input.places.c.point[0] = 4;
  input.ways[0].points = Array.from({length: 87001}, (_, i) => [9 * i / 87000, 0]);
  input.land = input.regions[0].polygons;
  const result = compile(input);
  const map = load(result);
  assert.equal(result.report.figures.operatingKm, 1000.8);
  assert.equal(result.report.figures.regions.west.operatingKm, .5);
  assert.ok(map.land.length && result.files['map.js'].length < 12000);
});

test('clipped station inventory stays missing despite matched domestic track', () => {
  const input = fixture();
  input.rules.boundaryPolygons = input.regions[0].polygons;
  input.expected.push({ id: 'b', kind: 'stop' }, { id: 'a', kind: 'stop' });
  input.services[0].inventoryIds.push('a','b');
  input.omissions = { paused: 'Offshore', future: 'Offshore' };
  const { report } = compile(input);
  assert.equal(report.eligible, false);
  assert.ok(report.audit.missing.includes('b'));
  assert.ok(!report.audit.missing.includes('a'));
});

test('sub-metre platform offsets preserve shared track and raw length', () => {
  const input = fixture();
  input.services[1].stops[1].point = [.000004,0];
  const result = compile(input);
  const map = load(result);
  assert.equal(map.lines[0].path.length, 1);
  assert.equal(result.report.figures.operatingKm, 1);
});


test('second asset replacement failure restores previous map and translations', t => {
  const dir = fs.mkdtempSync(path.join(import.meta.dirname, '.passenger-assets-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const files = compile(fixture()).files;
  for (const name of Object.keys(files)) fs.writeFileSync(path.join(dir,name), name);
  const rename = fs.renameSync;
  let failed = false;
  t.mock.method(fs, 'renameSync', (from,to) => {
    if (!failed && to === path.join(dir,'zh.js')) {
      failed = true;
      throw new Error('interrupted');
    }
    return rename(from,to);
  });
  assert.throws(() => writeAssets(dir,files), /interrupted/);
  assert.ok(failed);
  for (const name of Object.keys(files)) assert.equal(fs.readFileSync(path.join(dir,name),'utf8'), name);
  assert.deepEqual(fs.readdirSync(dir).sort(), Object.keys(files).sort());
});

test('documented loss of all stop-only references keeps surviving domestic track', () => {
  const input = fixture();
  input.rules.boundaryPolygons = input.regions[0].polygons;
  input.expected[0] = { id: 'b', kind: 'stop' };
  input.services[0].inventoryIds = ['b'];
  input.omissions = { b: 'Foreign stop', paused: 'Offshore', future: 'Offshore' };
  const result = compile(input);
  assert.deepEqual(result.report.audit.missing, ['b','future','paused']);
  assert.ok(load(result).lines.some(line => line.name === 'slow'));
});

test('optional city labels are drawn and translated without counting as stations', () => {
  const input = fixture(), plain = load(compile(input));
  assert.equal(plain.stationNames, 'en');
  input.cityLabels = [{ name: 'Big City', point: [...input.places.a.point] }];
  assert.match(compile(input).report.validation.join(), /Missing zh name of Big City/);
  input.text.zh.places = { 'Big City': '大城' };
  input.text.ja.places = { 'Big City': '大都市' };
  const result = compile(input), map = load(result);
  assert.deepEqual(map.places['city-1'].slice(2), ['Big City', 1]);
  assert.equal(map.stationNames, undefined);
  assert.deepEqual(map.figures, plain.figures);
  assert.deepEqual(map.lines, plain.lines);
  assert.match(result.files['zh.js'], /大城/);
});
