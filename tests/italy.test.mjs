import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { trace } from '../tools/italy/adapter.mjs';
import { network, path } from '../tools/italy/check.mjs';
import { closed, corridors } from '../tools/italy/coverage.mjs';
import { patternsOf, rows } from '../tools/italy/feeds.mjs';
import { route, trackGraph } from '../tools/italy/graph.mjs';
import { chooseStations, parseStops } from '../tools/italy/prepare.mjs';
import { lines } from '../tools/italy/services.mjs';
import { stationIndex } from '../tools/italy/stations.mjs';
import { regions } from '../tools/italy/text.mjs';
import { indexBoundary, inPolygons } from '../tools/passenger/routes.mjs';

// About 111 m north to south for each .001 of latitude.
const way = (id, nodeIds, points, tags = {}) => ({ id, nodeIds, points, tags: { railway: 'rail', ...tags } });
const stop = (id, x, y) => ({ id, point: [x, y] });
const line = (id, x, tags, from = 0, to = 10) => way(id, Array.from({ length: to - from + 1 }, (_, i) => id * 100 + i),
  Array.from({ length: to - from + 1 }, (_, i) => [x, (from + i) / 100]), tags);

test('a regional train stays off the high-speed line beside it', () => {
  const fast = way(1, [1, 11, 2], [[0, 0], [.0005, .05], [0, .1]], { highspeed: 'yes' });
  const slow = way(2, [1, 21, 2], [[0, 0], [-.01, .05], [0, .1]]);
  const graph = trackGraph([fast, slow]);
  assert.deepEqual(route(graph, [stop('a', 0, 0), stop('b', 0, .1)], 'classic').wayIds, [2]);
  assert.deepEqual(route(trackGraph([fast, slow]), [stop('a', 0, 0), stop('b', 0, .1)], 'highSpeed').wayIds, [1]);
});

test('a later train uses the track that is already drawn', () => {
  const graph = trackGraph([line(1, 0), line(2, .00005)]);
  const first = route(graph, [stop('a', 0, .01), stop('b', 0, .09)], 'classic');
  const second = route(graph, [stop('c', .00005, .01), stop('d', .00005, .09)], 'classic');
  assert.deepEqual(first.wayIds, [1]);
  assert.deepEqual(second.wayIds, [1]);
});

test('a train turns back only at a stop', () => {
  const stem = way(1, [1, 2], [[0, 0], [0, .05]]), left = way(2, [2, 3], [[0, .05], [-.05, .05]]), right = way(3, [2, 4], [[0, .05], [.05, .05]]);
  const found = route(trackGraph([stem, left, right]), [stop('a', -.05, .05), stop('b', 0, 0), stop('c', .05, .05)], 'classic');
  assert.deepEqual(found.reversals, ['b']);
  assert.deepEqual(found.problems, []);
});

test('yard track is a last resort', () => {
  const yard = way(1, [1, 2], [[0, 0], [0, .05]], { service: 'yard' });
  const main = way(2, [1, 3, 2], [[0, 0], [.01, .025], [0, .05]]);
  assert.deepEqual(route(trackGraph([yard, main]), [stop('a', 0, 0), stop('b', 0, .05)], 'classic').wayIds, [2]);
});

test('missing track is a problem and never a straight line', () => {
  const found = route(trackGraph([line(1, 0, {}, 0, 3), line(2, 0, {}, 6, 9)]), [stop('a', 0, .01), stop('b', 0, .08)], 'classic');
  assert.equal(found.points, null);
  assert.deepEqual(found.problems, ['no track from a to b']);
});

test('a stop far from any track is a problem', () => {
  assert.deepEqual(route(trackGraph([line(1, 0)]), [stop('a', 0, .01), stop('b', .05, .05)], 'classic').problems, ['no track at b']);
});

test('feed patterns leave out buses and trains outside the weeks, and join both directions', () => {
  const tables = {
    routes: 'route_id,route_short_name,route_long_name,route_type\nR,R1,"Alfa, Gamma",2\nB,B1,Bus,3\nT,TS,Steam,2',
    calendar_dates: 'service_id,date,exception_type\nin,20270112,1\nin,20270113,1\nout,20261225,1',
    trips: 'route_id,service_id,trip_id\nR,in,1\nR,in,2\nR,out,3\nB,in,4\nT,in,5',
    stops: 'stop_id,stop_name,stop_lat,stop_lon\na,Alfa,45,9\nb,Beta,45.1,9\nc,Gamma,45.2,9',
    stop_times: ['1,a,1', '1,b,2', '1,c,3', '2,c,1', '2,b,2', '2,a,3', '3,a,1', '3,c,2', '4,a,1', '4,b,2', '5,a,1', '5,b,2'].reduce((t, r) => t + '\n' + r, 'trip_id,stop_id,stop_sequence'),
  };
  const table = (name, wanted) => rows(tables[name] ?? '', wanted);
  const found = patternsOf(table, { types: ['2'], start: '20270111', end: '20270207', skip: row => row.route_short_name === 'TS' });
  assert.deepEqual(found.map(p => [p.route, p.label, p.stops.map(s => s.name).join(), p.trips, p.days]), [['R1', 'Alfa, Gamma', 'Alfa,Beta,Gamma', 4, 2]]);
});

test('a train does not turn on the spot beyond a platform at the end of the track', () => {
  // Two platform tracks meet at the buffers, 20 m beyond the stop, and join again before the next station.
  const left = way(1, [1, 2, 3], [[0, .01], [0, .0002], [.00001, 0]]), right = way(2, [3, 4, 5], [[.00001, 0], [.0003, .001], [.0003, .02]]), lead = way(3, [1, 5], [[0, .01], [.0003, .02]]);
  const found = route(trackGraph([left, right, lead]), [stop('a', .0003, .018), stop('b', 0, .0002), stop('c', .0003, .02)], 'classic');
  assert.deepEqual(found.reversals, ['b']);
});

test('a stop list keeps passed stations, ways without a stop and borders apart', () => {
  assert.deepEqual(parseStops('Roma Termini; ...; !Ciampino; (Bivio); @france'), [{ name: 'Roma Termini' }, { all: true }, { skip: 'Ciampino' }, { via: 'Bivio' }, { border: 'france' }]);
});

test('of two stations with one name, the train calls at the one on its way', () => {
  const near = stop('near', 0, .1), far = stop('far', 3, 3);
  assert.deepEqual(chooseStations([[stop('a', 0, 0)], [far, near], [stop('c', 0, .2)]]).map(({ id }) => id), ['a', 'near', 'c']);
});

test('the stations of one operator include those that name only its network', () => {
  const station = (id, tags) => ({ id, kind: 'station', point: [0, 0], tags });
  const { pool } = stationIndex([station('a', { name: 'Nola', operator: 'EAV' }), station('b', { name: 'Saviano', network: 'Circumvesuviana' }), station('c', { name: 'Acerra', operator: 'RFI' })], {}, /EAV|Circumvesuviana/);
  assert.deepEqual(pool.map(({ id }) => id), ['a', 'b']);
});

test('the coverage check follows drawn lines and does not accept a long detour', () => {
  const places = { a: stop('a', 0, 0), b: stop('b', 0, .1), c: stop('c', 0, .2), far: stop('far', 1, .1), d: stop('d', .01, .2) };
  const call = key => ({ stationId: key, point: places[key].point });
  const next = network([{ stops: ['a', 'b', 'c'].map(call) }, { stops: ['a', 'far', 'd'].map(call) }], places);
  assert.deepEqual(path(next, places, 'c', 'a'), ['c', 'b', 'a']);
  assert.equal(path(next, places, 'a', 'd'), null);
});

test('a corridor fails when its train does not call at one of its stations', () => {
  const places = { a: { name: 'Alfa' }, b: { name: 'Beta' } }, services = [{ id: 's', stops: [{ id: 's1', stationId: 'a' }, { id: 's2', stationId: 'b' }] }];
  assert.deepEqual(trace({ id: 'x', serviceId: 's', stops: ['Beta', 'Alfa'] }, services, places), { serviceId: 's', stops: ['s1', 's2'] });
  assert.throws(() => trace({ id: 'x', serviceId: 's', stops: ['Alfa', 'Gamma'] }, services, places), /does not stop at Gamma/);
});

test('every intercity row of the release list has lines and a corridor', () => {
  const areas = new Set(lines.map(({ area }) => area));
  for (let n = 1; n <= 14; n++) {
    const id = 'I' + String(n).padStart(2, '0');
    assert.ok(corridors.some(row => row.id.startsWith(id.toLowerCase())), id + ' has no corridor');
    if (n < 14) assert.ok(areas.has(id), id + ' has no line');   // I14 is a regional train, as its operator says
  }
});

const texts = {}, scope = { RailMaps: { add(map) { texts.map = map; }, addText(id, lang, text) { texts[lang] = text; } } };
for (const name of ['map', 'zh', 'ja']) runInNewContext(readFileSync(new URL('../data/italy/' + name + '.js', import.meta.url), 'utf8'), scope);
const { map } = texts;
const decode = (text, unit) => {
  const n = text.split(',').map(Number), out = [];
  for (let i = 0, x = 0, y = 0; i < n.length; i += 2) out.push([(x += n[i]) / unit, (y += n[i + 1]) / unit]);
  return out;
};
const inside = (point, ring) => inPolygons(point, indexBoundary([[ring]]));

test('each language of the sources names the closed sections in that language only', () => {
  for (const [i, text] of [map, texts.zh, texts.ja].entries()) for (const [names, titles] of Object.values(closed)) {
    assert.ok(text.sources.includes('<b>' + titles[i] + '</b><br>' + names[0]), titles[i]);
    assert.ok(!text.sources.includes(titles[(i + 1) % 3]));
  }
});

test('no track lies in San Marino or Vatican City, and none crosses the Strait of Messina', () => {
  const tracks = map.tracks.map(text => decode(text, 1e5));
  for (const name of ['San Marino', 'Vatican City']) {
    const ring = decode(map.landOverlays.find(row => row.name === name).ring, map.outlineUnit);
    assert.ok(ring.length > 3);
    assert.ok(!tracks.some(points => points.some(point => inside(point, ring))), name);
  }
  // Between Torre Faro and Reggio the water lies along this line, from north to south.
  const strait = [[15.70, 38.32], [15.645, 38.25], [15.60, 38.18], [15.60, 38.05], [15.45, 37.80]];
  const side = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const cross = (a, b, c, d) => side(a, c, d) * side(b, c, d) < 0 && side(c, a, b) * side(d, a, b) < 0;
  assert.ok(cross([15.56, 38.19], [15.64, 38.22], strait[1], strait[2]), 'Messina and Villa San Giovanni are on two sides');
  for (const points of tracks) for (let i = 1; i < points.length; i++) for (let j = 1; j < strait.length; j++) assert.ok(!cross(points[i - 1], points[i], strait[j - 1], strait[j]));
});

test('all twenty regions have rail, Sicily and Sardinia included', () => {
  assert.equal(regions.length, 20);
  for (const [id] of regions) assert.ok(parseFloat(map.figures[id][0][0]) > 0 && +map.figures[id][1][0] > 0, id);
  assert.doesNotMatch(map.subtitle, /Preview/);
});
