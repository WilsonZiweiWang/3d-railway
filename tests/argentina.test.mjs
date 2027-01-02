import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compile } from '../tools/passenger/build.mjs';
import { indexBoundary, inPolygons, match } from '../tools/passenger/routes.mjs';
import { lengthOf, nearest } from '../tools/routes/geo.mjs';
import { read } from '../tools/argentina/adapter.mjs';
import { inventory, patterns, expectedKm } from '../tools/argentina/services.mjs';
import sources from '../tools/argentina/sources.json' with { type: 'json' };

const input = await read();
const { files, report } = compile(input);
const byId = new Map(input.services.map(s => [s.id, s]));
const route = s => match(s, input.ways.filter(w => w.serviceIds.includes(s.id)), input.rules);
const names = id => patterns.find(p => p.id === id).stops.map(([name]) => name);

test('every line has the number of stops in its timetable', () => {
  const counts = {
    'mar-del-plata': 14, rosario: 13, junin: 16, bragado: 9, patagonico: 12, 'expreso-rionegrino': 7,
    'roca-la-plata': 18, 'roca-ezeiza': 14, 'roca-canuelas': 12, 'roca-korn': 14, 'roca-temperley': 17,
    'roca-quilmes': 13, 'roca-haedo': 11, 'roca-monte': 4, 'roca-chascomus': 7, 'roca-universitario': 11,
    'sarmiento-moreno': 16, 'sarmiento-mercedes': 14, 'sarmiento-las-heras': 9, 'mitre-tigre': 17,
    'mitre-suarez': 15, 'mitre-mitre': 10, 'mitre-zarate': 11, 'mitre-cardales': 9, 'san-martin': 22,
    'belgrano-sur-catan': 13, 'belgrano-sur-marinos': 10, 'belgrano-sur-lozano': 5, 'belgrano-norte': 23,
    urquiza: 23, costa: 11, 'chaco-metropolitano': 14, 'chaco-los-amores': 12, 'chaco-chorotis': 16,
    'salta-guemes': 5, 'salta-quijano': 6, sierras: 22, santiago: 4, posadas: 2, 'subte-a': 18, 'subte-b': 17,
    'subte-c': 7, 'subte-d': 16, 'subte-e': 16, 'subte-h': 12, 'premetro-civico': 14, 'premetro-savio': 16,
    'mendoza-gutierrez': 25, 'mendoza-benegas': 11,
  };
  assert.deepEqual(Object.fromEntries(patterns.map(p => [p.id, p.stops.length])), counts);
  assert.deepEqual(names('roca-universitario').slice(5), ['Diagonal 73', 'Policlínico', 'Avenida 7',
    'Circunvalación', 'Meridiano V', 'Hospital San Juan de Dios']);
  assert.deepEqual(names('bragado').slice(0, 3), ['Once', 'Haedo', 'Luján']);
});

test('closed stations are left out and lines cut short by works end where trains end', () => {
  const all = new Set(patterns.flatMap(p => p.stops.map(([name]) => p.layer + '/' + name)));
  for (const name of ['cr/Hipólito Yrigoyen', 'subte/Lavalle', 'subte/Independencia', 'subte/General Urquiza']) {
    assert.ok(!all.has(name), name);
  }
  assert.ok(![...all].some(name => name.startsWith('subte/Entre Ríos')));
  assert.equal(names('sarmiento-las-heras').at(-1), 'General Las Heras');
  assert.equal(names('mitre-cardales').at(-1), 'Los Cardales');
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

test('suspended and tourist trains are listed but not drawn', () => {
  for (const id of ['cordoba', 'tucuman', 'tren-del-valle', 'capilla-del-senor', 'trochita', 'nubes']) {
    assert.equal(inventory.find(row => row.id === id)?.status, 'excluded', id);
  }
  // Tracks near Tucumán, Neuquén and Esquel carry none of the drawn services.
  for (const [w, s, e, n] of [[-66, -27.5, -64.9, -26], [-69, -39.5, -67, -38], [-72, -43.5, -70, -41.9]]) {
    for (const way of input.ways) for (const [lon, lat] of way.points) {
      assert.ok(!(lon > w && lon < e && lat > s && lat < n), 'Track that should not be drawn: ' + way.id);
    }
  }
});

test('each line is one gap-free path over passenger track, with stops in order', () => {
  for (const s of input.services) {
    const { parts, source, issues } = route(s);
    assert.equal(source, 'osm', s.id);
    // The train to Encarnación is drawn as far as the border.
    if (s.id === 'posadas') {
      assert.deepEqual(issues, [{ code: 'BORDER_CLIPPED', serviceId: 'posadas' }]);
      assert.equal(parts.length, 1);
      continue;
    }
    assert.deepEqual(issues, [], s.id);
    assert.equal(parts.length, 1, s.id);
    const km = lengthOf(parts[0]) / 1000, expected = expectedKm[s.id];
    assert.ok(Math.abs(km / expected - 1) < .02, s.id + ': ' + km.toFixed(1) + ' km, expected ' + expected);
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
    assert.ok(['rail', 'subway', 'light_rail', 'tram'].includes(tags.railway), id + ' ' + tags.railway);
    assert.ok(!['yard', 'spur', 'siding'].includes(tags.service) || reviewed.has(id), id + ' ' + tags.service);
    assert.notEqual(tags.usage, 'freight');
  }
});

test('the map is complete, has no preview label and matches the committed files', () => {
  assert.deepEqual(report.validation, []);
  assert.deepEqual(report.issues.map(issue => issue.serviceId), ['posadas']);
  assert.equal(report.eligible, true);
  for (const name of ['map.js', 'zh.js', 'ja.js']) {
    assert.doesNotMatch(files[name], /Preview|预览|プレビュー/);
    assert.equal(files[name], readFileSync(new URL('../data/argentina/' + name, import.meta.url), 'utf8'), name);
  }
});

test('neighbouring countries are labelled inside their own land and outside Argentina', () => {
  assert.deepEqual(input.landOverlays.map(o => o.name), ['Chile', 'Bolivia', 'Paraguay', 'Brazil', 'Uruguay']);
  const argentina = indexBoundary(input.land);
  for (const { name, at, ring } of input.landOverlays) {
    assert.ok(inPolygons(at, indexBoundary([[ring]])), name);
    assert.ok(!inPolygons(at, argentina), name);
  }
  assert.equal(new Set(input.landOverlays.map(o => o.color)).size, 1);
  assert.deepEqual(input.borders ?? [], []);
});

test('the disputed South Atlantic islands are not on the map', () => {
  for (const [ring] of input.land) for (const [lon, lat] of ring) {
    assert.ok(!(lon > -62 && lat < -50), lon + ', ' + lat);
  }
});

test('names and notes are translated', () => {
  assert.deepEqual(input.cityLabels.map(c => c.name), ['Buenos Aires', 'Mendoza']);
  for (const lang of ['zh', 'ja']) {
    for (const { name } of input.cityLabels) assert.notEqual(input.text[lang].places[name], name);
    for (const { name, note } of input.services) {
      assert.notEqual(input.text[lang].lines[name], name, name);
      if (note) assert.ok(input.text[lang].notes[note], note);
    }
  }
});
