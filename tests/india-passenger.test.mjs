import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { groupStations, readInventory, readRoute, readSources, validateInventory, validateMatches, validateService, stopsOnTrack, validateSchedule } from '../tools/india/adapter.mjs';
import { lengthOf, metres } from '../tools/routes/geo.mjs';

const source = 'https://example.com/passenger-timetable';
const service = {
  id: 'example', mode: 'intercity', status: 'open', publicYearRound: true, officialRef: source,
  stops: [{ id: 'one' }, { id: 'two' }, { id: 'three' }],
};

test('India accepts documented year-round public passenger service', () => {
  assert.doesNotThrow(() => validateService(service));
  assert.throws(() => validateService({ ...service, officialRef: '' }), /evidence/);
});

test('India excludes non-operating, freight and seasonal services', () => {
  for (const overrides of [
    { status: 'construction' }, { status: 'closed' }, { status: 'suspended' },
    { mode: 'freight' }, { publicYearRound: false },
  ]) {
    assert.throws(() => validateService({ ...service, ...overrides }), /operating passenger/);
  }
});

test('India inventory requires documented partial and omitted entries', () => {
  const inventory = {
    asOf: '2026-12-29',
    entries: [{ id: 'example', kind: 'corridor', name: 'Example', source, status: 'partial', reason: 'Unverified branch' }],
  };
  assert.doesNotThrow(() => validateInventory(inventory));
  assert.throws(() => validateInventory({ ...inventory, entries: [{ ...inventory.entries[0], reason: '' }] }), /reason/);
  assert.throws(() => validateInventory({
    ...inventory, entries: [{ ...inventory.entries[0], status: 'omitted', source: '' }],
  }), /source/);
});

test('India releases only full track matches with the reviewed station order', () => {
  const match = { id: 'example', source: 'osm', stops: ['one', 'two', 'three'], parts: 1 };
  assert.doesNotThrow(() => validateMatches([service], [match]));
  assert.throws(() => validateMatches([service], []), /example.*match/);
  assert.throws(() => validateMatches([service], [{ ...match, stops: ['one', 'three'] }]), /example.*stops/);
  assert.throws(() => validateMatches([service], [{ ...match, stops: ['three', 'two', 'one'] }]), /example.*stops/);
});

const osm = (() => {
  const node = (id, name, lon) => ({ type: 'node', id, lon, lat: 20, tags: { name: 'x', 'name:en': name } });
  const way = (id, nodes, tags) => ({ type: 'way', id, nodes, tags: { railway: 'rail', ...tags },
    geometry: nodes.map(n => ({ lon: 70 + n / 100, lat: 20 })) });
  const member = (type, ref, role = '') => ({ type, ref, role });
  return {
    nodes: new Map([[1, node(1, 'One (Pink Line)', 70.01)], [2, node(2, 'Two', 70.02)], [3, node(3, 'Three', 70.03)]]),
    ways: new Map([[10, way(10, [1, 2])], [11, way(11, [2, 3], { service: 'siding' })]]),
    connectors: [way(12, [2, 4]), way(13, [3, 4], { usage: 'freight' }), way(14, [8, 9])],
    relation: { id: 5, members: [member('node', 1, 'stop_entry_only'), member('node', 2, 'stop'),
      member('node', 3, 'stop_exit_only'), member('way', 10), member('way', 11), member('way', 99, 'platform')] },
  };
})();
const reviewed = { relation: 5, stops: ['One', 'Two', 'Three'] };

test('India keeps the reviewed stops of a relation in order and rejects a changed relation', () => {
  const route = readRoute(reviewed, osm);
  assert.deepEqual(route.stops.map(s => [s.id, s.name]), [['1', 'One'], ['2', 'Two'], ['3', 'Three']]);
  assert.throws(() => readRoute({ ...reviewed, stops: ['One', 'Three', 'Two'] }, osm), /5.*stops/);
  assert.throws(() => readRoute({ ...reviewed, stops: ['One', 'Two'] }, osm), /5.*stops/);
});

test('India drops a station that is not open only with a recorded reason', () => {
  const closed = { ...reviewed, stops: ['One', 'Three'], notOpen: { Two: 'Opening in 2027' } };
  assert.deepEqual(readRoute(closed, osm).stops.map(s => s.name), ['One', 'Three']);
  assert.throws(() => readRoute({ ...closed, notOpen: { Two: '' } }, osm), /reason/);
  assert.throws(() => readRoute({ ...closed, notOpen: { Two: 'x', Four: 'x' } }, osm), /Four/);
});

test('India fills a relation gap only with passenger track inside its reviewed boxes', () => {
  assert.deepEqual(readRoute(reviewed, osm).ways.map(w => w.id), [10, 11]);
  const route = readRoute({ ...reviewed, connect: [[70, 19, 70.045, 21]] }, osm);
  assert.deepEqual(route.ways.map(w => w.id), [10, 11, 12]);
  assert.deepEqual(route.serviceTracks, [11]);
});

test('India counts one station for the same name nearby and two for the same name far away', () => {
  const stop = (id, name, lon) => ({ id, name, point: [lon, 20] });
  const { places, stationOf } = groupStations([
    { family: 'a', stops: [stop('1', 'Central', 70), stop('2', 'Park', 70.1)] },
    { family: 'a', stops: [stop('3', 'Central', 70.001), stop('4', 'Park', 70.2)] },
    { family: 'b', stops: [stop('5', 'Central', 70.001)] },
  ]);
  assert.equal(stationOf('a', '1'), stationOf('a', '3'));
  assert.notEqual(stationOf('a', '2'), stationOf('a', '4'));
  assert.notEqual(stationOf('a', '1'), stationOf('b', '5'));
  assert.equal(Object.keys(places).length, 4);
});

test('India rejects relations and stops that OpenStreetMap marks as not in public service', () => {
  const tagged = tags => ({ ...osm, relation: { ...osm.relation, tags } });
  assert.doesNotThrow(() => readRoute(reviewed, tagged({ service: 'commuter' })));
  for (const tags of [{ state: 'construction' }, { state: 'proposed' }, { service: 'tourism' }, { route: 'construction' },
    { usage: 'freight' }, { passenger: 'no' }]) assert.throws(() => readRoute(reviewed, tagged(tags)), /5.*public service/);
  const nodes = new Map(osm.nodes);
  nodes.set(2, { ...nodes.get(2), tags: { ...nodes.get(2).tags, construction: 'yes' } });
  assert.throws(() => readRoute(reviewed, { ...osm, nodes }), /Two.*not open/);
  assert.doesNotThrow(() => readRoute({ ...reviewed, stops: ['One', 'Three'], notOpen: { Two: 'Opening in 2027' } }, { ...osm, nodes }));
});

test('India leaves out track that OpenStreetMap marks for freight trains', () => {
  const ways = new Map(osm.ways);
  ways.set(11, { ...ways.get(11), tags: { railway: 'rail', 'railway:traffic_mode': 'freight' } });
  assert.deepEqual(readRoute(reviewed, { ...osm, ways }).ways.map(w => w.id), [10]);
  assert.deepEqual(readRoute({ ...reviewed, allowTrack: { 11: 'The passenger relation uses it' } }, { ...osm, ways }).ways.map(w => w.id), [10, 11]);
  assert.throws(() => readRoute({ ...reviewed, allowTrack: { 11: '' } }, { ...osm, ways }), /reason/);
});

test('India finds a stop that the matched track does not reach', () => {
  const stops = [[70, 20], [70.01, 20], [70.02, 20.01]].map((point, i) => ({ id: String(i), stationId: 's' + i, point }));
  assert.deepEqual(stopsOnTrack(stops, [[[70, 20], [70.02, 20]]], 30), ['s0', 's1']);
});

test('India shows one station where same-name stops of a network lie within 1 km', () => {
  const near = (id, lon) => ({ family: 'rail', stops: [{ id, name: 'Terminus', point: [lon, 20] }] });
  const routes = [near('1', 70), near('2', 70.0055)];
  assert.equal(Object.keys(groupStations(routes).places).length, 2);
  assert.equal(Object.keys(groupStations(routes, [{ family: 'rail', name: 'Terminus' }]).places).length, 1);
  const { map } = published(), seen = new Map();
  for (const line of map.lines) for (const s of line.stops) {
    const id = Array.isArray(s) ? s[0] : s, [lon, lat, name] = map.places[id];
    const key = (['icr', 'cr', 'rrts'].includes(line.type) ? 'rail' : line.type) + '/' + name;
    for (const [other, point] of seen.get(key) ?? []) {
      assert(other === id || metres(point, [lon, lat]) > 1000, key + ' is shown twice');
    }
    seen.set(key, [...seen.get(key) ?? [], [id, [lon, lat]]]);
  }
});

const file = path => new URL('../' + path, import.meta.url);
function published() {
  const texts = {};
  let map;
  const RailMaps = { add(data) { map = data; }, addText(id, language, data) { texts[language] = data; } };
  for (const name of ['map', 'zh', 'ja']) {
    runInNewContext(readFileSync(file('data/india/' + name + '.js'), 'utf8'), { RailMaps });
  }
  return { map: JSON.parse(JSON.stringify(map)), texts };
}
const registry = () => runInNewContext(readFileSync(file('js/maps.js'), 'utf8') + '\nRailMaps', { URLSearchParams });
const [sources, inventory] = await Promise.all([readSources(), readInventory()]);

test('India is listed as a preview and does not change the default map', () => {
  const maps = registry(), india = maps.maps.find(m => m.id === 'india');
  assert.deepEqual({ ...india, languages: [...india.languages] }, { id: 'india', name: 'India', short: 'India',
    folder: 'data/india', languages: ['zh', 'ja'], preview: true, listed: true });
  assert.equal(maps.choose('').id, 'china');
  assert.equal(maps.choose('?map=india').id, 'india');
  assert(maps.visibleMaps(maps.maps, 'china').includes(india));
  for (const [language, name] of [['en', 'India'], ['zh', '印度'], ['ja', 'インド']]) {
    let record;
    runInNewContext(readFileSync(file('lang/' + language + '.js'), 'utf8'), { RailMaps: { addLanguage(id, r) { record = r; } } });
    assert.equal(record.ui.India, name);
  }
});

test('India fills a phone screen while maps without their own limit keep the old distance', () => {
  const { frame } = registry(), { view } = published().map;
  const phone = frame(view, 390, 540), focal = 540 / (2 * Math.tan(Math.PI / 8));
  const shown = 390 * phone.whole.distance / focal;
  assert(shown >= 2700 && shown <= 3600, 'shows ' + shown + ' km across');
  assert(view.near.r1 > phone.whole.distance);
  const { mobileMinDistance, ...plain } = view;
  assert.equal(frame(plain, 390, 540).whole.distance, 12000);
});

test('Every published India line traces to an inventory entry and service evidence', () => {
  validateInventory(inventory);
  const { map } = published();
  const entries = new Map(inventory.entries.map(e => [e.id, e]));
  assert.deepEqual(map.lines.map(l => l.type + l.name).sort(),
    [...new Set(sources.services.map(s => s.layer + s.name))].sort());
  assert(map.lines.every(line => line.status === 'open' && line.stops.length >= 2 && line.path.length));
  const used = new Set();
  for (const { relation, inventory: id, evidence, stops } of sources.services) {
    assert(entries.has(id) && entries.get(id).status !== 'omitted', relation + ' has no mapped entry');
    assert.match(sources.evidence[evidence].url, /^https:/);
    assert(stops.length >= 2);
    used.add(id);
  }
  for (const { id, status } of inventory.entries) assert.equal(used.has(id), status !== 'omitted', id);
});

test('India publishes the reviewed stops of each line in order', () => {
  const { map } = published();
  const names = line => line.stops.map(s => map.places[Array.isArray(s) ? s[0] : s][2]);
  for (const { layer, name, stops } of sources.services) {
    const shown = names(map.lines.find(l => l.type === layer && l.name === name));
    // A loop or a second call at the same station is listed once.
    assert.deepEqual(shown, [...new Set(stops)], name);
  }
  assert(!Object.values(map.places).some(([, , name]) => ['Khemnichak', 'Balewadi Phata', 'Balewadi High Street'].includes(name)));
});

test('India metro and rapid rail reach the approved coverage', () => {
  const cities = new Set(sources.services.filter(s => s.mode === 'subway').map(s => s.layer));
  assert(cities.size >= 3);
  assert(sources.services.some(s => s.layer === 'rrts' && s.stops.includes('Meerut South')));
});

const trains = sources.services.filter(s => ['icr', 'cr'].includes(s.layer));

test('India intercity trains connect the five approved anchors', () => {
  const intercity = trains.filter(s => s.layer === 'icr');
  for (const [city, stations] of Object.entries({
    Delhi: ['New Delhi', 'Hazrat Nizamuddin Junction', 'Anand Vihar Terminal'],
    Mumbai: ['Mumbai Central', 'Mumbai CSMT'], Kolkata: ['Howrah Junction'],
    Chennai: ['Chennai Central'], Northeast: ['Guwahati'],
  })) assert(intercity.some(s => s.stops.some(stop => stations.includes(stop))), city);
  assert(trains.some(s => s.layer === 'cr' && s.name.startsWith('Mumbai Western Line')));
});

test('Every India train links to its own schedule page and the timetable limit is published', () => {
  assert(trains.length);
  for (const { train, evidence, name } of trains) {
    assert.match(train, /^\d{5}$/, name);
    assert(sources.evidence[evidence].url.endsWith('/' + train), name);
  }
  assert.match(inventory.timetableLimit, /official timetable could not be opened/i);
  const coverage = readFileSync(file('tools/india/coverage.md'), 'utf8');
  assert(coverage.includes(inventory.timetableLimit));
  for (const { train, evidence } of trains) assert(coverage.includes(`[${train}](${sources.evidence[evidence].url})`), train);
});

test('India figures count shared track once and each station once', () => {
  const { map } = published(), pieces = new Set(), stations = new Set();
  const decode = registry().decodePath;
  for (const line of map.lines) {
    for (const piece of line.path) pieces.add(typeof piece === 'number' ? map.tracks[piece] : piece);
    for (const stop of line.stops) stations.add(Array.isArray(stop) ? stop[0] : stop);
  }
  const km = [...pieces].reduce((sum, piece) => sum + lengthOf(decode(piece)), 0) / 1000;
  const [[length], [count]] = map.figures.all;
  assert(Math.abs(parseFloat(length) - km) / km < .005, length + ' against ' + km);
  assert.equal(count, String(stations.size));
});

test('India labels the preview and links the coverage report and licence in each language', () => {
  const { map, texts } = published();
  assert.equal(map.title, 'India · Passenger rail preview');
  for (const { sources: html } of [map, texts.zh, texts.ja]) {
    assert.match(html, /tools\/india\/coverage\.md/);
    assert.match(html, /OpenStreetMap/);
    assert.match(html, /opendatacommons\.org\/licenses\/odbl/);
  }
  assert(existsSync(file('tools/india/coverage.md')));
  const coverage = readFileSync(file('tools/india/coverage.md'), 'utf8');
  for (const { name, reason } of inventory.entries) {
    assert(coverage.includes(name), name);
    if (reason) assert(coverage.includes(reason), name + ' gap');
  }
  assert(coverage.includes(map.figures.all[0][0]) && coverage.includes(map.figures.all[1][0]));
});

test('India marks a train with unmapped schedule stops as partial and names each one', () => {
  const entry = { id: 'x', status: 'partial', reason: 'OpenStreetMap leaves out Mulund.' };
  const train = { train: '1', inventory: 'x', stops: ['A', 'B'], scheduleStops: 3, missingStops: ['Mulund'] };
  assert.doesNotThrow(() => validateSchedule(train, entry));
  assert.throws(() => validateSchedule(train, { ...entry, status: 'mapped' }), /partial/);
  assert.throws(() => validateSchedule(train, { ...entry, reason: 'Incomplete.' }), /Mulund/);
  assert.throws(() => validateSchedule({ ...train, missingStops: [] }, entry), /3 schedule stops/);
  const entries = new Map(inventory.entries.map(e => [e.id, e]));
  for (const service of sources.services.filter(s => s.train)) validateSchedule(service, entries.get(service.inventory));
});

test('India names the main lines it leaves out and explains its length figure', () => {
  const gaps = inventory.entries.filter(e => e.status === 'omitted').map(e => e.name).join('; ');
  for (const place of ['Ahmedabad', 'Tiruchirappalli', 'Solapur', 'Amritsar', 'Varanasi', 'New Jalpaiguri']) {
    assert(gaps.includes(place), place);
  }
  const { map, texts } = published();
  for (const [html, words] of [[map.about, /parallel/], [texts.zh.about, /并行/], [texts.ja.about, /並行/]]) assert.match(html, words);
});
