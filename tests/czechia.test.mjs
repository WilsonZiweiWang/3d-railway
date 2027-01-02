import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { corrected, withEnds } from '../tools/czechia/build.mjs';
import { classify, plainStop } from '../tools/czechia/classify.mjs';
import sources from '../tools/czechia/sources.json' with { type: 'json' };
import { labelled, neighbours } from '../tools/czechia/tables.mjs';

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/czechia/map.js', 'data/czechia/zh.js', 'data/czechia/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('czechia'), native = value => JSON.parse(JSON.stringify(value));
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const stopsOf = (type, name) => { const line = map.lines.find(own => own.type === type && own.name === name); assert.ok(line, `${type} ${name}`); return native(R.stopsOf(line)).map(key => map.places[key][2]); };

test('Czechia opens from its address, in three languages', () => {
  assert.deepEqual(native(R.maps.find(({ id }) => id === 'czechia')), { id: 'czechia', name: 'Czechia', short: 'Czechia', folder: 'data/czechia', languages: ['zh', 'ja'] });
  assert.equal(R.choose('?map=czechia').id, 'czechia');
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui.Czechia), ['捷克', 'チェコ']);
  assert.match(load('index.html'), /<title>[^<]*Czechia/);
});

test('the fourteen regions are where they should be, and the countries around are not in them', () => {
  const on = (name, at) => map.areas.list.find(own => own.name === name).outlines.reduce((odd, ring) => inside(at, native(R.decodeBorder(ring, map.outlineUnit))) ? !odd : odd, false);
  const names = native(map.areas.list).map(({ name }) => name);
  assert.equal(names.length, 14);
  for (const [name, at] of [['Prague', [14.43, 50.08]], ['Central Bohemia', [14.1, 50.15]], ['South Bohemia', [14.47, 48.97]], ['Plzeň Region', [13.38, 49.75]], ['Karlovy Vary Region', [12.37, 50.08]], ['Liberec Region', [15.05, 50.77]], ['Vysočina', [15.59, 49.4]], ['South Moravia', [16.6, 49.2]], ['Moravia-Silesia', [18.26, 49.84]]]) assert.ok(on(name, at), name);
  assert.ok(!on('Central Bohemia', [14.43, 50.08]), 'Prague is a hole in the region around it');
  for (const at of [[13.74, 51.05], [17.04, 51.1], [17.11, 48.15], [16.37, 48.2]]) for (const name of names) assert.ok(!on(name, at), `${name} ${at}`);
  for (const { name, at, ring } of native(map.landOverlays)) { assert.ok(Object.values(neighbours).some(own => own.name[0] === name), name); assert.ok(inside(at, native(R.decodeBorder(ring, map.outlineUnit))), name); }
});

test('lines have the stations they should', () => {
  for (const [type, name, count] of [['metro-prague', 'A', 16], ['metro-prague', 'B', 24], ['metro-prague', 'C', 20], ['tram-plzen', '4', 30], ['tram-olomouc', '7', 14]]) assert.equal(stopsOf(type, name).length, count, `${type} ${name}`);
  const names = Object.values(native(map.places)).map(([, , name]) => name);
  for (const name of ['Praha hlavní nádraží', 'Kadaň předměstí', 'Krupka město', 'Plesná', 'Božičany', 'Bernartice u Trutnova', 'Osoblaha', 'Mošnov, Ostrava Airport']) assert.ok(names.includes(name), name);
  for (const name of ['Bad Brambach', 'Bad Schandau', 'Zebrzydowice', 'Čadca', 'Gmünd NÖ']) assert.ok(!names.includes(name), name);
  for (const name of labelled) assert.equal(names.filter(own => own === name).length, 1, name);
});

test('trains are sorted by line number or kind, and an unknown one is an error', () => {
  const sort = (number, route_short_name, route_type = '106', agency = 'České dráhy, a.s.') => classify({ id: 'trains' }, { agency, route_type, route_short_name, route_id: number ? `czptt:route:line:${number}:x` : 'czptt:route:x' });
  assert.deepEqual([1001, 6002, 8001].map(number => sort(number, 'S1').system), ['prague', 'brno', 'ostrava']);
  assert.deepEqual([sort(18, 'R18').category, sort(33, 'R33').category, sort(5001, 'S1').category], ['intercity', 'regional', 'regional']);
  assert.deepEqual([sort(0, 'RJ 1003', '102', 'RegioJet a.s.').name, sort(0, 'Os 1234').category, sort(0, 'TL 1').name], ['RegioJet', 'regional', 'Os']);
  assert.throws(() => sort(0, 'XX 1'), /No rule/);
  assert.throws(() => sort(0, 'Os 1', '3'), /No rule/);
  const city = (agency, route_type, route_short_name = '1') => classify({ id: 'cities' }, { agency, route_type, route_short_name, route_id: 'x' });
  assert.equal(city('Dopravní podnik Ostrava a.s.', '900').system, 'ostrava');
  assert.equal(city('Pražská integrovaná doprava', '401', 'A').category, 'metro');
  assert.throws(() => city('Someone else', '900'), /No rule/);
});

test('stops get plain names, and a numbered line gets its usual ends', () => {
  assert.deepEqual(['Ostrava,Zábřeh,Rodimcevova', 'Brno,Tábor', 'Liberec,nádraží'].map(plainStop), ['Rodimcevova', 'Tábor', 'Liberec, nádraží']);
  const pattern = (trips, ...names) => ({ coded: true, key: '18', name: 'R18', trips, stops: names.map(name => ({ name })) });
  assert.deepEqual(withEnds([pattern(9, 'Praha hlavní nádraží', 'Olomouc', 'Luhačovice'), pattern(1, 'Olomouc', 'Luhačovice')]).map(({ name }) => name), ['R18 Luhačovice – Praha', 'R18 Luhačovice – Praha']);
});

test('what the timetable leaves out is put in, both ways', () => {
  const train = (...names) => corrected({ feed: 'trains', stops: names.map(name => ({ name, point: [0, 0] })) });
  assert.deepEqual(train('Vojtanov', 'Plesná').stops.map(({ name }) => name), ['Vojtanov', 'Bad Brambach', 'Plesná']);
  assert.deepEqual(train('Plesná', 'Vojtanov').stops.map(({ name }) => name), ['Plesná', 'Bad Brambach', 'Vojtanov']);
  assert.deepEqual([train('Chodov', 'Mírová').via[0].from, train('Mírová', 'Chodov').via[0].to], ['Chodov', 'Chodov']);
  assert.equal(train('Chodov', 'Loket').via, undefined);
  const tram = (system, ...names) => corrected({ feed: 'cities', system, stops: names.map(name => ({ name, point: [0, 0] })) }).stops[1].point;
  assert.deepEqual(tram('prague', 'Karlovy lázně', 'Národní divadlo', 'Národní třída'), [14.41401, 50.08144]);
  assert.deepEqual([tram('prague', 'Újezd', 'Národní divadlo', 'Národní třída'), tram('olomouc', 'Karolina', 'Náměstí Republiky', 'Krajský úřad')], [[0, 0], [0, 0]]);
});

test('readers are told what is missing, and every source is pinned and has terms', () => {
  for (const { id, url, sha256, updated, licence, producer, page } of sources.downloads) {
    assert.match(url, /^https:\/\//, id); assert.match(sha256, /^[0-9a-f]{64}$/, id); assert.match(updated, /^20\d\d-\d\d-\d\d$/, id); assert.ok(producer && page && licence, id);
  }
  for (const id of ['en', 'zh', 'ja']) {
    const { sources: text, footer } = id === 'en' ? map : R.text('czechia', id);
    for (const needed of ['OpenStreetMap', 'opendatacommons.org', 'CC BY 4.0', 'CC0', 'CIS JŘ', 'KORDIS JMK', 'Flora', 'S50']) assert.ok(text.includes(needed), id + ' ' + needed);
    for (const needed of ['OpenStreetMap', 'CIS JŘ', 'Oběhy', 'CC BY 4.0']) assert.ok(footer.includes(needed), id + ' ' + needed);
  }
});
