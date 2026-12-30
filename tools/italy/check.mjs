// Compares the drawn map with every train in the official timetables and feeds, region by region.
// node tools/italy/check.mjs [folder]   reads selected.json, timetables.json (audit.py) and the patterns of the feeds
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { metres } from '../routes/geo.mjs';
import { indexBoundary, inPolygons } from '../passenger/routes.mjs';
import { chooseStations } from './prepare.mjs';
import { withoutTrains } from './coverage.mjs';
import { aliases } from './services.mjs';
import { stationIndex } from './stations.mjs';
import { regions as names } from './text.mjs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));

// Kilometres along the drawn services between two of their stations. Stops beside each other on a service are joined.
export function network(services, places) {
  const next = new Map(), join = (a, b, km) => { if (!next.has(a)) next.set(a, new Map()); if (!(next.get(a).get(b) <= km)) next.get(a).set(b, km); };
  for (const { stops } of services) for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i], km = metres(a.point, b.point) / 1000;
    if (places[a.stationId] && places[b.stationId]) { join(a.stationId, b.stationId, km); join(b.stationId, a.stationId, km); }
  }
  return next;
}

// The stations from one to the other along the drawn lines, null if that is a long detour.
export function path(next, places, from, to) {
  if (from === to) return [from];
  const most = 2 * metres(places[from].point, places[to].point) / 1000 + 6, best = new Map([[from, 0]]), back = new Map(), open = [[0, from]];
  while (open.length) {
    let at = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[at][0]) at = i;
    const [km, key] = open.splice(at, 1)[0];
    if (key === to) { const list = [to]; while (list[0] !== from) list.unshift(back.get(list[0])); return list; }
    if (km > best.get(key)) continue;
    for (const [other, step] of next.get(key) ?? []) if (km + step <= most && !(best.get(other) <= km + step)) { best.set(other, km + step); back.set(other, key); open.push([km + step, other]); }
  }
  return null;
}

function main(folder) {
  const data = json(join(folder, 'selected.json')), rail = json(join(folder, 'rail.json')), { places } = data;
  const trains = data.services.filter(({ layer }) => ['hsr', 'icr', 'cr'].includes(layer));
  const index = stationIndex(rail.stations.filter(({ tags }) => tags.operator !== 'Trentino Trasporti'), aliases), next = network(trains, places);
  const drawn = new Map();
  for (const { stops } of trains) for (const stop of stops) if (places[stop.stationId]) drawn.set(stop.id, stop.stationId);
  const shown = [...new Set(drawn.values())];
  const placeOf = station => drawn.get(station.id) ?? shown.map(key => [metres(places[key].point, station.point), key]).reduce((a, b) => b[0] < a[0] ? b : a)[1];
  const spots = new Map(), at = station => {
    if (!spots.has(station.id)) { const key = placeOf(station); spots.set(station.id, metres(places[key].point, station.point) < 900 ? key : null); }
    return spots.get(station.id);
  };
  const boxes = names.map(([key, code]) => [key, indexBoundary(data.regions[code])]);
  // The simple outlines cut off some stations at the sea. A drawn station is never abroad, so a point beside it decides.
  const around = [0, 1, 2, 3].flatMap(ring => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.cos(i * Math.PI / 4) * ring * 0.012, Math.sin(i * Math.PI / 4) * ring * 0.009]));
  const regionOf = new Map(), region = station => {
    if (!regionOf.has(station.id)) {
      const points = drawn.has(station.id) ? around.map(([x, y]) => [station.point[0] + x, station.point[1] + y]) : [station.point];
      regionOf.set(station.id, points.map(point => boxes.find(([, box]) => inPolygons(point, box))?.[0]).find(Boolean) ?? null);
    }
    return regionOf.get(station.id);
  };
  // No train runs where buses replace them, and none runs on over the Strait of Messina without the ferry.
  const replaced = new Set(withoutTrains.flatMap(name => { const list = index.find(name); if (!list.length) throw Error('unknown station ' + name); return list.map(({ id }) => id); }));

  // One list of stations for each different pattern: [source, label, stations].
  const patterns = new Map(), unread = new Map();
  const add = (source, label, options) => {
    if (options.length < 2) return;
    const all = chooseStations(options).filter((one, i, all) => one.id !== all[i - 1]?.id);
    let part = [];
    const parts = [part];
    for (const station of all) {
      if (replaced.has(station.id)) { parts.push(part = []); continue; }
      if (part.length && (region(part.at(-1)) === 'sicilia') !== (region(station) === 'sicilia')) parts.push(part = []);
      part.push(station);
    }
    for (const list of parts) if (list.length > 1) keep(source, label, list);
  };
  const keep = (source, label, list) => {
    const key = [list.map(({ id }) => id).join(), list.toReversed().map(({ id }) => id).join()].sort()[0];
    if (!patterns.has(key)) patterns.set(key, { source, label, list, trains: 0 });
    patterns.get(key).trains++;
  };
  for (const [edition, list] of Object.entries(json(join(folder, 'timetables.json')))) for (const { number, page, bus, calls } of list) {
    if (bus) continue;
    let run = [], last = -1;
    const flush = () => { add(edition, number + ' p' + page, run); run = []; };
    for (const [name, minute] of calls) {
      const found = index.guess(name).filter(station => region(station));
      if (!found.length) { unread.set(name, (unread.get(name) ?? 0) + 1); continue; }
      if (minute < last && minute + 1200 > last) flush();   // connections printed above or below the train itself
      run.push(found); last = minute;
    }
    flush();
  }
  const stationsAt = new Map(), beside = ({ name, point }) => {
    const key = name + point;
    if (!stationsAt.has(key)) {
      const near = index.near(point, 900).map(({ station }) => station), named = near.filter(one => index.find(name).includes(one));
      stationsAt.set(key, (named.length ? named : near).slice(0, 1));
    }
    return stationsAt.get(key);
  };
  for (const feed of ['trenord', 'tos-trenitalia', 'tos-tft', 'liguria', 'sard-trenitalia']) {
    if (!existsSync(join(folder, 'patterns-' + feed + '.json'))) continue;
    for (const { route, stops } of json(join(folder, 'patterns-' + feed + '.json')).patterns) {
      add(feed, route, stops.map(stop => beside(stop)).filter(list => list.length));
    }
  }
  const count = Object.fromEntries(names.map(([key]) => [key, { patterns: 0, shown: 0 }])), missing = new Map(), known = new Map(), used = new Map(), link = (a, b) => [a, b].sort().join(' '), served = new Map();
  for (const { source, label, list, trains: many } of patterns.values()) {
    const bad = [];
    for (const [i, station] of list.entries()) {
      served.set(station.id, (served.get(station.id) ?? 0) + 1);
      const b = at(station);
      if (!b) { bad.push(station.name); continue; }
      const a = i && at(list[i - 1]);
      if (!a) continue;
      const key = a + ' ' + b;
      if (!known.has(key)) known.set(key, path(next, places, a, b));
      const way = known.get(key);
      if (!way) bad.push(list[i - 1].name + ' > ' + station.name);
      else for (let j = 1; j < way.length; j++) used.set(link(way[j - 1], way[j]), (used.get(link(way[j - 1], way[j])) ?? 0) + many);
    }
    for (const key of new Set(list.map(region))) { if (!key) continue; count[key].patterns++; if (!bad.length) count[key].shown++; }
    for (const text of bad) { if (!missing.has(text)) missing.set(text, []); missing.get(text).push(source + ' ' + label); }
  }
  // Drawn sections with next to no trains: buses can have replaced them.
  const empty = {};
  for (const { name, operator, stops } of trains) if (/Trenitalia|Trenord|TUA|SAD/.test(operator)) for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1].stationId, b = stops[i].stationId, times = used.get(link(a, b)) ?? 0;
    if (places[a] && places[b] && times < 3 && path(next, places, a, b)?.length === 2) empty[places[a].name + ' – ' + places[b].name] = times + ' ' + name;
  }
  // Stops that no train in the timetables calls at.
  const idle = new Map(), heard = new Set([...served.keys()].flatMap(id => { const station = index.pool.find(one => one.id === id); return at(station) ?? []; }));
  for (const { name, operator, stops } of trains) if (/Trenitalia|Trenord|TUA|SAD/.test(operator)) for (const { stationId } of stops) if (places[stationId] && !heard.has(stationId)) idle.set(places[stationId].name, name);
  return { patterns: patterns.size, count, missing: Object.fromEntries([...missing].sort((a, b) => b[1].length - a[1].length)), empty, idle: Object.fromEntries(idle), unread: Object.fromEntries([...unread].sort((a, b) => b[1] - a[1])) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const folder = process.argv[2] ?? fileURLToPath(new URL('../../downloads/italy', import.meta.url)), result = main(folder);
  writeFileSync(join(folder, 'coverage.json'), JSON.stringify(result, null, 1) + '\n');
  console.log(result.patterns, 'patterns');
  for (const [key, { patterns, shown }] of Object.entries(result.count)) console.log(key.padEnd(24), String(shown).padStart(5), '/', String(patterns).padStart(5), (100 * shown / patterns).toFixed(1) + '%');
}
