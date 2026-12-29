import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { metres, nearest, simplify } from '../routes/geo.mjs';
import { isPassenger } from '../passenger/inventory.mjs';
import { match } from '../passenger/routes.mjs';
import { regions, systems, text, view, layers } from './presentation.mjs';

const hasText = value => typeof value === 'string' && value.trim().length > 0;
const local = name => new URL(name, import.meta.url);
export const readSources = async () => JSON.parse(await readFile(local('./sources.json')));
export const readInventory = async () => JSON.parse(await readFile(local('./inventory.json')));

export function validateInventory({ asOf, entries }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || !Array.isArray(entries) || !entries.length) {
    throw new Error('India inventory needs a date and entries');
  }
  const ids = new Set();
  for (const { id, kind, name, status, source, reason } of entries) {
    if (!hasText(id) || ids.has(id) || !['corridor', 'system', 'branch'].includes(kind) || !hasText(name)) {
      throw new Error('Invalid India inventory entry: ' + id);
    }
    if (!hasText(source)) throw new Error('Missing inventory source: ' + id);
    if (!['mapped', 'partial', 'omitted'].includes(status)) throw new Error('Invalid inventory status: ' + id);
    if (status !== 'mapped' && !hasText(reason)) throw new Error('Missing inventory gap reason: ' + id);
    ids.add(id);
  }
}

export function validateService(service) {
  if (service.status !== 'open' || !isPassenger(service)) {
    throw new Error('Not an operating passenger service: ' + service.id);
  }
  if (!hasText(service.officialRef)) throw new Error('Missing service evidence: ' + service.id);
}

export function validateMatches(services, matches) {
  const byService = new Map(matches.map(match => [match.id, match]));
  for (const service of services) {
    const match = byService.get(service.id);
    if (!match?.parts || match.source !== 'osm') throw new Error(service.id + ': no OSM track match');
    const stops = service.stops.map(stop => stop.stationId ?? stop.id);
    if (stops.length < 2 || stops.length !== match.stops.length || stops.some((id, i) => id !== match.stops[i])) {
      throw new Error(service.id + ': matched stops differ from the reviewed stops');
    }
  }
}

export const stopsOnTrack = (stops, parts, tolerance) => stops
  .filter(({ point }) => parts.some(part => nearest(point, part).metres <= tolerance)).map(stop => stop.stationId);

// OpenStreetMap can leave out stops of a train. The inventory must then say so, by name.
export function validateSchedule({ train, stops, scheduleStops, missingStops = [] }, entry) {
  if (stops.length + missingStops.length !== scheduleStops) {
    throw new Error(train + ': reviewed stops do not add up to ' + scheduleStops + ' schedule stops');
  }
  if (!missingStops.length) return;
  if (entry.status !== 'partial') throw new Error(train + ': an incomplete train needs a partial entry');
  for (const name of missingStops) {
    if (!entry.reason.includes(name)) throw new Error(train + ': the inventory does not name ' + name);
  }
}

// OSM often repeats the line in a station name, such as "Azadpur (Pink Line)".
const stationName = tags => (tags?.['name:en'] ?? tags?.name ?? '')
  .replace(/\s*[([][^)\]]*\b(line|corridor)\b[^)\]]*[)\]]/i, '').trim();
const passengerTrack = tags => tags && tags.usage !== 'freight' && tags.passenger !== 'no'
  && ['rail', 'subway', 'light_rail', 'monorail', 'narrow_gauge'].includes(tags.railway);
const notPublic = (tags = {}) => ['construction', 'proposed', 'disused', 'abandoned'].some(state =>
  [tags.state, tags.route, tags.railway].includes(state) || (tags[state] && tags[state] !== 'no'))
  || tags.service === 'tourism' || tags.usage === 'freight' || tags.passenger === 'no';
const toWay = ({ id, nodes, tags, geometry }) => ({
  id, tags, nodeIds: nodes, points: geometry.map(p => [p.lon, p.lat]),
});

// One relation is one stopping pattern. Its stops must still equal the reviewed list, so an
// edit in OpenStreetMap stops the build until somebody reviews the pattern again.
export function readRoute(selection, { relation, nodes, ways, connectors = [] }) {
  const { stops: expected, notOpen = {}, connect = [], allowTrack = {} } = selection;
  if (!Object.values(allowTrack).every(hasText)) throw new Error(relation.id + ': missing reason for allowed track');
  const usable = way => passengerTrack(way?.tags)
    && (way.tags['railway:traffic_mode'] !== 'freight' || Object.hasOwn(allowTrack, way.id));
  if (notPublic(relation.tags)) throw new Error(relation.id + ': not in public service');
  const all = relation.members.filter(m => m.type === 'node' && m.role.startsWith('stop')).map(({ ref }) => {
    const { id, lon, lat, tags } = nodes.get(ref);
    return { id: String(id), name: selection.rename?.[id] ?? stationName(tags), point: [lon, lat],
      closed: notPublic(tags) };
  });
  for (const [name, reason] of Object.entries(notOpen)) {
    if (!hasText(reason)) throw new Error(relation.id + ': missing reason for closed station ' + name);
    if (!all.some(stop => stop.name === name)) throw new Error(relation.id + ': no such station ' + name);
  }
  const open = all.filter(stop => !Object.hasOwn(notOpen, stop.name));
  const closed = open.find(stop => stop.closed);
  if (closed) throw new Error(relation.id + ': ' + closed.name + ' is not open');
  const stops = open.map(({ id, name, point }) => ({ id, name, point }));
  if (stops.length !== expected.length || stops.some(({ name }, i) => name !== expected[i])) {
    throw new Error(relation.id + ': stops changed, review ' + stops.map(stop => stop.name).join('; '));
  }
  const members = relation.members.filter(m => m.type === 'way' && !m.role.startsWith('platform'))
    .map(m => ways.get(m.ref)).filter(usable);
  // A relation can miss a short piece of track. Use only mapped track inside the reviewed box.
  const links = connectors.filter(way => usable(way) && connect.some(([w, s, e, n]) =>
    way.geometry.some(p => p.lon >= w && p.lon <= e && p.lat >= s && p.lat <= n)));
  const track = [...new Map([...members, ...links].map(way => [way.id, toWay(way)])).values()];
  return { stops, ways: track,
    serviceTracks: track.filter(way => ['siding', 'spur', 'yard'].includes(way.tags.service)).map(way => way.id) };
}

// Platforms and lines at one station have separate stop nodes. Metro and main line stay apart.
// Same-name stops join within 500 m, or within 1 km for the large stations reviewed in sources.json.
export function groupStations(routes, large = []) {
  const places = {}, byName = new Map(), byStop = new Map();
  for (const { family, stops } of routes) {
    for (const { id, name, point } of stops) {
      if (byStop.has(family + '/' + id)) continue;
      const group = family + '/' + name;
      if (!byName.has(group)) byName.set(group, []);
      const peers = byName.get(group);
      const reach = large.some(l => l.family === family && l.name === name) ? 1000 : 500;
      const key = peers.find(k => metres(point, places[k].point) < reach) ?? 'n' + id;
      if (!places[key]) {
        places[key] = { name, point, rank: 3 };
        peers.push(key);
      }
      byStop.set(family + '/' + id, key);
    }
  }
  return { places, stationOf: (family, id) => byStop.get(family + '/' + id) };
}

const polygonsOf = ({ type, coordinates }) => type === 'Polygon' ? [coordinates] : coordinates;
const linesOf = ({ type, coordinates }) => type === 'LineString' ? [coordinates] : coordinates;

export async function read(folder) {
  const json = async name => JSON.parse(await readFile(join(folder, name)));
  const [sources, inventory, osm, countries, states, stateLines] = await Promise.all([
    readSources(), readInventory(), json('osm.json'), json('ne_10m_admin_0_countries.geojson'),
    json('ne_10m_admin_1_states_provinces.geojson'), json('ne_10m_admin_1_states_provinces_lines.geojson'),
  ]);
  validateInventory(inventory);
  const entries = new Map(inventory.entries.map(entry => [entry.id, entry]));
  const byType = type => new Map(osm.elements.filter(e => e.type === type).map(e => [e.id, e]));
  const relations = byType('relation'), nodes = byType('node'), ways = byType('way');

  const routes = sources.services.map(selection => {
    const relation = relations.get(selection.relation);
    if (!relation) throw new Error('Missing relation ' + selection.relation);
    return { selection, family: selection.mode === 'subway' ? selection.family ?? selection.layer : 'rail',
      ...readRoute(selection, { relation, nodes, ways, connectors: osm.connectors }) };
  });
  const { places, stationOf } = groupStations(routes, sources.largeStations);
  const tracks = new Map(), exceptions = {}, services = [];
  for (const { selection, family, stops, ways: track, serviceTracks } of routes) {
    const id = String(selection.relation), evidence = sources.evidence[selection.evidence];
    const entry = entries.get(selection.inventory);
    if (!entry || entry.status === 'omitted') throw new Error(id + ': not a mapped inventory entry');
    if (selection.train) validateSchedule(selection, entry);
    for (const way of track) {
      if (!tracks.has(way.id)) tracks.set(way.id, { ...way, serviceIds: [] });
      tracks.get(way.id).serviceIds.push(id);
    }
    // Stations often use loops tagged as sidings. These come from the passenger relation itself.
    if (serviceTracks.length || selection.reverseAt) {
      const reverseAtStopIds = stops.filter(s => selection.reverseAt?.includes(s.name)).map(s => s.id);
      exceptions[id] = { evidence: 'Track of passenger relation ' + id + ' and its reviewed gaps', allowWayIds: serviceTracks, reverseAtStopIds };
    }
    const service = {
      id, name: selection.name, lineId: selection.line, layer: selection.layer, mode: selection.mode,
      operator: selection.operator, status: 'open', publicYearRound: true, officialRef: evidence?.url,
      inventoryIds: [selection.inventory], ...(selection.note ? { note: selection.note } : {}),
      stops: stops.map(({ id: stop, point }) => ({ id: stop, stationId: stationOf(family, stop), point })),
    };
    validateService(service);
    if (selection.mode !== 'subway') {
      for (const stop of [service.stops[0], service.stops.at(-1)]) places[stop.stationId].rank = 2;
    }
    services.push(service);
  }
  for (const place of Object.values(places)) if (sources.major.includes(place.name)) place.rank = 1;

  const rules = { stopToleranceMetres: 30, exceptions };
  // Fail here, before the compiler can leave an unmatched service out of the map.
  validateMatches(services, services.map(service => {
    const { parts, source } = match(service, [...tracks.values()].filter(w => w.serviceIds.includes(service.id)), rules);
    return { id: service.id, source, parts: parts.length,
      stops: stopsOnTrack(service.stops, parts, rules.stopToleranceMetres) };
  }));

  const india = countries.features.find(f => f.properties.ADM0_A3 === 'IND');
  const inIndia = states.features.filter(f => f.properties.adm0_a3 === 'IND');
  const missing = inventory.entries.filter(entry => entry.status === 'omitted');
  const usedLayers = new Set(services.map(service => service.layer));
  return {
    id: 'india', services, places, ways: [...tracks.values()],
    expected: inventory.entries.map(({ id, kind }) => ({ id, kind })),
    omissions: Object.fromEntries(missing.map(({ id, reason }) => [id, reason])),
    land: polygonsOf(india.geometry),
    borders: stateLines.features.filter(f => (f.properties.ADM0_A3 ?? f.properties.adm0_a3) === 'IND')
      .flatMap(f => linesOf(f.geometry)).map(line => simplify(line, 400, Infinity)),
    regions: regions.map(({ states: codes, ...region }) => {
      const members = inIndia.filter(f => codes.includes(f.properties.iso_3166_2.slice(3)));
      if (members.length !== codes.length) throw new Error('Missing states in ' + region.id);
      return { ...region, polygons: members.flatMap(f => polygonsOf(f.geometry)) };
    }),
    systems: systems(usedLayers, services), layers, view, rules, asOf: sources.asOf.label,
    credits: '© OpenStreetMap contributors (ODbL 1.0) · Natural Earth', text: text(usedLayers),
  };
}
