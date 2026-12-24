// Repeats all downloads for the US map: `node tools/us/fetch.mjs [folder] [--no-osm] [--server URL]` (see optionsFrom). Everything goes to the folder, by default downloads/us/ (git-ignored).
// Give --server for the whole download: the default server, overpass-api.de, prohibits mass downloads (see "Which Overpass server" in tools/us/README.md).
// What is already there is not downloaded again. A run that stops can be started again and carries on.
// All files kept in the folder together stay within 300 MB; an answer that would pass that is not kept, and the run stops.
// Sources (terms in tools/us/README.md):
//   BTS National Transit Map routes and stops, rail route types only, and the names of their agencies; credit: USDOT/BTS (CC BY 3.0 US)
//   NTAD Amtrak Routes and Amtrak Stations; credit: Amtrak, FRA and BTS
//   FRA North American Rail Network lines, passenger lines in use only; credit: FRA and BTS
//   Census Bureau cartographic boundary file of the states, 1:500,000, 2024
//   OpenStreetMap tracks and route relations through the Overpass server, ODbL, credit: OpenStreetMap contributors
//   Wikidata labels of the ids in the tables (labelIds of tables/names.mjs), CC0
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ask, fetchTiles, keepWithin, tileFiles, SERVER } from '../routes/overpass.mjs';
import { TRACKS, boxesFor } from '../japan/fetch.mjs';
import { readOfficial, writeOfficialList, slimRelations, FILES, STATES, MODES, PASSENGER, NOT_IN_USE } from './official.mjs';
import { labelIds } from './tables/names.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DOWNLOADS = path.join(here, '..', '..', 'downloads', 'us');
export const LIMIT_MB = 300;
export const downloadsFolder = args => args[0] ? path.resolve(args[0]) : DOWNLOADS;
const AGENT = 'rail-map-trial/0.1';

const NTAD = 'https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services';
export const LAYERS = {
  ntmRoutes: `${NTAD}/NTAD_National_Transit_Map_Routes/FeatureServer/0`,
  ntmStops: `${NTAD}/NTAD_National_Transit_Map_Stops/FeatureServer/0`,
  ntmAgencies: `${NTAD}/NTAD_National_Transit_Map_Agencies/FeatureServer/0`,
  amtrakRoutes: `${NTAD}/NTAD_Amtrak_Routes/FeatureServer/0`,
  amtrakStations: `${NTAD}/NTAD_Amtrak_Stations/FeatureServer/0`,
  network: `${NTAD}/NTAD_North_American_Rail_Network_Lines/FeatureServer/0`,
};
export const CENSUS = `https://www2.census.gov/geo/tiger/GENZ2024/shp/${STATES}.zip`;
export const LABELS_URL = 'https://www.wikidata.org/w/api.php';

// Route relations in one box, with their tags and members (`out body`), and the nodes they have as members, for the stops' names and
// positions. The plan wrote `out tags members`; the one answer the server gave to that was status 400, and `out body` is Overpass QL's
// usual way of asking for tags with members.
export const RELATIONS = `[out:json][timeout:240];relation["type"="route"]["route"~"^(train|subway|light_rail|tram|monorail|funicular)$"]({{box}});out body;node(r);out body;`;
// Route relations whose track the query for tracks misses, because it no longer has a railway tag of track in use.
// The Jacksonville Skyway: both ways of the Southbank and the Northbank Line.
export const MEMBERS_OF = [8764536, 8764537];
// The side of the boxes asked from the Overpass server, in degrees. Tracks come in smaller boxes, so that less freight track away from
// the passenger lines is kept; a sample of 2-degree boxes had 12% fewer ways in the 1-degree boxes that hold passenger lines.
export const BOX = { relations: 2, tracks: 1 };

const quote = value => `'${String(value).replaceAll("'", "''")}'`;
const RAIL = Object.keys(MODES);
// A stop's stop_type lists the route types that serve it, such as "1;3".
const servedBy = type => `(stop_type = '${type}' OR stop_type LIKE '${type};%' OR stop_type LIKE '%;${type}' OR stop_type LIKE '%;${type};%')`;
export const WHERE = {
  ntmRoutes: `route_type IN (${RAIL.map(quote).join(',')})`,
  ntmStops: `(${RAIL.map(servedBy).join(' OR ')})`,
  amtrakRoutes: '1=1',
  amtrakStations: "StnType = 'TRAIN'",
  network: `PASSNGR IN (${PASSENGER.map(quote).join(',')}) AND (NET IS NULL OR NET NOT IN (${NOT_IN_USE.map(quote).join(',')}))`,
};
const FIELDS = {
  ntmRoutes: 'OBJECTID,ntd_id,feed_id,route_id,shape_id,route_short_name,route_long_name,route_type',
  ntmStops: 'OBJECTID,ntd_id,feed_id,stop_id,stop_name,location_type,parent_station,stop_type',
  ntmAgencies: 'OBJECTID,NTD_ID,NTAD_NTD_ID,Agency_Name,Common_Name,City,State',
  amtrakRoutes: 'OBJECTID,name',
  amtrakStations: 'OBJECTID,StnType,Code,Name,StationName,City,State',
  network: 'OBJECTID,FRAARCID,RROWNER1,PASSNGR,NET,STATEAB',
};

// One clock for the ArcGIS server and one for Wikidata, as in overpass.mjs: a request starts at least a second after the last one ended.
const clockOf = () => ({ lastEnd: null, now: () => Date.now(), sleep: seconds => new Promise(done => setTimeout(done, seconds * 1000)) });
const arcgisClock = clockOf(), wikidataClock = clockOf();
async function spaced(clock, seconds, ask) {
  if (clock.lastEnd !== null) {
    const wait = (clock.lastEnd + seconds * 1000 - clock.now()) / 1000;
    if (wait > 0) await clock.sleep(wait);
  }
  try { return await ask(); } finally { clock.lastEnd = clock.now(); }
}

// Asks an ArcGIS server once, with up to 3 tries a few seconds apart. Returns the parsed answer.
async function askArcgis(url, params, { get, clock }) {
  let last;
  for (let t = 0; t < 3; t++) {
    try {
      return await spaced(clock, t ? 5 * t : 1, async () => {
        const res = await get(url, { method: 'POST', headers: { 'User-Agent': AGENT, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params).toString() });
        if (res.status !== 200) throw new Error(`${url}: status ${res.status}`);
        const data = JSON.parse(await res.text());
        if (data.error) throw new Error(`${url}: ${JSON.stringify(data.error).slice(0, 200)}`);
        return data;
      });
    } catch (err) { last = err; }
  }
  throw last;
}

// All features of a layer that `params` ask for, as GeoJSON, page after page. Coordinates are rounded to 6 decimals (about 0.1 m).
export async function queryLayer(layer, params, { get = fetch, clock = arcgisClock, page = 1000 } = {}) {
  const features = [];
  for (;;) {
    const data = await askArcgis(`${layer}/query`, {
      returnGeometry: 'true', geometryPrecision: '6', outSR: '4326', orderByFields: 'OBJECTID', ...params,
      resultOffset: String(features.length), resultRecordCount: String(page), f: 'geojson',
    }, { get, clock });
    features.push(...data.features);
    if (!(data.properties?.exceededTransferLimit || data.exceededTransferLimit) || !data.features.length) return features;
  }
}

// The National Transit Map has a row for each shape of a route, and many are the same line again (each trip pattern, each direction).
// Keeps the first row of each length (to 1e-6 degree, about 0.1 m) per route. Returns their OBJECTIDs.
export function distinctShapes(rows) {
  const seen = new Set(), ids = [];
  for (const r of rows) {
    const key = `${r.feed_id}\t${r.route_id}\t${r.Shape__Length.toFixed(6)}`;
    if (!seen.has(key)) { seen.add(key); ids.push(r.OBJECTID); }
  }
  return ids;
}

const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

// The National Transit Map's rail routes, one row per distinct shape.
async function transitRoutes(say) {
  const rows = (await queryLayer(LAYERS.ntmRoutes, { where: WHERE.ntmRoutes, outFields: 'OBJECTID,feed_id,route_id,Shape__Length', returnGeometry: 'false' }, { page: 2000 })).map(f => f.properties);
  const ids = distinctShapes(rows);
  say(`  ${rows.length} rail shapes, ${ids.length} distinct`);
  const features = [];
  for (const batch of chunks(ids, 50)) features.push(...await queryLayer(LAYERS.ntmRoutes, { objectIds: batch.join(','), outFields: FIELDS.ntmRoutes }));
  return features;
}

// The stops that rail routes serve, and their parent stations, which the routes don't serve themselves.
async function transitStops(say) {
  const features = await queryLayer(LAYERS.ntmStops, { where: WHERE.ntmStops, outFields: FIELDS.ntmStops }, { page: 2000 });
  const have = new Set(features.map(f => `${f.properties.feed_id}\t${f.properties.stop_id}`)), missing = new Map();
  for (const { properties: p } of features) {
    if (!p.parent_station || have.has(`${p.feed_id}\t${p.parent_station}`)) continue;
    if (!missing.has(p.feed_id)) missing.set(p.feed_id, new Set());
    missing.get(p.feed_id).add(p.parent_station);
  }
  say(`  ${features.length} rail stops; asking for ${[...missing.values()].reduce((n, s) => n + s.size, 0)} parent stations`);
  for (const [feed, ids] of missing) for (const batch of chunks([...ids], 100))
    features.push(...await queryLayer(LAYERS.ntmStops, { where: `feed_id = ${quote(feed)} AND stop_id IN (${batch.map(quote).join(',')})`, outFields: FIELDS.ntmStops }));
  return features;
}

// The agencies of the rail routes and stops kept, for their names: the rows whose NTAD_NTD_ID is an ntd_id there.
async function transitAgencies(say, folder) {
  const ids = new Set([FILES.ntmRoutes, FILES.ntmStops].flatMap(f => JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8')).features.map(x => x.properties.ntd_id)));
  say(`  ${ids.size} agency ids`);
  const features = [];
  for (const batch of chunks([...ids].sort(), 100))
    features.push(...await queryLayer(LAYERS.ntmAgencies, { where: `NTAD_NTD_ID IN (${batch.map(quote).join(',')})`, outFields: FIELDS.ntmAgencies, returnGeometry: 'false' }));
  return features;
}

// Every file kept in the folder and below it.
const keptFiles = folder => !fs.existsSync(folder) ? [] : fs.readdirSync(folder, { withFileTypes: true }).flatMap(e => {
  const full = path.join(folder, e.name);
  return e.isDirectory() ? keptFiles(full) : e.name.endsWith('.tmp') ? [] : [full];
});
const sizeMB = files => files.reduce((sum, f) => sum + fs.statSync(f).size, 0) / 1e6;

// The seconds a Retry-After header asks to wait, given as a number or as a date; 0 without one.
const retryAfter = (value, now) => !value ? 0 : /^\d+$/.test(value) ? Number(value) : Math.max(0, (Date.parse(value) - now) / 1000 || 0);

// Asks Wikidata once, with up to 5 tries: 429, 5xx, a network error and an answer that is not JSON are tried again after 5, 10, 20 and
// 40 seconds, or later if the server asks for that. Any other status fails at once. Returns the parsed answer.
async function askWikidata(url, { get, clock, log }) {
  let last;
  for (let t = 0; t < 5; t++) {
    const wait = t ? Math.max(5 * 2 ** (t - 1), last.after ?? 0) : 1;
    if (t) log(`${last.message}; trying again in ${Math.ceil(wait)} s`);
    try {
      return await spaced(clock, wait, async () => {
        const res = await get(url, { headers: { 'User-Agent': AGENT } });
        if (res.status !== 200) throw Object.assign(new Error(`Wikidata: status ${res.status}`),
          { fatal: res.status !== 429 && res.status < 500, after: retryAfter(res.headers.get('Retry-After'), clock.now()) });
        return JSON.parse(await res.text());
      });
    } catch (err) {
      if (err.fatal) throw err;
      last = err;
    }
  }
  throw new Error(`${last.message}. The labels received so far are kept; run the same command again later and it carries on from there.`, { cause: last });
}

// Labels in English, Chinese and Japanese for Wikidata ids, kept in `file` as {id: {language: label}}. Asks only for ids not yet
// in the file, 50 at a time, at most once a second; the file is saved after each answer. An id Wikidata does not know gets {}.
export async function fetchLabels(ids, file, { get = fetch, clock = wikidataClock, limitMB = LIMIT_MB, log = () => {} } = {}) {
  const labels = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const todo = [...new Set(ids)].filter(id => !Object.hasOwn(labels, id));
  for (const batch of chunks(todo, 50)) {
    const url = `${LABELS_URL}?${new URLSearchParams({ action: 'wbgetentities', props: 'labels', languages: 'en|zh-hans|zh|ja', ids: batch.join('|'), format: 'json' })}`;
    const data = await askWikidata(url, { get, clock, log });
    if (data.error) throw new Error(`Wikidata: ${data.error.info ?? JSON.stringify(data.error)}`);
    const entities = Object.values(data.entities ?? {});
    for (const id of batch) {
      const entity = data.entities?.[id] ?? entities.find(e => e.redirects?.from === id);
      labels[id] = Object.fromEntries(Object.entries(entity?.labels ?? {}).map(([language, { value }]) => [language, value]));
    }
    keepWithin(file, JSON.stringify(labels), { limitMB, counted: keptFiles(path.dirname(file)).filter(f => path.resolve(f) !== path.resolve(file)), missing: ['Wikidata labels'] });
    log(`${Object.keys(labels).length} labels kept`);
  }
  return labels;
}

// The ways of the route relations `ids`, whatever their tags, in one request, as one more tile among the tracks in `folder`, so that readWays
// reads them too. Nothing is asked if that file is there. `counted` are the paths of all other files that count towards limitMB.
export async function fetchMembers(ids, { folder, get = fetch, clock, server = SERVER, limitMB = LIMIT_MB, counted = [], log = () => {} }) {
  const list = ids.toSorted((a, b) => a - b), file = path.join(folder, `tile-relations_${list.join('_')}.json`);
  if (fs.existsSync(file)) return;
  const text = await ask(`[out:json][timeout:60];relation(id:${list.join(',')});way(r);out tags geom;`, { get, server, ...(clock ? { clock } : {}) });
  if (!JSON.parse(text).elements.length) throw new Error(`the relations ${list.join(', ')} have no ways`);
  fs.mkdirSync(folder, { recursive: true });
  keepWithin(file, text, { limitMB, counted, missing: [path.basename(file)] });
  log(`${path.basename(file)} saved`);
}

// bsdtar, which unpacks zip files. On Windows the one in System32 is used, as Git's own tar cannot read zip.
// Linux's tar is GNU tar, which cannot read zip either, so unzip is used there.
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';

// Spots of lines that the federal data lacks and that no box of its lines takes in: the Las Vegas Monorail.
const LACKING = [[-115.16, 36.12]];
// What the boxes asked from the Overpass server must take in: the shapes of the services, the network, and those spots.
export const linesToBox = ({ services, network }) => [...services.flatMap(s => s.shape.map(points => ({ points }))), ...network, { points: LACKING }];

async function main({ folder, osm, server }) {
  fs.mkdirSync(folder, { recursive: true });
  const say = text => console.log(text);
  const keep = (file, data, what) => keepWithin(file, data, { limitMB: LIMIT_MB, counted: keptFiles(folder), missing: [what] });
  const used = () => `${sizeMB(keptFiles(folder)).toFixed(1)} MB in all`;

  const layers = { ntmRoutes: transitRoutes, ntmStops: transitStops, ntmAgencies: transitAgencies };
  for (const key of ['amtrakRoutes', 'amtrakStations', 'network', 'ntmRoutes', 'ntmStops', 'ntmAgencies']) {
    const file = path.join(folder, FILES[key]);
    if (fs.existsSync(file)) continue;
    say(`asking for ${FILES[key]}`);
    const features = layers[key] ? await layers[key](say, folder) : await queryLayer(LAYERS[key], { where: WHERE[key], outFields: FIELDS[key] });
    keep(file, JSON.stringify({ type: 'FeatureCollection', features }), FILES[key]);
    say(`${FILES[key]}: ${features.length} features, ${sizeMB([file]).toFixed(1)} MB; ${used()}`);
  }

  const shapes = ['.shp', '.dbf'].map(ext => STATES + ext);
  if (!shapes.every(f => fs.existsSync(path.join(folder, f)))) {
    const zip = path.join(folder, STATES + '.zip');
    if (!fs.existsSync(zip)) {
      say('downloading the state outlines');
      const res = await fetch(CENSUS, { headers: { 'User-Agent': AGENT } });
      if (res.status !== 200) throw new Error(`${CENSUS}: status ${res.status}`);
      keep(zip, Buffer.from(await res.arrayBuffer()), 'the state outlines');
    }
    const members = [...shapes, STATES + '.prj'];
    if (process.platform === 'linux') execFileSync('unzip', ['-o', '-q', zip, ...members], { cwd: folder });
    else execFileSync(tar, ['-xf', zip, ...members], { cwd: folder });
    say(`state outlines unpacked; ${used()}`);
  }

  const official = readOfficial(folder);
  writeOfficialList(official.services, path.join(here, 'official.tsv'));
  say(`official list: ${official.services.length} services, ${official.stops.length} stops, ${official.amtrakStations.length} Amtrak stations, ${official.network.length} network ways`);

  // Before OpenStreetMap, which takes hours. Only ids that are not in the file yet are asked for.
  await fetchLabels(labelIds(), path.join(folder, FILES.labels), { log: say });

  if (!osm) return;
  const lines = linesToBox(official);
  // Tracks first: they matter more, and they are most of the 300 MB. Of the relations only what readRelations uses is kept.
  for (const [name, query, size, slim] of [[FILES.tracks, TRACKS, BOX.tracks, undefined], [FILES.relations, RELATIONS, BOX.relations, slimRelations]]) {
    const boxes = boxesFor(lines, size);
    // fetchTiles reads the other files it counts as JSON, so the rest (the state outlines) are taken off the limit instead.
    const tiles = path.join(folder, name), others = keptFiles(folder).filter(f => !tileFiles(tiles).includes(f));
    const json = others.filter(f => /\.(geo)?json$/.test(f)), binary = others.filter(f => !json.includes(f));
    say(`fetching ${name} in ${boxes.length} boxes`);
    const { files, MB } = await fetchTiles({ query, boxes, folder: tiles, limitMB: LIMIT_MB - sizeMB(binary), others: json, log: say, keep: slim, server });
    say(`${name}: ${files.length} files, ${MB.toFixed(1)} MB; ${used()}`);
  }
  await fetchMembers(MEMBERS_OF, { folder: path.join(folder, FILES.tracks), counted: keptFiles(folder), log: say, server });
}

// The command line: [folder] [--no-osm] [--server URL]. --no-osm stops before OpenStreetMap; --server names another Overpass interpreter.
export function optionsFrom(args) {
  const options = { folder: DOWNLOADS, osm: true, server: SERVER }, rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--no-osm') options.osm = false;
    else if (args[i] === '--server') {
      if (!/^https?:\/\//.test(args[i + 1] ?? '')) throw new Error('--server needs the URL of an Overpass interpreter');
      options.server = args[++i];
    } else if (args[i].startsWith('--')) throw new Error(`unknown option ${args[i]}; use [folder] [--no-osm] [--server URL]`);
    else rest.push(args[i]);
  }
  if (rest.length) options.folder = downloadsFolder(rest);
  return options;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  Promise.resolve().then(() => main(optionsFrom(process.argv.slice(2)))).catch(err => { console.error(err.message); process.exitCode = 1; });
}
