// Reads the federal lists for the US map, as tools/us/fetch.mjs saves them, the OpenStreetMap route relations, and the Census
// state outlines; writes the compact list official.tsv. Points are [lon, lat] in degrees.
import fs from 'node:fs';
import path from 'node:path';

// The files in the downloads folder.
export const FILES = {
  ntmRoutes: 'ntm-routes.geojson', ntmStops: 'ntm-stops.geojson', ntmAgencies: 'ntm-agencies.geojson', amtrakRoutes: 'amtrak-routes.geojson', amtrakStations: 'amtrak-stations.geojson',
  network: 'narn-passenger.geojson', relations: 'relations', tracks: 'tracks', labels: 'wikidata.json',
};
export const STATES = 'cb_2024_us_state_500k';

// GTFS route types that are rail, and the mode each becomes. 0 tram, streetcar, light rail; 1 subway, metro; 2 rail; 5 cable tram;
// 7 funicular; 12 monorail.
export const MODES = { 0: 'tram', 1: 'subway', 2: 'rail', 5: 'cable', 7: 'funicular', 12: 'monorail' };
// North American Rail Network: the PASSNGR codes kept (A Amtrak, B Amtrak and commuter, C commuter, D Alaska Railroad, E intercity
// high-speed and commuter, I intercity high-speed, R rapid transit); T tourist and the Canadian-only O and V are not. And the NET codes
// left out even with passengers: A abandoned, F rail ferry, R removed, T trail, X out of service.
export const PASSENGER = ['A', 'B', 'C', 'D', 'E', 'I', 'R'];
export const NOT_IN_USE = ['A', 'F', 'R', 'T', 'X'];
// GTFS location types of the parts of a station where no train stops: 2 entrance or exit, 3 a spot on the way to the platforms.
const NO_STOP = ['2', '3'];
// OpenStreetMap stops: members with these roles, else platforms, in the relation's order.
const STOP_ROLE = /^stop(_entry_only|_exit_only)?$/, PLATFORM_ROLE = /^platform(_entry_only|_exit_only)?$/;

// The access tags of a stop that is not for passengers.
const CLOSED = ['employees', 'no', 'private'];

const readFeatures = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')).features;
const linesOf = geometry => !geometry ? [] : geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : [];
const text = value => value == null ? '' : String(value).trim();
const sameLine = (a, b) => a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p[1] === b[i][1]);

// The distinct lines of a service; a line that is another run the other way is the same line.
function distinctLines(lines) {
  const kept = [];
  for (const line of lines) if (line.length > 1 && !kept.some(k => sameLine(k, line) || sameLine(k, line.toReversed()))) kept.push(line);
  return kept;
}

// The name of each NTD id that routes and stops carry, from the National Transit Map's agencies. Agencies that share one feed carry
// their ids joined by ";", and get their names joined by " / " in that order. An id the list lacks keeps the id as its name.
function agencyNames(features) {
  const names = new Map();
  for (const { properties: p } of features) names.set(text(p.NTD_ID), text(p.Agency_Name));
  return ntd => ntd.split(';').map(id => names.get(id.trim()) || id.trim()).join(' / ');
}

// services from the National Transit Map: one per feed and route, with every distinct shape of it. `route` is the name riders use:
// the short name, else the long name, else the route id; two routes of one agency with the same name get their route ids added.
function transitServices(features, nameOf) {
  const byRoute = new Map();
  for (const { properties: p, geometry } of features) {
    if (!Object.hasOwn(MODES, text(p.route_type))) continue;
    const id = `${p.feed_id}/${p.route_id}`;
    if (!byRoute.has(id)) byRoute.set(id, {
      id, agency: nameOf(text(p.ntd_id)), ntd: text(p.ntd_id), route: text(p.route_short_name) || text(p.route_long_name) || text(p.route_id),
      short: text(p.route_short_name), long: text(p.route_long_name), mode: MODES[text(p.route_type)], shape: [], routeId: text(p.route_id),
    });
    byRoute.get(id).shape.push(...linesOf(geometry));
  }
  const services = [...byRoute.values()];
  const named = new Map();
  for (const s of services) named.set(`${s.agency}\t${s.route}`, (named.get(`${s.agency}\t${s.route}`) ?? 0) + 1);
  return services.map(({ routeId, ...s }) => ({ ...s, route: named.get(`${s.agency}\t${s.route}`) > 1 ? `${s.route} (${routeId})` : s.route, shape: distinctLines(s.shape) }));
}

// services from the Amtrak Routes layer: one per route name, with all the features and parts under that name.
function amtrakServices(features) {
  const byName = new Map();
  for (const { properties: p, geometry } of features) {
    const name = text(p.name);
    if (!byName.has(name)) byName.set(name, { id: `amtrak/${name}`, agency: 'Amtrak', ntd: null, route: name, short: '', long: name, mode: 'amtrak', shape: [] });
    byName.get(name).shape.push(...linesOf(geometry));
  }
  return [...byName.values()].map(s => ({ ...s, shape: distinctLines(s.shape) }));
}

const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

// `folder` holds the files that fetch.mjs saves.
// services: {id, agency, ntd, route, short, long, mode, shape: lines}; agency is the agency's name, ntd its National Transit Database id.
// stops: {id, agency, ntd, name, parent, at, modes}; ids are feed/stop_id, parent is the parent station's id or null, and modes are those
// of the trains that stop there. Entrances and other
// parts of a station where no train stops also have entrance: true.
// amtrakStations: {code, name, city, state, at}, train stations only. network: {id, owner, points}, passenger lines in use.
export function readOfficial(folder) {
  const nameOf = agencyNames(readFeatures(path.join(folder, FILES.ntmAgencies)));
  const services = [...transitServices(readFeatures(path.join(folder, FILES.ntmRoutes)), nameOf), ...amtrakServices(readFeatures(path.join(folder, FILES.amtrakRoutes)))].sort(byId);
  const stops = readFeatures(path.join(folder, FILES.ntmStops)).filter(f => f.geometry).map(({ properties: p, geometry }) => ({
    id: `${p.feed_id}/${p.stop_id}`, agency: nameOf(text(p.ntd_id)), ntd: text(p.ntd_id), name: text(p.stop_name),
    parent: text(p.parent_station) ? `${p.feed_id}/${text(p.parent_station)}` : null, at: geometry.coordinates.slice(0, 2),
    modes: text(p.stop_type).split(';').map(type => MODES[type.trim()]).filter(Boolean),
    ...(NO_STOP.includes(text(p.location_type)) ? { entrance: true } : {}),
  })).sort(byId);
  const amtrakStations = readFeatures(path.join(folder, FILES.amtrakStations)).filter(f => f.properties.StnType === 'TRAIN' && f.geometry).map(({ properties: p, geometry }) => ({
    code: text(p.Code), name: text(p.Name), city: text(p.City), state: text(p.State), at: geometry.coordinates.slice(0, 2),
  })).sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
  const network = readFeatures(path.join(folder, FILES.network))
    .filter(({ properties: p }) => PASSENGER.includes(p.PASSNGR) && !NOT_IN_USE.includes(p.NET))
    .flatMap(({ properties: p, geometry }) => linesOf(geometry).filter(l => l.length > 1).map(points => ({ id: p.FRAARCID, owner: text(p.RROWNER1), points })))
    .sort((a, b) => a.id - b.id);
  return { services, stops, amtrakStations, network };
}

// OpenStreetMap route relations from the tiles in `folder`, each once, sorted by id: {id, route, ref, name, operator, network, stops}.
// stops: [{id, name, at}], and closed: true where only staff may get on, id being the node's, in the relation's order: its stop nodes, or its platform nodes if it marks no stops. A node that no tile has is left out.
export function readRelations(folder) {
  const relations = new Map(), nodes = new Map();
  for (const f of fs.readdirSync(folder).filter(f => /^tile-.*\.json$/.test(f)).sort()) {
    for (const el of JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8')).elements) {
      if (el.type === 'relation') relations.set(el.id, el);
      else if (el.type === 'node' && el.lon !== undefined) nodes.set(el.id, el);
    }
  }
  return [...relations.values()].sort((a, b) => a.id - b.id).map(({ id, tags = {}, members = [] }) => {
    const pick = role => members.filter(m => m.type === 'node' && role.test(m.role) && nodes.has(m.ref));
    const marked = pick(STOP_ROLE).length ? pick(STOP_ROLE) : pick(PLATFORM_ROLE);
    const stops = marked.map(m => nodes.get(m.ref)).map(n => ({ id: n.id, name: text(n.tags?.name), at: [n.lon, n.lat], ...(CLOSED.includes(n.tags?.access) ? { closed: true } : {}) }));
    return { id, route: text(tags.route), ref: text(tags.ref), name: text(tags.name), operator: text(tags.operator), network: text(tags.network), stops };
  });
}

// What readRelations needs of an Overpass answer (compact JSON text), as compact JSON text: each relation with its tags and only its
// stop and platform node members, and only the nodes those members name. A route crosses many boxes and comes whole in each; its
// way members are most of it.
export function slimRelations(text) {
  const elements = JSON.parse(text).elements, used = new Set(), relations = [];
  for (const el of elements) if (el.type === 'relation') {
    const members = (el.members ?? []).filter(m => m.type === 'node' && (STOP_ROLE.test(m.role) || PLATFORM_ROLE.test(m.role)));
    for (const m of members) used.add(m.ref);
    relations.push({ type: 'relation', id: el.id, tags: el.tags ?? {}, members });
  }
  const nodes = elements.filter(el => el.type === 'node' && used.has(el.id)).map(({ type, id, lat, lon, tags }) => ({ type, id, lat, lon, ...(tags ? { tags } : {}) }));
  return JSON.stringify({ elements: [...relations, ...nodes] });
}

// The fields of a dBASE table, as strings with the spaces trimmed.
function readDbf(file) {
  const b = fs.readFileSync(file), count = b.readUInt32LE(4), headLength = b.readUInt16LE(8), recordLength = b.readUInt16LE(10), fields = [];
  for (let at = 32; b[at] !== 0x0d; at += 32) fields.push({ name: b.toString('latin1', at, at + 11).replace(/\0.*$/s, ''), length: b[at + 16] });
  return Array.from({ length: count }, (_, r) => {
    let at = headLength + r * recordLength + 1;
    return Object.fromEntries(fields.map(({ name, length }) => [name, b.toString('utf8', at, at += length).trim()]));
  });
}

// The rings of each record of a polygon shapefile; a record with no shape has none.
function readPolygons(file) {
  const b = fs.readFileSync(file), shapes = [];
  if (![0, 5, 15, 25].includes(b.readInt32LE(32))) throw new Error(`${file} is not a polygon shapefile`);
  for (let at = 100; at < b.length; at += 8 + 2 * b.readInt32BE(at + 4)) {
    const type = b.readInt32LE(at + 8);
    if (type === 0) { shapes.push([]); continue; }
    if (![5, 15, 25].includes(type)) throw new Error(`${file}: shape type ${type} is not a polygon`);
    const parts = b.readInt32LE(at + 44), count = b.readInt32LE(at + 48), points = at + 52 + 4 * parts;
    const starts = Array.from({ length: parts }, (_, k) => b.readInt32LE(at + 52 + 4 * k));
    shapes.push(starts.map((start, k) => Array.from({ length: (k + 1 < parts ? starts[k + 1] : count) - start },
      (_, i) => [b.readDoubleLE(points + 16 * (start + i)), b.readDoubleLE(points + 16 * (start + i) + 8)])));
  }
  return shapes;
}

// The Census state outlines in `folder`: [{fips, code, name, rings}], in the file's order. Rings are as in the shapefile: outer rings
// clockwise, holes anticlockwise.
export function readStates(folder, base = STATES) {
  const rows = readDbf(path.join(folder, base + '.dbf')), shapes = readPolygons(path.join(folder, base + '.shp'));
  if (rows.length !== shapes.length) throw new Error(`${base}: ${rows.length} rows but ${shapes.length} shapes`);
  return rows.map((row, i) => ({ fips: row.STATEFP, code: row.STUSPS, name: row.NAME, rings: shapes[i] }));
}

// Compares by code point (the same as comparing UTF-8 bytes), so that the order is the same on every computer.
const byCodePoint = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));

// The rows of official.tsv, sorted: agency, route, stop name, with tabs between. The National Transit Map does not say which
// stops a route serves, so there is one row per service and the stop name is empty.
export function officialRows(services) {
  return services.map(s => [s.agency, s.route, ''].join('\t')).sort(byCodePoint);
}

// UTF-8, LF line endings, no byte order mark.
export function writeOfficialList(services, file) {
  fs.writeFileSync(file, officialRows(services).map(r => r + '\n').join(''));
}
