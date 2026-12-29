import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import fs from 'node:fs';
import { compileGermany, gate, stationName } from '../tools/germany/build.mjs';
import { groupLines } from '../tools/germany/lines.mjs';
import { nodedEdges, tracksOf } from '../tools/germany/tracks.mjs';
import { lengthOf, nearest } from '../tools/routes/geo.mjs';

const ring = [[8, 50], [8.9, 50], [8.9, 50.5], [9.1, 50.5], [9.1, 50], [10, 50], [10, 54], [8, 54], [8, 50]];
const country = [{ members: [{ type: 'way', role: 'outer', geometry: ring.map(([lon, lat]) => ({ lon, lat })) }] }];
const state = (code, w, e) => ({ properties: { iso_3166_2: code }, geometry: { type: 'Polygon', coordinates: [[[w, 50], [e, 50], [e, 54], [w, 54], [w, 50]]] } });
const boundaries = { country, states: { features: [state('DE-HE', 8, 9), state('DE-BY', 9, 10)] } };
const snapshot = { start: '20261226', end: '20270125', asOf: '26 December 2026' };
const line = (from, to, n = 60) => Array.from({ length: n + 1 }, (_, i) => [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n]);

// trains: [label, category, shape or null, {stop id: point}]
function feedOf(trains) {
  const stops = new Map(), shapes = new Map();
  const patterns = trains.map(([label, category, shape, calls, more], i) => {
    for (const [id, point] of Object.entries(calls)) stops.set(id, { name: 'Halt ' + id, point, parent: null });
    if (shape) shapes.set('s' + i, shape);
    const stopIds = Object.keys(calls);
    return { id: 'p' + String(i).padStart(3, '0'), label, category, highSpeed: false, agency: 'Bahn', routeIds: ['r' + i], trips: 5, stopIds,
      shapeIds: shape ? ['s' + i] : [], candidates: new Map(shape ? [['s' + i, new Map([['x', stopIds]])]] : []), ...more };
  });
  return { patterns, stops, shapes, excluded: new Map([['Excursion service', 2]]) };
}
const direct = (label, category, lat, more) => [label, category, line([8.2, lat], [9.6, lat]), { ['w' + lat]: [8.2, lat], ['e' + lat]: [9.6, lat] }, more];
const load = files => {
  const context = vm.createContext({ URLSearchParams });
  vm.runInContext(fs.readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8') + ';globalThis.R = RailMaps', context);
  vm.runInContext(files['map.js'], context);
  return { map: context.R.get('germany'), R: context.R };
};

test('counts each category and names every pattern that is not represented', async () => {
  const { report } = await compileGermany(feedOf([
    direct('RE 1', 'regional', 51), ['RE 2', 'regional', null, { a: [8.3, 52], b: [8.6, 52] }],
    ['RB 9', 'regional', null, { x: [7, 52], y: [7.5, 52] }], direct('ICE 1', 'longDistance', 53, { highSpeed: true }),
  ]), boundaries, snapshot);
  assert.deepEqual(report.categories.regional, { eligible: 2, represented: 1 });
  assert.deepEqual(report.categories.longDistance, { eligible: 1, represented: 1 });
  assert.equal(report.abroad, 1);
  assert.equal(report.unmatched.length, 1);
  assert.equal(report.unmatched[0].label, 'RE 2');
  assert.match(report.unmatched[0].reason, /no shape/i);
  assert.deepEqual(report.states, { Bavaria: 2, Hesse: 2 });
  assert.equal(report.patterns.length, 2);
  assert.ok(report.patterns.every(pattern => pattern.shapeId && pattern.routeIds.length));
});

test('passes at exactly 95% in every category and all 16 states, and fails just below', () => {
  const states = Object.fromEntries(Array.from({ length: 16 }, (_, i) => ['S' + i, 1]));
  const report = represented => ({ states, validation: [], categories: Object.fromEntries(
    ['longDistance', 'regional', 'sbahn', 'metro', 'tram'].map(key => [key, { eligible: 200, represented: key === 'tram' ? represented : 200 }])) });
  assert.deepEqual(gate(report(190)), []);
  assert.match(gate(report(189)).join(), /tram/);
  assert.match(gate({ ...report(200), states: { ...states, S3: 0 } }).join(), /S3/);
  const none = report(200);
  none.categories.metro = { eligible: 0, represented: 0 };
  assert.match(gate(none).join(), /metro/);
});

test('draws separate pieces round a border bite with no foreign stop, and nothing across a gap', async () => {
  const jump = line([8.2, 52], [8.4, 52], 20).concat(line([8.42, 52.01], [8.6, 52.01], 20));
  const { files, report } = await compileGermany(feedOf([
    ['RE 7', 'regional', line([8.2, 50.2], [9.6, 50.2]), { a: [8.2, 50.2], f: [9, 50.2], b: [9.6, 50.2] }],
    ['RB 8', 'regional', jump, { c: [8.2, 52], d: [8.6, 52.01] }],
  ]), boundaries, snapshot);
  const { map, R } = load(files);
  const pieces = name => R.piecesOf(map.lines.find(l => l.name.startsWith(name)), map);
  assert.equal(pieces('RE 7').length, 2);
  assert.ok(pieces('RE 7').flat().every(([x]) => x < 8.9001 || x > 9.0999));
  assert.deepEqual([...map.lines.find(l => l.name.startsWith('RE 7')).stops], ['sa', 'sb']);
  assert.equal(Object.hasOwn(map.places, 'sf'), false);
  assert.ok(pieces('RB 8').every(piece => piece.every(([x]) => x <= 8.4001 || x >= 8.4199)));
  assert.match(report.unmatched[0].reason, /gap/i);
});

test('makes the same bytes from the same input, whatever the order of the patterns', async () => {
  const trains = [direct('RE 1', 'regional', 51), direct('S1', 'sbahn', 50.8), direct('U1', 'metro', 52), direct('5', 'tram', 52.4), direct('IC 3', 'longDistance', 53)];
  const one = await compileGermany(feedOf(trains), boundaries, snapshot);
  const turned = feedOf(trains);
  turned.patterns.reverse();
  const two = await compileGermany(turned, boundaries, snapshot);
  assert.deepEqual(Object.keys(one.files).sort(), ['ja.js', 'map.js', 'zh.js']);
  assert.deepEqual(one.files, two.files);
  assert.deepEqual(one.report.validation, []);
});

test('groups patterns of one line, keeps equal labels in different places apart, and gives each a clear name', () => {
  const pattern = (id, label, stops, category = 'regional') => ({ id, label, category, highSpeed: false, agency: 'Bahn', trips: 3, stops: stops.map(([key, point]) => ({ id: key, point })) });
  const stop = (id, x) => [id, [x, 51]];
  const lines = groupLines([
    pattern('1', 'RB 1', [stop('a', 8.1), stop('b', 8.2), stop('c', 8.3)]), pattern('2', 'RB 1', [stop('a', 8.1), stop('c', 8.3)]),
    pattern('3', 'RB 1', [stop('x', 9.8), stop('y', 9.9)]),
  ], id => 'Halt ' + id);
  assert.deepEqual(lines.map(l => [l.name, l.patterns.length, l.type]), [['RB 1 Halt a – Halt c', 2, 'cr'], ['RB 1 Halt x – Halt y', 1, 'cr']]);
  assert.deepEqual(groupLines([pattern('4', 'S', [stop('m', 11.2)])], id => 'Halt ' + id).map(l => l.name), ['S Halt m']);
  assert.deepEqual(groupLines([pattern('5', '62', [stop('k', 13.58), stop('n', 13.6)].map(([id]) => [id, [13.6, 52.46]]), 'tram')], id => id).map(l => l.system), ['berlin']);
});

test('puts points of other shapes back on simplified edges, so that shared track is shared', () => {
  const edges = nodedEdges([{ id: 'one', parts: [[[8, 51], [8.1, 51]]] }, { id: 'two', parts: [[[8, 51], [8.05, 51.000005], [8.1, 51]]] }]);
  assert.deepEqual([...edges.get('one')].sort(), [...edges.get('two')].sort());
  assert.equal(edges.get('one').size, 2);
});

test('draws two tracks side by side once, also where the work is cut into columns', async () => {
  const lines = [{ id: 'one', layer: 'cr', parts: [line([8, 51], [8.4, 51], 400)] }, { id: 'two', layer: 'cr', parts: [line([8.4, 51.0001], [8, 51.0001], 400)] }];
  for (const size of [1e6, 250]) {
    const tracks = await tracksOf(lines, { size });
    const length = tracks.reduce((sum, { points }) => sum + lengthOf(points), 0);
    assert.ok(Math.abs(length - lengthOf(lines[0].parts[0])) < 100, 'length ' + length);
    assert.ok(tracks.every(({ services }) => services.length === 2));
    const ends = tracks.flatMap(({ points }) => [points[0], points.at(-1)]);
    for (const end of ends) if (end[0] > 8.001 && end[0] < 8.399) assert.ok(ends.filter(p => p[0] === end[0] && p[1] === end[1]).length > 1, 'loose end at ' + end);
  }
});

test('names and places a station by the platforms its trains use, not by the stop group around them', async () => {
  const feed = feedOf([['RE 6', 'regional', line([8.2, 51], [8.6, 51]), { p1: [8.2, 51], q: [8.6, 51] }], ['RE 7', 'regional', line([8.2, 51], [8.5, 51]), { p2: [8.2001, 51], r: [8.5, 51] }, { trips: 2 }]]);
  feed.stops.set('group', { name: 'Minden, Kaiserstraße', point: [8.2, 51.006], parent: null });
  Object.assign(feed.stops.get('p1'), { parent: 'group', name: 'Minden(Westf) Gl. 11' });
  Object.assign(feed.stops.get('p2'), { parent: 'group', name: 'Minden(Westf) Gleis 2a' });
  const { files, report } = await compileGermany(feed, boundaries, snapshot);
  const { map } = load(files);
  assert.deepEqual([...map.places.sgroup].slice(0, 3), [8.2, 51, 'Minden(Westf)']);
  assert.ok(map.lines.some(l => l.name === 'RE 6 Minden(Westf) – Halt q'));
  assert.deepEqual(report.validation, []);
});

test('puts a stop on a line by the platform that line uses, however far the station\'s other platforms are', async () => {
  const feed = feedOf([['RE 6', 'regional', line([8.2, 51], [8.6, 51]), { p1: [8.4, 51], q: [8.6, 51] }], ['5', 'tram', line([8.2, 51.006], [8.6, 51.006]), { p2: [8.4, 51.006], r: [8.6, 51.006] }]]);
  feed.stops.set('group', { name: 'Hbf', point: [8.4, 51.003], parent: null });
  for (const id of ['p1', 'p2']) feed.stops.get(id).parent = 'group';
  const { files, report } = await compileGermany(feed, boundaries, snapshot);
  assert.deepEqual(report.validation, []);
  const { map, R } = load(files);
  const heights = map.lines.map(l => R.stopAt(l.stops.find(stop => (Array.isArray(stop) ? stop[0] : stop) === 'sgroup'), map.places)[1]);
  assert.deepEqual([...heights].sort(), [51, 51.006]);
});

test('drops platform notes from station names, and takes the name of the stop group where the platform does not say which town', () => {
  const named = (platform, group) => stationName(platform, group);
  for (const [platform, group, name] of [
    ['Prenzlauer Allee/Danziger Str., M10 -> Warsch.Str.', 'Berlin, Prenzlauer Allee/Danziger Str.', 'Prenzlauer Allee/Danziger Str.'],
    ['Landsberger Allee/Petersburger Str., M5+M6+M8 -> Stadt', '', 'Landsberger Allee/Petersburger Str.'],
    ['Alt-Marzahn, M8->Stadt', '', 'Alt-Marzahn'], ['U Alexanderplatz > Hack', '', 'U Alexanderplatz'],
    ['Marktstr., Linksausstieg>UFT', '', 'Marktstr.'], ['Hirtestr., Ausstieg nach', '', 'Hirtestr.'],
    ['Grünberger Str./Warschauer Str.->S Warschauer, Linksausstieg', '', 'Grünberger Str./Warschauer Str.'],
    ['BH Weißensee Einstieg', '', 'BH Weißensee'], ['Rahnsdorf, Aus- und Einstieg', '', 'Rahnsdorf'], ['U Turmstr., Ausstieg', '', 'U Turmstr.'],
    ['Virchowstraße, Ausstieg Gl. 4 + 5', '', 'Virchowstraße'], ['Allee der Kosmonauten/Rhinstr., Aussetzhaltestelle -> Lich', '', 'Allee der Kosmonauten/Rhinstr.'],
    ['Querallee Ri. Annastraße', '', 'Querallee'], ['Calden-Fürstenwald Gl.1 Ri.Wolfhagen', '', 'Calden-Fürstenwald'], ['Vel-Niedervellmar, Festplatz Ri Dörnbergstraße', '', 'Vel-Niedervellmar, Festplatz'],
    ['Goerdelerring (Steig B)', '', 'Goerdelerring'], ['U Unter den Linden Bstggl.1 (U5)', '', 'U Unter den Linden'],
    ['Darmstadt Willy-Brandt-Platz Haltestelle 0', '', 'Darmstadt Willy-Brandt-Platz'], ['Neu-Isenburg Stadtgrenze Mast 42', '', 'Neu-Isenburg Stadtgrenze'],
    ['Minden(Westf) Gl. 11', 'Minden, Kaiserstraße', 'Minden(Westf)'],
    ['Hauptbahnhof', 'Erfurt, Hauptbahnhof', 'Erfurt, Hauptbahnhof'], ['Hauptbahnhof', 'Halle (Saale), Hauptbahnhof (Tram/Bus)', 'Halle (Saale), Hauptbahnhof'],
    ['Hauptbahnhof A1', 'Kiel Hauptbahnhof', 'Kiel Hauptbahnhof'], ['Bf Walle', 'Bremen Bahnhof Walle', 'Bremen Bahnhof Walle'],
    ['S+U Hauptbahnhof', 'Berlin Hauptbahnhof', 'Berlin Hauptbahnhof'], ['S Hauptbahnhof', 'S Potsdam Hauptbahnhof', 'S Potsdam Hauptbahnhof'],
    ['Melsungen Gl.1 Ankunft von KS', '', 'Melsungen'], ['S+U Alexanderplatz/Dircksenstr. Gl.2 Stumpfgleis', '', 'S+U Alexanderplatz/Dircksenstr.'],
    ['Hauptbahnhof Süd', null, 'Hauptbahnhof Süd'], ['Bahnhofstraße', 'Gotha, Bahnhofstraße', 'Bahnhofstraße'],
    ['Oberschweinstiege', '', 'Oberschweinstiege'], ['Am Gasteig', '', 'Am Gasteig'], ['Ernstthal am Rennsteig', '', 'Ernstthal am Rennsteig'], ['Riedwiesen', '', 'Riedwiesen'],
  ]) assert.equal(named(platform, group), name);
});
