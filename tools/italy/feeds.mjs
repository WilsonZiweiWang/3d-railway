// Train and tram patterns from timetable feeds. Only those in feedLines (services.mjs) are used on the map. The others are read to check it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCSV } from '../canada/gtfs.mjs';

// Most quoted fields hold no comma, so the full parser is needed only when the count is wrong.
function split(line, size) {
  if (!line.includes('"')) return line.split(',');
  const plain = line.replaceAll('"', '').split(',');
  if (plain.length === size) return plain;
  const names = Array.from({ length: plain.length }, (_, i) => 'f' + i);
  return Object.values(parseCSV(names.join() + '\n' + line)[0]).slice(0, size);
}

// Rows of one table that pass the test. Tables can be hundreds of MB, so a line is split only when it is read.
export function* rows(text, wanted = () => true) {
  const start = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  let header = null, from = start;
  while (from < text.length) {
    let to = text.indexOf('\n', from);
    if (to < 0) to = text.length;
    const line = text.slice(from, text[to - 1] === '\r' ? to - 1 : to);
    from = to + 1;
    if (!line) continue;
    const fields = split(line, header?.length);
    if (!header) { header = fields.map(name => name.trim()); continue; }
    const row = {};
    for (let i = 0; i < header.length; i++) row[header[i]] = fields[i] ?? '';
    if (wanted(row)) yield row;
  }
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Days on which each calendar runs from start to end, both YYYYMMDD.
export function calendarDays(calendar, dates, start, end) {
  const found = new Map(), add = (id, day) => { if (!found.has(id)) found.set(id, new Set()); found.get(id).add(day); };
  const day = key => new Date(`${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}T00:00:00Z`);
  for (const row of calendar) {
    for (const at = day(start); at <= day(end); at.setUTCDate(at.getUTCDate() + 1)) {
      const key = at.toISOString().slice(0, 10).replaceAll('-', '');
      if (row.start_date <= key && key <= row.end_date && row[DAYS[at.getUTCDay()]] === '1') add(row.service_id, key);
    }
  }
  for (const { service_id: id, date, exception_type: type } of dates) {
    if (date < start || date > end) continue;
    if (type === '1') add(id, date); else found.get(id)?.delete(date);
  }
  return found;
}

/**
 * Patterns of one feed. rules: {types, start, end, skip?: route => boolean}.
 * Returns [{route, label, agency, stops: [{id, name, point}], days, trips}], one for both directions.
 */
export function patternsOf(table, { types, start, end, skip = () => false }) {
  const routes = new Map([...table('routes')].filter(row => types.includes(row.route_type) && !skip(row)).map(row => [row.route_id, row]));
  const days = calendarDays([...table('calendar')], [...table('calendar_dates')], start, end);
  const trips = new Map([...table('trips', row => routes.has(row.route_id) && days.get(row.service_id)?.size)].map(row => [row.trip_id, { ...row, calls: [] }]));
  for (const row of table('stop_times', row => trips.has(row.trip_id) && row.stop_id && !(row.pickup_type === '1' && row.drop_off_type === '1'))) {
    trips.get(row.trip_id).calls.push([+row.stop_sequence, row.stop_id]);
  }
  const stops = new Map([...table('stops')].map(row => [row.stop_id, { id: row.stop_id, name: row.stop_name.trim(), point: [+row.stop_lon, +row.stop_lat] }]));
  const found = new Map();
  for (const { route_id: id, service_id: service, calls } of trips.values()) {
    if (calls.length < 2) continue;
    const list = calls.sort((a, b) => a[0] - b[0]).map(([, stop]) => stops.get(stop));
    const names = list.map(({ name }) => name), key = [names.join('\n'), names.toReversed().join('\n')].sort()[0] + '\n' + id;
    if (!found.has(key)) found.set(key, { route: routes.get(id).route_short_name || routes.get(id).route_long_name, label: routes.get(id).route_long_name, agency: routes.get(id).agency_id, stops: list, on: new Set(), trips: 0 });
    const pattern = found.get(key);
    pattern.trips += days.get(service).size;
    for (const day of days.get(service)) pattern.on.add(day);
  }
  return [...found.values()].map(({ on, ...pattern }) => ({ ...pattern, days: on.size }));
}

export const folderTable = folder => (name, wanted) => {
  let text;
  try { text = readFileSync(join(folder, name + '.txt'), 'utf8'); } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  return rows(text, wanted);
};

const winter = { start: '20270111', end: '20270207' };
const historic = row => row.route_short_name === 'TS';
// Milan's file ends in early January, so the weeks before the holidays stand for normal service.
// Liguria's ends on 12 December. Its lines are checked against the winter edition in coverage.mjs.
export const feeds = {
  trenord: { types: ['2'], ...winter },
  'tos-trenitalia': { types: ['2'], ...winter },
  'tos-tft': { types: ['2', '3'], ...winter },
  'tos-gest': { types: ['0'], ...winter },
  liguria: { types: ['2'], start: '20261116', end: '20261212', skip: historic },
  'sard-trenitalia': { types: ['2'], ...winter },
  'sard-arst': { types: ['0', '2'], ...winter },
  genova: { types: ['1', '2', '7'], ...winter, skip: row => row.route_type === '7' && row.route_short_name !== 'FGR' },
  milano: { types: ['0', '1'], start: '20261201', end: '20261220' },
};
export const readFeed = (root, name) => patternsOf(folderTable(join(root, name)), feeds[name]);
