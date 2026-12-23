import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readOfficial, readRelations, readStates, officialRows, slimRelations } from '../tools/us/official.mjs';
import { distinctShapes, queryLayer, fetchLabels, optionsFrom, LABELS_URL, RELATIONS, DOWNLOADS } from '../tools/us/fetch.mjs';
import { fetchTiles, SERVER } from '../tools/routes/overpass.mjs';

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'us');
const official = readOfficial(fixtures);
const service = id => official.services.find(s => s.id === id);

test('readOfficial keeps the rail route types and maps them to modes', () => {
  const modes = Object.fromEntries(official.services.filter(s => s.mode !== 'amtrak').map(s => [s.id, s.mode]));
  assert.deepEqual(modes, {
    '00008_1/190': 'tram', '20008_6/A': 'subway', '20100_1/1': 'rail', '20100_1/2': 'rail',
    '90015_1/PH': 'cable', '30019_1/INC': 'funicular', '90299_1/MONO': 'monorail',
  });
  assert.equal(official.services.some(s => s.route === 'Division/Fessenden'), false, 'a bus route is left out');
});

test('a service has its names and every distinct shape once', () => {
  const max = service('00008_1/190');
  assert.equal(max.ntd, '00008');
  assert.equal(max.agency, 'Tri-County Metropolitan Transportation District of Oregon');
  assert.equal(max.long, 'MAX Yellow Line');
  assert.equal(max.route, 'MAX Yellow Line');
  assert.equal(max.shape.length, 2, 'the same shape run the other way is kept once');
  assert.equal(service('20008_6/A').route, 'A');
  assert.equal(service('20008_6/A').short, 'A');
});

test('agencies are named from the agencies list, in the order of a shared feed\'s ids, else by their NTD id', () => {
  assert.equal(service('30019_1/INC').agency, 'Port Authority of Allegheny County / Second Incline Authority');
  assert.equal(service('30019_1/INC').ntd, '30019;30020');
  assert.equal(service('90299_1/MONO').agency, '90299');
});

test('two services of one agency with the same name are told apart by their route ids', () => {
  assert.deepEqual([service('20100_1/1').route, service('20100_1/2').route], ['Babylon Branch (1)', 'Babylon Branch (2)']);
});

test('an Amtrak route split into parts keeps all parts', () => {
  const builder = service('amtrak/Empire Builder'), acela = service('amtrak/Acela');
  assert.equal(builder.agency, 'Amtrak');
  assert.equal(builder.mode, 'amtrak');
  assert.equal(builder.shape.length, 2);
  assert.deepEqual(builder.shape[1], [[-117.4, 47.66], [-122.68, 45.53]]);
  assert.equal(acela.shape.length, 2);
  assert.equal(official.services.filter(s => s.mode === 'amtrak').length, 2);
});

test('stops keep their parent station', () => {
  assert.deepEqual(official.stops.map(s => [s.id, s.parent]), [
    ['00008_1/7777', null], ['20008_6/A27', null], ['20008_6/A27N', '20008_6/A27'], ['20008_6/A27S', '20008_6/A27'],
  ]);
  const north = official.stops.find(s => s.id === '20008_6/A27N');
  assert.deepEqual(north, { id: '20008_6/A27N', agency: 'MTA New York City Transit', ntd: '20008', name: '42 St-Port Authority Bus Terminal', parent: '20008_6/A27', at: [-73.9898, 40.7574] });
});

test('Amtrak stations are the train stations only', () => {
  assert.deepEqual(official.amtrakStations, [{ code: 'CHI', name: 'Union Station', city: 'Chicago', state: 'IL', at: [-87.641015, 41.878992] }]);
});

test('freight-only, tourist, Canadian-only and out-of-service network ways are dropped', () => {
  assert.deepEqual(official.network.map(w => [w.id, w.owner]), [[11, 'BNSF'], [12, 'METX'], [16, 'NYCT']]);
  assert.deepEqual(official.network[0].points, [[-100, 40], [-100.1, 40.1]]);
});

test('official.tsv has one row per service with an empty stop name, sorted', () => {
  assert.deepEqual(officialRows(official.services), [
    '90299\tLas Vegas Monorail\t', 'Amtrak\tAcela\t', 'Amtrak\tEmpire Builder\t', 'City and County of San Francisco\tPH\t',
    'MTA Long Island Rail Road\tBabylon Branch (1)\t', 'MTA Long Island Rail Road\tBabylon Branch (2)\t', 'MTA New York City Transit\tA\t',
    'Port Authority of Allegheny County / Second Incline Authority\tMonongahela Incline\t',
    'Tri-County Metropolitan Transportation District of Oregon\tMAX Yellow Line\t',
  ]);
});

test('readRelations gives each route relation once, with its stops in order and their positions', () => {
  const relations = readRelations(path.join(fixtures, 'relations'));
  assert.deepEqual(relations.map(r => r.id), [100, 101]);
  assert.deepEqual(relations[0], {
    id: 100, route: 'train', ref: 'BNSF', name: 'Metra BNSF: Aurora => Chicago', operator: 'Metra', network: 'Metra',
    stops: [{ name: 'Aurora', at: [-88.32, 41.76] }, { name: 'Chicago Union Station', at: [-87.64, 41.88] }, { name: '', at: [-87.63, 41.87] }],
  });
  assert.deepEqual(relations[1].stops.map(s => s.name), ['First', 'Second'], 'platforms stand in when no stop is marked');
  assert.equal(relations[1].ref, '');
});

test('readStates reads polygons and their names from a shapefile', () => {
  const states = readStates(fixtures, 'states');
  assert.deepEqual(states.map(s => [s.fips, s.code, s.name, s.rings.length]), [['91', 'TL', 'Testland', 1], ['92', 'IS', 'Isle São Tomé', 2]]);
  assert.deepEqual(states[1].rings[1], [[-78, 30], [-78, 30.5], [-77.5, 30.5], [-78, 30]]);
});

test('distinctShapes keeps one shape of each length per route', () => {
  const rows = [
    { OBJECTID: 1, feed_id: 'f', route_id: 'r', Shape__Length: 0.1234567 },
    { OBJECTID: 2, feed_id: 'f', route_id: 'r', Shape__Length: 0.12345671 },
    { OBJECTID: 3, feed_id: 'f', route_id: 'r', Shape__Length: 0.2 },
    { OBJECTID: 4, feed_id: 'f', route_id: 's', Shape__Length: 0.1234567 },
  ];
  assert.deepEqual(distinctShapes(rows), [1, 3, 4]);
});

// A fake server for the tests: answers from a list, and records what was asked.
function fakeGet(answers) {
  const asked = [];
  const get = async (url, options = {}) => {
    asked.push({ url: String(url), body: options.body ? String(options.body) : '' });
    const answer = answers.shift();
    return { status: 200, text: async () => JSON.stringify(typeof answer === 'function' ? answer(String(url)) : answer) };
  };
  return { get, asked };
}
const quickClock = () => { const clock = { lastEnd: null, t: 0, waited: [], now: () => clock.t, sleep: async s => { clock.waited.push(s); clock.t += s * 1000; } }; return clock; };

test('queryLayer asks page after page until the server has no more', async () => {
  const page = (ids, more) => ({ type: 'FeatureCollection', features: ids.map(id => ({ type: 'Feature', id, properties: { OBJECTID: id }, geometry: null })), properties: more ? { exceededTransferLimit: true } : {} });
  const { get, asked } = fakeGet([page([1, 2], true), page([3], false)]);
  const features = await queryLayer('https://example.test/FeatureServer/0', { where: "route_type IN ('0')", outFields: 'OBJECTID' }, { get, clock: quickClock(), page: 2 });
  assert.deepEqual(features.map(f => f.id), [1, 2, 3]);
  assert.equal(asked.length, 2);
  assert.match(asked[0].url, /\/FeatureServer\/0\/query$/);
  assert.match(asked[1].body, /resultOffset=2/);
  assert.match(asked[1].body, /f=geojson/);
});

test('fetchLabels asks for 50 ids at a time, at most once a second, and keeps what it has', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'us-labels-')), file = path.join(folder, 'wikidata.json');
  const ids = Array.from({ length: 120 }, (_, i) => 'Q' + (i + 1));
  const answer = url => {
    const asked = new URL(url).searchParams.get('ids').split('|');
    return { entities: Object.fromEntries(asked.map(id => [id, id === 'Q7' ? { id, missing: '' } : { id, labels: { en: { language: 'en', value: 'E' + id }, ja: { language: 'ja', value: 'J' + id } } }])) };
  };
  const { get, asked } = fakeGet([answer, answer, answer]);
  const clock = quickClock();
  const labels = await fetchLabels(ids, file, { get, clock });
  assert.equal(asked.length, 3);
  assert.deepEqual(asked.map(a => new URL(a.url).searchParams.get('ids').split('|').length), [50, 50, 20]);
  assert.ok(asked[0].url.startsWith(LABELS_URL));
  assert.equal(new URL(asked[0].url).searchParams.get('languages'), 'en|zh-hans|zh|ja');
  assert.deepEqual(clock.waited, [1, 1]);
  assert.deepEqual(labels.Q1, { en: 'EQ1', ja: 'JQ1' });
  assert.deepEqual(labels.Q7, {});
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), labels);
  const again = fakeGet([]);
  await fetchLabels([...ids, 'Q1'], file, { get: again.get, clock });
  assert.equal(again.asked.length, 0, 'labels already kept are not asked again');
  fs.rmSync(folder, { recursive: true });
});

test('relation tiles keep only the stop and platform nodes, and a relation in two tiles is still one', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'us-relations-'));
  const ways = Array.from({ length: 500 }, (_, i) => ({ type: 'way', ref: 1000 + i, role: '' }));
  const relation = { type: 'relation', id: 7, tags: { type: 'route', route: 'train', ref: 'X', name: 'Express' },
    members: [{ type: 'node', ref: 1, role: 'stop' }, ...ways, { type: 'node', ref: 3, role: '' }, { type: 'node', ref: 2, role: 'stop_exit_only' }, { type: 'node', ref: 4, role: 'platform' }] };
  const node = (id, lon, name) => ({ type: 'node', id, lat: 40, lon, tags: { name } });
  const tile = [relation, node(1, -75, 'West'), node(2, -73, 'East'), node(3, -74, 'Signal'), node(4, -75.001, 'West platform')];
  const full = JSON.stringify({ version: 0.6, elements: tile });
  const { get, asked } = fakeGet([{ version: 0.6, elements: tile }, { version: 0.6, elements: tile }]);
  await fetchTiles({ query: RELATIONS, boxes: [[-76, 39, -74, 41], [-74, 39, -72, 41]], folder, get, clock: quickClock(), keep: slimRelations });
  assert.equal(asked.length, 2);
  const tiles = fs.readdirSync(folder).map(f => fs.readFileSync(path.join(folder, f), 'utf8'));
  assert.equal(tiles.length, 2);
  for (const text of tiles) {
    assert.ok(text.length < full.length / 5, 'the way members are gone');
    assert.deepEqual(JSON.parse(text).elements[0].members.map(m => m.ref), [1, 2, 4]);
    assert.equal(JSON.parse(text).elements.some(e => e.id === 3 && e.type === 'node'), false);
  }
  assert.deepEqual(readRelations(folder), [{ id: 7, route: 'train', ref: 'X', name: 'Express', operator: '', network: '',
    stops: [{ name: 'West', at: [-75, 40] }, { name: 'East', at: [-73, 40] }] }]);
  fs.rmSync(folder, { recursive: true });
});

test('the command line takes a folder, --no-osm and --server', () => {
  assert.deepEqual(optionsFrom([]), { folder: DOWNLOADS, osm: true, server: SERVER });
  assert.deepEqual(optionsFrom(['--server', 'https://overpass.example.test/api/interpreter', 'x', '--no-osm']),
    { folder: path.resolve('x'), osm: false, server: 'https://overpass.example.test/api/interpreter' });
  assert.throws(() => optionsFrom(['--server']), /--server needs/);
});
