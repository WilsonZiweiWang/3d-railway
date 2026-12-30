import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { compile } from '../tools/passenger/build.mjs';
import { indexBoundary, inPolygons, match } from '../tools/passenger/routes.mjs';
import { metres } from '../tools/routes/geo.mjs';
import { read } from '../tools/south-africa/adapter.mjs';
import { inventory, patterns, reversals } from '../tools/south-africa/services.mjs';
import sources from '../tools/south-africa/sources.json' with { type: 'json' };

test('each target region and intercity has a recorded disposition', () => {
  for (const id of ['gautrain', 'gauteng', 'western-cape', 'kwazulu-natal', 'eastern-cape', 'intercity']) {
    assert.ok(inventory.some(row => row.id === id), 'Missing coverage review for ' + id);
  }
  for (const row of inventory) {
    assert.ok(sources.evidence[row.evidenceId], 'Unknown source on ' + row.id);
    if (row.status !== 'open') assert.ok(row.reason, 'Missing reason on ' + row.id);
  }
});

test('every selected pattern uses active dated evidence', () => {
  assert.ok(patterns.length > 0);
  const byId = new Map(inventory.map(row => [row.id, row]));
  for (const pattern of patterns) {
    const source = sources.evidence[pattern.evidenceId];
    assert.ok(source?.operating && source.date && source.url, 'Missing operating evidence on ' + pattern.id);
    assert.ok(pattern.inventoryIds.length > 0);
    for (const id of pattern.inventoryIds) assert.equal(byId.get(id)?.status, 'open', id);
    assert.ok(!pattern.inventoryIds.includes('shosholoza-meyl'));
  }
});

test('current notices keep closed sections out of the patterns', () => {
  const byId = new Map(inventory.map(row => [row.id, row]));
  const used = new Set(patterns.flatMap(p => p.inventoryIds));
  const closed = ['reunion-umlazi', 'koedoespoort-pienaarspoort', 'umgeni-effingham-duffs-road', 'north-coast',
    'winklespruit-kelso', 'bluff', 'springs', 'daveyton', 'lawley-vereeniging', 'kliprivier-vereeniging',
    'malmesbury', 'worcester', 'shosholoza-meyl', 'intercity'];
  for (const id of closed) assert.equal(byId.get(id)?.status, 'excluded', id);
  for (const id of ['kariega', 'crossmoor', 'lenasia']) assert.equal(byId.get(id)?.status, 'open', id);
  assert.ok(!inventory.some(row => row.status === 'unresolved'));
  for (const row of inventory) if (row.status !== 'open') assert.ok(!used.has(row.id), row.id + ' is drawn');
  for (const row of inventory) if (row.status === 'open' && row.kind !== 'stop') assert.ok(used.has(row.id), row.id + ' is not drawn');
});

test('every pattern lists its stops and one source of reviewed track', () => {
  for (const { id, stops, relationId, wayIds } of patterns) {
    assert.ok(stops.length >= 2 && stops.every(Number.isSafeInteger), 'Missing ordered stop IDs on ' + id);
    assert.equal(new Set(stops).size, stops.length, 'Repeated stop on ' + id);
    assert.ok(Number.isSafeInteger(relationId) !== (wayIds?.length > 0), 'Expected a relation or way list on ' + id);
  }
});

const input = await read();
const { files, report } = compile(input);
const service = id => input.services.find(s => s.id === id);
const trace = id => match(service(id), input.ways.filter(w => w.serviceIds.includes(id)), input.rules);
const names = id => service(id).stops.map(s => input.places[s.stationId].name);

test('South Africa compiles without validation errors or missing lines', () => {
  assert.deepEqual(report.validation, []);
  assert.deepEqual(report.audit.missing, []);
  assert.deepEqual(report.issues.filter(i => i.code !== 'BORDER_CLIPPED'), []);
  assert.equal(report.matches.length, patterns.length);
  for (const { id, parts, stops } of report.matches) {
    assert.equal(parts, 1, id + ' is broken into pieces');
    assert.equal(stops.length, service(id).stops.length, id + ' lost a stop');
  }
});

test('the committed assets are what the compiler builds', () => {
  for (const [name, text] of Object.entries(files)) {
    assert.equal(readFileSync(new URL('../data/south-africa/' + name, import.meta.url), 'utf8'), text, name);
  }
  assert.equal(Object.keys(files).length, 3);
});

// Transcribed from the timetables and operator evidence, not from the inventory.
test('representative services call in the published order and end at the evidenced terminals', () => {
  const calls = {
    'gautrain-airport': ['Sandton', 'Marlboro', 'O. R. Tambo International Airport'],
    koedoespoort: ['Pretoria', 'Mears Street', 'Devenish Street', 'Walker Street', 'Loftus Versfeld Park',
      'Rissik', 'Hartbeesspruit', 'Koedoespoort'],
    'south-coast': ['Durban', 'Berea Road', 'Dalbridge', 'Congella', 'Umbilo', 'Rossburgh', 'Clairwood',
      'Montclair', 'Merebank', 'Reunion', 'Pelgrim', 'Isipingo', 'Umbogintwini', 'Pahla', 'Amanzimtoti',
      'Doonside', 'Warner Beach', 'Winklespruit'],
    lenasia: ['Johannesburg', 'Braamfontein', 'Mayfair', 'Grosvenor', 'Langlaagte', 'Croesus', 'Longdale',
      'New Canada', 'Mlamlankunzi', 'Orlando', 'Nancefield', 'Kliptown', 'Tshiawelo', 'Midway', 'Lenasia'],
    crossmoor: ['Durban', 'Berea Road', 'Dalbridge', 'Congella', 'Umbilo', 'Rossburgh', 'Clairwood', 'Montclair',
      'Merebank', 'Havenside', 'Bayview', 'Westcliff', 'Chatsglen', 'Crossmoor'],
    saulsville: ['Pretoria', 'Bosmanstraat', 'Barracks', 'Pretoria Wes', 'Mitchellstraat', 'Rebecca', 'Elektro',
      'Cor Delfos', 'Kalafong', 'Atteridgeville', 'Saulsville'],
    kwamashu: ['Berea Road', 'Durban', 'Moses Mabhida', 'Umgeni', 'Briardene', 'Greenwood Park', 'Red Hill',
      'Avoca', "Duff's Road", 'Tembalihle', 'KwaMashu'],
  };
  for (const [id, expected] of Object.entries(calls)) {
    assert.deepEqual(names(id), expected);
    const { parts } = trace(id), stops = service(id).stops;
    assert.equal(parts.length, 1);
    assert.ok(metres(parts[0][0], stops[0].point) <= 50, id + ' starts away from its terminal');
    assert.ok(metres(parts[0].at(-1), stops.at(-1).point) <= 50, id + ' ends away from its terminal');
  }
  const drawn = new Set(input.services.flatMap(s => names(s.id)));
  for (const closed of ['Lawley', 'Umlazi', 'Zwelethu', 'Pienaarspoort', 'Silverton', 'Effingham', 'Kelso', 'Newclare', 'Springs']) {
    assert.ok(!drawn.has(closed), closed + ' is closed');
  }
});

test('trains turn back only where the inventory documents a dead end', () => {
  const heading = ([x, y], [u, v]) => Math.atan2((u - x) * Math.cos(y * Math.PI / 180), v - y) * 180 / Math.PI;
  const turns = {};
  for (const { id } of input.services) {
    const points = trace(id).parts[0].reduce((kept, p) => {
      if (!kept.length || metres(kept.at(-1), p) > 5) kept.push(p);
      return kept;
    }, []);
    for (let i = 1; i < points.length - 1; i++) {
      const turn = Math.abs(heading(points[i - 1], points[i]) - heading(points[i], points[i + 1]));
      if (Math.min(turn, 360 - turn) > 90) turns[id] = (turns[id] ?? 0) + 1;
    }
  }
  assert.deepEqual(turns, Object.fromEntries(Object.entries(reversals).map(([id, stops]) => [id, stops.length])));
});

test('freight-shared track is used and freight-only track never is', () => {
  assert.ok(trace('new-main').parts.length === 1);
  const freight = input.ways.map(w => ({ ...w, tags: { ...w.tags, usage: 'freight' } }));
  assert.deepEqual(match(service('new-main'), freight, input.rules).parts, []);
  assert.ok(input.ways.every(w => w.tags.usage !== 'freight' && w.tags.usage !== 'industrial'));
});

test('Lesotho is outside the domestic boundary', () => {
  const domestic = indexBoundary(input.rules.boundaryPolygons);
  assert.ok(!inPolygons([28.2, -29.6], domestic));
  assert.ok(inPolygons([26.2, -29.1], domestic));
});

test('the drawn map shades and labels Lesotho inside its outline', () => {
  let map;
  runInNewContext(files['map.js'], { RailMaps: { add(data) { map = data; } } });
  const holes = input.rules.boundaryPolygons.flatMap(polygon => polygon.slice(1));
  assert.ok(holes.length > 0);
  assert.equal(map.borders.length, holes.length);
  const [lesotho] = map.landOverlays;
  assert.equal(lesotho.ring, map.borders[0]);
  assert.ok(inPolygons(lesotho.at, indexBoundary([[holes[0]]])));
  assert.equal(input.text.en.ui[lesotho.name], 'Lesotho');
  for (const lang of ['zh', 'ja']) {
    let text;
    runInNewContext(files[lang + '.js'], { RailMaps: { addText(_id, _lang, data) { text = data; } } });
    assert.ok(text.ui[lesotho.name] && text.ui[lesotho.name] !== lesotho.name);
  }
  assert.ok(map.view.near.r1 > map.view.whole.distance);
});

test('Sources says that most Metrorail stop lists were read through mirrors', () => {
  assert.match(input.text.en.sources, /mostly read through independent mirrors/);
  assert.match(input.text.zh.sources, /大多经独立镜像网站查阅/);
  assert.match(input.text.ja.sources, /大半は独立系の転載サイトで確認/);
});

test('published stations and track agree with the report', () => {
  let map;
  runInNewContext(files['map.js'], { RailMaps: { add(data) { map = data; } } });
  const used = new Set(map.lines.flatMap(l => l.stops.map(s => Array.isArray(s) ? s[0] : s)));
  assert.equal(used.size, report.figures.stations);
  assert.equal(map.lines.length, new Set(patterns.map(p => p.lineId)).size);
  assert.equal(map.figures.all[0][0], report.figures.operatingKm + ' km');
  assert.equal(map.figures.all[1][0], String(report.figures.stations));
  const regions = Object.values(report.figures.regions);
  assert.equal(regions.reduce((n, r) => n + r.stations, 0), report.figures.stations);
  assert.ok(Math.abs(regions.reduce((n, r) => n + r.operatingKm, 0) - report.figures.operatingKm) < 1);
  for (const text of [map.subtitle, files['map.js'], files['zh.js'], files['ja.js']]) assert.doesNotMatch(text, /preview|预览|プレビュー/i);
  for (const text of [map.sources, map.about, files['zh.js'], files['ja.js']]) assert.ok(text.length > 100);
  for (const text of [map.sources, files['zh.js'], files['ja.js']]) {
    assert.match(text, /OpenStreetMap/);
    assert.match(text, /ODbL/);
    assert.match(text, /Geofabrik/);
    assert.match(text, /Natural Earth/);
    assert.match(text, /Kariega/);
  }
});

test('the README and coverage report carry the built counts', () => {
  const text = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\s+/g, ' ');
  const lines = new Set(patterns.map(p => p.lineId)).size, { operatingKm, stations } = report.figures;
  assert.ok(text('README.md').includes(`Gqeberha: ${lines} lines and ${stations} stations`));
  assert.ok(text('tools/south-africa/coverage.md').includes(
    `| **${lines}** | **${operatingKm.toFixed(1)}** | **${stations}** |`));
});

test('the Kariega line says in each language that its stops are unconfirmed', () => {
  const marks = { en: /stops unconfirmed/, zh: /停站未确认/, ja: /停車駅は未確認/ };
  const { name } = input.services.find(s => s.id === 'kariega');
  assert.match(name, marks.en);
  for (const [lang, mark] of Object.entries(marks)) {
    assert.match(input.text[lang].sources, mark);
    assert.match(input.text[lang].about, mark);
    if (lang !== 'en') assert.match(input.text[lang].lines[name], mark);
  }
  assert.equal(input.services.filter(s => marks.en.test(s.name)).length, 1);
});

test('the map is listed, complete and named in three languages', () => {
  const load = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const R = runInNewContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js'].map(load).join('\n') + '\nRailMaps',
    { URLSearchParams });
  const entry = R.maps.find(m => m.id === 'south-africa');
  assert.ok(entry, 'Not registered');
  assert.equal(R.choose('?map=south-africa'), entry);
  assert.equal(entry.folder, 'data/south-africa');
  assert.ok(R.visibleMaps(R.maps, 'china').includes(entry));
  assert.deepEqual(['en', 'zh', 'ja'].map(id => R.language(id).ui[entry.name]), ['South Africa', '南非', '南アフリカ']);
  assert.ok(report.eligible);
  assert.ok(!('preview' in entry) && !('listed' in entry));
  assert.doesNotMatch(load('index.html'), /South Africa \(preview\)/);
});
