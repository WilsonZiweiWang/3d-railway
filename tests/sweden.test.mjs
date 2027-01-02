import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { withTurns } from '../tools/sweden/build.mjs';
import { classify, plainStop, stationOf } from '../tools/sweden/classify.mjs';
import sources from '../tools/sweden/sources.json' with { type: 'json' };
import { labelled, neighbours } from '../tools/sweden/tables.mjs';

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/sweden/map.js', 'data/sweden/zh.js', 'data/sweden/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('sweden'), native = value => JSON.parse(JSON.stringify(value));
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const stopsOf = (type, name) => { const line = map.lines.find(own => own.type === type && own.name === name); assert.ok(line, `${type} ${name}`); return native(R.stopsOf(line)).map(key => map.places[key][2]); };

test('Sweden opens from its address, in three languages', () => {
  assert.deepEqual(native(R.maps.find(({ id }) => id === 'sweden')), { id: 'sweden', name: 'Sweden', short: 'Sweden', folder: 'data/sweden', languages: ['zh', 'ja'] });
  assert.equal(R.choose('?map=sweden').id, 'sweden');
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui.Sweden), ['瑞典', 'スウェーデン']);
  assert.match(load('index.html'), /<title>[^<]*Sweden/);
});

test('the eight areas are land with its islands, and the sea and the great lakes are not', () => {
  const on = (name, at) => map.areas.list.find(own => own.name === name).outlines.reduce((odd, ring) => inside(at, native(R.decodeBorder(ring, map.outlineUnit))) ? !odd : odd, false);
  const names = native(map.areas.list).map(({ name }) => name);
  assert.equal(names.length, 8);
  for (const [name, at] of [['Stockholm', [18, 59.5]], ['East Middle Sweden', [15.5, 58.4]], ['Småland and the islands', [14.8, 57.2]], ['Småland and the islands', [18.5, 57.5]], ['South Sweden', [13.6, 55.9]], ['West Sweden', [12.9, 57.9]], ['North Middle Sweden', [14.5, 61]], ['Middle Norrland', [15, 63]], ['Upper Norrland', [19, 66]]]) assert.ok(on(name, at), name);
  // Round Gotland, in the Gulf of Bothnia, and in Vänern and Vättern.
  for (const at of [[19.3, 58.3], [17.6, 57.3], [18.5, 61.5], [13.5, 58.95], [14.55, 58.3]]) for (const name of names) assert.ok(!on(name, at), `${name} ${at}`);
  for (const { name, at, ring } of native(map.landOverlays)) { assert.ok(Object.values(neighbours).some(own => own.name[0] === name), name); assert.ok(inside(at, native(R.decodeBorder(ring, map.outlineUnit))), name); }
});

test('lines have the stations they should', () => {
  for (const [type, name, count] of [['metro-stockholm', '10', 14], ['metro-stockholm', '11', 12], ['metro-stockholm', '18', 35], ['metro-stockholm', '19', 35], ['suburban-gothenburg', 'Göteborg – Kungsbacka', 8], ['suburban-gothenburg', 'Göteborg – Alingsås', 12], ['suburban-stockholm', '48', 6], ['tram-lund', '1', 9], ['tram-stockholm', '12', 10]]) assert.equal(stopsOf(type, name).length, count, `${type} ${name}`);
  const names = Object.values(native(map.places)).map(([, , name]) => name);
  for (const name of ['Stenungsund', 'Haparanda', 'Kiruna', 'Storlien', 'Enebyberg', 'Ålsten Ålstens gård']) assert.ok(names.includes(name), name);
  for (const name of ['Trondheim Sentral', 'Oslo S', 'Köpenhamn H', 'Narvik', 'Berlin Hbf', 'Faringe']) assert.ok(!names.includes(name), name);
  for (const name of labelled) assert.equal(names.filter(own => own === name).length, 1, name);
  assert.ok(!names.some(name => /(station|T-bana|Spårv|Centralstation)$/i.test(name) && name !== 'Abisko turiststation'), 'kinds of stop are not part of names');
});

test('trains are sorted by operator, and an unknown one is an error', () => {
  const sort = (agency, route_type, code = '1', calls = []) => classify({}, { agency, route_type, route_short_name: code }, '', calls.map(name => ({ name })));
  assert.equal(sort('SJ', '101').name, 'SJ Snabbtåg');
  assert.equal(sort('SJ', '102').name, 'SJ');
  assert.equal(sort('Storstockholms Lokaltrafik', '106', '28S').label, '28');
  assert.equal(sort('Västtrafik', '106', '3000', ['Göteborg C', 'Mölndal', 'Kungsbacka']).label, 'Göteborg – Kungsbacka');
  assert.equal(sort('Västtrafik', '106', '3000', ['Göteborg C', 'Mölndal', 'Varberg']).category, 'regional');
  for (const [agency, type, code] of [['Lennakatten', '102', '60'], ['Västtrafik', '900', 'X'], ['SJ', '1000', '1']]) assert.ok(sort(agency, type, code).excluded, agency);
  assert.throws(() => sort('Someone else', '102'), /No rule/);
});

test('stops get plain names and places, and diverted trains their way', () => {
  assert.deepEqual(['Göteborg Centralstation', 'Gällivare C/Resecentrum', 'Vännäs Resecentrum/Station', 'Göteborg Korsvägen', 'Slussen T-bana', 'Stockholm City station', 'Abisko turiststation', 'Nattavaara Järnvägsstation'].map(plainStop), ['Göteborg C', 'Gällivare C', 'Vännäs', 'Korsvägen', 'Slussen', 'Stockholm City', 'Abisko turiststation', 'Nattavaara']);
  assert.deepEqual(stationOf({}, { stop_id: '740024372', stop_name: 'Enebyberg station' }), { id: '740024372', name: 'Enebyberg', at: [18.05121, 59.42581] });
  const train = (...names) => ({ stops: names.map(name => ({ name })) });
  assert.deepEqual(withTurns(train('Stockholm C', 'Uppsala C', 'Röjan')).via.map(({ from, name, to }) => [from, name, to]), [['Uppsala C', 'Östersund C', 'Röjan']]);
  assert.equal(withTurns(train('Uppsala C', 'Östersund C', 'Röjan')).via, undefined);
});

test('readers are told which lines are shut for a time, and every source is pinned and has terms', () => {
  for (const { id, url, sha256, updated, licence, producer, page } of sources.downloads) {
    assert.match(url, /^https:\/\//, id); assert.match(sha256, /^[0-9a-f]{64}$/, id); assert.match(updated, /^20\d\d-\d\d-\d\d$/, id); assert.ok(producer && page && licence, id);
  }
  assert.match(map.sources, /replaced by buses until mid-March 2027/);
  for (const id of ['en', 'zh', 'ja']) {
    const { sources: text, footer } = id === 'en' ? map : R.text('sweden', id);
    for (const needed of ['OpenStreetMap', 'opendatacommons.org', 'creativecommons.org/publicdomain/zero', 'Inlandsbanan']) assert.ok(text.includes(needed), id + ' ' + needed);
    for (const needed of ['OpenStreetMap', 'GTFS Sverige 2', 'CC0']) assert.ok(footer.includes(needed), id + ' ' + needed);
  }
});
