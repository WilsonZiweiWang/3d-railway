import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { read } from '../tools/russia/adapter.mjs';
import { expected, selection, omissions, manifest } from '../tools/russia/tables.mjs';
import { corridors } from '../tools/russia/corridors.mjs';
import { audit } from '../tools/passenger/inventory.mjs';
import { indexBoundary, inPolygons } from '../tools/passenger/routes.mjs';

const records = JSON.parse(readFileSync(new URL('./fixtures/russia.json', import.meta.url)));
const cache = new URL('../downloads/russia/selected.json', import.meta.url);
const skip = !existsSync(cache);
test('Russia published branches, operating stops and exclusions survive compilation', () => {
  let map;
  runInNewContext(readFileSync(new URL('../data/russia/map.js', import.meta.url), 'utf8'),
    { RailMaps: { add(data) { map = data; } } });
  const names = line => Array.from(line.stops, s =>
    map.places[Array.isArray(s) ? s[0] : s][2].split(' / ')[0]);
  const line = (type, prefix) => map.lines.find(l => l.type === type && l.name.startsWith(prefix));
  assert.deepEqual(names(line('mos','16 ·')), [
    'Новомосковская','Коммунарка','Корниловская','Тютчевская','Генерала Тюленева',
    'Университет дружбы народов','Новаторская','Вавиловская','Академическая','Крымская','ЗИЛ',
  ]);
  assert.equal(names(line('mos','4 ·')).at(-1), 'Кунцевская');
  assert.equal(names(line('mos','4А ·')).at(-1), 'Москва-Сити');
  assert.equal(names(line('icr','Россия')).at(-1), 'Владивосток');
  assert.equal(names(line('cr','МЦК')).length, 31);
  assert.equal(names(line('hsr','Сапсан')).length, 9);
  assert(names(line('vlt','6 ·')).some(name => name.includes('Сахалинская')));
  assert.equal(map.lines.filter(l => l.type === 'kdt').length, 16);
  assert.equal(names(line('ikt','4 ·')).at(-1), 'Братская');
  assert(names(line('cr','Холмск – Томари')).includes('Холмск'));
  const sestroretsk = names(line('cr','Санкт-Петербург-Финляндский – Сестрорецк'));
  assert(sestroretsk.includes('Лахта') && sestroretsk.includes('Ольгино'));
  assert(names(line('tgt','2 ·')).includes('Университет'));
  const ulan = names(line('uut','1 ·'));
  assert(ulan.indexOf('Аквабур') < ulan.indexOf('Банк ВТБ'));
  assert.notEqual(ulan.at(-1), 'Аквабур');
  assert.equal(ulan[0], 'Шишковка');
  assert.equal(names(line('uut','4 ·')).at(-1), 'Мелькомбинат');
  assert(names(line('icr','Москва-Пассажирская-Смоленская – Смоленск-Центральный')).length === 4);
  assert(!map.lines.some(l => l.name.includes('undefined')));
  assert(!names(line('spb','2 ·')).includes('Парк Победы'));
  assert(!map.lines.some(l => l.name.includes('Ейск') || l.name.includes('монорельс')));
  assert.equal(line('uc','ВСМ').stops.length, 0);
  assert.equal(line('uc','ВСМ').status, 'construction');
  assert(map.view.whole.at[0] < 0);
  assert(map.lines.filter(l => l.name.includes('Светлогорск-2')).length === 2);
  const maps = runInNewContext(readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8') + '\nRailMaps');
  const ids = list => Array.from(list, m => m.id);
  assert.deepEqual(ids(maps.maps).slice(0,4), ['china','japan','us','russia']);
  // Russia is an ordinary map in the selector.
  assert.deepEqual(ids(maps.visibleMaps(maps.maps, 'china')), ids(maps.maps));
  assert(!('preview' in maps.maps[3]) && !('listed' in maps.maps[3]));
  const texts = {};
  for (const lang of ['zh','ja']) runInNewContext(readFileSync(new URL(`../data/russia/${lang}.js`, import.meta.url), 'utf8'),
    { RailMaps: { addText(id, language, text) { texts[language] = text; } } });
  for (const subtitle of [map.subtitle, texts.zh.ui[map.subtitle], texts.ja.ui[map.subtitle]]) {
    assert(subtitle?.trim());
    assert.doesNotMatch(subtitle, /Preview|预览|プレビュー/);
  }
  const compact = maps.frame(map.view, 390, 538);
  assert.equal(compact.whole.at[0], map.view.origin[0]);
  assert(compact.whole.distance > map.view.near.r1);
  assert(compact.whole.distance * 2 * Math.tan(Math.PI / 8) * 390 / 538 > 8200);
  assert.equal(maps.frame(map.view, 1440, 780), map.view);
  // A 650px viewport can have only 635px of stage width after scrollbar layout.
  const open = maps.frame(map.view, 635, 830, 302);
  const hidden = maps.frame(map.view, 635, 830, 0);
  assert(open.whole.distance > hidden.whole.distance);
  assert.equal(hidden.whole.at[0], map.view.origin[0]);
  assert(open.whole.at[0] < hidden.whole.at[0]);
  for (const [width, height] of [[768,1024],[768,656],[1024,1024],[390,538],[901,460],[1024,550]]) {
    const { whole, start, scale } = maps.frame(map.view, width, height);
    const focal = height / (2 * Math.tan(Math.PI / 8));
    assert(Math.abs(Math.hypot(start.height,start.back) - whole.distance) < 1e-6);
    const places = Object.values(map.places);
    for (const name of ['Балтийск','Комсомольск-на-Амуре'])
      assert(places.some(([, , label]) => label.startsWith(name)));
    for (const [lon, lat, label] of places) {
      const depth = whole.distance + (lat - whole.at[1]) * scale[1] * Math.sin(whole.tilt);
      const x = width / 2 + (lon - whole.at[0]) * scale[0] * focal / depth;
      assert(x > (width > 640 ? 302 : 0) && x < width, label + ' outside visible width at ' + width);
    }
  }
  const ordinary = { whole: map.view.whole };
  assert.equal(maps.frame(ordinary, 390, 538), ordinary);
});
test('Russia independent inventory includes metro branches and missing corridors', () => {
  for (const id of ['4', '4А']) assert(expected.some(row => row.id === 'mos-' + id));
  assert(expected.some(row => row.id === 'corridor-samara-adler'));
  const patterns = selection.map(({id,lineId,source}) => ({
    inventoryIds: [lineId, ...corridors.filter(row => row.trace?.serviceId === id).map(row => 'corridor-' + row.id)], officialRef: source, publicYearRound: true, mode: 'rail',
    status: source === 'works' ? 'construction' : 'open',
  }));
  const original = audit(expected, patterns, omissions);
  assert.deepEqual(original.missing.sort(), Object.keys(omissions).sort());
  assert.equal(original.eligible, true);
  assert(!expected.some(row => row.kind === 'system'));
  assert.equal(corridors.length, 22);
  for (const { id } of corridors) {
    const key = 'corridor-' + id;
    const reduced = patterns.map(p => ({ ...p, inventoryIds: p.inventoryIds.filter(i => i !== key) }));
    const result = audit(expected, reduced, { ...omissions, [key]: 'Not traced' });
    assert(result.missing.includes(key));
    assert.equal(result.eligible, false, key);
  }
  for (const branch of ['mos-4А','icr-Москва – Абакан через Барнаул','hsr-Сапсан']) {
    const reduced = patterns.filter(p => !p.inventoryIds.includes(branch));
    const result = audit(expected, reduced, omissions);
    assert(result.missing.includes(branch));
    assert(result.errors.includes('Undocumented omission: ' + branch));
  }
});
test('Russia sampleRoute, urbanSystem, excluded services and territories', { skip }, async () => {
  const { services, places, rules } = await read(fileURLToPath(new URL('.', cache)));
  const find = id => services.find(s => s.id === id);
  for (const [id, layer, stops] of Object.values(records)) {
    const s = find(id);
    assert.equal(s.layer, layer);
    assert.equal(s.status, 'open');
    assert.deepEqual(s.stops.map(p => +p.id), stops);
  }
  for (const [id, end] of [['302148','Кунцевская'],['302147','Москва-Сити'],['17275074','Владивосток']])
    assert(places[find(id).stops.at(-1).stationId].name.startsWith(end));
  assert(!services.some(s => s.mode === 'monorail'));
  assert.equal(find('4520665').stops.filter(p => p.id === '11572394120').length, 1);
  assert(!find('252540').stops.some(p => places[p.stationId].name.startsWith('Парк Победы')));
  assert(find('17249200').stops.every(p => p.point[0] < 22));
  assert(rules.boundaryPolygons.some(([ring]) => ring.some(([x]) => x < -169)));
});

test('reviewed international patterns keep only domestic stops', { skip }, async () => {
  const { services, land } = await read(fileURLToPath(new URL('.', cache)));
  const boundary = indexBoundary(land);
  assert(Object.keys(manifest.domesticSections).length >= 4);
  for (const [id, section] of Object.entries(manifest.domesticSections)) {
    const { stops } = services.find(s => s.id === id);
    assert.equal(stops[0].id, String(section.first));
    assert.equal(stops.at(-1).id, String(section.last));
    assert(stops.every(({ point }) => inPolygons(point, boundary)));
  }
});
