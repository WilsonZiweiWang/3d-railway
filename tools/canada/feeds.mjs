// The timetable feeds, and how their stop names are shortened. Each feed is read for one ordinary week inside its own validity.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { parseCSV, railPatterns } from './gtfs.mjs';

const title = s => s.toLowerCase().replace(/(^|[\s/-])\p{L}/gu, c => c.toUpperCase());
const without = pattern => name => name.replace(pattern, '');
// Subway platforms go by their station, some of which were renamed since the feed was made.
const renamed = { Bloor: 'Bloor-Yonge', Yonge: 'Bloor-Yonge', Dundas: 'TMU', 'Eglinton West': 'Cedarvale' };
const ttc = name => {
  const platform = name.match(/^(.*?)(?: Station)? - .*Platform\b/);
  return platform ? renamed[platform[1]] ?? platform[1] : name.replace(/ (?:East|West|North|South) Side(?: - .*)?$/, '').replace(/ (?:Outer|Inner) Platform$/, ' Station').replace(/- Dundas Station$/, '- TMU Station');
};
const calgary = name => name.replace(/^[SNEW]B /, '').replace(/ ?\(TD Free Fare Zone\)$/, '').replace(/ (?:CTrain )?(?:Station|Staion|Stn)$/, '').replace('Downtown-West Kerby', 'Downtown West-Kerby');
const edmonton = { 'Metro Line JTTl Track': 'Health Sciences/Jubilee', 'Health Sciences Jubilee': 'Health Sciences/Jubilee', Government: 'Government Centre', 'Kingsway RAH': 'Kingsway/Royal Alex', 'South Campus Ft Edmonton': 'South Campus/Fort Edmonton Park' };

// types: GTFS route types that are rail in that feed. Waterloo Region publishes ION as type 2.
export const feeds = {
  via: { zip: 'via.zip', start: '20261228', end: '20270131', types: ['2'], clean: without(/ \(EXO\)$/) },
  calgary: { agency: 'calgary_transit', start: '20250113', end: '20250119', types: ['0'], clean: calgary },
  edmonton: { agency: 'edmonton_transit_service', start: '20250113', end: '20250119', types: ['0'],
    clean: name => { const short = name.replace(/\s+/g, ' ').replace(/( Station)? ?$/, ''); return edmonton[short] ?? short; },
    skip: ['DL MacDonald Platform'] },       // beside the depot, not a public station
  exo: { agency: 'exo', start: '20250113', end: '20250119', types: ['2'], clean: name => name === 'Gare Centrale' ? name : name.replace(/^Gare /, '') },
  go: { agency: 'go_transit', start: '20250113', end: '20250119', types: ['2'], clean: without(/ GO$/) },
  up: { agency: 'union_pearson_express', start: '20250113', end: '20250119', types: ['2'], clean: name => name.replace(/^UP Express /, '').replace(/ GO(?:\/UP)?$/, '') },
  ion: { agency: 'grand_river_transport', start: '20250121', end: '20250127', types: ['2'], clean: without(/ Station$/) },
  otrain: { agency: 'oc_transpo', start: '20250120', end: '20250126', types: ['0'], clean: name => name === 'UOTTAWA' ? 'uOttawa' : title(name.replace(/ STATION$/, '')) },
  ttc: { agency: 'toronto_transit_commission', start: '20250113', end: '20250119', types: ['0', '1'], clean: ttc },
  translink: { agency: 'translink_vancouver', start: '20250113', end: '20250119', types: ['1', '2'],
    clean: name => name.replace(/ (?:@ .*|Eastbound|Westbound|Unload Only)$/, '').replace(/ Station$/, '') },
  stm: { agency: 'societe_transport_montreal', start: '20250113', end: '20250119', types: ['1'], clean: name => name.replace(/^Station /, '').replace(/ -Zone B$/, '') },
};

// Prints one file of a zip. Windows has bsdtar in System32 and macOS as tar; GNU tar on Linux cannot read zip.
function unzip(zip, name) {
  if (process.platform === 'linux') return spawn('unzip', ['-p', zip, name], { stdio: ['ignore', 'pipe', 'ignore'] });
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';
  return spawn(tar, ['-xOf', zip, name], { stdio: ['ignore', 'pipe', 'ignore'] });
}

// Reads one table. With `column`, keeps only the rows whose value there is in `ids`: stop_times can exceed 300 MB.
async function table(zip, name, column, ids) {
  const lines = readline.createInterface({ input: unzip(zip, name + '.txt').stdout, crlfDelay: Infinity }), kept = [];
  let index;
  for await (const line of lines) {
    if (index === undefined) {
      index = column ? line.replace(/^\ufeff/, '').split(',').indexOf(column) : -1;
      kept.push(line);
    } else if (index < 0 || ids.has(line.split(',', index + 1)[index])) kept.push(line);
  }
  return kept.length ? parseCSV(kept.join('\n') + '\n') : [];
}

// The distinct rail patterns of one feed, with cleaned stop names.
export async function readFeed(folder, id) {
  const { zip, agency, clean, skip = [], ...options } = feeds[id];
  const file = path.join(folder, zip ?? `canadian_public_transit_network_database/gtfs/${agency}/gtfs.zip`);
  if (!fs.existsSync(file)) throw new Error(`${file} is missing; run tools/canada/fetch.mjs`);
  const [routes, trips, stops, calendar, calendar_dates] = await Promise.all(['routes', 'trips', 'stops', 'calendar', 'calendar_dates'].map(name => table(file, name)));
  const rail = new Set(routes.filter(r => options.types.includes(r.route_type)).map(r => r.route_id)), own = trips.filter(t => rail.has(t.route_id));
  const [stop_times, shapes] = await Promise.all([
    table(file, 'stop_times', 'trip_id', new Set(own.map(t => t.trip_id))), table(file, 'shapes', 'shape_id', new Set(own.map(t => t.shape_id)))]);
  return railPatterns({ routes, trips: own, stops, calendar, calendar_dates, stop_times, shapes }, options)
    .map(p => ({ ...p, feed: id, stops: p.stops.filter(s => !skip.includes(s.name)).map(s => ({ ...s, name: clean(s.name) })) }));
}
