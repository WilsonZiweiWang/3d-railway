import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import { scan, scanNumbers } from './scan.mjs';

const dateKey = date => date.toISOString().slice(0, 10).replaceAll('-', '');
const isoDate = key => `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}`;
const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

async function* rows(directory, table, optional = false) {
  const file = join(directory, table + '.txt');
  const stream = createReadStream(file, { encoding: 'utf8' });
  let headers, remainder = '', quote = false, cursor = 0;
  try {
    for await (const chunk of stream) {
      remainder += chunk;
      let start = 0;
      for (; cursor < remainder.length; cursor++) {
        const char = remainder[cursor];
        if (char === '"') quote = !quote;
        if (char !== '\n' || quote) continue;
        const line = remainder.slice(start, cursor).replace(/\r$/, '');
        start = cursor + 1;
        if (!line) continue;
        if (!headers) headers = fields(line.replace(/^\uFEFF/, ''));
        else yield record(headers, line, file);
      }
      remainder = remainder.slice(start);
      cursor -= start;
    }
  } catch (error) {
    if (optional && error.code === 'ENOENT') return;
    throw error;
  }
  if (quote) throw new Error('Unclosed quoted field in ' + file);
  if (headers && remainder) yield record(headers, remainder.replace(/\r$/, ''), file);
}

function fields(line) {
  if (!line.includes('"')) return line.split(',');
  const values = [];
  const field = /(?:"((?:[^"]|"")*)"|([^,"]*))(,|$)/gy;
  for (;;) {
    const match = field.exec(line);
    if (!match) throw new Error('Invalid quoted CSV field');
    values.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (!match[3]) return values;
  }
}

function record(headers, line, file) {
  const values = fields(line);
  if (values.length !== headers.length) throw new Error('Wrong field count in ' + file);
  const row = {};
  for (let i = 0; i < headers.length; i++) row[headers[i]] = values[i];
  return row;
}

async function activeServices(directory, { start, end }) {
  const calendar = new Map();
  const days = [];
  const last = new Date(isoDate(end));
  const date = new Date(isoDate(start));
  if (!(date <= last) || dateKey(date) !== start || dateKey(last) !== end) {
    throw new Error('Invalid GTFS snapshot dates');
  }
  for (; date <= last; date.setUTCDate(date.getUTCDate() + 1)) {
    days.push([dateKey(date), weekdays[date.getUTCDay()]]);
  }
  for await (const row of rows(directory, 'calendar', true)) {
    const active = days.filter(([day, weekday]) => day >= row.start_date && day <= row.end_date
      && row[weekday] === '1').map(([day]) => day);
    if (active.length) calendar.set(row.service_id, new Set(active));
  }
  for await (const row of rows(directory, 'calendar_dates', true)) {
    if (row.date < start || row.date > end) continue;
    if (row.exception_type === '1') {
      if (!calendar.has(row.service_id)) calendar.set(row.service_id, new Set());
      calendar.get(row.service_id).add(row.date);
    }
    if (row.exception_type === '2') calendar.get(row.service_id)?.delete(row.date);
  }
  return new Set([...calendar].filter(([, days]) => days.size).map(([id]) => id));
}

// The free feed files every train under type 2, so its category comes from the line name and the operator.
const RAIL = [2, 100, 101, 102, 103, 105, 106, 108, 109, 110, 113, 114, 116, 117, 403];
const EXPRESS = /^(ICE|TGV|TGD|THA|Eurostar|ECE|EC|IC|EN|NJ|RJX|RJ|FLX|ES|UEX|BTE|LEO|WS)(?=[\s\d]|$)\s*(.*)$/;
const HIGH_SPEED = ['ICE', 'TGV', 'Eurostar'];
const TRAINS = { TGD: 'TGV', THA: 'Eurostar', ES: 'European Sleeper', UEX: 'Urlaubs-Express', LEO: 'Leo Express', WS: 'WESTbahn' };

// Not a scheduled public passenger train, tram or metro: [operator, line names, why].
const LEFT_OUT = [
  [/^Touristische Bahnen/, /./, 'Excursion service'],
  [/^MSM Partyzug$/, /./, 'Excursion service'],
  [/^Brohltalbahn$/, /./, 'Excursion service'],
  [/^Kasbachtalbahn$/, /./, 'Excursion service'],
  [/^Pressnitztalbahn$/, /^DRB$/, 'Excursion service'],
  [/^Verkehrsverbund Stuttgart$/, /^2[13]$/, 'Excursion service'],       // the tram museum's heritage lines
  [/^AUTOZUG Sylt$/, /./, 'Car shuttle train'],
  [/^DB Fernverkehr/, /^Sylt$/, 'Car shuttle train'],
  [/^Kurt Geis/, /./, 'Bus filed as rail'],
  [/ÖPNV Regensburg$/, /^20$/, 'Bus filed as rail'],
  [/^Verkehrsverbund Rhein-Neckar$/, /^841$/, 'Bus filed as rail'],
  // The feed files Nuremberg's whole city network under tram. Trams are lines 4-8, 10 and 11.
  [/^VerkehrsAG Nürnberg$/, /^(?!(?:[4-8]|1[01]|U\d)$)/, 'Bus filed as tram'],
  [/^Verkehrsverbund Rhein-Neckar$/, /^(?:RNV 77|685)$/, 'Bus filed as tram'],
  [/^Verkehrsverbund Oberelbe$/, /^98B$/, 'Bus filed as tram'],
];

// Lines that operators name by a bare number.
function numbered(name, agency) {
  if (!/^\d+$/.test(name)) return name;
  if (/^(DB Fernverkehr|SNCF|ÖBB)/.test(agency) && ['82', '83', '84'].includes(name)) return 'TGV ' + name;
  if (/^(DB Fernverkehr|ÖBB)/.test(agency) && name === '90') return 'RJX 90';
  return agency === 'SBB' ? 'IR ' + name : name;
}

// {category, label, highSpeed} for a route in scope, or {excluded: why}.
export function classify(route, agency) {
  const type = Number(route.route_type), raw = (route.route_short_name || route.route_long_name || '').trim();
  const urban = [0, 900, 901, 902, 903, 904, 905, 906].includes(type) ? 'tram' : [1, 400, 401, 402, 405].includes(type) ? 'metro' : null;
  if (route.route_type === '' || !urban && !RAIL.includes(type)) return { excluded: 'Not rail: route type ' + route.route_type };
  if (/\b(?:SEV|Ersatzbus|Schienenersatzverkehr)\b/i.test(`${raw} ${route.route_long_name}`)) return { excluded: 'Rail replacement bus' };
  const left = LEFT_OUT.find(([operator, names]) => operator.test(agency) && names.test(raw));
  if (left) return { excluded: left[2] };
  // Some operators file their U-Bahn lines as trams.
  if (urban) return { category: /^U\d/.test(raw) ? 'metro' : urban, label: raw || route.route_id, highSpeed: false };
  const name = numbered(raw.replace(/^IC (?=RE\d)/, ''), agency);
  const suburban = /^S(?:-Bahn)?\s*(\d.*)?$/.exec(name);
  if (type === 109 || suburban) return { category: 'sbahn', label: suburban ? 'S' + (suburban[1] ?? '') : name, highSpeed: false };
  const express = EXPRESS.exec(name);
  if (express) {
    const train = TRAINS[express[1]] ?? express[1], number = /^\d/.test(express[2]) ? ' ' + express[2] : '';
    return { category: 'longDistance', label: train + number, highSpeed: HIGH_SPEED.includes(train) };
  }
  if ([101, 102, 103, 105].includes(type)) return { category: 'longDistance', label: name, highSpeed: type === 101 };
  return { category: 'regional', label: name.replace(/^([A-Z]+)(?=\d)/, '$1 ') || route.route_id, highSpeed: false };
}

async function collectTrips(directory, snapshot) {
  const services = await activeServices(directory, snapshot);
  const agencies = new Map();
  for await (const row of rows(directory, 'agency')) agencies.set(row.agency_id ?? '', row.agency_name);
  const routes = new Map();
  const excluded = new Map();
  for await (const row of rows(directory, 'routes')) {
    const agency = agencies.get(row.agency_id ?? '') || row.agency_id || 'GTFS.DE';
    const service = classify(row, agency);
    if (service.excluded) excluded.set(service.excluded, (excluded.get(service.excluded) ?? 0) + 1);
    else routes.set(row.route_id, { routeId: row.route_id, agency, ...service });
  }
  const trips = new Map();
  const ids = new Set(routes.keys());
  for (const [route, id, service, shape] of await scan(join(directory, 'trips.txt'), 'route_id', ids, ['trip_id', 'service_id', 'shape_id'])) {
    if (services.has(service)) trips.set(id, { route: routes.get(route), shapeId: shape, calls: [] });
  }
  const stopIds = new Set();
  const calls = await scan(join(directory, 'stop_times.txt'), 'trip_id', new Set(trips.keys()),
    ['stop_id', 'stop_sequence', 'pickup_type', 'drop_off_type']);
  for (const [trip, stop, sequence, pickup, dropOff] of calls) {
    if (pickup === '1' && dropOff === '1') continue;
    trips.get(trip).calls.push([Number(sequence), stop]);
    stopIds.add(stop);
  }
  return { trips, stopIds, excluded: new Map([...excluded].sort(([a], [b]) => a < b ? -1 : 1)) };
}

function collectPatterns(trips, stops) {
  const groups = new Map();
  for (const { route, shapeId, calls } of trips.values()) {
    const { routeId, agency, ...service } = route;
    const platforms = calls.sort((a, b) => a[0] - b[0]).map(([, id]) => id);
    const stations = platforms.map(id => stops.get(id)?.parent || id)
      .filter((id, i, ids) => i === 0 || id !== ids[i - 1]);
    if (stations.length < 2) continue;
    const forward = JSON.stringify(stations), backward = JSON.stringify(stations.slice().reverse());
    const stopIds = forward <= backward ? stations : stations.slice().reverse();
    const id = JSON.stringify([service.category, service.label, ...stopIds]);
    if (!groups.has(id)) groups.set(id, { id, ...service, trips: 0, routes: new Map(), stopIds, candidates: new Map() });
    const group = groups.get(id);
    group.trips++;
    group.routes.set(routeId, agency);
    const { candidates } = group;
    if (shapeId && !candidates.has(shapeId)) candidates.set(shapeId, new Map());
    candidates.get(shapeId)?.set(JSON.stringify(platforms), platforms);
  }
  return [...groups.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).map(({ routes, ...pattern }) => {
    const routeIds = [...routes.keys()].sort();
    return { ...pattern, routeId: routeIds[0], routeIds, agency: routes.get(routeIds[0]), shapeIds: [...pattern.candidates.keys()].sort() };
  });
}

// Shapes share most of their points, so equal points are one object.
async function collectShapes(directory, wanted) {
  const shapes = new Map();
  if (!wanted.size) return shapes;
  const table = await scanNumbers(join(directory, 'shapes.txt'), 'shape_id', wanted, ['shape_pt_sequence', 'shape_pt_lon', 'shape_pt_lat']);
  const columns = new Map();
  const point = (lon, lat) => {
    if (!columns.has(lon)) columns.set(lon, new Map());
    const column = columns.get(lon);
    if (!column.has(lat)) column.set(lat, [lon, lat]);
    return column.get(lat);
  };
  for (const id of [...table.keys()].sort()) {
    const values = table.get(id), points = [];
    for (let i = 0; i < values.length; i += 3) points.push([values[i], point(values[i + 1], values[i + 2])]);
    if (points.some(([sequence], i) => i && sequence < points[i - 1][0])) points.sort((a, b) => a[0] - b[0]);
    shapes.set(id, points.map(([, p]) => p).filter((p, i, all) => p !== all[i - 1]));
    table.delete(id);
  }
  return shapes;
}

export async function readFeed(directory, snapshot) {
  const { trips, stopIds, excluded } = await collectTrips(directory, snapshot);
  const stops = new Map();
  for await (const row of rows(directory, 'stops')) {
    if (!stopIds.has(row.stop_id) && row.location_type !== '1' && row.parent_station) continue;
    const point = row.stop_lon && row.stop_lat ? [Number(row.stop_lon), Number(row.stop_lat)] : null;
    stops.set(row.stop_id, { name: row.stop_name, point, parent: row.parent_station || null });
  }
  const patterns = collectPatterns(trips, stops);
  for (const id of [...stopIds]) {
    const parent = stops.get(id)?.parent;
    if (parent) stopIds.add(parent);
  }
  for (const id of stops.keys()) if (!stopIds.has(id)) stops.delete(id);
  const shapes = await collectShapes(directory, new Set(patterns.flatMap(pattern => pattern.shapeIds)));
  return { patterns, shapes, stops, excluded };
}
