// Reads the timetables: every rail pattern that runs in the snapshot weeks, with its stops in order and its running times.
import fs from 'node:fs';
import path from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import * as france from './classify.mjs';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function fields(line) {
  if (!line.includes('"')) return line.split(',');
  const values = [], field = /(?:"((?:[^"]|"")*)"|((?:[^,"][^,]*)?))(,|$)/gy;   // some feeds have quotes inside a field without quotes
  for (;;) {
    const match = field.exec(line);
    if (!match) throw new Error('Invalid quoted CSV field: ' + line.slice(0, 80));
    values.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (!match[3]) return values;
  }
}

// Rows of one table as objects with only the wanted columns. `keep` sees the first wanted column before the rest is split.
export function* rows(folder, table, columns, keep = null) {
  const file = path.join(folder, table + '.txt');
  if (!fs.existsSync(file)) return;
  const buffer = fs.readFileSync(file);
  let start = 0, picks = null;
  while (start < buffer.length) {
    let end = buffer.indexOf(10, start);
    if (end < 0) end = buffer.length;
    let line = buffer.toString('utf8', start, buffer[end - 1] === 13 ? end - 1 : end);
    // A quoted field may hold a line break.
    while ((line.split('"').length - 1) % 2 && end < buffer.length) {
      end = buffer.indexOf(10, end + 1);
      if (end < 0) end = buffer.length;
      line = buffer.toString('utf8', start, end).replace(/\r$/, '');
    }
    start = end + 1;
    if (!line.trim()) continue;
    if (!picks) { const names = fields(line.replace(/^\uFEFF/, '')).map(name => name.trim()); picks = columns.map(name => names.indexOf(name)); continue; }
    const values = fields(line);
    if (keep && !keep(values[picks[0]])) continue;
    yield Object.fromEntries(columns.map((name, i) => [name, values[picks[i]]?.trim() ?? '']));
  }
}

const iso = key => `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}`;

// The days in the snapshot on which each service runs.
export function activeDays(folder, { start, end }) {
  const days = [], found = new Map();
  for (const date = new Date(iso(start)), last = new Date(iso(end)); date <= last; date.setUTCDate(date.getUTCDate() + 1)) {
    days.push([date.toISOString().slice(0, 10).replaceAll('-', ''), WEEKDAYS[date.getUTCDay()]]);
  }
  for (const row of rows(folder, 'calendar', ['service_id', 'start_date', 'end_date', ...WEEKDAYS])) {
    found.set(row.service_id, new Set(days.filter(([day, name]) => day >= row.start_date && day <= row.end_date && row[name] === '1').map(([day]) => day)));
  }
  for (const { service_id: id, date, exception_type: type } of rows(folder, 'calendar_dates', ['service_id', 'date', 'exception_type'])) {
    if (date < start || date > end) continue;
    if (type === '1') { if (!found.has(id)) found.set(id, new Set()); found.get(id).add(date); }
    if (type === '2') found.get(id)?.delete(date);
  }
  return found;
}

const seconds = text => { const [h, m, s] = text.split(':').map(Number); return h * 3600 + m * 60 + (s || 0); };

// source: {id, producer}. rules: a country's classify and, if its stops have no parent stations, stationOf(source, stop) -> {id, name, at};
// `at` is a point to use instead of a wrong one in the timetable, and null leaves a stop out that is not for passengers.
// `shapes` is a set of timetables whose patterns keep the id of their shape. Returns {patterns, excluded: Map(reason -> trips)}.
export function readFeed(folder, source, snapshot, rules = france) {
  const stationOf = rules.stationOf ?? ((_, stop) => ({ id: stop.stop_id, name: stop.stop_name }));
  const days = activeDays(folder, snapshot), excluded = new Map(), trips = new Map(), routes = new Map(), stops = new Map();
  const leave = reason => excluded.set(reason, (excluded.get(reason) ?? 0) + 1);
  const agencies = new Map([...rows(folder, 'agency', ['agency_id', 'agency_name'])].map(row => [row.agency_id, row.agency_name]));
  for (const row of rows(folder, 'routes', ['route_id', 'route_type', 'route_short_name', 'route_long_name', 'agency_id'])) {
    if (!['3', '4', '11'].includes(row.route_type) && !/^[27]\d\d$/.test(row.route_type)) routes.set(row.route_id, { ...row, agency: agencies.get(row.agency_id) ?? '' });
  }
  for (const row of rows(folder, 'trips', ['route_id', 'trip_id', 'service_id', 'trip_headsign', 'shape_id'], id => routes.has(id))) {
    const active = days.get(row.service_id)?.size ?? 0;
    if (active) trips.set(row.trip_id, { route: routes.get(row.route_id), headsign: row.trip_headsign, shape: row.shape_id, days: active, calls: [] });
  }
  for (const row of rows(folder, 'stops', ['stop_id', 'stop_name', 'stop_lon', 'stop_lat', 'parent_station'])) stops.set(row.stop_id, row);
  for (const row of rows(folder, 'stop_times', ['trip_id', 'stop_id', 'stop_sequence', 'arrival_time', 'departure_time', 'pickup_type', 'drop_off_type'], id => trips.has(id))) {
    if (row.pickup_type !== '1' || row.drop_off_type !== '1') trips.get(row.trip_id).calls.push(row);
  }
  const groups = new Map();
  for (const trip of trips.values()) {
    trip.calls.sort((a, b) => a.stop_sequence - b.stop_sequence);
    const calls = [];
    for (const row of trip.calls) {
      const stop = stops.get(row.stop_id), parent = stationOf(source, stops.get(stop.parent_station) ?? stop);
      if (!parent) continue;
      const id = source.id + ':' + parent.id;
      if (calls.at(-1)?.id === id) continue;
      calls.push({ id, name: parent.name, point: parent.at ?? [Number(stop.stop_lon), Number(stop.stop_lat)], platform: row.stop_id,
        seconds: row.arrival_time ? seconds(row.arrival_time) : null, departs: row.departure_time ? seconds(row.departure_time) : null });
    }
    if (calls.length < 2) { leave('Only one stop'); continue; }
    const found = rules.classify(source, trip.route, trip.headsign, calls);
    if (found.excluded) { leave(found.excluded); continue; }
    const forward = JSON.stringify(calls.map(({ id }) => id)), backward = JSON.stringify(calls.map(({ id }) => id).reverse());
    const id = JSON.stringify([found.category, found.key]) + (forward < backward ? forward : backward);
    if (!groups.has(id)) groups.set(id, { id, ...found, feed: source.id, trips: 0, best: 0, stops: calls });
    const group = groups.get(id);
    group.trips += trip.days;
    if (trip.days > group.best) { group.best = trip.days; group.stops = calls; if (rules.shapes?.has(source.id)) group.shape = trip.shape; }
  }
  const patterns = [...groups.values()].sort((a, b) => compare(a.id, b.id)).map(({ best, ...pattern }) => pattern);
  return { patterns, excluded };
}

// Reads several timetables at once. jobs: [[folder, source, snapshot]]; rules: address of the module with the country's rules.
// Returns the results in that order.
export async function readFeeds(jobs, rules = new URL('./classify.mjs', import.meta.url).href) {
  const results = new Array(jobs.length), queue = jobs.map((_, i) => i).sort((a, b) => fs.statSync(path.join(jobs[b][0], 'stop_times.txt')).size - fs.statSync(path.join(jobs[a][0], 'stop_times.txt')).size);
  await Promise.all(Array.from({ length: Math.min(6, jobs.length) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { feeds: true, rules } });
    let current;
    const next = () => { current = queue.shift(); if (current === undefined) { worker.terminate(); resolve(); } else worker.postMessage(jobs[current]); };
    worker.on('message', found => { results[current] = found; next(); });
    worker.on('error', reject);
    next();
  })));
  return results;
}

if (!isMainThread && workerData?.feeds) {
  const rules = await import(workerData.rules);
  parentPort.on('message', job => parentPort.postMessage(readFeed(...job, rules)));
}
