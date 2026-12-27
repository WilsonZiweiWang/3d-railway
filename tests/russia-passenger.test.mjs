import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { read } from '../tools/russia/adapter.mjs';
import { expected } from '../tools/russia/tables.mjs';

const records = JSON.parse(readFileSync(new URL('./fixtures/russia.json', import.meta.url)));
const skip = !existsSync('downloads/russia/selected.json');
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
  assert(!names(line('spb','2 ·')).includes('Парк Победы'));
  assert(!map.lines.some(l => l.name.includes('Ейск') || l.name.includes('монорельс')));
  assert.equal(line('uc','ВСМ').stops.length, 0);
  assert.equal(line('uc','ВСМ').status, 'construction');
  assert(map.view.whole.at[0] < 0);
  assert(map.lines.filter(l => l.name.includes('Светлогорск-2')).length === 2);
  const maps = runInNewContext(readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8') + '\nRailMaps');
  const ids = list => Array.from(list, m => m.id);
  assert.deepEqual(ids(maps.maps).slice(0,4), ['china','japan','us','russia']);
  assert.deepEqual(ids(maps.visibleMaps(maps.maps, 'china')), ids(maps.maps.filter(m => !m.preview)));
  assert.deepEqual(ids(maps.visibleMaps(maps.maps, 'russia')),
    ids(maps.maps.filter(m => !m.preview || m.id === 'russia')));
  assert.equal(maps.maps[3].preview, true);
  const compact = maps.frame(map.view, 390, 538);
  assert.equal(compact.whole.at[0], map.view.origin[0]);
  assert(compact.whole.distance > map.view.near.r1);
  assert(compact.whole.distance * 2 * Math.tan(Math.PI / 8) * 390 / 538 > 8200);
  assert.equal(maps.frame(map.view, 1440, 780), map.view);
  const ordinary = { whole: map.view.whole };
  assert.equal(maps.frame(ordinary, 390, 538), ordinary);
});
test('Russia independent inventory includes metro branches and missing corridors', () => {
  for (const id of ['4', '4А']) assert(expected.some(row => row.id === 'mos-' + id));
  assert(expected.some(row => row.id === 'Samara–Adler'));
});
test('Russia sampleRoute, urbanSystem, excluded services and territories', { skip }, async () => {
  const { services, places, rules } = await read('downloads/russia');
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
  assert(!find('252540').stops.some(p => places[p.stationId].name.startsWith('Парк Победы')));
  assert(find('17249200').stops.every(p => p.point[0] < 22));
  assert(rules.boundaryPolygons.some(([ring]) => ring.some(([x]) => x < -169)));
});
