import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { read } from '../tools/russia/adapter.mjs';
import { corridors } from '../tools/russia/corridors.mjs';
import { expected, omissions, selection } from '../tools/russia/tables.mjs';
import { traceCorridor } from '../tools/passenger/corridors.mjs';
import { match } from '../tools/passenger/routes.mjs';
import { metres, nearest } from '../tools/routes/geo.mjs';

const cache = new URL('../downloads/russia/selected.json', import.meta.url);
const skip = !existsSync(cache);

// The approved pairs, kept apart from the table they check. Names are the local
// names in OpenStreetMap. Commas separate calls and | separates accepted stations.
const required = {
  'moscow-saint-petersburg': 'Москва-Октябрьская, Тверь, Бологое-Московское, Санкт-Петербург-Главный',
  'moscow-nizhny-novgorod': 'Москва-Ярославская|Восточный вокзал, Владимир, Нижний Новгород-Московский',
  'moscow-voronezh': 'Москва-Пассажирская-Павелецкая, Липецк, Воронеж 1',
  'moscow-bryansk': 'Москва-Пассажирская-Киевская, Сухиничи-Главные, Брянск-Орловский',
  'moscow-rostov': 'Москва-Пассажирская-Казанская, Рязань-2, Лиски, Лихая, Ростов-Главный',
  'moscow-yaroslavl': 'Москва-Ярославская, Александров-1, Ярославль-Главный',
  'moscow-kazan': 'Москва-Пассажирская-Казанская, Муром 1, Канаш, Казань-Пассажирская',
  'saint-petersburg-belgorod': 'Санкт-Петербург-Главный|Санкт-Петербург-Ладожский, Тверь, Орёл, Курск, Белгород',
  'vladivostok-sovetskaya-gavan': 'Владивосток, Хабаровск I, Комсомольск-на-Амуре, Ванино, Советская Гавань-Сортировочная',
  'moscow-chelyabinsk': 'Москва-Пассажирская-Казанская, Рузаевка, Самара, Уфа, Челябинск-Главный',
  'khabarovsk-neryungri': 'Хабаровск I, Белогорск, Сковородино, Тында, Нерюнгри-Пассажирская',
  'grozny-volgograd': 'Грозный, Кизляр, Астрахань 1, Волгоград I',
  'vorkuta-labytnangi': 'Воркута, Сейда, Елецкая, Лабытнанги',
  'moscow-adler': 'Москва-Пассажирская-Казанская, Ростов-Главный, Туапсе-Пассажирская, Сочи, Адлер',
  'moscow-makhachkala': 'Москва-Пассажирская-Павелецкая, Саратов I-Пассажирский, Кизляр, Махачкала',
  'samara-adler': 'Самара, Пенза I, Ростов-Главный, Туапсе-Пассажирская, Сочи, Адлер',
  'kazan-adler': 'Казань-Пассажирская|Казань-2, Саранск, Пенза I, Ростов-Главный, Краснодар-1, Сочи, Адлер',
  'samara-novy-urengoy': 'Самара, Уфа, Челябинск-Главный, Тюмень, Сургут, Ноябрьск 1|Ноябрьск 2, Новый Уренгой',
  'moscow-vladivostok': 'Москва-Ярославская, Екатеринбург-Пассажирский, Новосибирск-Главный, Чита II, Хабаровск I, Владивосток',
  'moscow-murmansk': 'Москва-Октябрьская, Санкт-Петербург-Ладожский, Петрозаводск, Мурманск',
  'moscow-labytnangi': 'Москва-Ярославская, Коноша-1, Котлас-Южный, Печора, Елецкая, Лабытнанги',
  'saint-petersburg-adler': 'Санкт-Петербург-Главный, Тверь, Ростов-Главный, Туапсе-Пассажирская, Сочи, Адлер',
};

test('the release list is exactly the 22 approved pairs', () => {
  const ids = Object.keys(required).sort();
  assert.equal(ids.length, 22);
  assert.deepEqual(corridors.map(row => row.id).sort(), ids);
  assert.deepEqual(expected.filter(row => row.kind === 'corridor').map(row => row.id).sort(),
    ids.map(id => 'corridor-' + id));
});

const sources = JSON.parse(readFileSync(new URL('../tools/russia/sources.json', import.meta.url)));

test('each pair has a dated timetable and a trace', () => {
  for (const { id, number, evidence, trace } of corridors) {
    assert(number?.trim(), id);
    assert.match(evidence.date, /^202[67]-\d\d-\d\d$/, id);
    assert(!Number.isNaN(Date.parse(evidence.date)), id);
    // A page with the calls of the named train on that date, not a ranking or a notice.
    assert.match(evidence.url, /^https:\/\/www\.tutu\.ru\/poezda\/view_d\.php\?np=\w+$/, id);
    assert(sources.evidence[id]?.includes(evidence.url), id);
    assert(trace?.stops.length > 1, id);
    assert(!('corridor-' + id in omissions), id);
  }
});

test('only Moscow–Makhachkala may cross a border, at the two approved places', { skip }, async () => {
  assert.deepEqual(corridors.filter(row => row.trace.borderGaps).map(row => row.id), ['moscow-makhachkala']);
  const { trace: { serviceId, borderGaps } } = corridors.find(row => row.id === 'moscow-makhachkala');
  const { services, places } = await adapter();
  const { stops } = services.find(s => s.id === serviceId);
  assert.deepEqual(borderGaps.map(pair => pair.map(id =>
    places[stops.find(stop => stop.id === id).stationId].name.split(' / ')[0])),
  [['Кайсацкая','Эльтон'],['Эльтон','Верхний Баскунчак']]);
});

const routes = JSON.parse(readFileSync(new URL('../tools/russia/routes.json', import.meta.url)));
const reviewed = [...Object.entries(routes.connectors), ...Object.entries(routes.composed)];

test('extra ways and composed services are explained and selected', () => {
  for (const [id, { ways, evidence }] of reviewed) {
    assert(evidence?.trim(), id);
    assert(ways.every(Number.isSafeInteger) && new Set(ways).size === ways.length, id);
    assert(selection.some(row => row.id === id), id);
  }
  for (const [id, { ref, from, to, operator, stops, donors }] of Object.entries(routes.composed)) {
    assert.match(id, /^composed-[a-z-]+$/);
    assert([ref, from, to, operator].every(text => text?.trim()), id);
    assert(donors.length && donors.every(Number.isSafeInteger), id);
    assert(stops.length > 1 && stops.every(([node, name]) => Number.isSafeInteger(node) && name.trim()), id);
  }
  assert(Object.keys(routes.connectors).every(id => /^\d+$/.test(id)));
});

test('extra ways are extracted as passenger track', { skip }, async () => {
  const byId = new Map((await adapter()).ways.map(way => [way.id, way]));
  for (const [id, { ways }] of reviewed) for (const key of ways) {
    const way = byId.get(key);
    assert(way?.serviceIds.includes(id), key + ' for ' + id);
    assert.equal(way.tags.railway, 'rail');
    assert.notEqual(way.tags.usage, 'freight');
    assert.notEqual(way.tags.passenger, 'no');
  }
});

test('member ways missing from the extract keep their mapped nodes and tags', { skip }, async () => {
  const { ways } = await adapter();
  for (const [id, { nodes, tags, services, evidence }] of Object.entries(routes.missingMembers)) {
    assert(evidence?.trim(), id);
    const way = ways.find(w => w.id === +id);
    assert(way, id + ' is not extracted');
    assert.deepEqual(way.nodeIds, nodes);
    assert.deepEqual(way.serviceIds, services.map(String));
    assert.equal(tags.railway, 'rail');
    assert(!tags.service && tags.usage !== 'freight' && tags.passenger !== 'no', id);
    for (const [i, node] of nodes.entries()) {
      const joined = ways.find(w => w.id !== way.id && w.nodeIds.includes(node) && w.serviceIds.includes(way.serviceIds[0]));
      assert.deepEqual(way.points[i], joined.points[joined.nodeIds.indexOf(node)]);
    }
  }
});

test('calls without eligible track are left out and explained', { skip }, async () => {
  const { services } = await adapter();
  for (const [id, calls] of Object.entries(routes.skippedCalls)) {
    const service = services.find(s => s.id === id);
    for (const { stop, name, reason } of calls) {
      assert(name.trim() && reason.trim());
      assert(!service.stops.some(s => s.id === String(stop)), name);
      assert(!corridors.some(row => row.trace?.stops.includes(String(stop))), name);
    }
  }
});

test('Sovetskaya Gavan is reached without the two freight-tagged ways', { skip }, async () => {
  const { services, ways, rules } = await adapter();
  const service = services.find(s => s.id === '2323848');
  assert(service, 'service is not selected');
  for (const key of [755406383, 997213836]) {
    assert.equal(ways.find(way => way.id === key).tags.usage, 'freight');
    assert(!rules.exceptions[service.id].allowWayIds.includes(key));
    assert(!routes.connectors[service.id].ways.includes(key));
  }
});

let input;
const adapter = () => input ??= read(fileURLToPath(new URL('.', cache)));
function trace({ services, ways, rules }, id) {
  const service = services.find(s => s.id === id);
  assert(service, 'service is not selected');
  const candidates = rules.exceptions[id]?.allowWayIds ? ways : ways.filter(way => way.serviceIds.includes(id));
  const result = match(service, candidates, rules);
  const crosses = corridors.some(row => row.trace?.serviceId === id && row.trace.borderGaps);
  assert.deepEqual(result.issues, crosses ? [{ code: 'BORDER_CLIPPED', serviceId: id }] : []);
  const whole = crosses ? match(service, candidates, { ...rules, boundaryPolygons: undefined }) : null;
  return { ...result, service, stops: service.stops, whole };
}

// Donor track covers more than the train uses. A wrong turn shows as a leg far
// longer than the direct distance between two dated calls. The Ural crossing really
// winds, so check that leg against the 64 km both 144Й and 013У publish for it.
const timetableKm = { 'Златоуст – Миасс I': 64 };
for (const id of Object.keys(routes.composed)) {
  test(id + ' takes no detour between calls', { skip }, async () => {
    const data = await adapter(), traced = trace(data, id);
    for (let i = 1; i < traced.stops.length; i++) {
      const [a, b] = traced.stops.slice(i - 1, i + 1);
      const { km } = traceCorridor({ serviceId: id, stops: [a.id, b.id] }, traced, data.rules.stopToleranceMetres);
      const ratio = km * 1000 / metres(a.point, b.point);
      const leg = [a, b].map(stop => data.places[stop.stationId].name.split(' / ')[0]).join(' – ');
      if (leg in timetableKm) assert(Math.abs(km - timetableKm[leg]) < 2, leg + ': ' + km.toFixed(1) + ' km');
      else assert(ratio < 2, leg + ': ' + ratio.toFixed(2));
    }
  });
}

for (const { id, trace: anchors } of corridors.filter(row => row.trace)) {
  test('corridor ' + id, { skip }, async () => {
    const data = await adapter(), { places, rules } = data;
    const traced = trace(data, anchors.serviceId), { service } = traced;
    assert(service.inventoryIds.includes('corridor-' + id));
    const path = traceCorridor(anchors, traced, rules.stopToleranceMetres);
    assert(path, 'no continuous track');
    if (anchors.borderGaps) {
      // Moscow to Derbent is 2204 km in the timetable, about 95 km of it in Kazakhstan.
      assert(Math.abs(path.outsideKm - 94.5) < 1, path.outsideKm + ' km abroad');
      for (const borderGaps of [undefined, anchors.borderGaps.slice(0,1), anchors.borderGaps.slice(1),
        [...anchors.borderGaps, anchors.borderGaps[0]]])
        assert.equal(traceCorridor({ ...anchors, borderGaps }, traced, rules.stopToleranceMetres), null);
    }
    const names = anchors.stops.map(key =>
      places[service.stops.find(stop => stop.id === key).stationId].name.split(' / ')[0]);
    const wanted = required[id].split(', ').map(name => name.split('|'));
    const agrees = calls => calls.length === names.length && calls.every((call, i) => call.includes(names[i]));
    assert(agrees(wanted) || agrees(wanted.toReversed()), names.join(', '));
  });
}

// The files the browser loads, with no download needed. Joins piece vertices less than
// 5 m apart and gives each call the connected group of track that it stands on.
const published = (() => {
  const run = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  let map;
  runInNewContext(run('data/russia/map.js'), { RailMaps: { add: data => { map = data; } } });
  return { map, rail: runInNewContext(run('js/maps.js') + '\nRailMaps') };
})();

function groupsOf(pieces) {
  const parent = pieces.map((_, i) => i), cells = new Map();
  const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
  const cell = 0.0002;
  pieces.forEach((piece, i) => piece.forEach(point => {
    const [x, y] = point.map(v => Math.floor(v / cell));
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
      for (const [other, j] of cells.get((x + dx) + ',' + (y + dy)) ?? [])
        if (root(i) !== root(j) && metres(point, other) < 5) parent[root(i)] = root(j);
    const key = x + ',' + y;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push([point, i]);
  }));
  return pieces.map((_, i) => root(i));
}

for (const { id, trace: { serviceId, borderGaps = [] } } of corridors) {
  test('published track of ' + id, () => {
    const { map, rail } = published;
    const { ref, layer } = selection.find(row => row.id === serviceId);
    const line = map.lines.find(l => l.type === layer && l.name === ref);
    assert(line, 'line is not published');
    const calls = Array.from(line.stops, stop => ({ at: Array.from(rail.stopAt(stop, map.places)),
      name: map.places[Array.isArray(stop) ? stop[0] : stop][2].split(' / ')[0] }));
    const wanted = required[id].split(', ').map(name => name.split('|'));
    const found = wanted.map(names => calls.find(call => names.includes(call.name)));
    assert(found.every(Boolean), 'missing call among ' + calls.map(call => call.name).join(', '));

    const pieces = Array.from(rail.piecesOf(line, map), piece => Array.from(piece, p => Array.from(p)));
    const groups = groupsOf(pieces);
    const groupOf = ({ at, name }) => {
      const spots = pieces.map((piece, i) => ({ ...nearest(at, piece), group: groups[i] }));
      const best = spots.reduce((a, b) => b.metres < a.metres ? b : a);
      assert(best.metres < 60, name + ' is ' + best.metres.toFixed() + ' m from the line');
      return best.group;
    };
    if (!borderGaps.length) {
      assert.equal(groupOf(found[0]), groupOf(found.at(-1)));
      return;
    }
    // Every call from Moscow to Kaysatskaya, then Elton alone, then the rest to Derbent.
    const byCall = calls.map(call => [call.name, groupOf(call)]);
    const of = name => byCall.find(([call]) => call === name)[1];
    const [west, middle, east] = ['Кайсацкая','Эльтон','Верхний Баскунчак'].map(of);
    assert.equal(new Set([west, middle, east]).size, 3);
    assert.deepEqual(byCall.filter(([, group]) => group === middle).map(([name]) => name), ['Эльтон']);
    assert(byCall.every(([, group]) => [west, middle, east].includes(group)));
    assert.equal(of('Саратов I-Пассажирский'), west);
    assert.equal(groupOf(found[0]), west);
    assert.equal(groupOf(found.at(-1)), east);
    assert.equal(of('Дербент'), east);
    assert.equal(new Set(groups).size, 3);
  });
}
