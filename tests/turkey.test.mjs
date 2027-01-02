import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { trainPatterns } from '../tools/turkey/build.mjs';
import { respell } from '../tools/turkey/city-lines.mjs';
import sources from '../tools/turkey/sources.json' with { type: 'json' };
import { finder, patternsFrom } from '../tools/turkey/stations.mjs';
import { labelled, neighbours } from '../tools/turkey/tables.mjs';

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/turkey/map.js', 'data/turkey/zh.js', 'data/turkey/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('turkey'), native = value => JSON.parse(JSON.stringify(value));
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const stopsOf = (type, name) => { const line = map.lines.find(own => own.type === type && own.name === name); assert.ok(line, `${type} ${name}`); return native(R.stopsOf(line)).map(key => map.places[key][2]); };

test('Turkey opens from its address as a preview, in three languages', () => {
  assert.deepEqual(native(R.maps.find(({ id }) => id === 'turkey')), { id: 'turkey', name: 'Turkey', short: 'Turkey', folder: 'data/turkey', languages: ['zh', 'ja'], preview: true, listed: true });
  assert.equal(R.choose('?map=turkey').id, 'turkey');
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui.Turkey), ['土耳其', 'トルコ']);
  assert.match(load('index.html'), /<title>[^<]*Turkey/);
});

test('the seven regions are land on both sides of the straits, and the neighbours are named on their own land', () => {
  const on = (name, at) => map.areas.list.find(own => own.name === name).outlines.some(ring => inside(at, native(R.decodeBorder(ring, map.outlineUnit))));
  const names = native(map.areas.list).map(({ name }) => name);
  assert.equal(names.length, 7);
  for (const [name, at] of [['Marmara', [27, 41.3]], ['Marmara', [30, 40.8]], ['Aegean', [28, 38.3]], ['Mediterranean', [35.3, 37.2]], ['Central Anatolia', [32.8, 39.6]], ['Black Sea', [37, 40.5]], ['Eastern Anatolia', [42, 39.5]], ['Southeastern Anatolia', [39, 37.3]]]) assert.ok(on(name, at), name);
  // In the Sea of Marmara, the Black Sea and the Mediterranean.
  for (const at of [[28, 40.75], [34, 42.7], [31, 36]]) for (const name of names) assert.ok(!on(name, at), `${name} ${at}`);
  for (const { name, at, ring } of native(map.landOverlays)) { assert.ok(Object.values(neighbours).some(own => own.name[0] === name), name); assert.ok(inside(at, native(R.decodeBorder(ring, map.outlineUnit))), name); }
});

test('lines have the stations they should', () => {
  for (const [type, name, count] of [['suburban-istanbul', 'Marmaray', 43], ['suburban-ankara', 'Başkentray', 24], ['suburban-gaziantep', 'Gaziray', 16], ['metro-ankara', 'Ankaray', 11], ['metro-adana', 'M1', 13], ['metro-izmir', 'M1', 24], ['metro-istanbul', 'M2', 16], ['metro-istanbul', 'M4', 23], ['tram-istanbul', 'T1', 31], ['tram-istanbul', 'T4', 22]]) assert.equal(stopsOf(type, name).length, count, `${type} ${name}`);
  assert.ok(stopsOf('tram-istanbul', 'T4').includes('Sultançiftliği') && stopsOf('tram-istanbul', 'T1').includes('Laleli-Üniversite'));
  const east = stopsOf('icr', 'Doğu Ekspresi');
  for (const name of ['Ankara', 'Kayseri', 'Sivas', 'Erzincan', 'Erzurum', 'Kars']) assert.ok(east.includes(name), name);
});

test('labels name towns, not stops that share their name', () => {
  const places = Object.values(native(map.places));
  for (const name of labelled) assert.equal(places.filter(([, , own]) => own === name).length, 1, name);
  assert.deepEqual(places.filter(([, , name, rank]) => name === 'Karaman' && rank < 3).map(([x, y]) => [Math.round(x), Math.round(y)]), [[33, 37]]);
});

test('suspended trains, shut stations and places abroad are not drawn', () => {
  const names = new Set(Object.values(native(map.places)).map(([, , name]) => name));
  for (const name of ['Sofia', 'Adapazarı', 'Mersin', 'Kepçeli']) assert.ok(!names.has(name), name);
  assert.deepEqual(stopsOf('icr', 'İstanbul – Sofya Ekspresi'), ['Halkalı', 'Çerkezköy', 'Edirne', 'Kapıkule']);
  assert.ok(!native(map.lines).some(({ name }) => /Toros|Erciyes|Fırat Eks|Transasya|Karesi|Boğaziçi/.test(name)));
});

test('of several stations with one name a train takes the nearest, and an unknown name is an error', () => {
  const at = (name, x) => ({ point: [x, 39], tags: { name, railway: 'station' } });
  const place = finder({ 1: at('Ankara', 32), 2: at('Yenice', 40), 3: at('Yenice', 32.5), 4: at('Irmak', 33) }, { fits: () => true, together: 400, names: { 'Yenice D': 'Yenice' } });
  const way = place(['Ankara', 'Yenice D', 'Irmak']);
  assert.deepEqual(way.map(({ id }) => id), ['osm:1', 'osm:3', 'osm:4']);
  assert.equal(place(['Ankara', 'Yenice@2'])[1].id, 'osm:2');
  assert.throws(() => place(['Nowhere']), /No station called Nowhere/);
  assert.throws(() => trainPatterns({}), /No station called/);
  assert.equal(patternsFrom({ category: 'regional', key: 'x' }, [way, way.toReversed()]).length, 1);
  assert.equal(respell('T1-Gar'), 'Gar');
});

test('readers are told that the trains are not from TCDD, and every source is pinned and has terms', () => {
  for (const { id, url, sha256, updated, licence, producer, page } of sources.downloads) {
    assert.match(url, /^https:\/\//, id); assert.match(sha256, /^[0-9a-f]{64}$/, id); assert.match(updated, /^20\d\d-\d\d-\d\d$/, id); assert.ok(producer && page && licence, id);
  }
  assert.match(map.sources, /not from TCDD itself/);
  for (const id of ['en', 'zh', 'ja']) {
    const { sources: text, footer } = id === 'en' ? map : R.text('turkey', id);
    for (const needed of ['OpenStreetMap', 'opendatacommons.org', 'creativecommons.org/licenses/by/4.0', 'e-yasamrehberi.com', 'Mithatpaşa']) assert.ok(text.includes(needed), id + ' ' + needed);
    for (const needed of ['OpenStreetMap', 'CC BY 4.0', 'İzmir']) assert.ok(footer.includes(needed), id + ' ' + needed);
  }
});
