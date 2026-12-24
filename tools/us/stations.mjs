// Gives every station of the US map one place, and every line its list of stops. Points are [lon, lat] in degrees; lengths are in metres.
import { metres, nearest } from '../routes/geo.mjs';
import { looseEnds } from '../routes/pieces.mjs';
import { lineIndex } from '../routes/trace.mjs';
import { stationsOn } from './assign.mjs';
import { isCity, relationsFor } from './routes.mjs';
import * as TABLES from './tables/stations.mjs';

const OWN = 50;                         // a stop farther than this from its place has a position of its own
const BESIDE = 50;                      // without a relation, a service stops at the stations of its agency this close to it
const SAME = 300;                       // stations with one name, and an Amtrak and a commuter station, are one place up to this distance
const ON = 150;                         // a stop of a relation this close to a line is on it, and an official station this close to the stop is that stop
const AMTRAK = 1000;                    // the same for Amtrak stations, whose positions are those of the buildings, as in assign.mjs
const FAR_END = 1000;                   // a track end this far from the last stop shows that a stop list is not whole
const LARGE = 4;                        // a station with this many lines has rank 2
const LEVELS = ['hsr', 'cr', 'icr'];    // the types whose track gives a place its position, in this order; then the others

const nameOf = entry => `${entry.en} (${entry.type})`;
const spot = p => `${p[0].toFixed(5)}, ${p[1].toFixed(5)}`;
const round = p => p.map(x => Math.round(x * 1e5) / 1e5);
const byKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;

// Names

const TRAVEL = '(?:north|south|east|west|in|out)bound';
// What a feed adds to a name for one platform of a station: its number, or the direction of its trains.
const PLATFORM = [
  /\s*-\s*(?:MB)?[FN]S$/, /\/(?:Downtown|Downtn|Outbd)$/, /\s+\(ref\.\)$/, /\s+\[RR\]$/, /\s+MARC$/, /\s*(?:Station\s+|Stat\.\s*)Rail$/i, /\s+[NSEW]b$/,
  /[\s\-–(]+(?:platform|track)s?\s*#?\d+(?:\s*(?:and|&|,)\s*\d+)*\)?$/i, new RegExp(`(?:\\s*[-–/(]\\s*|\\s+)${TRAVEL}\\)?$`, 'i'), /\s*\((?:NB|SB|EB|WB|IB|OB|In|Out)\)$/, /\s+(?:nb|sb|eb|wb|NB|SB|EB|WB)$/,
];
const SMALL = ['and', 'at', 'of', 'the'];

// One word of a name written all in capitals. The first word of the name is never a small one.
function cased(word, first, capitals) {
  const low = word.toLowerCase();
  if (capitals.includes(word)) return word;
  if (/^\d+(ST|ND|RD|TH)$/.test(word) || !first && SMALL.includes(low)) return low;
  if (/\d/.test(word)) return word;
  return low.replace(/^(mc|[od]')?(\p{L})/u, (_, before = '', letter) => (before && before[0].toUpperCase() + before.slice(1)) + letter.toUpperCase());
}

// The operator's name for a station, without platform numbers and directions, and with small letters if it has none.
export function cleanName(name, capitals = TABLES.capitals) {
  let clean = name.replace(/\s+/g, ' ').trim();
  for (let before; before !== clean;) { before = clean; for (const pattern of PLATFORM) clean = clean.replace(pattern, '') || clean; }
  clean = clean.replace(/\b\d+(?:St|Nd|Rd|Th)\b/g, word => word.toLowerCase());
  if (/\p{Ll}/u.test(clean) || !/\p{Lu}{2}/u.test(clean)) return clean;
  return clean.replace(/[\p{L}\p{N}]+(?:'\p{L}+)*/gu, (word, at) => cased(word, at === 0, capitals));
}

const SHORT = { street: 'st', avenue: 'av', ave: 'av', boulevard: 'blvd', road: 'rd', square: 'sq', parkway: 'pkwy', saint: 'st', center: 'ctr', centre: 'ctr' };
// Two spellings of one name have the same key: capitals, punctuation, usual short forms, "th" after a number and a last "Station" don't count.
export function sameNameKey(name) {
  const words = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [name];
  if (words.length > 1 && words.at(-1) === 'station') words.pop();
  return words.map(w => SHORT[w] ?? w.replace(/^(\d+)(st|nd|rd|th)$/, '$1')).join(' ');
}

const BUILDING = /^(union|penn|central|north|south) (station|depot|terminal|passenger terminal)$/i;
// Many cities have a Union Station, so the name of the city goes in front. A name without the city says nothing on a map of the whole
// country ("Transit Center"): the city is the name, or stands in front where it has several stations.
const amtrakName = ({ name, city }, several) => {
  if (!name || /^amtrak station$/i.test(name)) return city;
  if (name.includes(city)) return cleanName(name);
  return several || BUILDING.test(name) ? `${city} ${cleanName(name)}` : city;
};

// Stations before anything is merged

// A station: key; code of an Amtrak station; agency; name; names, the keys of all its names; ids, all that the tables may call it;
// at; spots, where its trains stop; and on, the lines that stop there: Map(number of the line -> [the spots on its track, {at, off}]).
const station = more => ({ code: null, agency: null, modes: [], on: new Map(), ...more });

// The official stations: Amtrak's, and those of the National Transit Map, where all that hangs on one parent is one station.
function officialStations({ stops, amtrakStations }) {
  const byId = new Map(stops.map(s => [s.id, s])), groups = new Map();
  for (const s of stops) {
    let root = s.id;
    for (let up = s.parent, seen = new Set(); up && !seen.has(up); up = byId.get(up)?.parent) { seen.add(up); root = up; }
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(s);
  }
  const list = [];
  for (const [root, members] of groups) {
    const trains = members.filter(s => !s.entrance), own = byId.get(root);
    if (!trains.length) continue;
    const count = new Map();
    for (const s of trains) count.set(cleanName(s.name), (count.get(cleanName(s.name)) ?? 0) + 1);
    const name = own?.name ? cleanName(own.name) : [...count].reduce((a, b) => b[1] > a[1] ? b : a)[0];
    const at = own?.at ?? middle(trains.map(s => s.at));
    list.push(station({ key: 's' + root, agency: trains[0].agency, name, names: [sameNameKey(name)], ids: ['s' + root, ...members.map(s => 's' + s.id)], at, spots: trains.map(s => s.at), modes: [...new Set(trains.flatMap(s => s.modes ?? []))] }));
  }
  const cities = Map.groupBy(amtrakStations, s => `${s.city}, ${s.state}`);
  for (const s of amtrakStations) {
    const name = amtrakName(s, cities.get(`${s.city}, ${s.state}`).length > 1);
    list.push(station({ key: 's' + s.code, code: s.code, agency: 'Amtrak', name, names: [...new Set([name, cleanName(s.name || name)].map(sameNameKey))], ids: ['s' + s.code], at: s.at, spots: [s.at] }));
  }
  return list.sort(byKey);
}

// Finds the items with a spot within `reach` metres, the nearest first: [{item, away}].
function finder(items) {
  const cells = new Map(), size = 0.02, cell = p => p.map(x => Math.floor(x / size));
  for (const item of items) for (const at of item.spots) {
    const id = cell(at).join();
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id).push({ item, at });
  }
  return (p, reach) => {
    const [x, y] = cell(p), found = new Map();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const { item, at } of cells.get([x + i, y + j].join()) ?? []) {
      const away = metres(p, at);
      if (away <= reach && away < (found.get(item) ?? Infinity)) found.set(item, away);
    }
    return [...found].map(([item, away]) => ({ item, away })).sort((a, b) => a.away - b.away || byKey(a.item, b.item));
  };
}

// Relations

// The words of a text, with a space around each.
const words = text => ` ${(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')} `;
const refKey = text => words(text).replace(/ (line|train) $/, ' ').trim();
const COMMON = ['agency', 'area', 'authority', 'city', 'commission', 'commuter', 'company', 'corporation', 'county', 'department', 'district', 'metro', 'metropolitan', 'municipal', 'public', 'rail',
  'railroad', 'railway', 'regional', 'service', 'services', 'state', 'system', 'transit', 'transportation', 'valley'];
// Whether a relation names the agency: by its initials, or by a word that few agencies have.
function ofAgency({ operator, network }, agency) {
  const said = words(`${operator} ${network}`), parts = agency.match(/[\p{L}\p{N}]+/gu) ?? [], initials = parts.filter(w => /^\p{Lu}/u.test(w)).map(w => w[0]).join('').toLowerCase();
  return initials.length > 2 && said.includes(` ${initials} `) || parts.map(w => w.toLowerCase()).some(w => w.length > 3 && !COMMON.includes(w) && said.includes(` ${w} `));
}

// The route relations of one official service of a line: those with its ref, else those with the line's ref, else those with the line's
// name, else those with the timetable's name for the service; and only if at least half of their stops are on it. If some of these name
// its agency, the others go. What only has the line's ref or name must also reach the service's ends: it may be another service of the line.
// onService: whether a point is on the service. ends: the ends of its runs.
function relationsOf(entry, service, relations, onService, ends) {
  const ref = texts => { const refs = texts.map(t => refKey(t ?? '')).filter(Boolean); return r => refs.includes(refKey(r.ref)); };
  const name = texts => { const wanted = texts.map(t => words(t ?? '')).filter(w => w.trim().length > 3); return r => wanted.some(w => words(r.name).includes(w)); };
  const reaches = found => ends.every(p => found.some(r => r.stops.some(s => metres(s.at, p) <= FAR_END)));
  for (const [fits, shared] of [[ref([service.short, service.route])], [ref([entry.en]), true], [name([entry.en]), true], [name([service.long, service.route])]]) {
    const found = relations.filter(r => {
      if (!fits(r)) return false;
      const on = r.stops.filter(s => onService(s.at)).length;
      return on > 1 && on * 2 >= r.stops.length;
    });
    const own = found.filter(r => ofAgency(r, service.agency));
    const best = own.length ? own : found;
    if (best.length && (!shared || reaches(best))) return best;
  }
  return [];
}

// Lines

// The entries with the pieces of their routes as lists of points, from what routesFor gives. Stretches that don't meet are not joined.
export function linesWithPieces(entries, { stretches, pieces }) {
  const meet = (a, b) => metres(a, b) < 1;
  return entries.map((entry, i) => {
    const list = [];
    for (const ids of pieces.get(i) ?? []) {
      let piece = null;
      ids.forEach((id, n) => {
        let points = stretches[id].points;
        const next = stretches[ids[n + 1]]?.points, ends = p => [p[0], p.at(-1)];
        if (piece && meet(piece.at(-1), points.at(-1)) && !meet(piece.at(-1), points[0])) points = points.toReversed();
        else if (!piece || !meet(piece.at(-1), points[0])) {
          // The start of a piece: it runs towards the next stretch.
          if (next && ends(next).some(p => meet(p, points[0])) && !ends(next).some(p => meet(p, points.at(-1)))) points = points.toReversed();
          list.push(piece = [points[0]]);
        }
        piece.push(...points.slice(1));
      });
    }
    return { ...entry, pieces: list };
  });
}

// Merging

// Makes one station of `a` and `b`, under the key of `a`.
function join(a, b) {
  a.names = [...new Set([...a.names, ...b.names])]; a.ids.push(...b.ids); a.spots.push(...b.spots); (a.parts ??= [a.at]).push(...(b.parts ?? [b.at]));
  for (const [i, records] of b.on) a.on.set(i, [...(a.on.get(i) ?? []), ...records]);
}
// Which key a merged station keeps: Amtrak's, else the first of the National Transit Map, else the first of OpenStreetMap.
const first = (a, b) => (s => s.code ? 0 : s.agency ? 1 : 2)(a) - (s => s.code ? 0 : s.agency ? 1 : 2)(b) || byKey(a, b);

const middle = parts => [0, 1].map(k => parts.reduce((sum, p) => sum + p[k], 0) / parts.length);
// Stations with the same name up to SAME metres apart become one, the nearest first. A merged one is measured from its middle, so that a
// row of stops with one name does not become one long station.
// apart: lists of keys of stations that stay separate though they have one name.
function mergeNamesakes(stations, apart) {
  const sorted = stations.toSorted(first), near = finder(sorted.map(s => ({ s, key: s.key, spots: [s.at] }))), pairs = [], into = new Map();
  sorted.forEach((a, n) => {
    for (const { item, away } of near(a.at, SAME)) if (sorted.indexOf(item.s) > n && a.names.some(k => item.s.names.includes(k)) && !(a.code && item.s.code)) pairs.push({ a, b: item.s, away });
  });
  const root = s => { while (into.has(s)) s = into.get(s); return s; };
  for (const { a, b } of pairs.sort((p, q) => p.away - q.away)) {
    const [x, y] = [root(a), root(b)].sort(first), parts = s => s.parts ?? [s.at];
    if (x === y || x.code && y.code || apart.some(keys => { const [k, l] = [x, y].map(s => keys.find(k => s.ids.includes(k))); return k && l && k !== l; }) || metres(middle(parts(x)), middle(parts(y))) > SAME) continue;
    join(x, y); into.set(y, x);
  }
  return sorted.filter(s => !into.has(s));
}

// A station of a commuter or other long line becomes one with the nearest Amtrak station up to SAME metres away.
function mergeIntoAmtrak(stations, lines) {
  const near = finder(stations.filter(s => s.code).map(s => ({ s, key: s.key, spots: s.spots.slice() })));
  return stations.filter(s => {
    if (s.code || ![...s.on.keys()].some(i => !isCity(lines[i].type))) return true;
    const best = s.spots.flatMap(p => near(p, SAME)).sort((a, b) => a.away - b.away || byKey(a.item, b.item))[0];
    if (best) join(best.item.s, s);
    return !best;
  });
}

// lines: entries as assign gives them, in the order of routesFor, each with `pieces`, the lists of points of its route (linesWithPieces).
// official: what readOfficial gives. relations: what readRelations gives. tables: as tables/stations.mjs.
// places: {key: {at, en, rank, lines}}, the largest first; lines holds the numbers of the entries, since names such as Red Line are not
// unique. stops: for each entry its keys in the order of the route, or [key, lon, lat] where the line is away from the place.
// Also, for the report: matched, for each entry the ids of the relations its stops come from; byDistance, for each entry the
// services without a relation, whose stops are the stations beside them;
// unlisted, stops that only OpenStreetMap has on lines that the official data has {key, name, at, line}; and unserved, official stations
// of the lines' agencies where no line stops {key, name, agency, at}.
export function placesFor(lines, official, relations, tables = TABLES) {
  const problems = [], stations = officialStations(official), fromOsm = new Map(), unlisted = new Map(), nearAny = finder(stations);
  const byAgency = Map.groupBy(stations, s => s.agency), finders = new Map([...byAgency].map(([agency, list]) => [agency, finder(list)]));
  // Agencies whose stations are listed but not their services: a line from OpenStreetMap may be theirs.
  const listed = new Set(official.services.map(s => s.agency)), lone = [...byAgency.keys()].filter(a => a !== 'Amtrak' && !listed.has(a));
  const agenciesOf = entry => [...new Set((entry.services ?? []).map(s => s.agency))], indexes = lines.map(l => l.pieces.map(p => lineIndex(p, AMTRAK)));
  const away = (i, p) => indexes[i].reduce((d, index) => Math.min(d, index(p, true)?.metres ?? Infinity), Infinity);
  // The spot on the line nearest to p, and where it comes on the route. A spot on several pieces belongs to the first.
  const foot = (i, p) => {
    const feet = lines[i].pieces.map((points, piece) => ({ piece, ...nearest(p, points) })), least = Math.min(...feet.map(f => f.metres));
    return feet.find(f => f.metres < least + 1);
  };
  // The ends of a line's track, less the known breaks in it.
  const endsOf = entry => looseEnds(entry.pieces).filter(p => !tables.breaks.some(b => b.entry === nameOf(entry) && metres(b.at, p) <= SAME));
  const suits = (s, modes) => s.code || !modes.length || !s.modes.length || s.modes.some(m => modes.includes(m));
  const serve = (i, s, p) => { const { point, metres: off } = foot(i, p); s.on.set(i, [...(s.on.get(i) ?? []), { at: round(point), off }]); };

  // The official station that a stop of a relation is, or a new one with OpenStreetMap's name. The official list of a listed agency is whole,
  // so a stop up to SAME metres from its nearest station is that station, whatever its name.
  const stationAt = (stop, entry, i, agencies, any, modes) => {
    const name = cleanName(stop.name), same = name && sameNameKey(name);
    const all = agencies.flatMap(a => finders.get(a)?.(stop.at, AMTRAK) ?? []).filter(({ item }) => suits(item, modes)).sort((a, b) => a.away - b.away);
    const called = [...all, ...(any ? nearAny(stop.at, AMTRAK) : [])].filter(({ item, away }) => same && away <= (item.code || !isCity(entry.type) ? AMTRAK : SAME) && item.names.includes(same));
    const nearest = all.find(({ item, away }) => item.code || away <= SAME);
    // A namesake a few streets away is not the station that the train stops in.
    const found = called[0] && (called[0].away <= ON || !(nearest?.away <= ON)) ? called[0] : nearest;
    if (found) return found.item;
    if (!name) { problems.push(`${nameOf(entry)}: a stop without a name at ${spot(stop.at)}`); return null; }
    const key = 'sosm/' + stop.id;
    if (!fromOsm.has(key)) fromOsm.set(key, station({ key, name, names: [same], ids: [key], at: stop.at, spots: [stop.at] }));
    if (agencies.some(a => listed.has(a))) unlisted.set(key, { key, name, at: stop.at, line: i });
    return fromOsm.get(key);
  };

  // The stations of a service's agency and mode beside a line, if `fits` accepts their spots: [{s, p}], p being the nearest spot of each.
  const beside = (i, { agency, mode }, fits) => {
    const amtrak = agency === 'Amtrak' ? new Set(stationsOn({ shape: lines[i].pieces }, official.amtrakStations).map(s => s.code)) : null;
    const list = [];
    for (const s of byAgency.get(agency) ?? []) {
      if (!suits(s, [mode])) continue;
      const best = s.spots.reduce((a, p) => { const d = away(i, p); return d < a.d ? { d, p } : a; }, { d: Infinity });
      if (!(s.code ? amtrak.has(s.code) : best.d <= BESIDE) || !best.p || !fits(best.p)) continue;
      list.push({ s, p: best.p });
    }
    return list;
  };

  const byDistance = lines.map(() => []), doubtful = [], matched = lines.map((entry, i) => {
    if (!entry.pieces.length) { problems.push(`${nameOf(entry)}: no route, so no stops`); return []; }
    const agencies = agenciesOf(entry), modes = [...new Set((entry.services ?? []).map(s => s.mode))], onLine = p => away(i, p) <= ON;
    const take = (list, from, any) => {
      for (const r of list) for (const stop of r.stops) if (!stop.closed && onLine(stop.at)) { const s = stationAt(stop, entry, i, from, any, any ? [] : modes); if (s) serve(i, s, stop.at); }
    };
    // Of several services folded into the line, each has its own part of the route: where its timetable shape runs.
    const services = entry.services ?? [], own = new Set(), taken = (entry.osm ?? []).flatMap(t => relationsFor(t, relations));
    for (const service of services) {
      const runs = services.length > 1 && service.shape ? service.shape.filter(l => l.length > 1) : null, shape = runs?.map(l => lineIndex(l, ON));
      const onService = p => onLine(p) && (!shape || shape.some(index => index(p, true)));
      const found = relationsOf(entry, service, relations, onService, (runs ?? []).flatMap(l => [l[0], l.at(-1)]).filter(onLine));
      for (const r of found) own.add(r);
      const stations = beside(i, service, p => !shape || onService(foot(i, p).point));
      if (found.length) { if (service.agency !== 'Amtrak') doubtful.push({ i, stations }); continue; }
      byDistance[i].push(service.route);
      for (const { s, p } of stations) serve(i, s, p);
      if (!stations.length && services.length > 1) problems.push(`${nameOf(entry)}: no stops found for its service ${service.route}`);
    }
    take(own, agencies, false); take(taken, [...agencies, ...lone], true);
    return [...new Set([...own, ...taken].map(r => r.id))];
  });

  // Many relations name only some of their stops. One that passes a station which no line serves is not whole. A commuter line then stops at
  // every station beside it; a city line, which may be an express, only at the stations that would be left without a line.
  const inUse = finder(stations.filter(s => s.on.size)), left = s => !s.on.size && !inUse(s.at, SAME).some(({ item }) => item.names.some(k => s.names.includes(k)));
  const missed = doubtful.map(({ i, stations: list }) => ({ i, list, lone: list.filter(({ s }) => left(s)) }));
  for (const { i, list, lone } of missed) if (lone.length) for (const { s, p } of isCity(lines[i].type) ? lone : list) if (!s.on.has(i)) serve(i, s, p);
  // And a line stops at the station where its track ends, though the station's position may be that of a building beside the track.
  lines.forEach((entry, i) => {
    for (const end of endsOf(entry)) {
      const amtrak = (entry.services ?? []).some(s => s.agency === 'Amtrak') ? new Set(stationsOn({ shape: entry.pieces }, official.amtrakStations).map(s => s.code)) : new Set();
      const last = (entry.services ?? []).flatMap(({ agency, mode }) => finders.get(agency)?.(end, isCity(entry.type) ? SAME : FAR_END).filter(({ item: s }) => suits(s, [mode]) && (!s.code || amtrak.has(s.code))) ?? []).sort((a, b) => a.away - b.away)[0];
      const near = [...stations, ...fromOsm.values()].some(s => s.on.get(i)?.some(r => metres(r.at, end) <= FAR_END));
      if (last && (!near || last.away <= SAME && left(last.item))) serve(i, last.item, last.item.spots.reduce((a, b) => metres(b, end) < metres(a, end) ? b : a));
    }
  });

  for (const { entry, at, why } of tables.breaks) {
    if (!why) problems.push(`breaks: ${entry} at ${spot(at)} has no reason`);
    if (!lines.some(l => nameOf(l) === entry && looseEnds(l.pieces).some(p => metres(at, p) <= SAME))) problems.push(`breaks: no track of ${entry} ends at ${spot(at)}`);
  }
  // Stations that no source lists, on lines that have none otherwise.
  for (const { key, name, entry, at, why } of tables.extra) {
    const i = lines.findIndex(l => nameOf(l) === entry), s = station({ key, name, names: [sameNameKey(name)], ids: [key], at, spots: [at] });
    if (!why) problems.push(`extra: ${key} has no reason`);
    if (i < 0 || away(i, at) > OWN) { problems.push(`extra: ${key} is not on ${entry}`); continue; }
    fromOsm.set(key, s); serve(i, s, at);
  }
  // Corrections: additions before the merging, which depends on the lines of a station; what is dropped goes afterwards.
  const every = [...stations, ...fromOsm.values()], called = list => new Map(list.flatMap(s => s.ids.map(id => [id, s]))), before = called(every);
  const entryOf = c => lines.findIndex(l => nameOf(l) === c.entry);
  for (const c of tables.stops) {
    const i = entryOf(c);
    if (!c.why) problems.push(`stops: the correction of ${c.entry} has no reason`);
    if (i < 0) { problems.push(`stops: ${c.entry} is not a line`); continue; }
    for (const key of c.add ?? []) {
      const s = before.get(key), reach = s?.code ? AMTRAK : SAME, near = s?.spots.filter(p => away(i, p) <= reach).sort((p, q) => away(i, p) - away(i, q))[0];
      if (near) serve(i, s, near); else problems.push(`stops: ${key}, added to ${c.entry}, is ${s ? `more than ${reach} m from it` : 'not a station'}`);
    }
  }
  const gone = new Set();
  for (const { key, why } of tables.notStops) {
    if (!why) problems.push(`notStops: ${key} has no reason`);
    if (before.has(key)) { before.get(key).on.clear(); gone.add(before.get(key)); } else problems.push(`notStops: ${key} is not a station`);
  }
  for (const { keys, why } of tables.apart) {
    if (!why) problems.push(`apart: ${keys.join(', ')} has no reason`);
    for (const key of keys) if (!before.get(key)?.on.size) problems.push(`apart: ${key} is not on the map`);
  }
  for (const { keys, why } of tables.same) {
    const list = keys.map(key => before.get(key));
    if (!why) problems.push(`same: ${keys.join(', ')} has no reason`);
    if (list.some(s => !s?.on.size)) { problems.push(`same: not all of ${keys.join(', ')} are on the map`); continue; }
    for (const s of list.slice(1)) { join(list[0], s); s.on = new Map(); }
  }
  const united = every.filter(s => s.on.size);
  const merged = mergeIntoAmtrak(mergeNamesakes(united, tables.apart.map(c => c.keys)), lines), after = called(merged);
  for (const c of tables.stops) {
    const i = entryOf(c);
    if (i >= 0) for (const key of c.drop ?? []) if (!after.get(key)?.on.delete(i)) problems.push(`stops: ${c.entry} does not stop at ${key}, which it drops`);
  }
  const served = merged.filter(s => s.on.size);
  for (const { key, name, why } of tables.names) {
    if (!why) problems.push(`names: ${key} has no reason`);
    if (after.get(key)?.on.size) after.get(key).name = name; else problems.push(`names: ${key} is not on the map`);
  }
  const ranks = new Map();
  for (const [rank, list] of [tables.rank0, tables.rank1].entries()) for (const { key, city } of list) {
    const s = after.get(key);
    if (!s?.on.size) problems.push(`ranks: ${key} (${city}) is not on the map`);
    else if (ranks.has(s)) problems.push(`ranks: ${key} (${city}) is there twice`);
    else ranks.set(s, rank);
  }

  // Each place lies on the track of its largest line, and each other line that passes it more than OWN metres away has its own spot.
  const counts = lines.map((_, i) => served.filter(s => s.on.has(i)).length), level = i => (LEVELS.indexOf(lines[i].type) + LEVELS.length + 1) % (LEVELS.length + 1);
  const best = records => records.reduce((a, b) => b.off < a.off ? b : a).at, stops = lines.map(() => []);
  const places = served.map(s => {
    const on = [...s.on.keys()].sort((a, b) => a - b), main = on.reduce((a, b) => (level(a) - level(b) || counts[b] - counts[a]) > 0 ? b : a), at = best(s.on.get(main));
    if (!s.name) problems.push(`${s.key} has no name`);
    for (const i of on) {
      const own = best(s.on.get(i)), shared = foot(i, at).metres <= OWN, { piece, along } = foot(i, shared ? at : own);
      stops[i].push({ stop: shared ? s.key : [s.key, ...own], at: shared ? at : own, piece, along });
    }
    return [s.key, { at, en: s.name, rank: ranks.get(s) ?? (s.code || on.length >= LARGE ? 2 : 3), lines: on }];
  }).sort(([a, p], [b, q]) => p.rank - q.rank || q.lines.length - p.lines.length || (a < b ? -1 : 1));
  lines.forEach((entry, i) => {
    stops[i].sort((a, b) => a.piece - b.piece || a.along - b.along);
    if (entry.pieces.length && !stops[i].length) problems.push(`${nameOf(entry)}: no stops`);
    else for (const end of endsOf(entry)) {
      const far = Math.min(...stops[i].map(s => metres(s.at, end)));
      if (far > FAR_END) problems.push(`${nameOf(entry)}: its track ends at ${spot(end)}, ${Math.round(far)} m from its nearest stop`);
    }
  });

  const agencies = new Set([...lines.flatMap(agenciesOf), ...lone]), placed = new Set([...served, ...gone].flatMap(s => s.ids)), around = finder(served);
  const unserved = stations.filter(s => agencies.has(s.agency) && !placed.has(s.key) && !around(s.at, SAME).some(({ item }) => item.names.some(k => s.names.includes(k))));
  return { places: Object.fromEntries(places), stops: stops.map(list => list.map(s => s.stop)), problems, matched, byDistance, unlisted: [...unlisted.values()].filter(s => after.get(s.key)?.key === s.key),
    unserved: unserved.map(({ key, name, agency, at }) => ({ key, name, agency, at })) };
}
