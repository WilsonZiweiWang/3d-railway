import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { cityPatterns } from '../tools/romania/build.mjs';
import { handLines, osmLines, respell } from '../tools/romania/city-lines.mjs';
import { classify, plainStop, stationOf } from '../tools/romania/classify.mjs';
import { cityLines } from '../tools/romania/inventory.mjs';
import sources from '../tools/romania/sources.json' with { type: 'json' };
import { labelled, neighbours } from '../tools/romania/tables.mjs';

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/romania/map.js', 'data/romania/zh.js', 'data/romania/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('romania'), native = value => JSON.parse(JSON.stringify(value));
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const stopsOf = (type, name) => { const line = map.lines.find(own => own.type === type && own.name === name); assert.ok(line, `${type} ${name}`); return native(R.stopsOf(line)).map(key => map.places[key][2]); };

test('Romania opens from its address, in three languages', () => {
  assert.deepEqual(native(R.maps.find(({ id }) => id === 'romania')), { id: 'romania', name: 'Romania', short: 'Romania', folder: 'data/romania', languages: ['zh', 'ja'] });
  assert.equal(R.choose('?map=romania').id, 'romania');
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui.Romania), ['罗马尼亚', 'ルーマニア']);
  assert.match(load('index.html'), /<title>[^<]*Romania/);
});

test('the eight regions are land, and the sea and the countries around are not', () => {
  const on = (name, at) => map.areas.list.find(own => own.name === name).outlines.reduce((odd, ring) => inside(at, native(R.decodeBorder(ring, map.outlineUnit))) ? !odd : odd, false);
  const names = native(map.areas.list).map(({ name }) => name);
  assert.equal(names.length, 8);
  for (const [name, at] of [['North-West', [23.6, 46.9]], ['Centre', [25.5, 45.8]], ['North-East', [27.4, 47.2]], ['South-East', [28.3, 44.4]], ['South – Muntenia', [25, 44.9]], ['Bucharest and Ilfov', [26.1, 44.43]], ['South-West Oltenia', [23.8, 44.4]], ['West', [21.3, 45.8]], ['South-East', [29.5, 45.1]]]) assert.ok(on(name, at), name);
  for (const at of [[29.3, 44], [25.6, 43.5], [28.8, 47], [20.5, 46.5]]) for (const name of names) assert.ok(!on(name, at), `${name} ${at}`);
  for (const { name, at, ring } of native(map.landOverlays)) { assert.ok(Object.values(neighbours).some(own => own.name[0] === name), name); assert.ok(inside(at, native(R.decodeBorder(ring, map.outlineUnit))), name); }
});

test('lines have the stations they should', () => {
  for (const [type, name, count] of [['metro-bucharest', 'M1', 22], ['metro-bucharest', 'M2', 15], ['metro-bucharest', 'M4', 8], ['metro-bucharest', 'M5', 10], ['tram-bucharest', '53', 7], ['tram-bucharest', '32', 11], ['tram-resita', '1', 16], ['tram-timisoara', '2', 21]]) assert.equal(stopsOf(type, name).length, count, `${type} ${name}`);
  assert.ok(!stopsOf('tram-arad', '7').includes('Uzina Electrică') && stopsOf('tram-arad', '7').includes('Piața Romană'), 'line 7 goes round by the west');
  const names = Object.values(native(map.places)).map(([, , name]) => name);
  for (const name of ['Mangalia', 'Sighetu Marmației', 'Tulcea Oraș', 'Jimbolia', 'Anina', 'Bistrița Nord', 'București Nord']) assert.ok(names.includes(name), name);
  for (const name of ['Lokoshaza', 'Ruse', 'Nyirabrany', 'Ungheni']) assert.ok(!names.includes(name), name);
  for (const name of labelled) assert.equal(names.filter(own => own === name).length, 1, name);
  assert.ok(!names.some(name => /[şţŞŢ]|=>|^Ram\.|urcare|coborare/.test(name)), 'old letters and notes are not part of names');
});

test('trains are sorted by kind or operator, and an unknown one is an error', () => {
  const sort = (agency, route_short_name, route_type = '106', calls = []) => classify({}, { agency, route_type, route_short_name }, '', calls.map(name => ({ name })));
  assert.deepEqual(['IC 531', 'IR 1741', 'IR-N 1821', 'R 3001', 'R-E 3001'].map(code => sort('CFR Călători', code).name), ['InterCity', 'InterRegio', 'InterRegio', 'Regio', 'Regio-Expres']);
  assert.deepEqual([sort('Softrans', 'IR 15931').name, sort('Regio Călători', 'R 14001').category], ['Softrans', 'regional']);
  assert.equal(sort('Transferoviar Calatori', 'R 7901', '106', ['București Nord', 'Aeroport Henri Coandă']).system, 'bucharest');
  assert.ok(sort('CFR Călători', 'R 1', '3').excluded);
  assert.throws(() => sort('Someone else', 'R 1'), /No rule/);
  assert.throws(() => sort('CFR Călători', 'X 1'), /No rule/);
});

test('stops get plain names, and signal posts are left out', () => {
  assert.deepEqual(['Aeroport H. Coanda T1', 'București Nord Gr.A', 'Zlatna hc.', 'Zlatna', 'Drobeta Tr. Severin'].map(plainStop), ['Aeroport Henri Coandă', 'București Nord', 'Zlatna (haltă)', 'Zlatna', 'Drobeta-Turnu Severin']);
  assert.equal(stationOf({}, { stop_id: '1', stop_name: 'Ram. Jiu' }), null);
  assert.deepEqual(stationOf({}, { stop_id: '17479', stop_name: 'București Triaj' }).at, [26.01729, 44.48285]);
  assert.deepEqual(['Bariera Mărăşeşti', 'Flora stop (=> Stadionul Oțelul)', 'IRIS Nord Tram', 'Faur - urcare'].map(respell), ['Bariera Mărășești', 'Flora', 'IRIS', 'Faur']);
});

test('every city line is listed once, and a listed stop must be mapped', () => {
  const key = ({ category, system, label }) => `${category}-${system} ${label}`, listed = [...osmLines, ...handLines].map(key);
  assert.equal(new Set(listed).size, listed.length);
  assert.deepEqual(listed.sort(), cityLines.filter(({ type }) => !type.startsWith('suburban')).map(({ type, name }) => `${type} ${name}`).sort());
  assert.throws(() => cityPatterns(osmLines.flatMap(({ relations }) => relations.map(id => ({ id, members: [] }))), {}), /No station called|stops/);
});

test('readers are told what is missing, and every source is pinned and has terms', () => {
  for (const { id, url, sha256, updated, licence, producer, page } of sources.downloads) {
    assert.match(url, /^https:\/\//, id); assert.match(sha256, /^[0-9a-f]{64}$/, id); assert.match(updated, /^20\d\d-\d\d-\d\d$/, id); assert.ok(producer && page && licence, id);
  }
  for (const id of ['en', 'zh', 'ja']) {
    const { sources: text, footer } = id === 'en' ? map : R.text('romania', id);
    for (const needed of ['OpenStreetMap', 'opendatacommons.org', 'OGL-ROU-1.0', '39B', '18b', 'Copou']) assert.ok(text.includes(needed), id + ' ' + needed);
    for (const needed of ['OpenStreetMap', 'Informatică Feroviară', 'OGL-ROU-1.0']) assert.ok(footer.includes(needed), id + ' ' + needed);
  }
});
