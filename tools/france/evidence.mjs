// Compares the stops that this map takes from OpenStreetMap with timetables that may be read but not republished.
// It prints differences only. Nothing it reads is written to a file or used by the build. Run with: node tools/france/evidence.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { folder, sources } from './fetch.mjs';
import { activeDays, rows } from './gtfs.mjs';
import { plain } from './inventory.mjs';
import { osmLines, osmPatterns } from './osm-lines.mjs';

// The regular stop orders of each line in one timetable: Map(line -> [{stops, trips}]), most trips first.
export function evidenceOf(id, wanted) {
  const at = path.join(folder, 'gtfs', id), days = activeDays(at, sources.snapshot), routes = new Map(), trips = new Map(), names = new Map(), found = new Map();
  for (const row of rows(at, 'routes', ['route_id', 'route_short_name', 'route_type'])) if (wanted.includes(row.route_short_name) && row.route_type !== '3') routes.set(row.route_id, row.route_short_name);
  for (const row of rows(at, 'trips', ['route_id', 'trip_id', 'service_id'], key => routes.has(key))) if (days.get(row.service_id)?.size) trips.set(row.trip_id, { line: routes.get(row.route_id), days: days.get(row.service_id).size, calls: [] });
  for (const row of rows(at, 'stops', ['stop_id', 'stop_name'])) names.set(row.stop_id, row.stop_name);
  for (const row of rows(at, 'stop_times', ['trip_id', 'stop_id', 'stop_sequence'], key => trips.has(key))) trips.get(row.trip_id).calls.push([Number(row.stop_sequence), names.get(row.stop_id)]);
  for (const { line, days: n, calls } of trips.values()) {
    const stops = calls.sort((a, b) => a[0] - b[0]).map(([, name]) => name), key = stops.join('|');
    if (!found.has(line)) found.set(line, new Map());
    const list = found.get(line);
    if (list.has(key)) list.get(key).trips += n; else list.set(key, { stops, trips: n });
  }
  return new Map([...found].map(([line, list]) => [line, [...list.values()].sort((a, b) => b.trips - a.trips)]));
}

// Names that differ by more than an added part, such as a square or a district.
const SAME = new Map([['parcpr', 'parkingpr'], ['lacourneuve6routes', 'lacourneuvesixroutes']]);

// Differences between one line's drawn patterns and the evidence, as text. Stops served by the evidence but not drawn come first.
export function differences(drawn, evidence) {
  const key = name => SAME.get(plain(name)) ?? plain(name), named = list => new Map(list.flatMap(({ stops }) => stops).map(name => [key(name), name]));
  const ours = named(drawn), theirs = named(evidence), other = new Map();
  // Of the names left over on both sides, those where one holds the whole of the other are one stop.
  for (const mine of [...ours.keys()].filter(name => !theirs.has(name))) {
    const match = [...theirs.keys()].find(name => !ours.has(name) && ![...other.values()].includes(name) && (name.includes(mine) || mine.includes(name)));
    if (match) other.set(mine, match);
  }
  const as = name => other.get(key(name)) ?? key(name), mapped = new Set([...ours.values()].map(as));
  const missing = [...theirs].filter(([name]) => !mapped.has(name)).map(([, name]) => name), extra = [...ours.values()].filter(name => !theirs.has(as(name)));
  const next = new Set(evidence.flatMap(({ stops }) => stops.slice(1).flatMap((name, i) => [key(stops[i]) + '|' + key(name), key(name) + '|' + key(stops[i])])));
  const order = missing.length || extra.length ? [] : drawn.flatMap(({ stops }) => stops.slice(1).map((name, i) => [stops[i], name])).filter(([a, b]) => !next.has(as(a) + '|' + as(b)));
  return { missing, extra, order: order.map(pair => pair.join(' – ')) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const read = file => JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
  const paris = osmLines.filter(({ evidence }) => evidence === '80921'), patterns = osmPatterns(read('routes.json'), read('stops.json'), paris);
  const found = evidenceOf('80921', paris.map(({ evidenceName, label }) => evidenceName ?? label));
  let bad = 0;
  for (const { label, evidenceName } of paris) {
    const own = patterns.filter(pattern => pattern.label === label).map(({ stops }) => ({ stops: stops.map(({ name }) => name) })), theirs = found.get(evidenceName ?? label) ?? [];
    const { missing, extra, order } = differences(own, theirs);
    if (!theirs.length || missing.length || extra.length || order.length) { bad++; console.log(label, theirs.length ? { missing, extra, order } : 'has no evidence'); }
  }
  // Lyon's open geodata service lists the stops of each line, without their order. The file is fetched by hand; see README.md.
  const file = path.join(folder, 'evidence/tclarret.json');
  if (fs.existsSync(file)) {
    const { features } = JSON.parse(fs.readFileSync(file, 'utf8')), lyon = osmLines.filter(({ evidence }) => evidence === 'lyon');
    for (const line of lyon) {
      const code = line.label === 'Rhônexpress' ? 'RX' : line.label, theirs = features.filter(({ properties: { desserte } }) => (desserte ?? '').split(',').some(text => text.split(':')[0] === code)).map(({ properties: { nom } }) => nom);
      const { missing, extra } = differences(osmPatterns(read('routes.json'), read('stops.json'), [line]).map(({ stops }) => ({ stops: stops.map(({ name }) => name) })), [{ stops: theirs }]);
      if (missing.length || extra.length) console.log('Lyon', line.label, { missing, extra });
    }
  }
  console.log(`${paris.length - bad} of ${paris.length} Paris lines agree with the operator's stops and stop order`);
}
