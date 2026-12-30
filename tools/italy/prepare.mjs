// Routes every service over OpenStreetMap track and keeps only the track that is used.
// node tools/italy/prepare.mjs [folder]   reads FOLDER/rail.json and FOLDER/../italy-feeds/z, writes FOLDER/selected.json
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { metres, nearest } from '../routes/geo.mjs';
import { indexBoundary, inPolygons } from '../passenger/routes.mjs';
import { feeds, readFeed } from './feeds.mjs';
import { route, trackGraph } from './graph.mjs';
import { aliases, border, closed, feedLines, lines, urban } from './services.mjs';
import { same, stationIndex, words } from './stations.mjs';

const BESIDE = 130;      // a station this close to the track is on the line
const FAR = { n8607336257: 450 };   // Bergamo: trains from the east end at a platform track 380 m east of the station
const NEW_TRACK = 400;   // metres of new track that make a feed pattern worth drawing

const text = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(text(path));

/** Splits "A; ...; B; (C); D; !E; >x" into stops. See services.mjs for the notation. */
export function parseStops(source) {
  return source.split(';').map(part => part.trim()).filter(Boolean).map(part => part === '...' ? { all: true }
    : part[0] === '!' ? { skip: part.slice(1).trim() }
    : part[0] === '(' ? { via: part.slice(1, -1).trim() }
    : part[0] === '@' ? { border: part.slice(1).trim() } : { name: part });
}

// Of stations with one name, take those that make the whole way shortest.
export function chooseStations(options) {
  let paths = options[0].map(station => ({ cost: 0, list: [station] }));
  for (const choice of options.slice(1)) {
    paths = choice.map(station => {
      const [cost, before] = paths.map(path => [path.cost + metres(path.list.at(-1).point, station.point), path])
        .reduce((a, b) => b[0] < a[0] ? b : a);
      return { cost, list: [...before.list, station] };
    });
  }
  return paths.reduce((a, b) => b.cost < a.cost ? b : a).list;
}

// Stations beside the track from one stop to the next, in order.
function between(points, to, pool, taken) {
  const found = [], xs = points.map(p => p[0]), ys = points.map(p => p[1]), least = list => list.reduce((a, b) => Math.min(a, b)), most = list => list.reduce((a, b) => Math.max(a, b));
  const [w, e, s, n] = [least(xs), most(xs), least(ys), most(ys)];
  for (const station of pool) {
    const [x, y] = station.point;
    if (taken.has(station.id) || x < w - .002 || x > e + .002 || y < s - .002 || y > n + .002) continue;
    const spot = nearest(station.point, points);
    if (spot.metres <= BESIDE && spot.along > 250 && spot.along < to - 250) found.push({ station, along: spot.along });
  }
  found.sort((a, b) => a.along - b.along);
  return found.filter(({ station }, i) => !found.slice(0, i).some(other => same(other.station.name, station.name))).map(({ station }) => station);
}

const lengthOf = points => points.reduce((sum, p, i) => i ? sum + metres(points[i - 1], p) : 0, 0);

// "PIAZZA DUOMO M1 M3" becomes "Piazza Duomo M1 M3".
const small = new Set(['di', 'del', 'della', 'dei', 'degli', 'delle', 'dell', 'dal', 'da', 'de', 'e', 'al', 'alla', 'in', 'd', 'a']);
export const tidy = name => name === name.toUpperCase() || name === name.toLowerCase()
  ? name.toLowerCase().replace(/[\p{L}\d]+/gu, (word, at) => /^(m\d|fs|[ivx]+)$/.test(word) ? word.toUpperCase() : at && small.has(word) ? word : word[0].toUpperCase() + word.slice(1))
  : name;

// Reading a feed takes seconds, so its patterns are kept until the feed or its rules change.
function patternsIn(folder, root, feed) {
  const path = join(folder, 'patterns-' + feed + '.json'), { size, mtimeMs } = statSync(join(root, feed, 'stop_times.txt'));
  const key = JSON.stringify([feeds[feed], String(feeds[feed].skip), size, mtimeMs]);
  if (existsSync(path)) { const kept = json(path); if (kept.key === key) return kept.patterns; }
  const patterns = readFeed(root, feed);
  writeFileSync(path, JSON.stringify({ key, patterns }));
  return patterns;
}

export function prepare(folder, feedRoot) {
  const rail = json(join(folder, 'rail.json'));
  const index = stationIndex(rail.stations, aliases);
  // Lines of a light railway or metro find their stations among those of their operator, other lines among the rest.
  const own = new Map(), indexOf = line => {
    if (!line.own) return index;
    if (!own.has(line.own)) own.set(line.own, stationIndex(rail.stations, aliases, new RegExp(line.own)));
    return own.get(line.own);
  };
  const graph = trackGraph(rail.ways), byId = new Map(rail.stations.map(station => [station.id, station]));
  const inside = indexBoundary(rail.clip), domestic = point => inPolygons(point, inside);
  // The end outside Italy of the track that crosses the border nearest to a place.
  const beyond = {};
  for (const [name, at] of Object.entries(border)) {
    const near = graph.edges.map(({ a, b }) => [graph.nodes[a].point, graph.nodes[b].point])
      .filter(([a, b]) => [0, 1].every(k => Math.min(a[k], b[k]) < at[k] + .005 && Math.max(a[k], b[k]) > at[k] - .005))
     .filter(([a, b]) => domestic(a) !== domestic(b))
      .map(ends => ({ point: ends.find(p => !domestic(p)), away: nearest(at, ends).metres })).sort((a, b) => a.away - b.away)[0];
    if (!near || near.away > 300) throw Error('No track over the border at ' + name);
    beyond[name] = { id: 'border-' + name, name, point: near.point, border: true };
  }
  const gaps = new Set(), problems = [], services = [], places = {}, spare = [];
  const gone = new Set(closed.flatMap(name => { const list = index.find(name); if (!list.length) problems.push('closed station not found: ' + name); return list.map(({ id }) => id); }));

  // One map station for all rows of OSM that show the same place.
  const known = [];
  const shown = (name, point, group, reach) => {
    let place = known.find(one => one.group === group && metres(one.point, point) < reach && same(one.name, name));
    if (!place) { place = { id: group + known.length, name, point, group }; known.push(place); }
    places[place.id] ??= { name: name.replace(/ \(superficie\)$/, ''), point };
    return place.id;
  };

  // A terminus with one stop to arrive at and one to leave from counts once.
  const add = (line, id, all, found) => {
    const stops = all.filter((stop, i) => stop.stationId !== all[i - 1]?.stationId);
    services.push({ ...line, id, stops, points: found.points, edges: found.edges, reversals: found.reversals });
  };

  function drawn(line, source, id) {
    const index = indexOf(line), open = index.pool.filter(({ id }) => !gone.has(id));
    const parts = parseStops(source), options = [], wanted = [];
    for (const part of parts) {
      if (part.all || part.skip) continue;
      const name = part.name ?? part.via;
      const list = part.border ? beyond[part.border] && [beyond[part.border]]
        : name.includes('#') ? [byId.get(name.split('#')[1])].filter(Boolean).map(({ id, point }) => ({ id, point, name: name.split('#')[0] }))
        : index.find(name).filter(({ id }) => part.via || !gone.has(id));
      if (!list?.length) { problems.push(id + ': no station ' + name); return; }
      part.at = options.length;
      options.push(list); wanted.push(part);
    }
    const chosen = chooseStations(options);
    let stops = chosen.map((station, i) => ({ ...station, id: station.id, via: !!wanted[i].via, reach: station.border ? 5 : FAR[station.id] }));
    let found = route(graph, stops, line.profile, { mark: !parts.some(part => part.all) });
    if (!found.points) { problems.push(id + ': ' + found.problems.join()); return; }
    if (parts.some(part => part.all)) {
      const skip = new Set(parts.filter(part => part.skip).map(part => words(part.skip).join(''))), taken = new Set(stops.map(stop => stop.id));
      const list = [];
      for (const [i, part] of parts.entries()) {
        if (part.at !== undefined) { list.push(stops[part.at]); continue; }
        if (!part.all) continue;
        const next = parts.slice(i).find(other => other.at !== undefined).at, leg = found.legs[next - 1];
        for (const station of between(leg, lengthOf(leg), open, taken)) {
          const key = words(station.name).join('');
          if (skip.has(key)) { skip.delete(key); continue; }
          if (list.some(stop => same(stop.name, station.name))) continue;
          taken.add(station.id); list.push(station);
        }
      }
      for (const key of skip) problems.push(id + ': nothing to skip at ' + key);
      stops = list;
      found = route(graph, stops, line.profile);
      if (!found.points) { problems.push(id + ': ' + found.problems.join()); return; }
    }
    add(line, id, stops.flatMap((stop, i) => stop.via ? [] : [{ id: stop.id, stationId: stop.border ? stop.id : shown(stop.name, stop.point, 'r', 900), point: found.stops[i].point }]), found);
  }

  for (const line of lines) line.routes.forEach((source, i) => drawn(line, source, line.id + (i ? '-' + (i + 1) : '')));

  // Trams and metros from OSM stop nodes that were checked against the operator.
  for (const line of urban) line.routes.forEach((ids, i) => {
    const id = line.id + (i ? '-' + (i + 1) : ''), stops = ids.map(key => Array.isArray(key) ? { id: id + '-' + key[0], point: key.slice(1), tags: { name: key[0] } } : byId.get('n' + key));
    const lost = stops.findIndex(stop => !stop);
    if (lost >= 0) { problems.push(id + ': no stop ' + ids[lost]); return; }
    const found = route(graph, stops, line.profile);
    if (!found.points) { problems.push(id + ': ' + found.problems.join()); return; }
    add(line, id, stops.map((stop, k) => ({ id: stop.id, stationId: shown(tidy((line.names?.[ids[k]] ?? stop.tags.name).replace(/^BG /, '').replace("Dona' ", 'Donà ').replace('ErizzoM9', 'Erizzo M9').replace('Teducci /', 'Teduccio /')), stop.point, line.layer === 'cr' ? 'r' : line.layer, line.layer === 'cr' ? 900 : 260), point: found.stops[k].point })), found);
  });

  // The parts of a pattern inside Italy, each up to the border where the train crosses it.
  const gates = Object.values(beyond);
  const gate = (a, b) => gates.map(at => ({ at, way: metres(a.point, at.point) + metres(at.point, b.point) })).reduce((a, b) => b.way < a.way ? b : a).at;
  function athome(stops) {
    const parts = [];
    let run = [];
    for (const [i, stop] of stops.entries()) {
      const before = stops[i - 1];
      if (stop.abroad) { if (run.length) { parts.push([...run, gate(before, stop)]); run = []; } continue; }
      if (before?.abroad) run.push(gate(before, stop));
      run.push(stop);
    }
    return [...parts, run].filter(part => part.length > 1);
  }

  // Draws a feed pattern if it brings a stop or some track that its line does not have yet.
  function feedRun(feed, rules, pattern, line, stops, seen) {
    if (!seen.has(line.id)) seen.set(line.id, { stops: new Set(), ways: new Set(), count: 0 });
    const known = seen.get(line.id);
    const key = stop => rules.mainline ? stop.id : words(stop.name).join('');
    const fresh = stops.filter(stop => !known.stops.has(key(stop)));
    const found = route(graph, stops.map(stop => ({ ...stop, reach: stop.border ? 5 : FAR[stop.id] })), line.profile, { mark: false });
    // Where the rails between two stops are closed, only a long way round is left. Buses fill the gap, so the line ends there.
    const gap = found.legs?.findIndex((leg, i) => lengthOf(leg) > 8000 + 3 * metres(stops[i].point, stops[i + 1].point)) ?? -1;
    if (gap >= 0) {
      gaps.add(line.id + ': ' + stops[gap].name + ' – ' + stops[gap + 1].name);
      for (const part of [stops.slice(0, gap + 1), stops.slice(gap + 1)]) if (part.length > 1) feedRun(feed, rules, pattern, line, part, seen);
      return;
    }
    if (!found.points) { problems.push(feed + ' ' + pattern.route + ' (' + pattern.trips + ' trips): ' + found.problems.join()); return; }
    const extra = found.edges.filter(edge => !known.ways.has(edge)).reduce((sum, edge) => sum + graph.edges[edge].length, 0);
    if (!fresh.length && extra < NEW_TRACK) return;
    for (const edge of found.edges) { known.ways.add(edge); graph.edges[edge].used = true; }
    for (const stop of stops) known.stops.add(key(stop));
    const id = line.id + (known.count++ ? '-' + known.count : '');
    add(line, id, stops.map((stop, i) => ({ id: stop.id, stationId: stop.border ? stop.id : shown(stop.name, stop.point, rules.mainline || line.layer === 'cr' ? 'r' : line.layer, line.layer === 'cr' ? 900 : 260), point: found.stops[i].point })), found);
  }

  const audit = {};
  for (const [feed, rules] of Object.entries(feedLines)) {
    const patterns = patternsIn(folder, feedRoot, feed).sort((a, b) => b.trips - a.trips || a.stops.length - b.stops.length || (a.route < b.route ? -1 : 1));
    const seen = new Map();
    for (const pattern of patterns) {
      const line = rules.line(pattern);
      if (!line) { spare.push([feed, pattern.route, pattern.stops[0].name, pattern.stops.at(-1).name]); continue; }
      const stops = [];
      for (const { id, name, point } of pattern.stops) {
        if (rules.skip?.test(name)) continue;
        let stop;
        const plain = rules.mainline ? name : tidy(name), fixed = rules.name?.(plain) ?? plain;
        if (!domestic(point) || rules.abroad?.test(name)) stop = { id: 'abroad', point, abroad: true };
        else if (rules.mainline) {
          const list = index.find(fixed).map(station => ({ station, away: metres(point, station.point) })).filter(({ away }) => away < 7000).sort((a, b) => a.away - b.away);
          stop = list[0]?.station ?? index.near(point, 250)[0]?.station;
        } else stop = { id: feed + '-' + id, name: fixed, point };
        if (!stop) { problems.push(feed + ' ' + pattern.route + ': no station ' + name + ' ' + point); continue; }
        if (stops.at(-1)?.id !== stop.id || stop.abroad) stops.push(stop);
      }
      for (const part of athome(stops)) feedRun(feed, rules, pattern, line, part, seen);
    }
    audit[feed] = patterns.length;
  }

  // Cut each way where the set of services on it changes.
  const users = new Map();
  services.forEach((service, i) => { for (const edge of new Set(service.edges)) { if (!users.has(edge)) users.set(edge, []); users.get(edge).push(i); } });
  const ways = [], review = {}, ways_ = new Map();
  for (const [edge, list] of users) { const { way, index: at } = graph.edges[edge]; if (!ways_.has(way)) ways_.set(way, []); ways_.get(way).push([at, list]); }
  for (const [way, used] of [...ways_].sort((a, b) => a[0].id - b[0].id)) {
    used.sort((a, b) => a[0] - b[0]);
    let run = null, k = 0;
    const flush = () => { if (run) ways.push({ id: way.id + '-' + k++, nodeIds: way.nodeIds.slice(run.from, run.to + 1), points: way.points.slice(run.from, run.to + 1), serviceIds: run.list.map(i => services[i].id), tags: { railway: way.tags.railway } }); };
    for (const [at, list] of used) {
      if (run && run.to === at - 1 && run.list.join() === list.join()) { run.to = at; continue; }
      flush(); run = { from: at - 1, to: at, list };
    }
    flush();
    if (['yard', 'spur'].includes(way.tags.service)) for (const [at, list] of used) for (const i of list) {
      review[services[i].id] = (review[services[i].id] ?? 0) + metres(way.points[at - 1], way.points[at]);
    }
  }
  for (const service of services) { service.km = Math.round(lengthOf(service.points) / 100) / 10; delete service.points; delete service.edges; }
  return { services, ways, places, land: rail.land, clip: rail.clip, regions: rail.regions, enclaves: rail.enclaves, neighbours: rail.neighbours,
    report: { problems, gaps: [...gaps], spare, audit, yard: Object.fromEntries(Object.entries(review).filter(([, m]) => m > 300).map(([id, m]) => [id, Math.round(m)])) } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const folder = process.argv[2] ?? fileURLToPath(new URL('../../downloads/italy', import.meta.url));
  const result = prepare(folder, join(folder, '../italy-feeds/z'));
  writeFileSync(join(folder, 'selected.json'), JSON.stringify(result) + '\n');
  const { problems, spare } = result.report;
  console.log(result.services.length, 'services', new Set(result.services.map(s => s.lineId)).size, 'lines', result.ways.length, 'pieces of track', Object.keys(result.places).length, 'stations', problems.length, 'problems', spare.length, 'spare patterns');
  for (const gap of result.report.gaps) console.log('  gap ' + gap);
  for (const problem of problems) console.log('  ' + problem);
}
