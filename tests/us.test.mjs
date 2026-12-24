import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILES, readOfficial, readRelations, readStates, officialRows, slimRelations } from '../tools/us/official.mjs';
import { distinctShapes, queryLayer, fetchLabels, fetchMembers, linesToBox, optionsFrom, LABELS_URL, RELATIONS, DOWNLOADS } from '../tools/us/fetch.mjs';
import { boxesFor } from '../tools/japan/fetch.mjs';
import { fetchTiles, readWays, SERVER } from '../tools/routes/overpass.mjs';
import { insideOf } from '../tools/routes/land.mjs';
import { assign, endStation } from '../tools/us/assign.mjs';
import { lines, WIKIDATA } from '../tools/us/tables/lines.mjs';
import { systems } from '../tools/us/tables/systems.mjs';
import { leftOut } from '../tools/us/tables/left-out.mjs';
import { changes } from '../tools/us/tables/changes.mjs';
import { buildingRoutes, gapProblems, waysForBuilding } from '../tools/us/building.mjs';
import { buildings, withoutRoute } from '../tools/us/tables/building.mjs';
import { isRecent, noteFor, ownTracks, sentences, statsFor } from '../tools/us/tables/notes.mjs';
import { about, asOf, buildingKinds, figures, footer, layers, regions, sourcesFor, subtitle, title } from '../tools/us/tables/text.mjs';
import { labelIds, namesFrom, operators, overrides, shared, simplified, states } from '../tools/us/tables/names.mjs';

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
  assert.deepEqual(north, { id: '20008_6/A27N', agency: 'MTA New York City Transit', ntd: '20008', name: '42 St-Port Authority Bus Terminal', parent: '20008_6/A27', at: [-73.9898, 40.7574], modes: ['subway'] });
});
test('entrances and other parts of a station that no train stops at are marked', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'us-stops-'));
  fs.cpSync(fixtures, folder, { recursive: true });
  const file = path.join(folder, 'ntm-stops.geojson'), data = JSON.parse(fs.readFileSync(file, 'utf8'));
  ['0', '1', '2', '3'].forEach((type, i) => { data.features[i].properties.location_type = type; });
  fs.writeFileSync(file, JSON.stringify(data));
  assert.deepEqual(readOfficial(folder).stops.map(s => [s.id, s.entrance]), [['00008_1/7777', true], ['20008_6/A27', undefined], ['20008_6/A27N', undefined], ['20008_6/A27S', true]]);
  fs.rmSync(folder, { recursive: true });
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
    stops: [{ id: 1, name: 'Aurora', at: [-88.32, 41.76] }, { id: 3, name: 'Chicago Union Station', at: [-87.64, 41.88] }, { id: 4, name: '', at: [-87.63, 41.87] }],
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

test('fetchLabels tries again when Wikidata is busy, and waits as long as it asks', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'us-labels-')), file = path.join(folder, 'wikidata.json');
  const busy = (status, after) => ({ status, headers: new Headers(after ? { 'Retry-After': after } : {}), text: async () => 'busy' });
  const good = { status: 200, headers: new Headers(), text: async () => JSON.stringify({ entities: { Q1: { id: 'Q1', labels: { en: { language: 'en', value: 'One' } } } } }) };
  const server = answers => {
    const get = async () => { get.asked++; const answer = answers.shift(); if (answer instanceof Error) throw answer; return answer; };
    get.asked = 0;
    return get;
  };
  const run = async answers => {
    fs.rmSync(file, { force: true });
    const get = server(answers), clock = quickClock();
    const result = await fetchLabels(['Q1'], file, { get, clock }).catch(err => err);
    return { result, asked: get.asked, waited: clock.waited };
  };
  const labels = { Q1: { en: 'One' } };
  assert.deepEqual(await run([busy(429), busy(503), new TypeError('fetch failed'), good]), { result: labels, asked: 4, waited: [5, 10, 20] });
  assert.deepEqual(await run([busy(429, '60'), good]), { result: labels, asked: 2, waited: [60] });
  assert.deepEqual(await run([busy(429, '1'), good]), { result: labels, asked: 2, waited: [5] }, 'never sooner than its own wait');
  assert.deepEqual(await run([busy(429, new Date(90000).toUTCString()), good]), { result: labels, asked: 2, waited: [90] }, 'Retry-After may be a date');

  const never = await run(Array.from({ length: 9 }, () => busy(429)));
  assert.deepEqual([never.asked, never.waited], [5, [5, 10, 20, 40]]);
  assert.match(never.result.message, /Wikidata: status 429.*run the same command again.*carries on/i);
  const refused = await run([busy(403), good]);
  assert.equal(refused.asked, 1, 'any other status is not tried again');
  assert.match(refused.result.message, /status 403/);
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
    stops: [{ id: 1, name: 'West', at: [-75, 40] }, { id: 2, name: 'East', at: [-73, 40] }] }]);
  fs.rmSync(folder, { recursive: true });
});

test('fetchMembers asks once for the ways of route relations, whatever their tags, and readWays finds them', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'us-members-'));
  const way = { type: 'way', id: 5, tags: { 'disused:railway': 'monorail' }, geometry: [{ lat: 30, lon: -81 }, { lat: 30.01, lon: -81 }] };
  const { get, asked } = fakeGet([{ version: 0.6, elements: [way] }]), options = { folder, get, clock: quickClock(), server: 'https://overpass.example.test/api/interpreter' };
  await fetchMembers([12, 7], options);
  assert.equal(asked.length, 1);
  assert.equal(asked[0].url, options.server);
  assert.match(decodeURIComponent(asked[0].body), /relation\(id:7,12\);way\(r\);out tags geom;/);
  assert.deepEqual(readWays(folder), [{ id: 5, tags: way.tags, points: [[-81, 30], [-81, 30.01]] }]);
  await fetchMembers([7, 12], options);
  assert.equal(asked.length, 1, 'what is there is not asked again');
  await assert.rejects(fetchMembers([8], { ...options, get: fakeGet([{ elements: [way] }]).get, limitMB: 1e-6 }), /stopped/);
  assert.equal(fs.readdirSync(folder).length, 1);
  await assert.rejects(fetchMembers([9], { ...options, get: fakeGet([{ elements: [] }]).get }), /no ways/);
  fs.rmSync(folder, { recursive: true });
});

test('the boxes follow the official lines, and take in Las Vegas, whose monorail the federal data lacks', () => {
  const places = linesToBox({ services: [{ shape: [[[-90.5, 30.5], [-90.4, 30.5]]] }], network: [{ points: [[-80.5, 25.5]] }] });
  assert.deepEqual(boxesFor(places, 1), [[-116, 36, -115, 37], [-91, 30, -90, 31], [-81, 25, -80, 26]]);
});

test('the command line takes a folder, --no-osm and --server', () => {
  assert.deepEqual(optionsFrom([]), { folder: DOWNLOADS, osm: true, server: SERVER });
  assert.deepEqual(optionsFrom(['--server', 'https://overpass.example.test/api/interpreter', 'x', '--no-osm']),
    { folder: path.resolve('x'), osm: false, server: 'https://overpass.example.test/api/interpreter' });
  assert.throws(() => optionsFrom(['--server']), /--server needs/);
  for (const arg of ['--server=https://overpass.example.test/api/interpreter', '--no-oms']) assert.throws(() => optionsFrom([arg]), /unknown option --/);
});

// The line table: assign gives each official service to one line entry or to the list of what is left out.
const madeUp = {
  services: [
    { agency: 'Metra', route: 'BNSF' }, { agency: 'Metra', route: 'BNSF Express' }, { agency: 'Metra', route: 'HC' },
    { agency: 'Tours', route: 'Steam' }, { agency: 'Tours', route: 'Diesel' },
    { agency: 'Amtrak', route: 'Cascades', shape: [[[-122.33, 47.60], [-122.51, 48.72], [-123.10, 49.27]]] },
  ],
  amtrakStations: [
    { code: 'SEA', name: 'King Street Station', city: 'Seattle', state: 'WA', at: [-122.33, 47.60] },
    { code: 'BEL', name: '', city: 'Bellingham', state: 'WA', at: [-122.511, 48.72] },
    { code: 'VAC', name: 'Pacific Central Station', city: 'Vancouver', state: 'BC', at: [-123.10, 49.27] },
    { code: 'VAN', name: '', city: 'Vancouver', state: 'WA', at: [-122.69, 45.63] },
    { code: 'POR', name: 'Union Station', city: 'Portland', state: 'ME', at: [-70.27, 43.65] },
  ],
};
const entries = [
  { en: 'Metra BNSF Line', type: 'icr', take: [{ agency: 'Metra', route: 'BNSF' }, { agency: 'Metra', route: 'BNSF Express' }] },
  { en: 'Metra Heritage Corridor', type: 'icr', take: [{ agency: 'Metra', route: 'HC' }] },
  { en: 'Amtrak Cascades', type: 'cr', take: [{ agency: 'Amtrak', route: 'Cascades' }], end: 'Bellingham' },
];
const tours = { agency: 'Tours', why: 'A heritage railway that runs in summer only.', source: 'https://example.org/tours' };
const problem = (problems, ...words) => assert.ok(problems.some(p => words.every(w => p.includes(w))), `no problem naming ${words.join(', ')} in ${JSON.stringify(problems)}`);

test('assign folds the services an entry takes into it, and an agency left out leaves out all its services', () => {
  const { lines, problems } = assign(madeUp, entries, [tours]);
  assert.deepEqual(problems, []);
  assert.deepEqual(lines[0].services.map(s => s.route), ['BNSF', 'BNSF Express']);
  assert.equal(lines[0].en, 'Metra BNSF Line');
  assert.equal(lines[2].services[0].shape.length, 1);
  assert.deepEqual(assign(madeUp, entries, [{ ...tours, route: 'Steam' }, { ...tours, route: 'Diesel' }]).problems, []);
});
test('a service that no entry takes is a problem', () => {
  problem(assign(madeUp, entries.slice(1), [tours]).problems, 'Metra', 'BNSF Express');
});
test('a service in two entries, or in an entry and left out, is a problem', () => {
  problem(assign(madeUp, [...entries, { en: 'Express', type: 'icr', take: [{ agency: 'Metra', route: 'BNSF Express' }] }], [tours]).problems, 'Metra', 'BNSF Express', 'Express');
  problem(assign(madeUp, entries, [tours, { agency: 'Metra', route: 'HC', why: 'x.', source: 'https://example.org' }]).problems, 'Metra', 'HC');
});
test('a take or a left-out item that names no service is a problem', () => {
  problem(assign(madeUp, [...entries, { en: 'Ghost', type: 'icr', take: [{ agency: 'Metra', route: 'Ghost' }] }], [tours]).problems, 'Ghost');
  problem(assign(madeUp, entries, [tours, { agency: 'Nobody', why: 'x.', source: 'https://example.org' }]).problems, 'Nobody');
});
test('a line the official data lacks takes its service from OpenStreetMap, and is listed apart', () => {
  const brightline = { en: 'Brightline', type: 'cr', take: [{ osm: { name: 'Brightline', operator: 'Brightline' } }] };
  const mixed = { ...entries[1], take: [...entries[1].take, { osm: { name: 'Heritage Corridor extension' } }] };
  const { lines, osmOnly, problems } = assign(madeUp, [entries[0], mixed, entries[2], brightline], [tours]);
  assert.deepEqual(problems, []);
  assert.deepEqual(lines.map(l => l.en), ['Metra BNSF Line', 'Metra Heritage Corridor', 'Amtrak Cascades']);
  assert.deepEqual(lines[1].osm, [{ name: 'Heritage Corridor extension' }]);
  assert.deepEqual(osmOnly.map(l => [l.en, l.osm]), [['Brightline', [{ name: 'Brightline', operator: 'Brightline' }]]]);
  problem(assign(madeUp, [...entries, { en: 'Nameless', type: 'icr', take: [{ osm: { operator: 'X' } }] }], [tours]).problems, 'Nameless', 'without a name');
});
test('a closed line that the official data lacks can be left out, but only if the data really lacks it', () => {
  assert.deepEqual(assign(madeUp, entries, [tours, { agency: 'Metra', route: 'Gone', official: false, why: 'x.', source: 'https://example.org' }]).problems, []);
  problem(assign(madeUp, entries.slice(1), [tours, { agency: 'Metra', route: 'BNSF', official: false, why: 'x.', source: 'https://example.org' }]).problems, 'Metra BNSF', 'not in the official data');
});
test('a left-out service with no reason or no source is a problem', () => {
  problem(assign(madeUp, entries, [{ ...tours, why: '' }]).problems, 'Tours');
  problem(assign(madeUp, entries, [{ ...tours, source: undefined }]).problems, 'Tours');
});
test('an end must be a US station on the service', () => {
  const ending = end => assign(madeUp, entries.map(e => e.end ? { ...e, end } : e), [tours]).problems;
  assert.deepEqual(ending('Seattle'), []);
  problem(ending('Vancouver'), 'Amtrak Cascades', 'Vancouver');      // Vancouver, BC is on it but not in the US; Vancouver, WA is not on it
  problem(ending('Portland'), 'Amtrak Cascades', 'Portland');
});

// The real line table.
const usRows = fs.readFileSync(new URL('../tools/us/official.tsv', import.meta.url), 'utf8').trim().split('\n').map(r => r.split('\t'));
test('every official service is on the map once or left out for a reason', () => {
  assert.deepEqual(assign({ services: usRows.map(([agency, route]) => ({ agency, route })) }, lines, leftOut).problems, []);
  for (const x of leftOut) { assert.match(x.why, /^[A-Z].*\.$/, x.agency); assert.match(x.source, /^https:\/\//, x.agency); }
});
test('line names are unique within a type, and every type is a layer or a system', () => {
  for (const l of lines) {
    assert.ok(['hsr', 'cr', 'icr'].includes(l.type) || Object.hasOwn(systems, l.type), `${l.en}: ${l.type}`);
    assert.match(l.en, /^[\x20-\x7e]+$/);
    if (l.wikidata) assert.match(l.wikidata, /^Q\d+$/, l.en);
  }
  assert.equal(new Set(lines.map(l => l.type + '\t' + l.en)).size, lines.length);
  assert.equal(lines.filter(l => l.wikidata).length, Object.keys(WIKIDATA).length, 'a Wikidata key names no line');
  assert.equal(new Set(Object.values(WIKIDATA)).size, Object.keys(WIKIDATA).length, 'two lines share a Wikidata item');
  assert.deepEqual(lines.filter(l => l.type === 'hsr').map(l => l.en), ['Acela']);
  assert.deepEqual(lines.filter(l => l.end).map(l => [l.en, l.end]), [['Adirondack', 'Rouses Point'], ['Amtrak Cascades', 'Bellingham'], ['Maple Leaf', 'Niagara Falls']]);
});
test('every system has lines, a name, a city, a colour of its own and a camera', () => {
  for (const [key, s] of Object.entries(systems)) {
    assert.ok(lines.some(l => l.type === key), key);
    assert.ok(s.name.en && s.city.en, key);
    assert.match(s.color, /^#[0-9a-f]{6}$/, key);
    assert.ok(s.at[0] > -170 && s.at[0] < -60 && s.at[1] > 17 && s.at[1] < 50 && s.distance >= 40, key);
    for (const id of [s.wikidata, s.city.wikidata]) if (id) assert.match(id, /^Q\d+$/, key);
  }
  for (const f of [s => s.color, s => s.name.en]) assert.equal(new Set(Object.values(systems).map(f)).size, Object.keys(systems).length);
});
test('changes name lines of the map, with a date and a source', () => {
  for (const c of changes) {
    assert.ok(lines.some(l => l.en === c.en && l.type === c.type), c.en);
    assert.ok(['extended', 'suspended'].includes(c.kind), c.kind);
    assert.match(c.date, /^(\d{4}(-\d\d){0,2})?$/); assert.ok(c.date <= '2026-12-22', c.en);
  }
});
const usDownloads = new URL('../downloads/us/', import.meta.url);
test('on the full federal data every service is placed and every end is a US station on its line', { skip: !fs.existsSync(new URL('amtrak-routes.geojson', usDownloads)) && 'needs the downloads' }, () => {
  const all = readOfficial(fileURLToPath(usDownloads)), { lines: placed, osmOnly, problems } = assign(all, lines, leftOut);
  assert.deepEqual(problems, []);
  assert.equal(placed.length + osmOnly.length, lines.length);
  for (const l of placed.filter(l => l.end)) assert.ok(endStation(l.services[0], all.amtrakStations, l.end), l.en);
});

// Lines being built.
const wayOf = (id, tags, ...points) => ({ id, tags, points });
test('a line being built takes the construction ways in its box, by name if it gives one', () => {
  const ways = [
    wayOf(1, { railway: 'construction', name: 'Red Line' }, [0.1, 0.1], [0.2, 0.1]), wayOf(2, { railway: 'construction', name: 'Red Line' }, [5, 5], [5.1, 5]),
    wayOf(3, { railway: 'construction', name: 'Yard' }, [0.3, 0.1], [0.4, 0.1]), wayOf(4, { railway: 'light_rail', name: 'Red Line' }, [0.5, 0.1], [0.6, 0.1]),
    wayOf(5, { railway: 'subway', construction: 'subway', name: 'Red Line' }, [0.7, 0.1], [0.8, 0.1]),
  ];
  const ids = (...selectors) => waysForBuilding({ ways: selectors }, ways).map(w => w.id);
  assert.deepEqual(ids({ within: [0, 0, 1, 1] }), [1, 3, 5]);
  assert.deepEqual(ids({ within: [0, 0, 1, 1], name: 'Red Line' }), [1, 5]);
  assert.deepEqual(ids({ within: [0, 0, 1, 1], except: ['Yard'] }), [1, 5]);
  assert.deepEqual(ids({ name: 'Red Line' }), [1, 2, 5]);
  assert.deepEqual(ids({ name: 'Red Line', exceptIds: [2] }), [1, 5]);
  assert.deepEqual(ids({ within: [0, 0, 1, 1], name: 'Red Line', mappedAsOpen: true }), [1, 4, 5], 'track of an unopened line that is not tagged as construction');
  assert.throws(() => ids({ mappedAsOpen: true, within: [0, 0, 1, 1] }), /name/, 'without a name it would take every open line');
});
test('two tracks side by side of a line being built are drawn and measured once', () => {
  const track = lat => Array.from({ length: 11 }, (_, i) => [i / 100, lat]);
  const [route] = buildingRoutes([{ en: 'Test Line', ways: [{ name: 'Test Line' }] }], [
    wayOf(1, { railway: 'construction', name: 'Test Line' }, ...track(0)), wayOf(2, { railway: 'construction', name: 'Test Line' }, ...track(0.00004)),
  ]);
  assert.ok(Math.abs(route.length - 11120) < 200, `${route.length} m`);
  assert.throws(() => buildingRoutes([{ en: 'Ghost', ways: [{ name: 'Ghost' }] }], []), /Ghost: no construction ways/);
});
test('every line being built has a source, a note in three languages and what it becomes', () => {
  assert.equal(new Set(buildings.map(b => b.en)).size, buildings.length);
  for (const b of [...buildings, ...withoutRoute]) assert.match(b.source, /^https:\/\//, b.en);
  for (const b of buildings) {
    assert.ok(!lines.some(l => l.en === b.en), `${b.en} is also the name of an open line`);
    assert.ok(['hsr', 'cr', 'icr', 'met'].includes(b.becomes) && b.short && b.kind && b.ways.length, b.en);
    assert.match(b.color, /^#[0-9a-f]{6}$/, b.en);
    assert.match(b.note.en, /^[A-Z].*\.$/, b.en);
    for (const l of ['zh', 'ja']) assert.match(b.note[l], /。$/, b.en);
  }
  for (const b of withoutRoute) assert.match(b.why, /^[A-Z].*\.$/, b.en);
});
const tracks = path.join(DOWNLOADS, FILES.tracks);
test('every line being built has a route without an unexplained gap over 1 km', { skip: !fs.existsSync(tracks) && 'needs the downloads' }, () => {
  const routes = buildingRoutes(buildings, readWays(tracks));
  assert.deepEqual(gapProblems(routes), []);
  for (const r of routes) assert.ok(r.length > 2000, `${r.en}: ${r.length} m is not a route`);
});

// Names in Chinese and Japanese.
test('a name comes from zh-hans, then zh, else stays in English', () => {
  const name = namesFrom({ Q1: { 'zh-hans': '甲', zh: '乙', ja: 'コウ' }, Q2: { zh: '乙' }, Q3: { en: 'Three' } });
  assert.equal(name('Q1', 'zh', 'One'), '甲');
  assert.equal(name('Q2', 'zh', 'Two'), '乙');
  assert.equal(name('Q1', 'ja', 'One'), 'コウ');
  assert.equal(name('Q2', 'ja', 'Two'), 'Two');
  assert.equal(name('Q3', 'zh', 'Three'), 'Three');
  assert.equal(name(undefined, 'zh', 'None'), 'None');
  assert.equal(name('Q1', 'en', 'One'), 'One');
  assert.throws(() => name('Q9', 'zh', 'Nine'), /Q9.*Nine/, 'an id that was never fetched');
});
test('names are in simplified characters and without the note in brackets that tells articles apart', () => {
  const name = namesFrom({ Q1: { zh: '紐約地鐵', ja: 'カーディナル (列車)' }, Q2: { 'zh-hans': '岩島線（芝加哥）', ja: 'ブルー・ライン（ダラス高速運輸公社）' } });
  assert.equal(name('Q1', 'zh', 'x'), '纽约地铁');
  assert.equal(name('Q1', 'ja', 'x'), 'カーディナル');
  assert.equal(name('Q2', 'zh', 'x'), '岩岛线');
  assert.equal(name('Q2', 'ja', 'x'), 'ブルー・ライン');
});
test('an override wins over a label, and can keep the English name', () => {
  const name = namesFrom({ Q1: { zh: '错', ja: 'ゴ' } }, { Q1: { zh: '对', ja: null, why: 'x' } }, { 'Red Line': { zh: '红线', ja: null } });
  assert.equal(name('Q1', 'zh', 'One'), '对');
  assert.equal(name('Q1', 'ja', 'One'), 'One');
  assert.equal(name('Q1', 'zh', 'Red Line'), '红线', 'a name that several systems use is the same everywhere');
  assert.equal(name(undefined, 'ja', 'Red Line'), 'Red Line');
});
test('every override has a reason and a use, and names that lines share are settled in one place', () => {
  const ids = labelIds();
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^Q\d+$/);
  for (const [id, o] of Object.entries(overrides)) { assert.ok(ids.includes(id), id); assert.match(o.why, /^[A-Z].*\.$/, id); }
  const count = new Map();
  for (const l of [...lines, ...buildings]) count.set(l.en, (count.get(l.en) ?? 0) + 1);
  for (const [en, n] of count) if (n > 1) assert.ok(Object.hasOwn(shared, en), `${en} names ${n} lines`);
  for (const s of Object.values(systems)) for (const id of [s.wikidata, s.city.wikidata]) if (id) assert.ok(ids.includes(id), id);
  assert.equal(Object.keys(states).length, 52);
  for (const inset of ['Alaska', 'Hawaii', 'Puerto Rico']) assert.ok(states[inset]);
});
const labelFile = new URL('../downloads/us/wikidata.json', import.meta.url);
test('every id has been fetched, and no Chinese name keeps a traditional character', { skip: !fs.existsSync(labelFile) && 'needs the Wikidata labels' }, () => {
  const labels = JSON.parse(fs.readFileSync(labelFile, 'utf8')), name = namesFrom(labels), decoder = new TextDecoder('gbk'), simple = new Set();
  // The 6,763 characters of GB 2312, the basic simplified set, are rows B0 to F7 of GBK.
  for (let a = 0xb0; a <= 0xf7; a++) for (let b = 0xa1; b <= 0xfe; b++) simple.add(decoder.decode(Uint8Array.of(a, b)));
  for (const id of labelIds()) for (const c of name(id, 'zh', 'English')) if (/\p{Script=Han}/u.test(c)) assert.ok(simple.has(c), `${id}: ${c} in ${name(id, 'zh', 'English')}`);
  for (const [name, id] of Object.entries(states)) assert.equal(labels[id].en, name);
});
test('the table of simplified characters has pairs only', () => {
  assert.equal([...simplified].length % 2, 0);
});

// Notes.
const english = (id, language, en) => language === 'en' ? en : `${language}:${en}`;
test('a note gives the operator, the length, the stations and the lines on the same track', () => {
  const entry = { en: 'Test Train', type: 'cr', take: [{ agency: 'Amtrak', route: 'Test Train' }, { agency: 'City of Portland', route: 'x' }] };
  const other = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff', 'Gg'].map(en => ({ en, type: 'cr', wikidata: 'Q1' }));
  assert.deepEqual(noteFor(entry, { length: 3645123, stations: 32 }, other.slice(0, 2), english), {
    en: 'Amtrak; 3,645 km, 32 stations. Shares track with Aa and Bb.',
    zh: 'zh:Amtrak，3,645公里，32站。与zh:Aa、zh:Bb共用轨道。',
    ja: 'ja:Amtrak。3,645 km、32駅。ja:Aa、ja:Bbと線路を共用しています。',
  });
  assert.match(noteFor(entry, { length: 9940, stations: 1 }, other.slice(0, 1), english).en, /; 9\.9 km, 1 station\. Shares track with Aa\.$/);
  assert.match(noteFor(entry, { length: 99960, stations: 2 }, [], english).en, /; 100 km, 2 stations\.$/);
  const many = noteFor(entry, { length: 5000, stations: 2 }, other, english);
  assert.match(many.en, /with Aa, Bb, Cc, Dd, Ee and 2 more\.$/);
  assert.match(many.zh, /zh:Ee等7条线路共用轨道。$/);
  assert.match(many.ja, /ja:Eeなど7路線と線路を共用しています。$/);
  assert.match(noteFor({ ...entry, take: [{ osm: { name: 'Nobody Knows' } }] }, { length: 5000, stations: 2 }, [], english).en, /^5\.0 km, 2 stations\.$/, 'no operator known');
  assert.throws(() => noteFor(entry, { stations: 2 }, [], english), /Test Train/);
});
test('the length, stations and shared track of every line come from the drawn stretches', () => {
  const at = (services, from, to) => ({ services, points: [[from, 0], [to, 0]] });      // 0.01 degrees are 1.1 km
  const [a, b, c, d] = ['A', 'B', 'C', 'D'].map(en => ({ en, type: 'cta' }));
  const stats = statsFor({ entries: [a, b, c, d], stretches: [at([0, 1], 0, 0.01), at([0, 2], 0.01, 0.04), at([0], 0.04, 0.05), at([0, 3], 0.05, 0.051)], places: { x: { lines: [0, 1] }, y: { lines: [0] } } });
  assert.ok(Math.abs(stats[0].length - 5671) < 20, `${stats[0].length} m`);
  assert.deepEqual(stats.map(s => s.stations), [2, 1, 0, 0]);
  assert.deepEqual(stats.map(s => s.sharing), [[c, b], [a], [a], []], 'the longest first, without the 0.1 km at a junction');
});
test('lines drawn as one that run on tracks of their own are not said to share track', () => {
  const entries = ['L', 'T1', 'T2'].map(en => ({ en, type: 'septa' })).concat({ en: 'L', type: 'elsewhere' });
  const stats = statsFor({ entries, stretches: [{ services: [0, 1, 2, 3], points: [[0, 0], [0.02, 0]] }], places: {} });
  assert.deepEqual(stats.map(s => s.sharing.length), [1, 2, 2, 3]);
  for (const { type, one, other, source } of ownTracks) {
    for (const en of [...one, ...other]) assert.ok(lines.some(l => l.type === type && l.en === en), `${en} (${type})`);
    assert.match(source, /^https:/);
  }
});
test('a line shared across systems is named with its system', () => {
  const entry = { en: 'Test', type: 'cta', take: [{ agency: 'Chicago Transit Authority', route: 'x' }] };
  assert.match(noteFor(entry, { length: 5000, stations: 2 }, [{ en: 'Red Line', type: 'cta' }, { en: 'Red Line', type: 'mbta' }], english).en, /with Red Line and Red Line \(MBTA subway\)\.$/);
});
test('a line being built has its own note and the length drawn', () => {
  const note = noteFor({ en: 'New Line', becomes: 'met', type: 'uc', note: { en: 'Opens one day.', zh: '有一天开通。', ja: 'いつか開業します。' } }, { length: 7730 }, [], english);
  assert.deepEqual(note, { en: 'Opens one day. 7.7 km shown.', zh: '有一天开通。本图所示长度为7.7公里。', ja: 'いつか開業します。地図上の延長は7.7 kmです。' });
});
test('every sentence is about a line of the map, in three languages, with a date and a source', () => {
  for (const n of sentences) {
    const about = `${n.en} (${n.type})`;
    assert.ok(lines.some(l => l.en === n.en && l.type === n.type), about);
    assert.ok(['opened', 'extended', 'changed', 'suspended', 'onward', 'includes', 'about'].includes(n.kind), about);
    assert.match(n.what.en, /^[A-Z].*\.$/, about);
    for (const l of ['zh', 'ja']) assert.match(n.what[l], /。$/, about);
    assert.match(n.source, /^https:\/\//, about);
    if (['opened', 'extended'].includes(n.kind)) assert.match(n.date, /^202[56]-\d\d-\d\d$/, about);
  }
  for (const c of changes) assert.ok(sentences.includes(c));
  for (const l of lines.filter(l => l.end)) assert.ok(sentences.some(n => n.kind === 'onward' && n.en === l.en), `${l.en} goes on into Canada`);
  assert.ok(sentences.some(n => n.en === 'Acela'));
  const line = lines.find(l => l.type === 'jacksonville');
  assert.ok(noteFor(line, { length: 4000, stations: 8 }, [], english).en.endsWith(changes.find(c => c.type === 'jacksonville').what.en));
});
test('only lines that opened in 2025 or 2026 are new, not those that grew', () => {
  assert.deepEqual(lines.filter(isRecent).map(l => l.en).sort(), ['B Line', 'DART Silver Line', 'Mardi Gras Service']);
  for (const en of ['2 Line', 'MBTA Fall River/New Bedford Line']) assert.equal(isRecent(lines.find(l => l.en === en)), false, en);
  assert.equal(isRecent(lines.find(l => l.en === 'B Line' && l.type === 'lametro')), false);
});
test('every line has an operator, or is known to have none in the note', () => {
  const none = lines.filter(l => /^[\d.]+ km/.test(noteFor(l, { length: 5000, stations: 2 }, [], english).en)).map(l => l.en);
  assert.deepEqual(none, ['Angels Flight']);
  const used = new Set(lines.flatMap(l => l.take.flatMap(t => t.agency ?? [t.osm.network, t.osm.operator, t.osm.name])));
  for (const name of Object.keys(operators)) assert.ok(used.has(name), name);
});

// Figures and text.
const square = (w, s, e, n) => [[w, s], [w, n], [e, n], [e, s], [w, s]];
const small = {
  entries: [{ en: 'Long', type: 'cr' }, { en: 'Red', type: 'cta' }, { en: 'Blue', type: 'cta' }, { en: 'Lost', type: 'uc', becomes: 'met' }],
  stretches: [
    { layer: 'cr', services: [0], points: [[0.5, 0], [1.5, 0]] },
    { layer: 'cta', services: [1, 2], points: [[0.1, 0.1], [0.2, 0.1]] }, { layer: 'cta', services: [2], points: [[0.2, 0.1], [0.4, 0.1]] },
  ],
  places: { a: { at: [0.5, 0], lines: [0] }, b: { at: [1.5, 0], lines: [0] }, c: { at: [0.1, 0.1], lines: [1, 2] }, d: { at: [2.0005, 0], lines: [0] } },
  areas: [{ name: 'West', rings: [square(0, -1, 1, 1)] }, { name: 'East', rings: [square(1, -1, 2, 1)] }, { name: 'Empty', rings: [square(5, -1, 6, 1)] }],
};
const rowsOf = rows => rows.map(([value, colour]) => [value, colour]);
test('figures count track once per layer, for the whole map, each state, region and system', () => {
  const f = figures({ ...small, regions: [{ id: 'here', area: square(0, 0.05, 0.3, 1) }] });
  assert.deepEqual(rowsOf(f.all), [['145 km', 'pink'], ['3', 'sky'], ['4', 'sky']]);
  assert.deepEqual(rowsOf(f['p-West']), [['89 km', 'pink'], ['3', 'sky'], ['2', 'sky']]);
  assert.deepEqual(rowsOf(f['p-East']), [['56 km', 'pink'], ['1', 'sky'], ['2', 'sky']], 'with the station just outside the outline');
  assert.deepEqual(rowsOf(f.here), [['22 km', 'pink'], ['2', 'sky'], ['1', 'sky']]);
  assert.deepEqual(rowsOf(f['c-cta']), [['33.4 km', 'cta'], ['2', 'cta'], ['1', 'cta']]);
  assert.equal(f['p-Empty'].length, 1);
  assert.equal(f['p-Empty'][0][0], '0');
  assert.match(f['p-Empty'][0][2].en, /^No passenger rail/);
  assert.deepEqual(Object.keys(f).filter(k => k.startsWith('c-')), ['c-cta'], 'a system without lines has none');
  for (const rows of Object.values(f)) for (const [, , t] of rows) { assert.match(t.en, /on this map/); assert.match(t.zh, /本图/); assert.match(t.ja, /地図/); }
});
test('track over water counts for the state it came from', () => {
  const f = figures({ ...small, regions: [], stretches: [{ layer: 'cr', services: [0], points: [[1.5, 0], [2.5, 0]] }] });
  assert.equal(f['p-East'][0][0], '111 km');
});
test('the text is there in three languages, and the regions have a camera and an area', () => {
  for (const text of [title, subtitle, asOf, about, footer, ...Object.values(layers), ...Object.values(buildingKinds), ...regions.map(r => r.name)]) for (const l of ['en', 'zh', 'ja']) assert.ok(text[l], text.en);
  for (const b of buildings) assert.ok(buildingKinds[b.kind], b.kind);
  assert.deepEqual(Object.keys(layers), ['hsr', 'cr', 'icr', 'met', 'uc']);
  assert.deepEqual(regions.map(r => r.name.en), ['Northeast Corridor', 'Chicago', 'San Francisco Bay Area', 'Southern California']);
  for (const r of regions) { assert.ok(insideOf(r.area)(r.at), r.id); assert.deepEqual(r.area[0], r.area.at(-1)); assert.ok(r.distance && r.tilt); }
});
test('the footer and the sources credit and link every provider', () => {
  for (const l of ['en', 'zh', 'ja']) {
    assert.match(footer[l], /<a href="https:\/\/www\.openstreetmap\.org\/copyright">© OpenStreetMap contributors<\/a>/);
    const list = sourcesFor(l, english);
    for (const credit of ['Amtrak', 'Bureau of Transportation Statistics', 'Federal Railroad Administration', 'U.S. Census Bureau']) { assert.ok(footer[l].includes(credit), credit); assert.ok(list.includes(credit), credit); }
    assert.ok(list.includes('ODbL') && list.includes('CC BY 3.0'));
    for (const n of [...sentences, ...buildings]) assert.ok(list.includes(`href="${n.source.replaceAll('&', '&amp;')}"`), n.en);
    assert.equal(list.split('<li>').length, list.split('</li>').length);
  }
});
