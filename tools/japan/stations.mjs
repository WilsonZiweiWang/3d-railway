// Gives every station of the lines a place on the map: where it is, how large its label is, and its names. Also the stops of each line.
// Points are [lon, lat] in degrees; lengths are in metres.
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { cutAtMeetings } from '../routes/pieces.mjs';
import { angle, lookFrom } from '../routes/trace.mjs';
import { newStations, renamedStations } from './tables/openings.mjs';
import { ranks } from './tables/stations.mjs';

const OWN = 50;                         // a stop farther than this from its place has a position of its own
const JOIN = 300;                       // a line whose end is this close to the track it shares goes on over it
const STUB = 1200, SHARP = 90;          // trains turn round, with a bend sharper than SHARP, only where a dead end this short goes straight on
const ASIDE = 600;                      // a station on a dead end this short is one on the way, not a branch
const LEVELS = ['hsr', 'cr', 'icr', 'metro', 'tram'], LARGE = 4;       // a station with this many lines has rank 2

const TABLES = { newStations, renamedStations, ranks };
const key = p => p.join(','), round = p => p.map(x => Math.round(x * 1e5) / 1e5);
const closest = (at, pieces) => pieces.map(p => nearest(at, p)).reduce((a, b) => b.metres < a.metres ? b : a);
const levelOf = line => LEVELS.indexOf(['hsr', 'cr', 'icr'].includes(line.type) ? line.type : line.thin ? 'tram' : 'metro');

// lines: as assign gives them, each with the `pieces` of its route. names: the stations of OpenStreetMap, {lat, lon or center, tags}.
// places: {key: {at, en, ja, zh, rank, lines}}, the largest first. stops: for each line its list of keys, or [key, lon, lat] where the line's
// platforms are away from the place. problems: names that are missing or in doubt, and entries of the tables that fit nothing.
export function placesFor(lines, names, tables = TABLES) {
  const problems = [], list = withChanges(lines, tables, problems), routes = new Map(list.map(l => [l.en, l.pieces])), groups = new Map();
  // One stop for each station, at the platform that is closest to the track.
  const stationsOf = list.map(line => {
    const own = new Map();
    for (const s of line.stations) {
      const way = s.on ? routes.get(s.on) : line.pieces, { point, metres: off } = closest(s.at, way);
      if (!(own.get(s.group)?.off <= off)) own.set(s.group, { ...s, way, off, spot: round(point) });
    }
    return [...own.values()];
  });
  list.forEach((line, i) => stationsOf[i].forEach(s => {
    const g = groups.get(s.group) ?? { key: 's' + s.group, name: s.name, records: [], on: [] };
    groups.set(s.group, g); g.records.push(s); g.on.push({ line, spot: s.spot, size: stationsOf[i].length });
  }));
  const places = [...groups.values()].map(g => {
    const busiest = g.on.reduce((a, b) => (levelOf(a.line) - levelOf(b.line) || b.size - a.size) > 0 ? b : a);
    const rank = tables.ranks[g.key]?.[1] ?? (g.on.some(o => o.line.type === 'hsr') || g.on.length >= LARGE ? 2 : 3);
    return [g.key, { at: busiest.spot, en: '', ja: g.name, zh: '', ...g.records.find(s => s.names)?.names, rank, lines: g.on.map(o => o.line.en) }];
  }).sort(([a, p], [b, q]) => p.rank - q.rank || q.lines.length - p.lines.length || (a < b ? -1 : 1));
  for (const [k, [ja]] of Object.entries(tables.ranks)) if (groups.get(k.slice(1))?.name !== ja) problems.push(`ranks: ${k} is not ${ja}`);
  const where = new Map(places.map(([k, p]) => [k, p.at]));
  const stops = list.map((line, i) => inOrder(stationsOf[i], waysOf(line, stationsOf[i], routes), line.take?.[0]?.from).map(({ group, way, spot }) =>
    closest(where.get('s' + group), way).metres <= OWN ? 's' + group : ['s' + group, ...spot]));
  return { places: Object.fromEntries(places), stops, problems };
}

// The lines with the stations that opened, got a new name or moved since the official list was made.
function withChanges(lines, { newStations, renamedStations }, problems) {
  const list = lines.map(l => ({ ...l, stations: l.stations.slice() })), lineOf = name => list.find(l => l.en === name);
  for (const { line, group, ja, en, zh, at } of newStations) {
    const stations = lineOf(line)?.stations;
    if (stations) stations.push({ name: ja, group, at, names: { en, zh } }); else problems.push(`${line} is not a line, but ${ja} is new on it`);
  }
  for (const { line, was, ja, en, zh, at } of renamedStations) {
    const stations = lineOf(line)?.stations ?? [], i = stations.findIndex(s => s.name === was);
    if (i < 0) problems.push(`${line} has no station ${was}, which is now ${ja}`);
    else stations[i] = { ...stations[i], name: ja, at: at ?? stations[i].at, names: { en, zh } };
  }
  return list;
}

// The track that trains of a line use: its own, and the stretches of other lines between its stations there and its own track.
function waysOf(line, stations, routes) {
  const ends = line.pieces.flatMap(p => [p[0], p.at(-1)]), ways = line.pieces.slice();
  for (const name of new Set(stations.map(s => s.on).filter(Boolean))) {
    const marksOf = piece => stations.filter(s => s.on === name && nearest(s.spot, piece).metres < 1).map(s => s.spot);
    const used = routes.get(name).filter(p => marksOf(p).length), has = (piece, p) => piece.some(q => key(q) === key(p));
    const joints = used.flatMap(p => [p[0], p.at(-1)].filter(q => used.some(o => o !== p && has(o, q))));
    for (const piece of used) {
      const spots = [...marksOf(piece), ...ends.filter(p => nearest(p, piece).metres <= JOIN), ...joints.filter(p => has(piece, p))];
      ways.push(stretch(piece, spots));
    }
  }
  return ways.filter(w => w.length > 1);
}

// The part of a piece from the first of the spots to the last, with all of them as points.
function stretch(piece, spots) {
  let run = 0;
  const marks = spots.map(p => ({ p, at: nearest(p, piece).along })).sort((a, b) => a.at - b.at);
  const inner = piece.map((p, i) => ({ p, at: run += i ? metres(piece[i - 1], p) : 0 })).filter(q => q.at > marks[0].at && q.at < marks.at(-1).at);
  return [...marks, ...inner].sort((a, b) => a.at - b.at).map(q => q.p);
}

// The stations of a line in the order of travel: along the way through its track that has the most of them, starting at `from` if that is one
// of its ends, then along each branch from where it leaves.
function inOrder(stations, ways, from) {
  const sections = cutAtMeetings(ways).map(points => ({ points, length: lengthOf(points), stations: [] })), near = new Map(), out = [], done = new Set();
  for (const s of stations) {
    const spots = sections.map(section => ({ section, ...nearest(s.spot, section.points) })), best = spots.reduce((a, b) => b.metres < a.metres ? b : a);
    best.section.stations.push({ ...s, along: best.along });
  }
  for (const s of sections) { s.stations.sort((a, b) => a.along - b.along); s.ends = [s.points[0], s.points.at(-1)].map(key); s.ends.forEach((k, i) => near.set(k, [...(near.get(k) ?? []), { s, way: i ? -1 : 1 }])); }
  const isStub = ({ s, way }, most = STUB) => s.length <= most && s.stations.length < 2 && near.get(s.ends[way > 0 ? 1 : 0]).length === 1;
  const ahead = ({ s, way }) => way > 0 ? lookFrom(s.points, 0, 1) : lookFrom(s.points, s.points.length - 1, -1);
  const bend = (a, b) => angle(a.way > 0 ? a.s.points.at(-1) : a.s.points[0], ahead({ s: a.s, way: -a.way }), ahead(b));
  // All ways on from a section that has been run through. Trains turn round only where nothing but a dead end goes straight on.
  const next = last => {
    const open = near.get(last.s.ends[last.way > 0 ? 1 : 0]).filter(n => n.s !== last.s && !done.has(n.s)), straight = open.filter(n => bend(last, n) >= SHARP);
    return straight.some(n => !isStub(n)) ? straight : open;
  };
  const better = (a, b) => !a || b.count > a.count || b.count === a.count && b.length < a.length - 1e-6 ? b : a;
  const longest = start => {
    let best = null;
    const walk = (way, count, length) => {
      best = better(best, { way, count, length });
      for (const n of next(way.at(-1))) if (!way.some(w => w.s === n.s)) walk([...way, n], count + n.s.stations.length, length + n.s.length);
    };
    walk([start], start.s.stations.length, start.s.length);
    return best;
  };
  const take = way => {
    for (const { s } of way) done.add(s);
    way.forEach((w, i) => {
      out.push(...(w.way > 0 ? w.s.stations : w.s.stations.toReversed()));
      if (i + 1 < way.length) for (const n of near.get(w.s.ends[w.way > 0 ? 1 : 0])) if (!done.has(n.s) && isStub(n, bend(w, way[i + 1]) < SHARP ? STUB : ASIDE)) { done.add(n.s); out.push(...n.s.stations); }
    });
  };
  const reached = () => [...near.values()].filter(list => list.some(n => done.has(n.s))).flat();
  for (;;) {
    const open = sections.filter(s => !done.has(s) && s.stations.length).flatMap(s => [{ s, way: 1 }, { s, way: -1 }]);
    if (!open.length) break;
    const branches = reached().filter(n => !done.has(n.s)), best = (branches.length ? branches : open).map(longest).reduce(better, null);
    if (!best.count) { for (const { s } of best.way) done.add(s); continue; }
    const names = best.way.flatMap(w => w.way > 0 ? w.s.stations : w.s.stations.toReversed()).map(s => s.name), i = names.indexOf(from);
    take(!out.length && i >= names.length / 2 ? best.way.toReversed().map(w => ({ s: w.s, way: -w.way })) : best.way);
  }
  return out;
}

// The names of the places in one language, as the page looks them up: by English name, and by key where a place with that English name
// is called something else.
export function textTables(places, language) {
  const tables = { places: {}, placeKeys: {} };
  for (const [k, p] of Object.entries(places)) {
    if (!Object.hasOwn(tables.places, p.en)) tables.places[p.en] = p[language];
    else if (tables.places[p.en] !== p[language]) tables.placeKeys[k] = p[language];
  }
  return tables;
}
