import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkMap } from '../../tests/check-data.mjs';
import { mapSource, textSource } from '../routes/files.mjs';
import { encode, simplify, metres } from '../routes/geo.mjs';
import { lineIndex } from '../routes/trace.mjs';
import { audit, isPassenger } from './inventory.mjs';
import { indexBoundary, inPolygons, match } from './routes.mjs';
import { traceCorridor } from './corridors.mjs';
import { figures, physicalTracks, stationKey } from './figures.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const languages = ['en', 'zh', 'ja'];
const validId = id => typeof id === 'string' && /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id);
const named = v => typeof v === 'string' && v.trim() && v !== '__proto__';
const requireValue = (ok, message) => { if (!ok) throw new Error(message); };
const coordinate = p => requireValue(Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
  && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90, 'Invalid geographic coordinate: ' + p);

function ids(rows, kind) {
  const seen = new Set();
  for (const { id } of rows) {
    requireValue((named(id) || kind === 'way' && Number.isSafeInteger(id)) && !seen.has(id),
      'Invalid or duplicate ' + kind + ' ID: ' + id);
    seen.add(id);
  }
  return seen;
}

function validate(input) {
  const { id, services, ways, places, regions, rules, text } = input;
  requireValue(validId(id), 'Invalid map ID');
  requireValue(named(input.asOf) && named(input.credits), 'Missing date or attribution');
  for (const lang of languages) {
    for (const key of ['title','subtitle','about','sources','footer']) {
      requireValue(named(text[lang]?.[key]), 'Missing ' + lang + ' ' + key);
    }
  }
  const serviceIds = ids(services, 'service'), inventory = ids(input.expected, 'inventory');
  requireValue(!ids(regions, 'region').has('all'), 'Reserved region ID');
  ids(ways, 'way');
  for (const [key, place] of Object.entries(places)) {
    requireValue(named(key) && named(place.name), 'Invalid place ' + key);
    coordinate(place.point);
  }
  for (const service of services) {
    requireValue(named(service.name) && named(service.operator) && named(service.officialRef)
      && named(service.layer) && named(service.lineId ?? service.id), 'Invalid service ' + service.id);
    requireValue(isPassenger(service)
      && service.inventoryIds?.length && service.inventoryIds.every(key => inventory.has(key)),
      'Invalid status or inventory reference on ' + service.id);
    for (const stop of service.stops) {
      coordinate(stop.point);
      requireValue(named(stop.id), 'Invalid stop ID');
    }
    service.officialShape?.points.forEach(coordinate);
  }
  for (const way of ways) {
    requireValue(way.points.length >= 2 && (!way.nodeIds || way.nodeIds.length === way.points.length)
      && (way.serviceIds ?? []).every(key => serviceIds.has(key)), 'Invalid way ' + way.id);
    way.points.forEach(coordinate);
  }
  for (const region of regions) coordinate(region.at);
  for (const polygons of [rules.boundaryPolygons, rules.ambiguousPolygons, input.land,
    ...regions.map(r => r.polygons)]) {
    for (const polygon of polygons ?? []) {
      requireValue(polygon.length, 'Empty polygon');
      for (const ring of polygon) {
        requireValue(ring.length >= 3, 'Invalid polygon ring');
        ring.forEach(coordinate);
      }
    }
  }
  for (const line of input.borders ?? []) line.forEach(coordinate);
  for (const { at, ring } of input.landOverlays ?? []) {
    coordinate(at);
    requireValue(ring.length >= 3, 'Invalid land overlay ring');
    ring.forEach(coordinate);
  }
  for (const { name, point } of input.cityLabels ?? []) {
    coordinate(point);
    for (const lang of ['zh', 'ja']) requireValue(named(text[lang].places?.[name]), 'Missing ' + lang + ' name of ' + name);
  }
  for (const { box, offset } of input.insets ?? []) {
    coordinate(box.slice(0,2)); coordinate(box.slice(2));
    requireValue(offset.length === 2 && offset.every(Number.isFinite), 'Invalid inset offset');
  }
}

function trace(input, report) {
  const { ways, services, rules } = input;
  const domestic = indexBoundary(rules.boundaryPolygons), disputed = indexBoundary(rules.ambiguousPolygons);
  const byService = new Map(services.map(s => [s.id, []]));
  for (const way of ways) for (const id of way.serviceIds ?? []) byService.get(id).push(way);
  const matches = [];
  for (const service of services) {
    const candidates = rules.exceptions?.[service.id]?.allowWayIds ? ways : byService.get(service.id);
    const { parts, issues, source } = match(service, candidates, rules);
    report.issues.push(...issues);
    if (!parts.length) continue;
    const stops = service.status === 'construction' ? [] : service.stops.filter(({ point }) =>
      (!domestic || inPolygons(point, domestic)) && (!disputed || !inPolygons(point, disputed)));
    for (const stop of stops) {
      requireValue(Object.hasOwn(input.places, stationKey(stop)), 'Unknown station ' + stationKey(stop));
    }
    const crosses = input.expected.some(row => row.trace?.borderGaps && row.trace.serviceId === service.id);
    const whole = crosses ? match(service, candidates, { ...rules, boundaryPolygons: undefined }) : null;
    matches.push({ service, parts, stops, source, whole });
    report.matches.push({ id: service.id, source, stops: stops.map(stationKey), parts: parts.length });
  }
  return matches;
}

// Move detached territories first, then place the longitude seam in the largest
// empty arc. Translate the whole drawing only when it crosses the date line.
function display(input, tracks) {
  const { insets = [], land = input.rules.boundaryPolygons ?? [], borders = [] } = input;
  function shift([x, y]) {
    const inset = insets.find(({ box: [w,s,e,n] }) => x >= w && x <= e && y >= s && y <= n);
    return inset ? [x + inset.offset[0], y + inset.offset[1]] : [x,y];
  }
  const xs = [];
  let south = Infinity, north = -Infinity;
  function collect(points) {
    for (const point of points) {
      const [x,y] = shift(point);
      xs.push(x); south = Math.min(south, y); north = Math.max(north, y);
    }
  }
  const rings = land.map(p => p[0]);
  tracks.forEach(t => collect(t.points));
  rings.forEach(collect); borders.forEach(collect);
  for (const { box } of insets) collect([box.slice(0,2), box.slice(2)]);
  xs.sort((a,b) => a-b);
  let west = xs[0], east = xs.at(-1);
  for (let i = 1; i < xs.length; i++) {
    if (xs[i] - xs[i-1] > 360 - (east-west)) {
      west = xs[i]; east = xs[i-1] + 360;
    }
  }
  const middle = (west + east) / 2;
  const offset = east > 180 || west < -180 ? middle : 0;
  function move(point) {
    const [x,y] = shift(point);
    return [x + 360 * Math.round((middle - x) / 360) - offset, y];
  }
  const origin = [middle - offset, (south + north) / 2];
  const scale = [100 * Math.cos(origin[1] * Math.PI / 180), 100];
  const distance = Math.max(20, (east-west)*scale[0], (north-south)*130);
  const view = input.view ? { ...input.view, origin: move(input.view.origin),
    whole: { ...input.view.whole, at: move(input.view.whole.at) } } : {
    origin, scale, grid: [0,0], detail: .1, whole: { at: origin, distance, tilt: .5 },
    start: { height: distance, back: distance * .5 },
  };
  const outlineUnit = 10000;
  const outline = points => encode(points.map(move), outlineUnit);
  return { move, data: {
    view, outlineUnit, land: rings.map(outline), borders: borders.map(outline),
    ...(input.landOverlays?.length ? { landOverlays: input.landOverlays.map(({ at, ring, ...overlay }) =>
      ({ ...overlay, at: move(at), ring: outline(ring) })) } : {}),
    insets: insets.map(({ name, box }) => ({ name, box: [...move(box.slice(0,2)), ...move(box.slice(2))] })),
    regions: input.regions.map(({ polygons, at, ...region }) => ({ ...region, at: move(at) })),
    systems: Object.fromEntries(Object.entries(input.systems ?? {}).map(([k,s]) => [k, { ...s, at: move(s.at) }])),
  } };
}

// Bound Douglas-Peucker work on very long traces. Never join disjoint pieces.
function drawing(points, move, tolerance) {
  const path = [];
  for (let i = 0; i < points.length - 1; i += 256) {
    const chunk = points.slice(i, i + 257).map(move);
    for (let j = 1; j < chunk.length; j++) {
      requireValue(Math.abs(chunk[j][0] - chunk[j-1][0]) <= 180, 'Display seam crosses track');
    }
    path.push(...simplify(chunk, tolerance).slice(i ? 1 : 0));
  }
  return path;
}

const labels = {
  preview: ['Preview', '预览', 'プレビュー'],
  paused: ['Temporarily suspended', '暂停运营', '一時運休'],
  building: ['Under construction', '建设中', '建設中'],
  km: ['Mapped operating route length', '图示运营里程', '地図上の営業距離'],
  stations: ['Operating stations', '运营车站', '営業駅'],
};

function render(input, matches, tracks, report) {
  const { move, data } = display(input, tracks);
  const { id, asOf, text, credits } = input;
  const tolerance = input.rules.simplifyMetres ?? 10;
  requireValue(Number.isFinite(tolerance) && tolerance >= 0 && tolerance <= 30, 'Invalid simplification tolerance');
  const groups = new Map(), shared = [], places = new Map();
  const lineKey = s => s.lineId ?? s.id;
  for (const { service: s, stops } of matches) {
    const key = lineKey(s);
    if (!groups.has(key)) groups.set(key, { service: s, stops: new Map(), parts: [], path: [] });
    const group = groups.get(key);
    requireValue(['name','layer','status'].every(k => group.service[k] === s[k]), 'Conflicting line ' + key);
    for (const stop of stops) group.stops.set(stationKey(stop), stop);
  }
  for (const { members, points } of tracks) {
    const keys = new Set(members.map(lineKey));
    const part = drawing(points, move, tolerance);
    // Statistics already include this run. A zero-length display path is invalid.
    const [x,y] = part[0].map(v => Math.round(v * 1e5));
    if (part.every(p => Math.round(p[0] * 1e5) === x && Math.round(p[1] * 1e5) === y)) continue;
    const encoded = encode(part);
    const piece = keys.size > 1 ? shared.push(encoded) - 1 : encoded;
    for (const key of keys) {
      const group = groups.get(key);
      group.parts.push(part);
      group.path.push(piece);
    }
  }
  const lines = [];
  for (const { service: s, stops, parts, path } of groups.values()) {
    const { name, status, layer } = s;
    const line = { name, status, type: layer, path, stops: [] };
    if (status === 'construction') {
      line.type = 'uc';
      line.building = { color: '#22d3ee', kind: labels.building[0], short: labels.building[0],
        becomes: Object.hasOwn(data.systems, layer) ? 'met' : layer };
    } else if (layer === 'cr' || layer === 'icr') line.sub = s.sub ?? (layer === 'cr' ? 'c' : 'i');
    if (s.note) line.note = s.note;
    if (status === 'suspended') line.note = labels.paused[0];
    const radius = Math.max(50, (input.rules.stopToleranceMetres ?? 150) + tolerance + 2);
    const indexes = stops.size ? parts.map(p => lineIndex(p, radius)) : [];
    for (const [key, stop] of stops) {
      const place = input.places[key], at = move(place.point);
      places.set(key, [...at, place.name, place.rank ?? 3]);
      const spot = indexes.map(find => find(move(stop.point), true)).filter(Boolean)
        .sort((a,b) => a.metres - b.metres)[0];
      requireValue(spot, 'No displayed alignment for ' + key + ' on ' + s.id);
      line.stops.push(metres(at, spot.point) < 47 ? key : [key, ...spot.point]);
    }
    lines.push(line);
  }

  // Optional city names. A map that has them also translates the place names it supplies.
  const { cityLabels } = input;
  cityLabels?.forEach(({ name, point, rank = 1, below }, i) => {
    const key = 'city-' + (i + 1);
    places.set(key, [...move(point), name, rank]);
    if (below) (data.labelsBelow ??= []).push(key);
  });
  const stationNames = Object.fromEntries(cityLabels ? [...places.values()].map(p => [p[2], p[2]]) : []);

  const rows = f => [[f.operatingKm + ' km', 'sky', labels.km[0]], [String(f.stations), 'pink', labels.stations[0]]];
  const figures = Object.fromEntries(Object.entries(report.figures.regions).map(([key, f]) => [key, rows(f)]));
  figures.all = rows(report.figures);
  const translated = languages.map((lang, i) => {
    const t = text[lang], title = t.title;
    const subtitle = report.audit.eligible ? t.subtitle : labels.preview[i] + ' · ' + t.subtitle;
    const sources = t.sources + '<p>' + credits.replaceAll('&','&amp;').replaceAll('<','&lt;') + '</p>';
    return { title, subtitle, about: t.about, sources, footer: t.footer };
  });
  Object.assign(data, translated[0], { id, asOf, figures, ...(cityLabels ? {} : { stationNames: 'en' }), layers: input.layers ?? {},
    places: Object.fromEntries(places), tracks: shared, lines });
  const texts = {};
  for (const [i, lang] of languages.entries()) {
    if (!i) continue;
    const t = text[lang], { title, subtitle, about, sources, footer } = translated[i];
    texts[lang] = {
      about, sources, footer, places: { ...stationNames, ...t.places }, systems: t.systems ?? {},
      ui: { [asOf]: asOf, ...t.ui, [data.title]: title, [data.subtitle]: subtitle, [labels.building[0]]: labels.building[i] },
      lines: { ...Object.fromEntries(lines.map(l => [l.name, l.name])), ...t.lines },
      notes: { ...t.notes, [labels.paused[0]]: labels.paused[i] },
      short: { [labels.building[0]]: labels.building[i] },
      figures: { [labels.km[0]]: labels.km[i], [labels.stations[0]]: labels.stations[i] },
    };
  }
  const checked = checkMap(data, id, texts);
  report.validation.push(...checked.errors, ...checked.warnings);
  if (report.validation.length) return {};
  const header = '// Generated by tools/passenger/build.mjs. See Sources for data credits.\n';
  return { 'map.js': mapSource(header, data),
    'zh.js': textSource(header, id, 'zh', texts.zh), 'ja.js': textSource(header, id, 'ja', texts.ja) };
}

function emptyReport() {
  return { eligible: false, audit: null, validation: [], issues: [], matches: [], corridors: [], figures: null };
}

export function compile(input) {
  const report = emptyReport();
  try {
    validate(input);
    const matches = trace(input, report);
    const stopRows = new Map(input.expected.filter(row => row.kind === 'stop')
      .map(row => [row.id, row.stationId ?? row.id]));
    // A corridor row with a trace is covered by its geometry, never by the claim alone.
    const corridorRows = new Map(input.expected.filter(row => row.kind === 'corridor'
      && Object.hasOwn(row, 'trace')).map(row => [row.id, row.trace]));
    const covered = matches.map(match => {
      const { service, stops } = match;
      const surviving = new Set(stops.flatMap(stop => [stationKey(stop), stop.id]));
      return { ...service, inventoryIds: service.inventoryIds.filter(id => {
        if (stopRows.has(id)) return surviving.has(stopRows.get(id));
        if (!corridorRows.has(id)) return true;
        const trace = corridorRows.get(id);
        const path = traceCorridor(trace, match, input.rules.stopToleranceMetres ?? 150);
        if (path) report.corridors.push({ id, serviceId: service.id, km: +path.km.toFixed(1), stops: trace.stops.length,
          ...trace.borderGaps && { borderGaps: trace.borderGaps.length, outsideKm: +path.outsideKm.toFixed(1) } });
        return !!path;
      }) };
    }).filter(service => service.inventoryIds.length > 0);
    report.audit = audit(input.expected, covered, input.omissions);
    const blockers = new Set(input.expected.filter(e => ['system','corridor'].includes(e.kind))
      .map(e => 'Missing ' + e.kind + ': ' + e.id));
    report.validation.push(...report.audit.errors.filter(e => !blockers.has(e)));
    const tracks = physicalTracks(matches);
    report.figures = figures(input, matches, tracks);
    if (!tracks.length) report.validation.push('No matched passenger geometry');
    if (!report.validation.length) {
      const files = render(input, matches, tracks, report);
      report.eligible = report.audit.eligible && !report.validation.length;
      return { files, report };
    }
  } catch (error) {
    report.validation.push(error.message);
  }
  return { files: {}, report };
}

export function writeAssets(output, files) {
  fs.mkdirSync(output, { recursive: true });
  const stage = fs.mkdtempSync(path.join(output, '.passenger-'));
  const changes = [];
  try {
    for (const [name, contents] of Object.entries(files)) {
      fs.writeFileSync(path.join(stage, name), contents);
    }
    for (const name of Object.keys(files)) {
      const live = path.join(output, name), backup = path.join(stage, name + '.old');
      const previous = fs.lstatSync(live, { throwIfNoEntry: false });
      if (previous) {
        requireValue(previous.isFile(), 'Expected a file at ' + live);
        fs.renameSync(live, backup);
      }
      changes.push({ live, backup, previous });
      fs.renameSync(path.join(stage, name), live);
    }
  } catch (error) {
    // If rollback itself fails, keep the staging directory for recovery.
    const errors = [];
    for (const { live, backup, previous } of changes.reverse()) {
      try {
        if (previous) fs.renameSync(backup, live);
        else fs.rmSync(live, { force: true });
      } catch (failure) {
        errors.push(failure);
      }
    }
    if (errors.length) throw new AggregateError([error, ...errors], 'Recover prior assets from ' + stage);
    fs.rmSync(stage, { recursive: true });
    throw error;
  }
  fs.rmSync(stage, { recursive: true });
}

async function main(id, output = path.join(root, 'data', id ?? '')) {
  requireValue(validId(id), 'Expected a country ID');
  const folder = path.join(root, 'downloads', id);
  fs.mkdirSync(folder, { recursive: true });
  let result;
  try {
    const adapter = await import('../' + id + '/adapter.mjs');
    const input = await adapter.read(folder);
    requireValue(input.id === id, 'Adapter returned the wrong country ID');
    result = compile(input);
  } catch (error) {
    result = { report: emptyReport() };
    result.report.validation.push(error.message);
  }
  const { report, files } = result;
  fs.writeFileSync(path.join(folder, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  if (report.validation.length) {
    console.error(report.validation.join('\n'));
    process.exitCode = 1;
    return;
  }
  writeAssets(output, files);
  console.log(id, report.eligible ? 'eligible' : 'preview', report.figures.operatingKm, 'km');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv[2], process.argv[3]);
}
