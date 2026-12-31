import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compile } from '../tools/passenger/build.mjs';
import { indexBoundary, inPolygons, match } from '../tools/passenger/routes.mjs';
import { lengthOf, nearest } from '../tools/routes/geo.mjs';
import { read } from '../tools/iran/adapter.mjs';
import { inventory, patterns, expectedKm } from '../tools/iran/services.mjs';
import sources from '../tools/iran/sources.json' with { type: 'json' };

const input = await read();
const { files, report } = compile(input);
const byId = new Map(input.services.map(s => [s.id, s]));
const route = s => match(s, input.ways.filter(w => w.serviceIds.includes(s.id)), input.rules);
const names = id => patterns.find(p => p.id === id).stops.map(([name]) => name);

test('every line has the reviewed number of stops', () => {
  const counts = {
    'tehran-mashhad': 5, 'tabriz-mashhad': 16, 'tehran-khavaran': 3, 'tehran-urmia': 2, 'tehran-van': 5,
    'tehran-ardabil': 6, 'rasht-mashhad': 2, 'tehran-gorgan': 16, 'sari-mashhad': 2, 'tehran-khorramshahr': 8,
    'kermanshah-mashhad': 11, 'hamadan-mashhad': 8, 'sanandaj-mashhad': 4, 'tehran-shiraz': 12, 'shiraz-mashhad': 16,
    'isfahan-mashhad': 7, 'isfahan-bandar-abbas': 2, 'tehran-bandar-abbas': 13, 'tehran-kerman': 11,
    'tehran-zahedan': 2, 'kerman-mashhad': 2, 'bandar-abbas-mashhad': 2, 'tehran-tabas': 16, 'tehran-khaf': 2,
    parand: 8, emamzadeh: 5, garmsar: 5, takestan: 7, qom: 2, jamkaran: 5, firuzkuh: 12, 'pol-e-sefid': 16,
    'andimeshk-ahvaz': 10, 'andimeshk-dorud': 15, 'khorramshahr-ahvaz': 5, 'karun-mahshahr': 6, 'tabriz-jolfa': 8,
    'tabriz-university': 2, 'mashhad-sarakhs': 9, 'zahedan-khash': 2, 'tehran-1': 29, 'tehran-1-airport': 4,
    'tehran-2': 22, 'tehran-3': 25, 'tehran-4': 20, 'tehran-4-mehrabad': 3, 'tehran-5': 13, 'tehran-6': 26,
    'tehran-7': 22, 'mashhad-1': 24, 'mashhad-2': 13, 'mashhad-3': 4, 'karaj-2': 4, 'isfahan-1': 20,
    'tabriz-1': 18, 'shiraz-1': 20, 'shiraz-2': 7,
  };
  assert.deepEqual(Object.fromEntries(patterns.map(p => [p.id, p.stops.length])), counts);
  assert.deepEqual(names('jamkaran'), ['Tehran', 'Tappeh Sefid', 'Eslamshahr', 'Mohammadiyeh', 'Jamkaran']);
  assert.deepEqual(names('mashhad-3'), ['Shohada', 'Bab Ol-Javad', 'Basij', 'Imam Reza']);
});

test('lines have dated evidence and exclusions have reasons', () => {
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

test('trains that were not confirmed are listed but not drawn', () => {
  assert.deepEqual(report.audit.missing, ['tehran-isfahan', 'tehran-rasht']);
  for (const id of ['herat', 'tabriz-metro-2', 'qom-metro', 'ahvaz-metro', 'ahvaz-railbus']) {
    assert.equal(inventory.find(row => row.id === id)?.status, 'excluded', id);
    assert.ok(!byId.has(id), id);
  }
});

test('intercity lines say when their stops are not from the timetable', () => {
  for (const s of input.services.filter(s => s.layer === 'icr')) assert.ok(s.note, s.id);
  assert.match(byId.get('tehran-urmia').note, /Only the end stations are confirmed/);
});

test('each line is one gap-free path over passenger track, with stops in order', () => {
  for (const s of input.services) {
    const { parts, source, issues } = route(s);
    assert.equal(source, 'osm', s.id);
    assert.deepEqual(issues, [], s.id);
    assert.equal(parts.length, 1, s.id);
    const km = lengthOf(parts[0]) / 1000, expected = expectedKm[s.id];
    assert.ok(Math.abs(km - expected) < Math.max(.02 * expected, .06), s.id + ': ' + km.toFixed(1) + ' km, expected ' + expected);
    // Sanandaj trains enter and leave Hamadan the same way, so positions there are not in order.
    if (s.id === 'sanandaj-mashhad') continue;
    let along = -1;
    for (const stop of s.stops) {
      const spot = nearest(stop.point, parts[0]);
      assert.ok(spot.metres < 100, s.id + ' misses ' + stop.id + ' by ' + spot.metres);
      assert.ok(spot.along > along, s.id + ' out of order at ' + stop.id);
      along = spot.along;
    }
  }
});

test('trains from the west to Mashhad run through Tehran, and southern ones through Tabas', () => {
  const passes = (id, stop, limit = 200) => nearest(input.places[stop].point, route(byId.get(id)).parts[0]).metres < limit;
  const place = name => Object.keys(input.places).find(id => input.places[id].name === name);
  assert.ok(passes('rasht-mashhad', place('Tehran')));
  for (const id of ['kerman-mashhad', 'bandar-abbas-mashhad']) assert.ok(passes(id, place('Tabas')), id);
});

test('track order does not change a route', () => {
  for (const s of input.services) {
    const ways = input.ways.filter(w => w.serviceIds.includes(s.id));
    assert.deepEqual(match(s, ways.toReversed(), input.rules), match(s, ways, input.rules), s.id);
  }
});

test('no yard, spur, freight or future track is selected', () => {
  for (const { id, tags } of input.ways) {
    assert.ok(['rail', 'subway', 'light_rail'].includes(tags.railway), id + ' ' + tags.railway);
    assert.ok(!['yard', 'spur', 'siding'].includes(tags.service), id + ' ' + tags.service);
    assert.notEqual(tags.usage, 'freight');
  }
});

test('the map is a labelled preview and matches the committed files', () => {
  assert.deepEqual(report.validation, []);
  assert.deepEqual(report.issues, []);
  assert.equal(report.eligible, false);
  for (const [name, label] of [['map.js', 'Preview'], ['zh.js', '预览'], ['ja.js', 'プレビュー']]) {
    assert.ok(files[name].includes(label), name);
    assert.equal(files[name], readFileSync(new URL('../data/iran/' + name, import.meta.url), 'utf8'), name);
  }
});

test('only the mainland is drawn, and neighbours are labelled inside their own land', () => {
  assert.equal(input.land.length, 1);
  const iran = indexBoundary(input.land);
  assert.ok(!inPolygons([55.03, 25.87], iran) && !inPolygons([56.27, 26.95], iran)); // Abu Musa, Qeshm
  for (const { name, at, ring } of input.landOverlays) {
    assert.ok(inPolygons(at, indexBoundary([[ring]])), name);
    assert.ok(!inPolygons(at, iran), name);
  }
  assert.equal(new Set(input.landOverlays.map(o => o.color)).size, 1);
  assert.deepEqual(input.borders ?? [], []);
});

test('names and notes are translated', () => {
  assert.equal(input.cityLabels.length, 6);
  for (const lang of ['zh', 'ja']) {
    for (const { name } of input.cityLabels) assert.notEqual(input.text[lang].places[name], name);
    for (const { name, note } of input.services) {
      assert.notEqual(input.text[lang].lines[name], name, name);
      if (note) assert.ok(input.text[lang].notes[note], note);
    }
  }
});
