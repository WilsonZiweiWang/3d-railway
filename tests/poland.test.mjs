import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { classify, tidyName } from '../tools/poland/classify.mjs';
import { cityOf, neighbours } from '../tools/poland/tables.mjs';
import sources from '../tools/poland/sources.json' with { type: 'json' };

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/poland/map.js', 'data/poland/zh.js', 'data/poland/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('poland'), native = value => JSON.parse(JSON.stringify(value));
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const stopsOf = (type, name) => { const line = map.lines.find(own => own.type === type && own.name === name); assert.ok(line, `${type} ${name}`); return native(R.stopsOf(line)).map(key => map.places[key][2]); };
const near = (type, name, [x, y]) => native(R.piecesOf(map.lines.find(own => own.type === type && own.name === name), map)).flat().some(([a, b]) => Math.hypot((a - x) * .62, b - y) < .03);

test('Poland opens from its address without a preview label, in three languages', () => {
  assert.deepEqual(native(R.maps.find(({ id }) => id === 'poland')), { id: 'poland', name: 'Poland', short: 'Poland', folder: 'data/poland', languages: ['zh', 'ja'] });
  assert.equal(R.choose('?map=poland').id, 'poland');
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui.Poland), ['波兰', 'ポーランド']);
  assert.match(load('index.html'), /<title>[^<]*Poland/);
});

test('seven neighbours are named on their own land', () => {
  const lands = native(map.landOverlays);
  assert.equal(lands.length, 7);
  for (const { name, at, ring } of lands) assert.ok(inside(at, native(R.decodeBorder(ring, map.outlineUnit))), name);
  assert.deepEqual(Object.values(neighbours).map(({ name }) => name[0]).sort(), lands.map(({ name }) => name).sort());
});

test('lines that are easy to get wrong', () => {
  assert.deepEqual(stopsOf('metro-warsaw', 'M1').length, 21);
  assert.ok(stopsOf('cr', 'PM R12 Gdynia Główna – Władysławowo – Hel'.replace('PM', 'PR')).includes('Hel'));
  // The fast trains to Wrocław take the CMK main line by Włoszczowa, not the older one by Koluszki, as the shortest path would.
  assert.ok(near('icr', 'EIC Warszawa – Wrocław', [19.95, 50.86]));
  assert.ok(!near('icr', 'EIC Warszawa – Wrocław', [19.80, 51.74]));
  // Mapped as being built, but in use.
  assert.ok(stopsOf('cr', 'KŚ S76 Gliwice – Rybnik – Skoczów – Wisła').includes('Chybie'));
});

test('trains are sorted into categories, and names are written the same way', () => {
  const sort = (code, agency, name = '') => { const { category, system, name: line } = classify({ id: 'trains' }, { route_short_name: code, route_long_name: name, agency, route_type: '2' }); return [category, system, line]; };
  assert.deepEqual(sort('EIP', 'PKP Intercity'), ['intercity', undefined, 'EIP']);
  assert.deepEqual(sort('S1', 'PKP SKM Trójmiasto'), ['suburban', 'tricity', 'S1']);
  assert.deepEqual(sort('S1', 'Koleje Śląskie', 'Gliwice — Katowice'), ['regional', undefined, 'KŚ S1 Gliwice – Katowice']);
  assert.throws(() => sort('X9', 'Unknown'), /No rule/);
  assert.equal(tidyName('Muszyna — Plaveč (— Poprad-Tatry)'), 'Muszyna – Plaveč (– Poprad-Tatry)');
  assert.deepEqual(['Київ-Пасажирський', 'Wrocław Główny', 'Warszawa Zachodnia', 'Łódź Fabryczna'].map(cityOf), ['Kyiv', 'Wrocław', 'Warszawa', 'Łódź Fabryczna']);
});

test('every source is pinned, dated and has terms that readers can open', () => {
  for (const { id, url, sha256, updated, licence, producer, page } of sources.downloads) {
    assert.match(url, /^https:\/\//, id); assert.match(sha256, /^[0-9a-f]{64}$/, id); assert.match(updated, /^20\d\d-\d\d-\d\d$/, id); assert.ok(producer && page && licence && licence !== 'UNCONFIRMED', id);
  }
  for (const id of ['en', 'zh', 'ja']) {
    const text = id === 'en' ? map.sources : R.text('poland', id).sources;
    for (const needed of ['PKP Polskie Linie Kolejowe', 'Koleje Mazowieckie', 'OpenStreetMap', 'opendatacommons.org']) assert.ok(text.includes(needed), id + ' ' + needed);
  }
});
