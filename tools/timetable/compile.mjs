// Turns traced timetable patterns into the files of a country's map. A country gives its tables, words and rules in tools/<country>/map.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkMap } from '../../tests/check-data.mjs';
import { shortId, thinned } from '../france/build.mjs';
import { readFeeds } from '../france/gtfs.mjs';
import { countryOf } from '../france/trace.mjs';
import { tracksOf } from '../germany/tracks.mjs';
import { mapSource, textSource } from '../routes/files.mjs';
import { encode, lengthOf, metres, nearest, simplify } from '../routes/geo.mjs';
import { insideOf, landOf } from '../routes/land.mjs';
import { writeAssets } from '../passenger/build.mjs';
import { sourcesOf } from './fetch.mjs';
import { guided } from './guide.mjs';
import { coverageText } from './text.mjs';

export const THRESHOLD = 0.95;
const TYPES = { highSpeed: 'hsr', intercity: 'icr', regional: 'cr' }, OUTLINE_UNIT = 1000;
const SIMPLIFY = 12;                    // metres
const ON_LINE = { highSpeed: 950, intercity: 950, regional: 950, suburban: 950, metro: 450, tram: 450 };
const ONE_STATION = 400;                // entries with the same name this close are one station
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const round = p => p.map(x => Math.round(x * 1e5) / 1e5);
const boxOf = points => points.reduce(([w, s, e, n], [x, y]) => [Math.min(w, x), Math.min(s, y), Math.max(e, x), Math.max(n, y)], [Infinity, Infinity, -Infinity, -Infinity]);
export const plainName = name => name.replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Why the map can't be published: a list of reasons, empty if it can.
export function gate({ categories, areas, validation, missing, orphans }, { categories: wanted, regions }) {
  const short = wanted.filter(key => !categories[key]?.eligible || categories[key].represented < THRESHOLD * categories[key].eligible)
    .map(key => `${key}: ${categories[key]?.represented ?? 0} of ${categories[key]?.eligible ?? 0} patterns are represented; ${THRESHOLD * 100}% are needed`);
  const empty = Object.entries(areas).filter(([, count]) => !count).map(([name]) => name + ' has no station');
  if (Object.keys(areas).length !== regions) empty.push(`${Object.keys(areas).length} regions instead of ${regions}`);
  return [...validation, ...short, ...empty, ...missing.map(row => 'Not drawn: ' + row), ...orphans.map(row => 'A stop served only by patterns that are not drawn: ' + row)];
}

// corridors: [{category, stops}], where a drawn pattern must call at the stops in that order or the reverse; | separates spellings and > marks a stop abroad.
// cityLines: [{type, name}] that must be on the map. Returns the rows with nothing to show for them.
export function missingFrom({ corridors, cityLines }, patterns, lines) {
  const calls = (stop, want) => want.split('|').some(text => Boolean(stop.abroad) === text.startsWith('>') && plainName(stop.name).includes(plainName(text)));
  const inOrder = (stops, wanted) => { let i = 0; for (const stop of stops) if (i < wanted.length && calls(stop, wanted[i])) i++; return i === wanted.length; };
  const drawn = new Set(lines.map(({ type, name }) => type + ' ' + name));
  return [...corridors.filter(({ category, stops }) => !patterns.some(p => p.category === category && (inOrder(p.stops, stops) || inOrder(p.stops.toReversed(), stops)))).map(({ category, stops }) => `${category}: ${stops.join(' – ')}`),
    ...cityLines.map(({ type, name }) => type + ' ' + name).filter(row => !drawn.has(row))];
}

export async function readPatterns(country, rules) {
  const { folder, sources } = sourcesOf(country), feeds = sources.downloads.filter(({ use }) => use === 'timetable');
  const found = await readFeeds(feeds.map(source => [path.join(folder, 'gtfs', source.id), source, source.snapshot ?? sources.snapshot]), rules);
  return { patterns: found.flatMap(({ patterns }) => patterns), excluded: Object.fromEntries(feeds.map(({ producer }, i) => [producer, Object.fromEntries(found[i].excluded)])) };
}

function areasFrom(areas, regions) {
  const list = Object.entries(areas).map(([code, name]) => ({ code, name, rings: regions[code].polygons.flatMap(polygon => polygon) }));
  for (const area of list) { const tests = area.rings.map(insideOf); area.has = p => tests.reduce((odd, has) => has(p) ? !odd : odd, false); }
  const spots = [[0, 0], ...[.002, .005, .01, .03].flatMap(r => Array.from({ length: 16 }, (_, i) => [r * 1.5 * Math.cos(i * Math.PI / 8), r * Math.sin(i * Math.PI / 8)]))];
  const areaOf = ([x, y]) => { for (const [dx, dy] of spots) { const found = list.find(area => area.has([x + dx, y + dy])); if (found) return found; } return null; };
  return { list, areaOf };
}

// One place for every station that a drawn line serves. Returns {keyOf: Map(station id -> place key), places}.
function placesFrom(lines, { main, labelled = [], below = [] }) {
  const found = new Map();
  for (const { patterns, category } of lines) for (const pattern of patterns) for (const stop of pattern.home) {
    if (!found.has(stop.id)) found.set(stop.id, { name: stop.name, far: 0, points: new Map() });
    const own = found.get(stop.id), key = stop.point.join();
    if (category === 'highSpeed' || category === 'intercity') own.far += pattern.trips;
    own.points.set(key, { point: stop.point, trips: (own.points.get(key)?.trips ?? 0) + pattern.trips });
  }
  const keyOf = new Map(), byName = new Map(), places = {};
  for (const id of [...found.keys()].sort()) {
    const { name, far, points } = found.get(id), same = byName.get(plainName(name)) ?? [];
    const { point } = [...points.values()].sort((a, b) => b.trips - a.trips || compare(a.point.join(), b.point.join()))[0];
    let key = same.find(other => metres(places[other].at, point) <= ONE_STATION);
    if (!key) { key = 's' + shortId(id).slice(0, 8); if (places[key]) throw new Error('Two stations share the key ' + key); places[key] = { at: round(point), name, rank: 3, far: 0 }; byName.set(plainName(name), [...same, key]); }
    keyOf.set(id, key);
    places[key].far += far;
  }
  // Labels: the main cities, then the busiest long-distance stations with some room between them, then the other long-distance stations.
  const busy = Object.keys(places).filter(key => places[key].far).sort((a, b) => places[b].far - places[a].far || compare(a, b)), named = [];
  const clear = (at, room) => named.every(other => metres(at, other) > room), give = (key, rank) => { places[key].rank = rank; named.push(places[key].at); };
  for (const spot of main) { const near = busy.find(key => metres(places[key].at, spot) < 1500); if (!near) throw new Error('No long-distance station near ' + spot); if (places[near].rank === 3) give(near, 0); }
  for (const name of labelled) { const key = Object.keys(places).find(k => places[k].name === name); if (key) give(key, 1); }
  let left = 60;
  for (const key of busy) if (left && places[key].rank === 3 && clear(places[key].at, 25000)) { give(key, 1); left--; }
  for (const key of busy) if (places[key].rank === 3 && clear(places[key].at, 3000)) give(key, 2);
  const labelsBelow = below.map(name => { const key = Object.keys(places).find(k => places[k].name === name && places[k].rank < 3); if (!key) throw new Error('No labelled station ' + name); return key; }).sort();
  return { keyOf, places, labelsBelow };
}

// Puts a line's stations on its drawn track. A place key alone will do if the line passes the place itself.
function stopsOn(line, pieces, keyOf, places, problems) {
  const ready = pieces.map(points => ({ points, box: boxOf(points) })), own = new Map(), found = [], reach = 0.015;
  for (const pattern of line.patterns) for (const { id, point } of pattern.home) {
    const key = keyOf.get(id);
    if (!own.has(key) || pattern.trips > own.get(key).trips) own.set(key, { point, trips: pattern.trips });
  }
  for (const [key, { point: at }] of own) {
    let best = { metres: Infinity };
    for (const { points, box: [w, s, e, n] } of ready) {
      if (at[0] < w - reach || at[0] > e + reach || at[1] < s - reach || at[1] > n + reach) continue;
      const spot = nearest(at, points);
      if (spot.metres < best.metres) best = spot;
    }
    if (best.metres <= ON_LINE[line.category]) found.push(metres(best.point, places[key].at) <= 47 ? key : [key, ...round(best.point)]);
    else problems.push(`${line.name}: ${places[key].name} is ${Math.round(best.metres)} m from the drawn line`);
  }
  return found;
}

// Patterns become the lines that the map lists, sorted by layer and name.
function linesOf(patterns) {
  const lines = new Map();
  for (const pattern of patterns) {
    const type = TYPES[pattern.category] ?? pattern.category + '-' + pattern.system, key = type + '\n' + pattern.name;
    if (lines.has(key)) lines.get(key).patterns.push(pattern); else lines.set(key, { name: pattern.name, type, category: pattern.category, patterns: [pattern] });
  }
  const order = type => ['hsr', 'icr', 'cr'].indexOf(type) + 1 || 9;
  return [...lines.values()].sort((a, b) => order(a.type) - order(b.type) || compare(a.type, b.type) || a.name.localeCompare(b.name, 'en', { numeric: true }) || compare(a.name, b.name)).map((line, i) => ({ id: String(i), ...line }));
}

/**
 * country: {id, header, categories, view, scale, areas: {code: names}, neighbours, neighbourColor, cities, systemName(kind, key), COLORS, views, main, labelled, below, inventory, words}.
 * `below` names the stations whose label goes under the dot, clear of a neighbour's.
 * Names are [English, Chinese, Japanese]. traced: from traceAll, in the order of patterns. Resolves to {files: {name: text}, report}.
 */
export async function compileCountry(country, { patterns, traced, excluded, regions, inside, near, sources }) {
  const { words } = country;
  // Always the same order, so that the same sources give the same bytes.
  const sorted = patterns.map((pattern, i) => [pattern, traced[i]]).sort(([a], [b]) => compare(a.id, b.id)), { list, areaOf } = areasFrom(country.areas, regions);
  const report = { snapshot: sources.snapshot, categories: Object.fromEntries(country.categories.map(key => [key, { eligible: 0, represented: 0 }])), areas: {}, abroad: 0, excluded, unmatched: [], missing: [], orphans: [], validation: [], lines: {}, stations: 0, kilometres: {}, reversals: {}, patterns: [] };
  const problems = report.validation, drawn = [], failed = [];
  for (const [pattern, { parts, stops, reversals, reason }] of sorted) {
    if (!stops.length && !parts.length) { report.abroad++; continue; }
    const count = report.categories[pattern.category];
    count.eligible++;
    const full = { ...pattern, home: pattern.stops.filter(stop => !stop.abroad && inside(stop.point)), parts, stops: pattern.stops.map(stop => ({ ...stop, abroad: Boolean(stop.abroad) || !inside(stop.point) })) };
    if (reason) { failed.push(full); report.unmatched.push({ id: shortId(pattern.id), category: pattern.category, system: pattern.system, name: pattern.name, ends: [pattern.stops[0].name, pattern.stops.at(-1).name], trips: pattern.trips, reason }); continue; }
    count.represented++;
    for (const name of reversals) { report.reversals[name] ??= []; if (!report.reversals[name].includes(pattern.name)) report.reversals[name].push(pattern.name); }
    drawn.push(full);
  }
  const lines = linesOf(drawn), { keyOf, places, labelsBelow } = placesFrom(lines, country);
  report.orphans = [...new Set(failed.flatMap(({ name, home }) => home.filter(stop => !keyOf.has(stop.id)).map(stop => `${stop.name} (${name})`)))];
  report.missing = missingFrom(country.inventory, drawn, lines);

  const thin = new Map(thinned(drawn.map(({ parts }) => parts)).map((parts, i) => [drawn[i].id, parts])), partsOf = own => own.flatMap(({ patterns: ids }) => ids.flatMap(({ id }) => thin.get(id)));
  const tracks = await tracksOf(lines.map(line => ({ id: line.id, layer: line.type, parts: partsOf([line]) })));
  const pieces = new Map(lines.map(({ id }) => [id, []])), paths = new Map(lines.map(({ id }) => [id, []])), shared = [], layerLength = {};
  for (const { layer, services, points } of tracks) {
    layerLength[layer] = (layerLength[layer] ?? 0) + lengthOf(points);
    const track = simplify(points, SIMPLIFY).map(round).filter((p, i, own) => !i || p[0] !== own[i - 1][0] || p[1] !== own[i - 1][1]);
    if (track.length < 2) continue;
    const text = encode(track), piece = services.length > 1 ? shared.push(text) - 1 : text;
    for (const id of services) { pieces.get(id).push(track); paths.get(id).push(piece); }
  }
  const byLine = lines.map(line => ({ ...line, path: paths.get(line.id), stops: stopsOn(line, pieces.get(line.id), keyOf, places, problems) }));
  const keysOf = line => line.stops.map(stop => Array.isArray(stop) ? stop[0] : stop), served = new Set(byLine.flatMap(keysOf));
  for (const key of Object.keys(places)) if (!served.has(key)) delete places[key];
  const placeAreas = new Map(Object.entries(places).map(([key, { at }]) => [key, areaOf(at)]));
  for (const { name } of list) report.areas[name[0]] = [...placeAreas.values()].filter(area => area?.name === name).length;
  for (const [key, area] of placeAreas) if (!area) problems.push(`${places[key].name} at ${places[key].at.join(', ')} is in no region`);

  const noteOf = line => {
    const trips = new Map();
    for (const { operator, trips: n } of line.patterns) trips.set(operator, (trips.get(operator) ?? 0) + n);
    return [...trips].sort((a, b) => b[1] - a[1] || compare(a[0], b[0])).slice(0, 3).map(([name]) => name).join(' · ');
  };
  const notes = new Map(byLine.map(line => [line.id, noteOf(line)]));
  report.patterns = byLine.flatMap(line => line.patterns.map(p => ({ id: shortId(p.id), category: p.category, line: line.name, layer: line.type, feed: p.feed, trips: p.trips, ends: [p.stops[0].name, p.stops.at(-1).name], stops: p.home.length })));

  // Figures, places of view and words.
  const km = m => Math.round(m / 1000).toLocaleString('en-US') + ' km', count = n => n.toLocaleString('en-US');
  const sum = test => Object.entries(layerLength).filter(([layer]) => test(layer)).reduce((total, [, length]) => total + length, 0);
  const types = [...new Set(byLine.map(({ type }) => type))].filter(type => !['hsr', 'icr', 'cr'].includes(type)), systems = {}, rows = {};
  report.kilometres = Object.fromEntries(Object.entries({ long: sum(l => l === 'icr' || l === 'hsr'), regional: sum(l => l === 'cr'), suburban: sum(l => l.startsWith('suburban-')), urban: sum(l => /^(metro|tram)-/.test(l)) }).map(([key, length]) => [key, Math.round(length / 100) / 10]));
  report.lines = Object.fromEntries(country.categories.map(key => [key, byLine.filter(({ category }) => category === key).length]));
  report.stations = Object.keys(places).length;
  rows.all = [...['long', 'regional', 'suburban', 'urban'].filter(key => report.kilometres[key]).map(key => [km(report.kilometres[key] * 1000), key === 'long' ? 'pink' : 'sky', words.figures[key]]), [count(byLine.length), 'sky', words.figures.lines], [count(report.stations), 'sky', words.figures.stations]];
  for (const type of types) {
    const [kind, key] = [type.slice(0, type.indexOf('-')), type.slice(type.indexOf('-') + 1)], own = byLine.filter(line => line.type === type), keys = new Set(own.flatMap(keysOf)), [w, s, e, n] = boxOf([...keys].map(k => places[k].at));
    systems[type] = { city: country.cities[key], name: country.systemName(kind, key), color: country.COLORS[kind], at: round([(w + e) / 2, (s + n) / 2]), distance: Math.round(Math.max(25, Math.min(700, Math.max((e - w) * country.scale[0], (n - s) * country.scale[1]) * 1.5))) };
    rows['c-' + type] = [[km(layerLength[type]), type, words.figures.length], [count(own.length), type, words.figures.lines], [count(keys.size), type, words.figures.stations]];
  }
  for (const { name } of list) rows['p-' + name[0]] = [[count(byLine.filter(line => keysOf(line).some(key => placeAreas.get(key)?.name === name)).length), 'sky', words.figures.lines], [count(report.areas[name[0]]), 'sky', words.figures.stations]];

  const points = Object.values(places).map(({ at }) => at);
  const outline = landOf(list.flatMap(({ name, rings }) => rings.map(source => { const has = insideOf(source); return { area: name[0], source, served: points.some(has) }; })), { tolerance: { coast: 250, inland: 250 }, steps: OUTLINE_UNIT });
  const drawnOutline = ring => encode(ring, OUTLINE_UNIT), others = Object.entries(country.neighbours).filter(([code]) => near[code]?.length);
  const data = {
    id: country.id, title: words.title[0], subtitle: words.subtitle[0], asOf: words.asOf[0], outlineUnit: OUTLINE_UNIT, stationNames: 'en', view: { ...country.view, scale: country.scale },
    regions: country.views.map(({ name, ...view }) => ({ ...view, name: name[0] })),
    areas: { label: words.areaWords.label[0], aria: words.areaWords.aria[0], list: outline.areas.map(({ area, box, rings }) => ({ name: area, box, outlines: rings.map(drawnOutline) })) },
    land: outline.areas.flatMap(({ rings }) => rings.map(drawnOutline)), borders: outline.borders.map(drawnOutline),
    landOverlays: others.map(([code, { name, at }]) => ({ name: name[0], at, color: country.neighbourColor, ring: drawnOutline(near[code].toSorted((a, b) => b.length - a.length)[0]) })),
    places: Object.fromEntries(Object.entries(places).map(([key, { at, name, rank }]) => [key, [...at, name, rank]])),
    ...labelsBelow.length && { labelsBelow },
    systems: Object.fromEntries(Object.entries(systems).map(([key, { city, name, ...system }]) => [key, { city: city[0], name: name[0], ...system }])),
    layers: Object.fromEntries(Object.entries(words.layers).map(([key, { name, kind }]) => [key, { name: name[0], kind: kind[0] }])),
    tracks: shared, lines: byLine.map(({ id, type, name, path: own, stops }) => ({ type, name, note: words.operator[0] + notes.get(id), path: own, stops, recent: false })),
    figures: Object.fromEntries(Object.entries(rows).map(([key, own]) => [key, own.map(([value, color, text]) => [value, color, text[0]])])),
    about: words.about[0], sources: words.sourcesFor('en', report, sources.downloads), footer: words.footer[0],
  };
  const texts = Object.fromEntries(['zh', 'ja'].map((lang, i) => {
    const say = own => own[i + 1], table = lists => Object.fromEntries(lists.map(own => [own[0], say(own)]));
    return [lang, {
      ui: table([words.title, words.subtitle, words.asOf, ...Object.values(words.areaWords), ...country.views.map(({ name }) => name), ...others.map(([, { name }]) => name), ...Object.values(words.layers).flatMap(({ name, kind }) => [name, kind])]),
      places: table(Object.values(systems).map(({ city }) => city)), systems: table(Object.values(systems).map(({ name }) => name)), areas: table(list.map(({ name }) => name)),
      lines: Object.fromEntries(byLine.map(({ name }) => [name, name])), notes: Object.fromEntries([...notes.values()].map(text => [words.operator[0] + text, say(words.operator) + text])),
      figures: table(Object.values(words.figures)), short: {}, about: say(words.about), sources: words.sourcesFor(lang, report, sources.downloads), footer: say(words.footer),
    }];
  }));
  const checked = checkMap(data, country.id, texts);
  problems.push(...checked.errors, ...checked.warnings);
  return { report, files: { 'map.js': mapSource(country.header, data), 'zh.js': textSource(country.header, country.id, 'zh', texts.zh), 'ja.js': textSource(country.header, country.id, 'ja', texts.ja) } };
}

export const timed = async (what, task) => {
  const from = Date.now(), result = await task();
  console.log(`${what}: ${((Date.now() - from) / 1000).toFixed(1)} s`);
  return result;
};

/**
 * Reads the timetables, draws them, and writes data/<country> and coverage.md if the map may be published. The report goes to downloads/<country>/report.json.
 * With DRAFT=<folder> a map that fails is written there, to look at. patternsOf({patterns, read}) gives the patterns to draw.
 */
export async function runBuild(country, { rules, patternsOf, reviewed, name, scope, output }) {
  const { folder, sources, verify } = sourcesOf(country.id), read = file => JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
  await timed('Checked the sources', () => verify(['timetable', 'outline']));
  const found = await timed('Read the timetables', () => readPatterns(country.id, rules)), patterns = patternsOf({ ...found, read });
  const traced = await timed('Traced the patterns', () => guided(patterns, folder, reviewed));
  const { files, report } = await timed('Built the map', () => compileCountry(country, { patterns, traced, excluded: found.excluded, regions: read('regions.json'), inside: countryOf(folder).inside, near: read('neighbours.json'), sources }));
  const reasons = gate(report, country);
  fs.writeFileSync(path.join(folder, 'report.json'), JSON.stringify({ ...report, published: !reasons.length }, null, 1) + '\n');
  console.table(Object.fromEntries(Object.entries(report.categories).map(([key, { eligible, represented }]) => [key, { eligible, represented, share: (represented / eligible * 100).toFixed(2) + '%', lines: report.lines[key] }])));
  console.log(report.stations + ' stations', report.kilometres, Object.entries(files).map(([file, text]) => `${file} ${Math.round(Buffer.byteLength(text) / 1000)} kB`).join(', '));
  if (reasons.length) {
    console.error(`Not published, for ${reasons.length} reasons:\n` + reasons.slice(0, 80).join('\n'));
    process.exitCode = 1;
    if (process.env.DRAFT) writeAssets(process.env.DRAFT, files);
    return;
  }
  writeAssets(output ?? fileURLToPath(new URL(`../../data/${country.id}/`, import.meta.url)), files);
  fs.writeFileSync(output ? path.join(output, 'coverage.md') : new URL(`../${country.id}/coverage.md`, import.meta.url), coverageText({ ...country, name, scope }, report));
}
