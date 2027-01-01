import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { inOrder, trainsOnly, withoutRepeats, withTurns } from '../tools/spain/build.mjs';
import { classify, spelled, stationOf } from '../tools/spain/classify.mjs';
import { closed, neighbours } from '../tools/spain/tables.mjs';
import sources from '../tools/spain/sources.json' with { type: 'json' };

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/spain/map.js', 'data/spain/zh.js', 'data/spain/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('spain'), native = value => JSON.parse(JSON.stringify(value));
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const lineOf = (type, name) => { const line = map.lines.find(own => own.type === type && own.name === name); assert.ok(line, `${type} ${name}`); return line; };
const stopsOf = (type, name) => native(R.stopsOf(lineOf(type, name))).map(key => map.places[key][2]);
const near = (type, name, [x, y], reach = .03) => native(R.piecesOf(lineOf(type, name), map)).flat().some(([a, b]) => Math.hypot((a - x) * .77, b - y) < reach);
const stop = (name, id = name) => ({ id: 'renfe:' + id, name, point: [0, 0] });

test('Spain opens from its address without a preview label, in three languages', () => {
  assert.deepEqual(native(R.maps.find(({ id }) => id === 'spain')), { id: 'spain', name: 'Spain', short: 'Spain', folder: 'data/spain', languages: ['zh', 'ja'] });
  assert.equal(R.choose('?map=spain').id, 'spain');
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui.Spain), ['西班牙', 'スペイン']);
  assert.match(load('index.html'), /<title>[^<]*Spain/);
});

test('the neighbours that are shown are named on their own land', () => {
  const lands = native(map.landOverlays), names = Object.values(neighbours).map(({ name }) => name[0]);
  assert.ok(lands.length >= 4);
  for (const { name, at, ring } of lands) { assert.ok(names.includes(name), name); assert.ok(inside(at, native(R.decodeBorder(ring, map.outlineUnit))), name); }
});

test('no train is drawn where only buses run', () => {
  const names = new Set(Object.values(native(map.places)).map(([, , name]) => name));
  for (const name of closed.filter(({ line }) => !line).flatMap(({ stops }) => stops)) assert.ok(!names.has(name), name);
  assert.ok(!stopsOf('suburban-valencia', 'C3').includes('València-Estació del Nord'));
  assert.ok(!stopsOf('suburban-barcelona', 'R3').includes('Mollet-Santa Rosa'));
});

test('trains keep to the right track', () => {
  // High-speed trains to Galicia take the line by Medina del Campo AV, and Mallorca has its own network.
  assert.ok(near('hsr', 'Avlo Madrid – Vigo', [-4.923, 41.291], .01));
  assert.ok(stopsOf('suburban-palma', 'T3').includes('Manacor'));
  assert.ok(stopsOf('metro-madrid', 'L3').includes('El Casar'));
  assert.ok(stopsOf('tram-jaen', 'L1').length === 10);
});

test('patterns end where the buses begin', () => {
  const cut = (category, ...names) => trainsOnly([{ id: 'x', feed: 'renfe', category, stops: names.map(name => stop(name)) }]).map(({ stops }) => stops.map(({ name }) => name));
  assert.deepEqual(cut('regional', 'València-Estació del Nord', 'Xàtiva', 'Ontinyent', 'Alcoi'), [['València-Estació del Nord', 'Xàtiva']]);
  assert.deepEqual(cut('intercity', 'Madrid', 'Antequera-Santa Ana', 'Ronda', 'Algeciras'), [['Madrid', 'Antequera-Santa Ana']]);
  assert.deepEqual(cut('regional', 'Antequera AV', 'Antequera-Santa Ana', 'Ronda', 'Algeciras'), []);
  assert.deepEqual(cut('intercity', 'Albacete-Los Llanos', 'Cieza', 'Murcia del Carmen', 'Cartagena'), []);
  assert.deepEqual(cut('regional', 'Granada', 'Guadix'), [['Granada', 'Guadix']]);
});

test('regional trains that repeat a suburban line are left out, and trains turn back where they must', () => {
  const line = { feed: 'cercanias', category: 'suburban', stops: ['1', '2', '3'].map(id => ({ id: 'cercanias:' + id })) }, regional = (...ids) => ({ feed: 'renfe', category: 'regional', stops: ids.map(id => stop(id)) });
  assert.deepEqual(withoutRepeats([line, regional('3', '1'), regional('1', '4')]).length, 2);
  const turned = names => withTurns({ stops: names.map(name => stop(name)) }).via?.length ?? 0;
  assert.equal(turned(['Manzanares', 'Alcázar de San Juan', 'Socuéllamos']), 2);
  assert.equal(turned(['Madrid', 'Alcázar de San Juan', 'Socuéllamos']), 0);
});

test('Embid and Paracuellos are called at in the order they stand on the line', () => {
  const swapped = names => inOrder({ stops: names.map((name, i) => ({ ...stop(name), seconds: i, departs: i })) }).stops.map(({ name, seconds }) => name[0] + seconds).join(' ');
  assert.equal(swapped(['Calatayud', 'Paracuellos-Sabiñán', 'Embid de Jalón', 'Sabiñán']), 'C0 E1 P2 S3');
  assert.equal(swapped(['Sabiñán', 'Embid de Jalón', 'Paracuellos-Sabiñán', 'Calatayud']), 'S0 P1 E2 C3');
  assert.equal(swapped(['Calatayud', 'Embid de Jalón', 'Paracuellos-Sabiñán', 'Sabiñán']), 'C0 E1 P2 S3');
  const list = stopsOf('cr', 'Regional Ariza – Zaragoza').filter(name => /Embid|Paracuellos|^Sabiñán|Calatayud/.test(name));
  assert.deepEqual(list, ['Sabiñán', 'Paracuellos-Sabiñán', 'Embid de Jalón', 'Calatayud']);
});

test('trains are sorted into categories, and names are written the same way', () => {
  const call = (name, id, x, minute) => ({ name, id: 'renfe:' + id, point: [x, 40], seconds: minute * 60, departs: minute * 60 });
  const sort = (code, calls) => { const { category, profile } = classify({ id: 'renfe' }, { route_short_name: code }, '', calls); return [category, profile]; };
  assert.deepEqual(sort('AVE', []), ['highSpeed', 'highSpeed']);
  assert.deepEqual(sort('Intercity', [call('A', '10000', 0, 0), call('B', '10001', 1, 60)]), ['intercity', 'iberian']);
  assert.deepEqual(sort('Intercity', [call('A', '10000', 0, 0), call('B', '10001', 3, 60)]), ['intercity', 'highSpeed']);
  assert.deepEqual(sort('Regional', [call('Ferrol', '21010', 0, 0), call('A', '05101', .1, 9), call('B', '05102', .2, 18)]), ['regional', 'metre']);
  assert.throws(() => sort('X9', []), /No rule/);
  assert.equal(spelled('COLONIA JARDIN'), 'Colonia Jardín');
  assert.deepEqual(stationOf({ id: 'renfe' }, { stop_id: '08240', stop_name: 'Medina del Campo AV' }).at, [-4.92298, 41.29121]);
});

test('every source is pinned, dated and has terms that readers can open', () => {
  for (const { id, url, sha256, updated, licence, producer, page } of sources.downloads) {
    assert.match(url, /^https:\/\//, id); assert.match(sha256, /^[0-9a-f]{64}$/, id); assert.match(updated, /^20\d\d-\d\d-\d\d$/, id); assert.ok(producer && page && licence && licence !== 'UNCONFIRMED', id);
  }
  for (const id of ['en', 'zh', 'ja']) {
    const text = id === 'en' ? map.sources : R.text('spain', id).sources, footer = id === 'en' ? map.footer : R.text('spain', id).footer;
    for (const needed of ['Renfe', 'OpenStreetMap', 'opendatacommons.org']) assert.ok(text.includes(needed), id + ' ' + needed);
    for (const needed of ['Origen de los datos: Renfe Operadora', 'Powered by <a href="https://www.transportes.gob.es/">MITRAMS</a>']) assert.ok(footer.includes(needed), id + ' ' + needed);
  }
});
