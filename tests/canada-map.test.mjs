import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import { buildCanada, mergePatterns, corridorLength, untangle, orderStops, distinctStations } from '../tools/canada/build.mjs';
import { selfCrosses } from '../tools/routes/land.mjs';

const square = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { PRUID: '35', PRNAME: 'Ontario' },
  geometry: { type: 'Polygon', coordinates: [[[-80, 43], [-78, 43], [-78, 45], [-80, 45], [-80, 43]]] } }] };
const stop = (id, x, y) => ({ id, name: id, point: [x, y] });
const pattern = (service, stops, shape) => ({ service, stops, stopIds: stops.map(s => s.id), shape });
const row = (id, more = {}) => ({ id, operator: 'Operator', name: [id, id, id], note: ['Operator', 'Operator', 'Operator'], mode: 'intercity', layer: 'icr',
  required: true, officialRef: 'https://example.com/timetable', ...more });
const build = (services, patterns, corrections = {}) => buildCanada({ inventory: { services, omissions: [] }, patterns, corrections,
  boundary: square, land: square, asOf: ['29 December 2026', '2026年12月29日', '2026年12月29日'] });
const decode = piece => {
  const n = piece.split(',').map(Number), out = [];
  let x = 0, y = 0;
  for (let i = 0; i < n.length; i += 2) out.push([(x += n[i]) / 1e5, (y += n[i + 1]) / 1e5]);
  return out;
};
const pointsOf = (map, line) => [line.path].flat().flatMap(p => decode(typeof p === 'number' ? map.tracks[p] : p));
const names = (map, line) => line.stops.map(s => map.places[Array.isArray(s) ? s[0] : s][2]);

test('a cross-border shape ends at the border even without a vertex there, and foreign stops go', () => {
  const { map, coverage } = build([row('cross')], [pattern('cross', [stop('Home', -79, 44), stop('Away', -77, 44)], [[-79, 44], [-77, 44]])]);
  const [line] = map.lines;
  assert.equal(Math.max(...pointsOf(map, line).map(p => p[0])), -78);
  assert.deepEqual(names(map, line), ['Home']);
  assert.equal(coverage.services[0].stations, 1);
});

test('stops keep the timetable order where a station lies nearest a later part of the line', () => {
  // The line passes B, turns back and passes 11 m from B again on its way to D.
  const shape = [[-79.5, 44], [-79, 44], [-79, 44.1], [-79.2, 44.1], [-79.2, 44.0001], [-79.2, 43.9]];
  const stops = [stop('A', -79.5, 44), stop('B', -79.2, 44.00008), stop('C', -79, 44.1), stop('D', -79.2, 43.9)];
  const { map } = build([row('loop')], [pattern('loop', stops, shape)]);
  assert.deepEqual(names(map, map.lines[0]), ['A', 'B', 'C', 'D']);
});

test('a required service without a shape names its inventory ID', () => {
  assert.throws(() => build([row('no-shape')], [pattern('no-shape', [stop('A', -79, 44), stop('B', -78.5, 44)], null)]), /no-shape/);
  assert.throws(() => build([row('no-pattern')], []), /no-pattern/);
});

test('an optional service without a shape is left out with a reason', () => {
  const good = pattern('good', [stop('A', -79, 44), stop('B', -78.5, 44)], [[-79, 44], [-78.5, 44]]);
  const { map, coverage } = build([row('good'), row('maybe', { required: false })], [good, pattern('maybe', good.stops, null)]);
  assert.equal(map.lines.length, 1);
  assert.match(coverage.services.find(s => s.id === 'maybe').omitted, /shape/);
});

test('attributed track fills a gap and is reported as such', () => {
  const stops = [stop('A', -79, 44), stop('B', -78.5, 44)];
  const ways = [{ id: 7, points: [[-79, 44], [-78.8, 44.05], [-78.5, 44]], tags: { railway: 'rail' } }];
  const { map, coverage } = build([row('gap')], [], { gap: { stops, ways, source: 'OpenStreetMap relation 1' } });
  assert.ok(pointsOf(map, map.lines[0]).some(p => p[1] === 44.05));
  assert.deepEqual(coverage.services[0].geometry, ['OpenStreetMap relation 1']);
  assert.throws(() => build([row('gap')], [], { gap: { stops, ways } }), /gap.*source/);
});

test('short trips join the full pattern, a stop only they serve goes in its place, and a branch stays apart', () => {
  const shape = [[-79.6, 44], [-78.6, 44]];
  const at = (id, x) => stop(id, x, 44);
  const full = pattern('x', [at('A', -79.6), at('C', -79), at('E', -78.6)], shape);
  const back = pattern('x', [at('E', -78.6), at('D', -78.8), at('C', -79), at('B', -79.3)], shape.toReversed());
  const branch = pattern('x', [at('C', -79), stop('F', -79, 44.3)], [[-79, 44], [-79, 44.3]]);
  const merged = mergePatterns([branch, back, full]);
  assert.deepEqual(merged.map(p => p.stops.map(s => s.id)), [['E', 'D', 'C', 'B', 'A'], ['C', 'F']]);
});

test('track that two operators draw a few metres apart counts once', () => {
  const degree = 111195;
  const a = [[-79, 44], [-79, 44.1]], b = a.map(([x, y]) => [x + 0.0003, y]), c = [[-78.9, 44], [-78.9, 44.1]];
  assert.ok(Math.abs(corridorLength([a, b]) - degree / 10) < 120);
  assert.ok(Math.abs(corridorLength([a, c]) - degree / 5) < 120);
});

test('an outline that crosses itself loses the small loop and keeps the rest', () => {
  const ring = [[0, 0], [4, 0], [4, 4], [2.1, 4], [1.9, 4.2], [1.9, 3.9], [2.1, 4.1], [0, 4], [0, 0]];
  assert.ok(selfCrosses(ring));
  const fixed = untangle(ring);
  assert.ok(!selfCrosses(fixed));
  assert.deepEqual(fixed[0], fixed.at(-1));
  for (const corner of [[0, 0], [4, 0], [4, 4], [0, 4]]) assert.ok(fixed.some(p => p.join() === corner.join()), corner.join());
  const plain = [[0, 0], [4, 0], [4, 4], [0, 0]];
  assert.deepEqual(untangle(plain), plain);
});

test('stops on a track for one direction are listed where that track runs, and a branch comes last', () => {
  assert.deepEqual(orderStops([['A', 'B', 'E', 'F'], ['F', 'E', 'D', 'C', 'B', 'A'], ['E', 'G', 'H']]), ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
});

test('one station under two names counts once, but not two stations on numbered streets', () => {
  const at = (name, x) => [x, 51, name, 3];
  assert.equal(distinctStations([at('Union Station', -79), at('Toronto Union Station', -78.999)]).length, 1);
  assert.equal(distinctStations([at('7 Street SW', -79), at('8 Street SW', -78.998)]).length, 2);
  assert.equal(distinctStations([at('Queen St at York St', -79), at('Queen St at Bay St', -78.999)]).length, 2);
});

// The published map
const root = new URL('../', import.meta.url), readJson = file => JSON.parse(fs.readFileSync(new URL(file, root), 'utf8'));
const published = { inventory: readJson('tools/canada/inventory.json'), coverage: readJson('tools/canada/coverage.json'), sources: readJson('tools/canada/sources.json') };
const loaded = vm.createContext({ URLSearchParams });
for (const file of ['js/maps.js', 'data/canada/map.js', 'data/canada/zh.js', 'data/canada/ja.js']) vm.runInContext(fs.readFileSync(new URL(file, root), 'utf8'), loaded);
const canada = vm.runInContext('RailMaps.get("canada")', loaded);
const lineOf = id => canada.lines.find(l => l.name === published.inventory.services.find(s => s.id === id).name[0]);
const stopsOf = id => names(canada, lineOf(id));

test('the map draws exactly the services of the inventory, and the coverage report describes each', () => {
  const { inventory, coverage } = published;
  assert.deepEqual([...canada.lines.map(l => l.name)].sort(), inventory.services.map(s => s.name[0]).sort());
  assert.deepEqual(coverage.services.map(s => s.id).sort(), inventory.services.map(s => s.id).sort());
  for (const c of coverage.services) {
    assert.equal(c.stations, stopsOf(c.id).length, c.id);
    assert.ok(c.km > 0 && c.geometry.length && c.evidence.startsWith('https://'), c.id);
  }
  for (const o of inventory.omissions) assert.ok(o.reason && o.source.startsWith('https://') && !canada.lines.some(l => l.name === o.name), o.name);
});

test('every service and urban area that the map must have is there', () => {
  const required = ['via-canadian', 'via-ocean', 'via-churchill', 'via-quebec-ottawa', 'via-montreal-toronto', 'via-ottawa-toronto', 'via-toronto-windsor', 'via-toronto-sarnia',
    'on-polar-bear', 'tshiuetin', 'amtrak-maple-leaf', 'amtrak-adirondack', 'amtrak-cascades', 'west-coast-express',
    ...['lakeshore-west', 'lakeshore-east', 'milton', 'kitchener', 'barrie', 'richmond-hill', 'stouffville'].map(id => 'go-' + id), ...[11, 12, 13, 14, 15].map(n => 'exo-' + n)];
  for (const id of required) assert.ok(lineOf(id), id);
  const urban = { van: 3, cal: 2, edm: 3, ion: 1, ttc: 5, tst: 9, ott: 3, stm: 4, rem: 2 };
  for (const [system, count] of Object.entries(urban)) assert.equal(canada.lines.filter(l => l.type === system).length, count, system);
});

test('stations follow each other as in the timetables', () => {
  const ends = id => { const s = stopsOf(id); return [s[0], s.at(-1)].sort(); };
  assert.deepEqual(ends('via-canadian'), ['Toronto Union Station', 'Vancouver (Pacific Central)']);
  assert.deepEqual(ends('on-polar-bear'), ['Cochrane', 'Moosonee']);
  const inOrder = (id, expected) => {
    const at = expected.map(name => stopsOf(id).findIndex(s => s.includes(name)));
    assert.ok(!at.includes(-1) && [1, -1].some(way => at.every((n, i) => !i || (n - at[i - 1]) * way > 0)), `${id}: ${at}`);
  };
  inOrder('via-canadian', ['Pacific Central', 'Kamloops', 'Jasper', 'Edmonton', 'Saskatoon', 'Winnipeg', 'Sioux Lookout', 'Capreol', 'Toronto Union']);
  inOrder('ttc-1', ['Finch', 'Eglinton', 'Bloor-Yonge', 'TMU', 'Union', 'St George', 'Cedarvale', 'Sheppard West', 'York University', 'Vaughan']);
  assert.equal(stopsOf('ttc-1').length, 38);
  assert.deepEqual([...stopsOf('exo-15')].slice(0, 3), ['Côte-de-Liesse', 'Ahuntsic', 'Sauvé']);
});

test('the report records its inputs, and the map links their pages and licences', () => {
  const { coverage, sources } = published;
  assert.deepEqual(coverage.inputs.slice(0, -1).map(i => i.file), ['via.zip', 'statcan.zip', 'clipping.geojson', 'land.geojson']);
  assert.ok(coverage.inputs.slice(0, -1).every(i => /^[0-9a-f]{64}$/.test(i.sha256) && i.edition) && coverage.inputs.at(-1).edition.startsWith('2026-12-29'));
  assert.ok(coverage.geometryNotes.length && sources.files.every(f => f.url.startsWith('https://') && f.licence && f.fetched));
  for (const text of [canada.sources, ...['zh', 'ja'].map(l => vm.runInContext(`RailMaps.text("canada", "${l}")`, loaded).sources)])
    for (const url of ['viarail.ca', 'statcan.gc.ca/n1/pub/23-26-0003', 'open-government-licence-canada', 'openstreetmap.org/copyright', 'opendatacommons.org/licenses/odbl']) assert.ok(text.includes(url), url);
  assert.match(canada.about, /freight/i);
});

test('Canada opens from its address and is listed in the selector in every language', () => {
  const entry = vm.runInContext('RailMaps.choose("?map=canada")', loaded);
  assert.equal(entry.id, 'canada');
  assert.ok(vm.runInContext('RailMaps.visibleMaps(RailMaps.maps, "china")', loaded).includes(entry));
  assert.equal(entry.folder, 'data/canada');
  assert.deepEqual([...vm.runInContext('RailMaps.filesFor(RailMaps.choose("?map=canada"), "ja")', loaded)], ['lang/ja.js', 'data/canada/ja.js']);
  for (const id of ['en', 'zh', 'ja']) vm.runInContext(fs.readFileSync(new URL(`lang/${id}.js`, root), 'utf8'), loaded);
  assert.deepEqual(['en', 'zh', 'ja'].map(id => vm.runInContext(`RailMaps.language("${id}").ui["Canada"] ?? "Canada"`, loaded)), ['Canada', '加拿大', 'カナダ']);
});

test('thousands are written alike in every figure', () => {
  assert.ok(canada.figures.all.every(f => !/\d{4}/.test(f[0])));
});

test('the names of the main stations show while the whole map is in view', () => {
  assert.ok(canada.view.near.r1 > canada.view.whole.distance);
});

test('the 501 reaches Long Branch, as it does late in the evening', () => {
  const stops = stopsOf('ttc-501');
  assert.ok(stops.some(s => /Long Branch/.test(s)) && stops.some(s => /Humber/.test(s)), stops.join(' | '));
});

test('station names carry their city or their present name, without the notes of a feed', () => {
  const all = Object.values(canada.places).map(p => p[2]);
  assert.ok(all.includes('Vancouver (Pacific Central)') && all.includes('Montréal (Gare Centrale)'));
  assert.deepEqual(all.filter(n => /\(EXO\)|Platform|Dundas Station|Pacific Central Station|^Gare Centrale$/.test(n)), []);
});

test('only stations of long-distance trains are named from afar', () => {
  const first = Object.entries(canada.places).filter(([, p]) => p[3] === 1), served = new Set(canada.lines.filter(l => l.type === 'icr').flatMap(l => l.stops.map(s => Array.isArray(s) ? s[0] : s)));
  assert.equal(first.filter(([, p]) => p[2] === 'Churchill').length, 1);
  assert.ok(first.length > 15 && first.every(([id]) => served.has(id)));
});
