import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compile } from '../tools/passenger/build.mjs';
import { indexBoundary, inPolygons, match } from '../tools/passenger/routes.mjs';
import { lengthOf, nearest } from '../tools/routes/geo.mjs';
import { read } from '../tools/mexico/adapter.mjs';
import { inventory, patterns, expectedKm } from '../tools/mexico/services.mjs';
import sources from '../tools/mexico/sources.json' with { type: 'json' };

const input = await read();
const { files, report } = compile(input);
const byId = new Map(input.services.map(s => [s.id, s]));
const route = s => match(s, input.ways.filter(w => w.serviceIds.includes(s.id)), input.rules);
const names = id => patterns.find(p => p.id === id).stops.map(([name]) => name);

test('every approved line has its operator-confirmed number of stops', () => {
  const counts = {
    'maya-palenque-cancun': 22, 'maya-cancun-chetumal': 9, 'maya-chetumal-escarcega': 6, chepe: 16,
    insurgente: 7, suburbano: 7, 'felipe-angeles': 12, ajolote: 18,
    'metro-1': 20, 'metro-2': 24, 'metro-3': 21, 'metro-4': 10, 'metro-5': 13, 'metro-6': 11, 'metro-7': 14,
    'metro-8': 19, 'metro-9': 12, 'metro-a': 10, 'metro-b': 21, 'metro-12': 20,
    'gdl-1': 20, 'gdl-2': 10, 'gdl-3': 18, 'gdl-4': 8, 'mty-1': 19, 'mty-2': 13, 'mty-3': 9,
  };
  assert.deepEqual(Object.fromEntries(patterns.map(p => [p.id, p.stops.length])), counts);
  const maya = patterns.filter(p => p.id.startsWith('maya-')).flatMap(p => p.stops.map(([name]) => name));
  assert.equal(new Set(maya).size, 34);
  assert.deepEqual(names('chepe'), ['Chihuahua', 'Cuauhtémoc', 'La Junta', 'San Juanito', 'Creel', 'Pitorreal',
    'Divisadero', 'Posada', 'San Rafael', 'Cuiteco', 'Bahuichivo', 'Témoris', 'Loreto', 'El Fuerte', 'Sufragio',
    'Los Mochis']);
  assert.deepEqual(names('felipe-angeles').slice(0, 5), names('suburbano').slice(0, 5));
});

test('open lines have dated evidence and exclusions have reasons', () => {
  const rows = new Map(inventory.map(row => [row.id, row]));
  for (const p of patterns) {
    const e = sources.evidence[p.evidenceId];
    assert.ok(e?.operating && e.date && e.url, p.id);
    for (const id of p.inventoryIds) assert.equal(rows.get(id)?.status, 'open', id);
  }
  for (const row of inventory) {
    assert.ok(sources.evidence[row.evidenceId], row.id);
    if (row.status !== 'open') assert.ok(row.reason, row.id);
  }
});

test('suspended Interoceanic lines are listed but not drawn', () => {
  for (const id of ['fit-z', 'fit-fa', 'fit-k', 'tehuanito']) {
    assert.equal(inventory.find(row => row.id === id)?.status, 'excluded');
  }
  // The isthmus lies between the Chepe and Mexico City to the west and Palenque to the east.
  for (const way of input.ways) for (const [lon, lat] of way.points) {
    assert.ok(!(lon > -98 && lon < -92.05 && lat < 19), 'Track on the isthmus: ' + way.id);
  }
});

test('each line is one gap-free path over passenger track, with stops in order', () => {
  for (const s of input.services) {
    const { parts, source, issues } = route(s);
    assert.equal(source, 'osm', s.id);
    assert.deepEqual(issues, [], s.id);
    assert.equal(parts.length, 1, s.id);
    const km = lengthOf(parts[0]) / 1000, expected = expectedKm[s.id];
    assert.ok(Math.abs(km / expected - 1) < .11, s.id + ': ' + km.toFixed(1) + ' km, expected ' + expected);
    let along = -1;
    for (const stop of s.stops) {
      const spot = nearest(stop.point, parts[0]);
      assert.ok(spot.metres < 100, s.id + ' misses ' + stop.id + ' by ' + spot.metres);
      assert.ok(spot.along > along, s.id + ' out of order at ' + stop.id);
      along = spot.along;
    }
  }
});

test('track order does not change a route', () => {
  for (const s of input.services) {
    const ways = input.ways.filter(w => w.serviceIds.includes(s.id));
    assert.deepEqual(match(s, ways.toReversed(), input.rules), match(s, ways, input.rules), s.id);
  }
});

test('no yard, spur, freight or future track is selected', () => {
  const reviewed = new Set(Object.values(input.rules.exceptions).flatMap(x => x.allowWayIds ?? []));
  for (const { id, tags } of input.ways) {
    assert.ok(['rail', 'subway', 'light_rail'].includes(tags.railway), id + ' ' + tags.railway);
    assert.ok(!['yard', 'spur', 'siding'].includes(tags.service) || reviewed.has(id), id + ' ' + tags.service);
    assert.notEqual(tags.usage, 'freight');
  }
});

test('the airport train shares the Suburbano trunk to Lechería', () => {
  const ids = id => new Set(input.ways.filter(w => w.serviceIds.includes(id)).map(w => w.id));
  const airport = ids('felipe-angeles');
  const shared = [...ids('suburbano')].filter(id => airport.has(id));
  const km = input.ways.filter(w => shared.includes(w.id)).reduce((sum, w) => sum + lengthOf(w.points), 0) / 1000;
  assert.ok(km > 16, 'Only ' + km + ' km shared');
});

test('the map is complete, has no preview label and matches the committed files', () => {
  assert.deepEqual(report.validation, []);
  assert.deepEqual(report.issues, []);
  assert.equal(report.eligible, true);
  for (const name of ['map.js', 'zh.js', 'ja.js']) {
    assert.doesNotMatch(files[name], /Preview|预览|プレビュー/);
    assert.equal(files[name], readFileSync(new URL('../data/mexico/' + name, import.meta.url), 'utf8'), name);
  }
});

test('neighbouring countries are labelled inside their own land and outside Mexico', () => {
  assert.deepEqual(input.landOverlays.map(o => o.name), ['United States', 'Guatemala', 'Belize']);
  const mexico = indexBoundary(input.land);
  for (const { name, at, ring } of input.landOverlays) {
    assert.ok(inPolygons(at, indexBoundary([[ring]])), name);
    assert.ok(!inPolygons(at, mexico), name);
  }
  // Belize and Guatemala dispute their border, so the map draws none between them.
  assert.equal(input.landOverlays[1].color, input.landOverlays[2].color);
  assert.deepEqual(input.borders ?? [], []);
});

test('the three metro cities are named on the national view in every language', () => {
  assert.deepEqual(input.cityLabels.map(c => c.name), ['Mexico City', 'Guadalajara', 'Monterrey']);
  for (const lang of ['zh', 'ja']) for (const { name } of input.cityLabels) {
    assert.notEqual(input.text[lang].places[name], name);
  }
});
