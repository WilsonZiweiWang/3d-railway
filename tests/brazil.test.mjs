import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { read } from '../tools/brazil/adapter.mjs';
import { approximate, inventory, lines, patterns, systems } from '../tools/brazil/services.mjs';
import { compile } from '../tools/passenger/build.mjs';
import { indexBoundary, inPolygons, match } from '../tools/passenger/routes.mjs';
import { lengthOf, metres, nearest } from '../tools/routes/geo.mjs';
import sources from '../tools/brazil/sources.json' with { type: 'json' };

// Transcribed from the approved design, not from the catalogue.
const required = {
  vale: ['efvm', 'itabira', 'efc'],
  'sp-metro': ['sp-1', 'sp-2', 'sp-3', 'sp-4', 'sp-5', 'sp-6', 'sp-15', 'sp-17', 'sp-17-washington-luis'],
  'sp-trains': ['sp-7', 'sp-8', 'sp-8-amador-bueno', 'sp-9', 'sp-10', 'sp-11', 'sp-12', 'sp-13', 'expresso-aeroporto'],
  gru: ['aerogru'],
  santos: ['santos-1', 'santos-2'],
  metrorio: ['rio-1', 'rio-2', 'rio-4'],
  trensrj: ['deodoro', 'santa-cruz', 'japeri', 'belford-roxo', 'saracuruna', 'paracambi', 'vila-inhomirim', 'guapimirim'],
  'vlt-carioca': ['vlt-1', 'vlt-2', 'vlt-3', 'vlt-4'],
  'santa-teresa': ['silvestre', 'largo-das-neves'],
  bh: ['bh-1', 'bh-2'],
  brasilia: ['bsb-green', 'bsb-orange'],
  'metro-bahia': ['ssa-1', 'ssa-2'],
  'salvador-vlt': ['ssa-vlt'],
  fortaleza: ['for-south', 'for-west', 'for-northeast', 'for-airport'],
  sobral: ['sobral-north', 'sobral-south'],
  cariri: ['cariri-1'],
  teresina: ['teresina-itarare', 'teresina-todos-os-santos'],
  natal: ['natal-north', 'natal-south'],
  'joao-pessoa': ['joao-pessoa-1'],
  recife: ['recife-jaboatao', 'recife-camaragibe', 'recife-south', 'recife-vlt-curado', 'recife-vlt-cabo'],
  maceio: ['maceio-blue', 'maceio-green'],
  'porto-alegre': ['poa-1'],
};
const byId = new Map(inventory.map(row => [row.id, row]));

test('every required system and branch of the design is open and drawn', () => {
  const drawn = new Set(patterns.flatMap(p => p.inventoryIds));
  for (const [system, branches] of Object.entries(required)) {
    assert.equal(byId.get(system)?.kind, 'system', system);
    for (const id of [system, ...branches]) {
      assert.equal(byId.get(id)?.status, 'open', id);
      assert.ok(drawn.has(id), id + ' is not drawn');
    }
  }
  const listed = Object.entries(required).flat(2);
  assert.deepEqual(inventory.filter(row => row.status === 'open').map(row => row.id).sort(), listed.sort());
});

test('every pattern cites dated operating evidence and an ordered stop list', () => {
  for (const { id, evidenceId, stops } of patterns) {
    const source = sources.evidence[evidenceId];
    assert.ok(source?.operating && /^2026-\d\d-\d\d$/.test(source.date) && source.url.startsWith('https://'), id);
    assert.ok(stops.length >= 2 && stops.every(([key, name]) => key && name), id);
    assert.equal(new Set(stops.map(([key]) => key)).size, stops.length, id + ' repeats a stop');
  }
});

test('stop counts match the operators', () => {
  const counts = {
    'sp-1': 23, 'sp-2': 14, 'sp-3': 18, 'sp-4': 11, 'sp-5': 17, 'sp-6': 6, 'sp-15': 11, 'sp-12': 13, 'sp-13': 3,
    'rio-1': 20, 'rio-2': 26, 'rj-deo': 19, 'rj-scz': 35, 'rj-jap': 32, 'rj-bel': 19, 'rj-sar': 20, 'rj-par': 3, 'rj-vin': 8, 'rj-gua': 15,
    'bh-1': 21, 'bh-2': 2, 'bsb-g': 23, ctb: 13, 'for-s': 20, 'for-w': 10, 'for-a': 2, 'sob-n': 7, 'sob-s': 6, car: 9,
    'the-i': 8, 'the-s': 8, 'nat-n': 14, 'nat-s': 15, jpa: 13, 'mcz-a': 11, 'mcz-v': 4, poa: 22, efvm: 29, itabira: 2, efc: 15,
  };
  for (const [id, count] of Object.entries(counts)) assert.equal(patterns.find(p => p.id === id)?.stops.length, count, id);
  // Silva Freire opens on weekdays only, on the express tracks, so direct trains serve it.
  assert.ok(patterns.find(p => p.id === 'rj-jap-direct').stops.some(([, name]) => name === 'Silva Freire'));
});

test('closed, unopened and tourist services are recorded with a reason and never drawn', () => {
  const used = new Set(patterns.flatMap(p => p.inventoryIds));
  for (const id of ['aeromovel-porto-alegre', 'maceio-mutange', 'muratori', 'vale-night', 'corcovado', 'curitiba-morretes',
    'santos-historic-tram', 'expresso-turistico', 'campos-do-jordao', 'maria-fumaca', 'funiculars', 'sp-6-extension',
    'sp-17-extension', 'fortaleza-east', 'natal-roxa', 'bh-2-extension', 'salvador-vlt-extension', 'rio-2-estacio']) {
    assert.equal(byId.get(id)?.status, 'excluded', id);
  }
  for (const row of inventory.filter(r => r.status === 'excluded')) {
    assert.ok(row.reason?.length > 10 && sources.evidence[row.evidenceId], row.id);
    assert.ok(!used.has(row.id), row.id + ' is drawn');
  }
  const names = new Set(patterns.filter(p => p.system !== 'trensrj').flatMap(p => p.stops.map(([, name]) => name)));
  for (const closed of ['Brasilândia', 'Itaberaba', 'Mutange', 'Antônia Garcia', 'Escada', 'Pata-Pata', 'Barreiro', 'Francisco Muratori']) {
    assert.ok(!names.has(closed), closed);
  }
});

test('stops without a mapped station say how they were placed', () => {
  assert.deepEqual(Object.keys(approximate).sort(), ['altamira', 'ara-ketu', 'arari', 'auzilandia', 'itainopolis', 'nova-vida', 'presa-de-porco']);
  for (const [id, { point, basis }] of Object.entries(approximate)) assert.ok(point.length === 2 && basis.length > 20, id);
});

test('every line and system has names in three languages', () => {
  for (const row of [...lines, ...systems]) for (const lang of ['en', 'zh', 'ja']) assert.ok(row.name[lang], row.id + ' ' + lang);
});

const input = await read();
const { files, report } = compile(input);
const service = id => input.services.find(s => s.id === id);
const traces = new Map(input.services.map(s => [s.id, match(s, input.ways.filter(w => w.serviceIds.includes(s.id)), input.rules)]));
const names = id => service(id).stops.map(s => input.places[s.stationId].name);

test('Brazil compiles with every pattern whole, in Brazil and within 50 m of its stops', () => {
  assert.deepEqual(report.validation, []);
  assert.deepEqual(report.audit.missing, []);
  assert.deepEqual(report.issues, []);
  assert.equal(report.eligible, true);
  assert.equal(report.matches.length, patterns.length);
  for (const { id, parts, stops } of report.matches) {
    assert.equal(parts, 1, id + ' is broken into pieces');
    assert.equal(stops.length, service(id).stops.length, id + ' lost a stop');
    const [line] = traces.get(id).parts;
    let along = -1;
    for (const { id: stop, point } of service(id).stops) {
      const spot = nearest(point, line);
      assert.ok(spot.metres <= 50, id + ' misses ' + stop);
      assert.ok(spot.along > along, id + ' calls at ' + stop + ' out of order');
      along = spot.along;
    }
  }
});

test('the committed assets are what the compiler builds, twice', async () => {
  const again = compile(await read()).files;
  assert.equal(Object.keys(files).length, 3);
  for (const [name, text] of Object.entries(files)) {
    assert.equal(readFileSync(new URL('../data/brazil/' + name, import.meta.url), 'utf8'), text, name);
    assert.equal(again[name], text, name);
  }
});

// Published by the operators, or by ANPTrilhos or Wikipedia where the operator gives none.
test('route lengths agree with published lengths', () => {
  const published = { efvm: 664, efc: 861, ctb: 10.7, poa: 43.8, 'for-s': 24.1, 'for-w': 19.5, 'for-n': 13.2, 'for-a': 2.43,
    car: 13.6, 'sp-6': 5, 'sp-17a+sp-17b': 6.7 };
  for (const [ids, km] of Object.entries(published)) {
    const drawn = ids.split('+').reduce((sum, id) => sum + lengthOf(traces.get(id).parts[0]) / 1000, 0);
    assert.ok(Math.abs(drawn - km) / km < .08, ids + ': ' + drawn.toFixed(2) + ' km, published ' + km);
  }
});

test('no train turns back on itself or runs a long detour', () => {
  const heading = ([x, y], [u, v]) => Math.atan2((u - x) * Math.cos(y * Math.PI / 180), v - y) * 180 / Math.PI;
  for (const [id, { parts: [line] }] of traces) {
    const points = line.reduce((kept, p) => { if (!kept.length || metres(kept.at(-1), p) > 8) kept.push(p); return kept; }, []);
    for (let i = 1; i < points.length - 1; i++) {
      const turn = Math.abs(heading(points[i - 1], points[i]) - heading(points[i], points[i + 1]));
      assert.ok(Math.min(turn, 360 - turn) < 120, id + ' turns back at ' + points[i]);
    }
    const stops = service(id).stops.map(s => s.point);
    const direct = stops.slice(1).reduce((sum, p, i) => sum + metres(stops[i], p), 0);
    // The hillside tram and the airport branch of Fortaleza, whose length is checked above, really do wind.
    const winding = { 'ste-1': 1.6, 'for-a': 2.5 }[id] ?? 1.45;
    assert.ok(lengthOf(line) < direct * winding + 300, id + ' runs ' + lengthOf(line) + ' m for ' + direct);
  }
});

test('Rio light rail follows the one-way streets', () => {
  for (const id of ['vlt-1', 'vlt-1r', 'vlt-2', 'vlt-2r', 'vlt-3', 'vlt-4', 'vlt-4r']) {
    const [line] = traces.get(id).parts;
    let wrong = 0;
    for (const { points } of input.ways.filter(w => w.serviceIds.includes(id) && w.tags.oneway === 'yes')) {
      const from = nearest(points[0], line), to = nearest(points.at(-1), line);
      if (from.metres < 1 && to.metres < 1 && to.along < from.along) wrong += lengthOf(points);
    }
    assert.ok(wrong / lengthOf(line) < .05, id + ' runs ' + Math.round(wrong) + ' m against traffic');
  }
});

// Transcribed from the operators' pages, not from the catalogue.
test('sample services call in the published order', () => {
  assert.deepEqual(names('ctb'), ['São Joaquim', 'Calçada', 'Baixa do Fiscal', 'Santa Luzia', 'Pedreira', 'Voluntários da Pátria',
    'Lobato', 'União', 'Marisqueiras', 'Plataforma', 'Itacaranha', 'Praia Grande', 'Ara Ketu (≈)']);
  assert.deepEqual(names('the-i'), ['Alberto Silva', 'Matinha', 'Frei Serafim', 'Ilhotas', 'Boa Esperança', 'Renascença', 'Parque Ideal', 'Itararé']);
  assert.deepEqual(names('sp-6'), ['João Paulo I', 'Freguesia do Ó', 'Santa Marina', 'Água Branca', 'SESC-Pompeia', 'Perdizes']);
  assert.deepEqual(names('rj-gua').slice(0, 4), ['Saracuruna', 'Parque Estrela', 'Santa Dalila', 'Suruí']);
  assert.deepEqual(names('vlt-1r').slice(0, 7), ['Terminal Gentileza', 'Rodoviária', 'Equador', 'Pereira Reis', 'Gamboa', 'Providência', 'Harmonia']);
  assert.deepEqual(names('efvm').slice(-3), ['Rio Piracicaba', 'Dois Irmãos', 'Belo Horizonte']);
});

test('stations that share a name in different cities stay apart', () => {
  for (const [name, count] of Object.entries({ Aeroporto: 4, Central: 3, 'Santa Luzia': 2, 'Tancredo Neves': 2, Mercado: 3 })) {
    assert.ok(Object.values(input.places).filter(p => p.name === name).length >= count, name);
  }
});

test('no freight-only or closed track is kept', () => {
  assert.ok(input.ways.every(w => w.tags.usage !== 'freight' && w.tags.passenger !== 'no' && w.tags.railway !== 'construction'));
});

test('neighbouring countries are labelled, drawn apart and outside every figure', () => {
  const domestic = indexBoundary(input.rules.boundaryPolygons);
  const capitals = { Argentina: [-58.4, -34.6], Bolivia: [-63.18, -17.78], Colombia: [-74.07, 4.71], 'French Guiana (France)': [-52.33, 4.92],
    Guyana: [-58.16, 6.75], Peru: [-73.25, -3.75], Paraguay: [-57.4, -25.25], Suriname: [-55.2, 5.75], Uruguay: [-56.17, -34.8], Venezuela: [-66.9, 10.45] };
  let map;
  runInNewContext(files['map.js'], { RailMaps: { add(data) { map = data; } } });
  assert.deepEqual(input.landOverlays.map(o => o.name).sort(), Object.keys(capitals).sort());
  for (const { name, at, ring } of input.landOverlays) {
    const own = indexBoundary([[ring]]);
    assert.ok(inPolygons(capitals[name], own), name);
    assert.ok(!inPolygons(capitals[name], domestic) && !inPolygons(at, domestic), name);
    // Two labels sit off the coast, where no other country is nearer.
    const gap = o => inPolygons(at, indexBoundary([[o.ring]])) ? 0 : nearest(at, o.ring).metres;
    const [closest] = input.landOverlays.toSorted((a, b) => gap(a) - gap(b));
    assert.equal(closest.name, name);
    if (!['Suriname', 'French Guiana (France)'].includes(name)) assert.equal(gap(closest), 0, name);
    for (const lang of ['zh', 'ja']) assert.ok(input.text[lang].ui[name] !== name, lang + ' ' + name);
  }
  assert.equal(map.landOverlays.length, 10);
  // Border towns on the Brazilian side.
  for (const point of [[-54.58, -25.52], [-51.83, 3.84], [-55.53, -30.88], [-69.94, -4.23]]) {
    const where = input.landOverlays.filter(o => inPolygons(point, indexBoundary([[o.ring]])));
    assert.deepEqual(where.map(o => o.name).filter(n => !['Paraguay', 'Uruguay', 'Colombia', 'French Guiana (France)'].includes(n)), []);
  }
});

test('the coastal matching boxes are far from every land border', () => {
  for (const polygon of input.rules.boundaryPolygons.filter(([ring]) => ring.length === 5)) {
    for (const { ring } of input.landOverlays) assert.ok(nearest(polygon[0][0], ring).metres > 200_000);
  }
});

test('the text says that most of the network is freight and lists the known gaps', () => {
  assert.match(input.text.en.about, /most of it carries only freight/);
  assert.match(input.text.zh.about, /大部分只运货/);
  assert.match(input.text.ja.about, /大半は貨物専用/);
  for (const lang of ['en', 'zh', 'ja']) {
    assert.ok(input.text[lang].sources.includes('≈'), lang);
    for (const name of ['Arari', 'Auzilândia', 'Altamira', 'Presa de Porco', 'Nova Vida', 'Itainópolis', 'Ara Ketu', 'Mutange', 'Muratori']) {
      assert.ok(input.text[lang].sources.includes(name), lang + ' ' + name);
    }
  }
});

test('Brazil is listed as a preview and the documents carry the built counts', () => {
  const maps = runInNewContext(readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8') + '\nRailMaps.maps', { URLSearchParams });
  const row = maps.find(m => m.id === 'brazil');
  assert.ok(row?.preview && row.listed);
  const page = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
  assert.match(page('lang/zh.js'), /Brazil'?: '巴西'/);
  assert.match(page('lang/ja.js'), /Brazil'?: 'ブラジル'/);
  const { operatingKm, stations } = report.figures;
  const count = patterns.length + ' patterns';
  for (const text of [String(stations), operatingKm.toLocaleString('en'), count]) assert.ok(page('tools/brazil/coverage.md').includes(text), text);
  for (const text of [String(stations), operatingKm.toLocaleString('en')]) assert.ok(page('README.md').includes(text), text);
  assert.match(page('README.md'), /^## Brazil preview$/m);
});

test('the seven approximate stops remain in the built lines and are marked', () => {
  let map;
  runInNewContext(files['map.js'], { RailMaps: { add(data) { map = data; } } });
  const stops = new Set(map.lines.flatMap(line => line.stops.map(stop => Array.isArray(stop) ? stop[0] : stop)));
  const names = [...stops].map(key => map.places[key][2]).filter(name => name.endsWith(' (≈)'));
  assert.deepEqual(names.sort(), ['Altamira', 'Ara Ketu', 'Arari', 'Auzilândia', 'Itainópolis', 'Nova Vida', 'Presa de Porco (Vila Pindaré)']
    .map(name => name + ' (≈)').sort());
});
