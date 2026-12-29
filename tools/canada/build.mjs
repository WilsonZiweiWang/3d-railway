// Builds data/canada from the inventory, the timetable feeds and OpenStreetMap track for the gaps. Run with: node tools/canada/build.mjs
// Points are [lon, lat] in degrees; lengths are in metres.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { checkMap } from '../../tests/check-data.mjs';
import { compile, writeAssets } from '../passenger/build.mjs';
import { indexBoundary, inPolygons } from '../passenger/routes.mjs';
import { mapSource, textSource } from '../routes/files.mjs';
import { encode, lengthOf, metres, nearest } from '../routes/geo.mjs';
import { boxOf, insideOf, landOf, sizeOf } from '../routes/land.mjs';
import { lineIndex } from '../routes/trace.mjs';
import { feeds, readFeed } from './feeds.mjs';
import { readCorrections } from './osm.mjs';
import { areaNames, credits, figureText, layers, major, regions, stationAliases, systems, textFor, view } from './map-text.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const LANGUAGES = ['en', 'zh', 'ja'];
const SAME_TRACK = 150;                 // a trip runs on another's track if its shape stays this close
const STOP_TOLERANCE = 200;             // GO Transit places a stop up to 190 m from its track
const SAME_STATION = 600;               // stops with one name this close are one station
const PARALLEL = 75;                    // operators draw one railway up to this far apart
const STEP = 50;                        // for measuring lengths
const SMALLEST_ISLAND = 150, SMALLEST_SERVED = 10;     // square km; the second for islands with a station
const OUTLINE_UNIT = 10000, LAND_TOLERANCE = { coast: 700, inland: 500 };

const spots = (points, every) => {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], n = Math.ceil(metres(a, b) / every);
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
};

// Puts the stops of a trip that `full` lacks between the stops they have in common, by their place along the line.
// Streetcar stops for the two directions stand on opposite kerbs, so only trips the same way add theirs.
function addStops(full, trip, sameWayOnly) {
  const along = stop => nearest(stop.point, full.shape).along;
  const backwards = along(trip.stops.at(-1)) < along(trip.stops[0]);
  if (sameWayOnly && backwards) return;
  let after = -1;
  for (const stop of backwards ? trip.stops.toReversed() : trip.stops) {
    const known = full.stops.findIndex((s, i) => i > after && s.name === stop.name);
    if (known >= 0) { after = known; continue; }
    if (full.stops.some(s => s.name === stop.name)) continue;
    const at = along(stop);
    let index = after + 1;
    while (index < full.stops.length && along(full.stops[index]) < at) index++;
    full.stops.splice(index, 0, stop);
    after = index;
  }
}

// The fewest patterns that cover every track of a service: short trips and return trips join the longest one on their track.
export function mergePatterns(patterns, { sameWayOnly = false } = {}) {
  const kept = [];
  const ordered = patterns.filter(p => p.shape).map(p => ({ ...p, stops: [...p.stops], length: lengthOf(p.shape) }))
    .sort((a, b) => Math.round((b.length - a.length) / 1000) || b.stops.length - a.stops.length);
  for (const trip of ordered) {
    const points = spots(trip.shape, 200);
    const full = kept.find(k => { const near = lineIndex(k.shape, SAME_TRACK); return points.filter(p => near(p, true)).length >= points.length * 0.98; });
    if (full) addStops(full, trip, sameWayOnly); else kept.push(trip);
  }
  return kept.map(({ length, ...p }) => p);
}

// The length of railway under a set of lines, with track that several lines share or draw side by side counted once.
// `each` is told a spot and its share of the length.
export function corridorLength(lines, each = () => {}) {
  const cell = PARALLEL / 111195, grid = new Map();
  const place = p => [Math.floor(p[0] / (cell * 2)), Math.floor(p[1] / cell)];    // wide enough as far north as 60°, where the last track ends
  let total = 0;
  for (const line of lines) {
    const fresh = [], points = spots(line, STEP);
    for (let i = 1; i < points.length; i++) {
      const p = points[i], share = metres(points[i - 1], p), [x, y] = place(p);
      let known = false;
      for (let dx = -1; dx <= 1 && !known; dx++) for (let dy = -1; dy <= 1 && !known; dy++)
        known = !!grid.get(`${x + dx},${y + dy}`)?.some(q => metres(p, q) <= PARALLEL);
      if (known) continue;
      total += share; each(p, share); fresh.push(p);
    }
    for (const p of fresh) { const k = place(p).join(); if (grid.has(k)) grid.get(k).push(p); else grid.set(k, [p]); }
  }
  return total;
}

const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
const provinces = data => data.features.map(f => ({ name: areaNames[f.properties.PRUID][0], polygons: polygonsOf(f.geometry) }));

// The federal service simplifies outlines so far that narrow inlets cross themselves. Cuts off the shorter loop at each crossing.
export function untangle(source) {
  let ring = source.slice(0, -1);
  const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const apart = (a, b, c, d, k) => Math.max(a[k], b[k]) < Math.min(c[k], d[k]) || Math.max(c[k], d[k]) < Math.min(a[k], b[k]);
  const meet = (a, b, c, d) => !apart(a, b, c, d, 0) && !apart(a, b, c, d, 1) && turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0;
  for (let i = 0, cut = false; ring.length > 3; i++) {
    const n = ring.length;
    // A cut makes a new edge, which may cross one passed before, so the ring is gone over until nothing is cut.
    if (i >= n) { if (!cut) break; i = 0; cut = false; }
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1 || !meet(ring[i], ring[i + 1], ring[j], ring[(j + 1) % n])) continue;
      // The loop is the points after i up to j; the other side is everything else.
      ring = j - i <= n / 2 ? [...ring.slice(0, i + 1), ...ring.slice(j + 1)] : ring.slice(i + 1, j + 1);
      cut = true;
      break;
    }
  }
  return [...ring, ring[0]];
}

function outlinesOf(land, stations) {
  const rings = provinces(land).flatMap(({ name, polygons }) => polygons.filter(([ring]) => sizeOf(ring) >= SMALLEST_ISLAND || sizeOf(ring) >= SMALLEST_SERVED && stations.some(insideOf(ring))).map(([ring]) => {
    const source = untangle(ring);
    const holds = insideOf(source);
    return { area: name, source, served: stations.some(p => holds(p)) };
  }));
  return landOf(rings, { tolerance: LAND_TOLERANCE, steps: OUTLINE_UNIT });
}

// One service becomes one line, made of the patterns that cover its track. Returns {services} or {omitted: reason}.
function alignmentsOf(row, patterns, correction) {
  if (correction && !correction.source) throw new Error(`${row.id}: the correction has no source`);
  if (correction?.ways) return { source: correction.source, patterns: [{ stops: correction.stops ?? mergePatterns(patterns.map(p => ({ ...p, shape: p.shape ?? p.stops.map(s => s.point) })))[0].stops }] };
  const merged = mergePatterns(patterns, { sameWayOnly: row.mode === 'tram' });
  if (!merged.length) return { omitted: patterns.length ? 'The feed has no shape for this service' : 'No feed or corrected track has this service, so it has no shape' };
  for (const { name, point } of correction?.addStops ?? []) {
    const on = merged.map(p => ({ p, away: nearest(point, p.shape).metres })).sort((a, b) => a.away - b.away)[0];
    if (on.away > STOP_TOLERANCE) throw new Error(`${row.id}: ${name} is ${Math.round(on.away)} m from the track`);
    addStops(on.p, { stops: [{ id: 'added-' + name, name, point }] }, false);
  }
  return { source: correction?.source, patterns: merged };
}

/**
 * inventory: {services: [{id, operator, name: [en, zh, ja], note, mode, layer, required, officialRef}], omissions}.
 * patterns: records of railPatterns with `service`, an inventory ID, and `feed`. corrections: by inventory ID,
 * {source, ways, stops, allTracks, reverseAt} for track that no feed has, or {source, addStops} for stations opened since the feed.
 * boundary: the provinces with their waters, for the border. land: the provinces by their shores, for drawing. asOf: per language.
 * Returns {map, translations: {zh, ja}, coverage}.
 */
export function buildCanada({ inventory, patterns, boundary, land, corrections = {}, asOf }) {
  const services = [], ways = [], places = {}, byName = new Map(), coverage = [], exceptions = {};
  const station = (stop, feed, rank, far) => {
    const name = stationAliases[`${feed}/${stop.name}`] ?? stop.name, same = byName.get(name) ?? [];
    let id = same.find(k => metres(places[k].point, stop.point) <= SAME_STATION);
    if (!id) {
      id = 's' + Object.keys(places).length;
      places[id] = { name, point: stop.point, rank: 3 };
      byName.set(name, [...same, id]);
    }
    places[id].rank = Math.min(places[id].rank, far && major.has(name) ? 1 : rank);
    return id;
  };
  for (const row of inventory.services) {
    const own = patterns.filter(p => p.service === row.id), correction = corrections[row.id];
    const { omitted, source, patterns: drawn } = alignmentsOf(row, own, correction);
    if (omitted) {
      if (row.required) throw new Error(`${row.id}: ${omitted}`);
      coverage.push({ id: row.id, operator: row.operator, mode: row.mode, omitted });
      continue;
    }
    for (const way of correction?.ways ?? []) ways.push({ ...way, id: `${row.id}/${way.id}`, serviceIds: drawn.map((_, i) => `${row.id}/${i}`) });
    drawn.forEach(({ stops, shape, feed }, i) => {
      const id = `${row.id}/${i}`;
      // A relation lists the very tracks its trains use, station sidings among them.
      if (correction?.ways) exceptions[id] = { evidence: correction.source, reverseAtStopIds: stops.filter(s => correction.reverseAt?.includes(s.name)).map(s => s.id),
        ...(correction.allTracks ? { allowWayIds: correction.ways.map(w => `${row.id}/${w.id}`) } : {}) };
      services.push({ id, lineId: row.id, name: row.name[0], note: row.note[0], mode: row.mode, layer: row.layer, status: 'open', publicYearRound: true,
        operator: row.operator, officialRef: row.officialRef, inventoryIds: [row.id],
        stops: stops.map((s, k) => ({ id: s.id, point: s.point, stationId: station(s, feed ?? 'osm', row.layer === 'icr' && (k === 0 || k === stops.length - 1) ? 2 : 3, row.layer === 'icr') })),
        ...(shape ? { officialShape: { points: shape, evidence: row.officialRef } } : {}) });
    });
    coverage.push({ id: row.id, operator: row.operator, mode: row.mode, name: row.name[0], evidence: row.officialRef,
      feeds: [...new Set(own.map(p => p.feed))], patterns: own.length, geometry: correction?.ways ? [source] : [...new Set(own.map(p => 'GTFS ' + p.feed))],
      ...(correction && !correction.ways ? { stationsAdded: correction.addStops.map(s => s.name), stationSource: source } : {}) });
  }

  const words = (field, i) => Object.fromEntries(inventory.services.map(r => [r[field][0], r[field][i]]));
  const used = new Set(services.map(s => s.layer)), ownSystems = Object.fromEntries(Object.entries(systems).filter(([k]) => used.has(k)));
  const result = compile({
    id: 'canada', services, ways, places, regions: [], land: [], view, layers, credits, asOf: asOf[0], systems: ownSystems,
    expected: coverage.filter(c => !c.omitted).map(c => ({ id: c.id, kind: 'corridor' })), omissions: {},
    rules: { stopToleranceMetres: STOP_TOLERANCE, boundaryPolygons: provinces(boundary).flatMap(p => p.polygons), exceptions },
    text: Object.fromEntries(LANGUAGES.map((l, i) => [l, { ...textFor(i, ownSystems), ...(i ? { lines: words('name', i), notes: words('note', i) } : {}) }])),
  });
  const { report, files } = result, matched = new Set(report.matches.filter(m => m.parts).map(m => m.id));
  const lost = services.filter(s => !matched.has(s.id)).map(s => `${s.id}: ${report.issues.filter(i => i.serviceId === s.id).map(i => i.code + (i.stopId ? ' at ' + s.stops.find(x => x.id === i.stopId)?.stationId + ' ' + places[s.stops.find(x => x.id === i.stopId)?.stationId]?.name : '')).join(', ')}`);
  if (lost.length || report.validation.length) throw new Error([...lost, ...report.validation].join('\n'));

  // The shared builder writes files; the outlines, figures and flags of this map are added to what it wrote.
  const read = source => JSON.parse(source.slice(source.indexOf('{', source.indexOf('RailMaps.')), source.lastIndexOf('}') + 1));
  const map = read(files['map.js']), translations = { zh: read(files['zh.js']), ja: read(files['ja.js']) };
  const rowOf = new Map(inventory.services.map(r => [r.name[0], r]));
  for (const line of map.lines) {
    line.recent = rowOf.get(line.name).recent === true;
    const order = orderStops(services.filter(s => s.lineId === rowOf.get(line.name).id).map(s => s.stops.map(x => x.stationId)));
    line.stops.sort((a, b) => order.indexOf(keyOf(a)) - order.indexOf(keyOf(b)));
    if (line.type === 'icr') line.sub = 'i';
    if (line.type === 'cr') line.sub = 'c';
  }

  const piecesOf = line => line.path.map(p => decode(typeof p === 'number' ? map.tracks[p] : p));
  const domestic = provinces(boundary).map(p => ({ ...p, index: indexBoundary(p.polygons), metres: 0 }));
  const kept = new Set(map.lines.flatMap(l => l.stops.map(keyOf)));
  const outlines = outlinesOf(land, [...kept].map(k => map.places[k].slice(0, 2)));
  let last = domestic[0];
  const provinceOf = p => { if (!inPolygons(p, last.index)) last = domestic.find(d => inPolygons(p, d.index)) ?? last; return last; };
  const total = corridorLength(map.lines.flatMap(piecesOf), (p, share) => { provinceOf(p).metres += share; });
  const stationsOf = lines => distinctStations([...new Set(lines.flatMap(l => l.stops.map(keyOf)))].map(k => map.places[k]));
  const figure = (length, stations, lines) => [[Math.round(length / 1000).toLocaleString('en') + ' km', 'sky', figureText.length[0]], [stations.length.toLocaleString('en'), 'pink', figureText.stations[0]], [String(lines), 'pink', figureText.lines[0]]];
  const all = stationsOf(map.lines), reach = new Map(domestic.map(d => [d.name, new Set()]));
  for (const line of map.lines) for (const piece of piecesOf(line)) for (const p of [piece[0], piece[piece.length >> 1], piece.at(-1)]) reach.get(provinceOf(p).name).add(line.name);
  map.figures = { all: figure(total, all, map.lines.length) };
  for (const d of domestic) if (d.metres > 500) map.figures['p-' + d.name] = figure(d.metres, all.filter(p => inPolygons(p.slice(0, 2), d.index)), reach.get(d.name).size);
  for (const key of Object.keys(ownSystems)) { const lines = map.lines.filter(l => l.type === key); map.figures['c-' + key] = figure(corridorLength(lines.flatMap(piecesOf)), stationsOf(lines), lines.length); }

  map.outlineUnit = OUTLINE_UNIT;
  map.land = outlines.areas.flatMap(a => a.rings.map(r => encode(r, OUTLINE_UNIT)));
  map.borders = outlines.borders.map(b => encode(b, OUTLINE_UNIT));
  map.areas = { label: 'Province or territory…', aria: 'Fly to a province or territory',
    list: outlines.areas.toSorted((a, b) => a.area < b.area ? -1 : 1).map(a => ({ name: a.area, box: a.box, outlines: a.rings.map(r => encode(r, OUTLINE_UNIT)) })) };
  map.regions = regions.map(({ id, name, at, distance, tilt }) => ({ id, name: name[0], at, distance, tilt }));

  ['zh', 'ja'].forEach((lang, n) => {
    const t = translations[lang], i = n + 1;
    t.ui = { ...t.ui, [map.asOf]: asOf[i], [map.areas.label]: ['省或地区…', '州・準州…'][n], [map.areas.aria]: ['前往省或地区', '州・準州へ移動'][n], ...Object.fromEntries(regions.map(r => [r.name[0], r.name[i]])) };
    t.areas = Object.fromEntries(Object.values(areaNames).filter(a => map.areas.list.some(x => x.name === a[0])).map(a => [a[0], a[i]]));
    t.figures = Object.fromEntries(Object.values(figureText).map(f => [f[0], f[i]]));
  });
  const checked = checkMap(map, 'canada', translations);
  if (checked.errors.length || checked.warnings.length) throw new Error([...checked.errors, ...checked.warnings].join('\n'));

  for (const c of coverage) if (!c.omitted) {
    const line = map.lines.find(l => l.name === c.name), stops = line.stops.map(s => map.places[keyOf(s)][2]);
    Object.assign(c, { stations: stops.length, first: stops[0], last: stops.at(-1), km: Math.round(corridorLength(piecesOf(line)) / 1000) });
  }
  return { map, translations, coverage: { asOf: asOf[0], routeKm: Math.round(total / 1000), stations: all.length, lines: map.lines.length, services: coverage, omissions: inventory.omissions, geometryNotes: inventory.geometryNotes } };
}

export const keyOf = stop => Array.isArray(stop) ? stop[0] : stop;
// Stations of several operators at one place, such as Union in Toronto, count once: names that share a word, no more than 250 m apart.
const COMMON = new Set(['station', 'gare', 'the', 'street', 'avenue', 'ave', 'centre', 'park', 'north', 'south', 'east', 'west', 'city', 'hall']);
const wordsOf = name => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !COMMON.has(w));
export function distinctStations(list) {
  const out = [];
  for (const place of list) {
    const words = new Set(wordsOf(place[2])), corner = / at /.test(place[2]);
    if (corner || !out.some(o => !/ at /.test(o[2]) && metres(o.slice(0, 2), place.slice(0, 2)) <= 250 && wordsOf(o[2]).some(w => words.has(w)))) out.push(place);
  }
  return out;
}

// The stops of a line in one order. lists: those of its patterns, the main one first. Stops that a later pattern has between two known
// ones, as where the directions run on different tracks, go there; the stops of a branch go to the end.
export function orderStops([main, ...others]) {
  const out = [...main];
  for (const list of others) {
    const known = list.filter(s => out.includes(s)), back = known.length > 1 && out.indexOf(known.at(-1)) < out.indexOf(known[0]);
    let after = null, run = [];
    for (const stop of back ? list.toReversed() : list) {
      if (!out.includes(stop)) { run.push(stop); continue; }
      out.splice(after === null ? out.length : out.indexOf(after) + 1, 0, ...run);
      after = stop; run = [];
    }
    out.push(...run);
  }
  return out;
}
export function decode(text) {
  const n = text.split(',').map(Number), out = [];
  let x = 0, y = 0;
  for (let i = 0; i < n.length; i += 2) out.push([(x += n[i]) / 1e5, (y += n[i + 1]) / 1e5]);
  return out;
}

// The part of a pattern between two of its stops. Its shape is cut where they are.
function between(pattern, from, to) {
  const at = [from, to].map(name => pattern.stops.findIndex(s => s.name === name));
  if (at.includes(-1)) return null;
  const [a, b] = at.sort((x, y) => x - y), stops = pattern.stops.slice(a, b + 1), ends = [stops[0], stops.at(-1)].map(s => nearest(s.point, pattern.shape));
  if (ends[0].along > ends[1].along) ends.reverse();
  let run = 0;
  const inner = pattern.shape.filter((p, i) => { if (i) run += metres(pattern.shape[i - 1], p); return run > ends[0].along && run < ends[1].along; });
  return { ...pattern, stops, stopIds: stops.map(s => s.id), shape: [ends[0].point, ...inner, ends[1].point] };
}

// Gives each service of the inventory its patterns. A row names routes by ID, public number or name.
export function assign(services, patterns) {
  return services.flatMap(row => row.patterns.flatMap(({ feed, routes, exclude, from, to }) => {
    const own = patterns.filter(p => p.feed === feed && routes.some(r => [p.routeId, p.ref, p.label].includes(r))
      && !(exclude && p.stops.some(s => new RegExp(exclude).test(s.name))));
    const cut = from ? own.map(p => between(p, from, to)).filter(Boolean) : own;
    if (!cut.length) throw new Error(`${row.id}: ${feed} has no pattern for ${routes.join(', ')}`);
    return cut.map(p => ({ ...p, service: row.id }));
  }));
}

// Reads one feed in a process of its own and keeps the patterns beside the feeds, until the feed or the reader changes.
async function patternsOf(folder, id) {
  const file = path.join(folder, 'patterns', id + '.json'), { zip, agency } = feeds[id];
  const inputs = [path.join(folder, zip ?? `canadian_public_transit_network_database/gtfs/${agency}/gtfs.zip`), path.join(root, 'tools/canada/feeds.mjs'), path.join(root, 'tools/canada/gtfs.mjs')];
  const fresh = fs.existsSync(file) && inputs.every(f => fs.existsSync(f) && fs.statSync(f).mtimeMs < fs.statSync(file).mtimeMs);
  if (!fresh) await promisify(execFile)(process.execPath, [fileURLToPath(import.meta.url), '--feed', id], { maxBuffer: 1e7 });
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

async function main() {
  const folder = path.join(root, 'downloads', 'canada'), json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
  if (process.argv[2] === '--feed') {
    fs.mkdirSync(path.join(folder, 'patterns'), { recursive: true });
    return fs.writeFileSync(path.join(folder, 'patterns', process.argv[3] + '.json'), JSON.stringify(await readFeed(folder, process.argv[3])));
  }
  const inventory = json(path.join(root, 'tools/canada/inventory.json')), { corrections, date } = readCorrections(folder);
  const patterns = [], ids = Object.keys(feeds);
  await Promise.all([0, 1, 2, 3].map(async () => { for (let id; (id = ids.shift());) patterns.push(...await patternsOf(folder, id)); }));
  patterns.sort((a, b) => a.feed < b.feed ? -1 : a.feed > b.feed ? 1 : 0);
  const { map, translations, coverage } = buildCanada({ inventory, patterns: assign(inventory.services, patterns), corrections, asOf: inventory.asOf,
    boundary: json(path.join(folder, 'clipping.geojson')), land: json(path.join(folder, 'land.geojson')) });
  const header = '// Generated by tools/canada/build.mjs. Do not edit; correct tools/canada and rebuild.\n// This database is available under the Open Database License (ODbL) 1.0: https://opendatacommons.org/licenses/odbl/1-0/\n// ' + credits + '\n';
  writeAssets(path.join(root, 'data', 'canada'), { 'map.js': mapSource(header, map), 'zh.js': textSource(header, 'canada', 'zh', translations.zh), 'ja.js': textSource(header, 'canada', 'ja', translations.ja) });
  const { files } = json(path.join(root, 'tools/canada/sources.json'));
  fs.writeFileSync(path.join(root, 'tools/canada/coverage.json'), JSON.stringify({ ...coverage, inputs: [...files.map(({ file, edition, sha256 }) => ({ file, edition, sha256 })), { file: 'OpenStreetMap', edition: date }] }, null, 2) + '\n');
  console.log(`${coverage.lines} lines, ${coverage.routeKm} km, ${coverage.stations} stations`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
