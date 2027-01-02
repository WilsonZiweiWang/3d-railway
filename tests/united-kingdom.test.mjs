import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { classify, stationOf } from '../tools/united-kingdom/classify.mjs';
import { nationalPatterns, ruleFor } from '../tools/united-kingdom/national.mjs';
import { added, broken, leftOut } from '../tools/united-kingdom/national-tables.mjs';
import { neighbours } from '../tools/united-kingdom/tables.mjs';
import sources from '../tools/united-kingdom/sources.json' with { type: 'json' };

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/united-kingdom/map.js', 'data/united-kingdom/zh.js', 'data/united-kingdom/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('united-kingdom'), native = value => JSON.parse(JSON.stringify(value));
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const lineOf = (type, name) => { const line = map.lines.find(own => own.type === type && own.name === name); assert.ok(line, `${type} ${name}`); return line; };
const stopsOf = (type, name) => native(R.stopsOf(lineOf(type, name))).map(key => map.places[key][2]);

test('the United Kingdom opens from its address as a preview, in three languages', () => {
  assert.deepEqual(native(R.maps.find(({ id }) => id === 'united-kingdom')), { id: 'united-kingdom', name: 'United Kingdom', short: 'United Kingdom', folder: 'data/united-kingdom', languages: ['zh', 'ja'], preview: true, listed: true });
  assert.equal(R.choose('?map=united-kingdom').id, 'united-kingdom');
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui['United Kingdom']), ['英国', 'イギリス']);
  assert.match(load('index.html'), /<title>[^<]*United Kingdom/);
});

test('the four nations are land, not sea, and the neighbours are named on their own land', () => {
  const on = (name, at) => map.areas.list.find(own => own.name === name).outlines.some(ring => inside(at, native(R.decodeBorder(ring, map.outlineUnit))));
  for (const [name, at] of [['England', [-1.5, 52.5]], ['Scotland', [-4, 57]], ['Wales', [-3.7, 52.3]], ['Northern Ireland', [-6.7, 54.6]], ['England', [-1.3, 50.68]], ['Scotland', [-6.5, 58.2]]]) assert.ok(on(name, at), name);
  // In the North Sea, the Irish Sea and the Firth of Clyde.
  for (const at of [[1.5, 53.8], [-4.5, 53.8], [-5, 55.3]]) for (const name of ['England', 'Scotland', 'Wales', 'Northern Ireland']) assert.ok(!on(name, at), `${name} ${at}`);
  const names = Object.values(neighbours).map(({ name }) => name[0]);
  for (const { name, at, ring } of native(map.landOverlays)) { assert.ok(names.includes(name), name); assert.ok(inside(at, native(R.decodeBorder(ring, map.outlineUnit))), name); }
});

test('no train is drawn through Whitehaven Tunnel while it is shut', () => {
  assert.deepEqual(broken, [['Corkickle', 'Whitehaven']]);
  const south = stopsOf('cr', 'Northern Barrow-in-Furness – Corkickle'), north = stopsOf('cr', 'Northern Carlisle – Whitehaven');
  assert.ok(south.includes('Corkickle') && !south.includes('Whitehaven') && north.includes('Whitehaven') && !north.includes('Corkickle'));
});

test('lines have the stations they should', () => {
  // The numbers of stations that London's lines have; the Circle's two at Paddington are one here.
  for (const [name, count] of Object.entries({ Bakerloo: 25, Central: 49, Circle: 35, District: 60, 'Hammersmith & City': 29, Jubilee: 27, Metropolitan: 34, Northern: 52, Piccadilly: 53, Victoria: 16, 'Waterloo & City': 2 })) assert.equal(stopsOf('metro-london', name).length, count, name);
  assert.equal(stopsOf('suburban-london', 'Elizabeth line').length, 41);
  assert.equal(stopsOf('metro-glasgow', 'Subway').length, 15);
  assert.ok(!stopsOf('tram-nottingham', 'Line 1').some(name => / [AB]$/.test(name)));
  for (const name of ['Chessington South', 'Chessington North']) assert.ok(stopsOf('cr', 'South Western Railway Chessington South – London Waterloo').includes(name));
  assert.ok(stopsOf('icr', "Hull Trains Beverley – London King's Cross").includes('Howden'));
  const names = native(Object.values(map.places)).map(([, , name]) => name);
  for (const name of ['London Charing Cross', 'London St Pancras', 'Belfast Grand Central']) assert.ok(names.includes(name), name);
});

test('OpenStreetMap relations are sorted by operator', () => {
  const sort = (operator, name) => { const own = ruleFor({ operator, name }); return own && [own.category, own.operator]; };
  assert.deepEqual(sort('Virgin Trains East Coast', ''), ['intercity', 'London North Eastern Railway']);
  assert.deepEqual(sort('Great Western Railway', 'GWR: Frome → London Paddington'), ['intercity', 'Great Western Railway']);
  assert.deepEqual(sort('Great Western Railway', 'GWR: Liskeard → Looe'), ['regional', 'Great Western Railway']);
  assert.equal(sort('Festiniog Railway Company', 'Ffestiniog Railway'), undefined);
});

test('a train gets the stations it lacks, both directions are one, and an unknown place is an error', () => {
  // Relation 571753 lacks Saunderton; 289384 is left out.
  const stops = {}, station = (id, name, x) => { stops[id] = { point: [x, 51], tags: { railway: 'station', name, network: 'National Rail' } }; stops[id + 's'] = { point: [x, 51.0001], tags: { railway: 'stop', name } }; };
  const all = ['High Wycombe', 'Saunderton', 'Princes Risborough', 'Northolt Park', 'Sudbury & Harrow Road', 'Wembley Stadium', 'London St Pancras', "London King's Cross"];
  all.forEach((name, i) => station('1' + i, name, i));
  assert.ok(added.get(571753).some(([name]) => name === 'Saunderton'));
  assert.ok(leftOut.has(289384));
  const members = ids => ids.map(i => ['n', `1${i}s`, 'stop']), route = (id, ids) => ({ id, tags: { route: 'train', operator: 'Chiltern Railways', name: 'x' }, members: members(ids) });
  // The hand-made trains need stations that this small network lacks, so the whole run fails on the first of them.
  assert.throws(() => nationalPatterns([route(571753, [2, 0, 3, 5])], stops), /0 stations called Grantham/);
  assert.throws(() => nationalPatterns([route(571753, [2, 3, 5])], stops), /Relation 571753: no place for Saunderton/);
});

test('trams and metros are sorted, and stops get plain names', () => {
  const sort = (agency, code, calls = []) => classify({ id: 'bods' }, { agency, route_short_name: code }, '', calls.map(name => ({ name })));
  assert.equal(sort('London Underground (TfL)', 'Circle', ['Hammersmith', 'Aldgate']).label, 'Circle');
  assert.ok(sort('London Underground (TfL)', 'Circle', ['Edgware Road', 'Barking']).excluded);
  assert.ok(sort('Strathspey Steam Railway', '').excluded);
  assert.throws(() => sort('Someone else', '1'), /No rule/);
  const name = stop_name => stationOf({ id: 'bods' }, { stop_name }).name;
  assert.deepEqual(['Bank Underground Station', 'Cutty Sark (for Maritime Greenwich) DLR Station', 'Paddington (H&C Line)-Underground', 'Derry~Londonderry Train Station'].map(name), ['Bank', 'Cutty Sark', 'Paddington', 'Derry/Londonderry']);
});

test('readers are told what the map is not checked against, and every source is pinned and has terms', () => {
  for (const { id, url, sha256, updated, licence, producer, page } of sources.downloads) {
    assert.match(url, /^https:\/\//, id); assert.match(sha256, /^[0-9a-f]{64}$/, id); assert.match(updated, /^20\d\d-\d\d-\d\d$/, id); assert.ok(producer && page && licence, id);
  }
  assert.match(map.sources, /have not been checked against a timetable/);
  for (const id of ['en', 'zh', 'ja']) {
    const { sources: text, footer } = id === 'en' ? map : R.text('united-kingdom', id);
    for (const needed of ['OpenStreetMap', 'opendatacommons.org', 'open-government-licence', 'Corkickle']) assert.ok(text.includes(needed), id + ' ' + needed);
    for (const needed of ['OpenStreetMap', 'Open Government Licence v3.0']) assert.ok(footer.includes(needed), id + ' ' + needed);
  }
});
