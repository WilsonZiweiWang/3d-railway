// Puts the lines of the US map on shared stretches of track: finds the mapped track each line runs on, cuts it into stretches that are
// drawn once per layer, and chooses a source for each stretch. Points are [lon, lat] in degrees; lengths are in metres.
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { assemble, chooseSource, servicesOnTrack, stretchesOf } from '../routes/network.mjs';
import { dropZigzags, looseEnds, piecesFrom, simplifyPieces, thin } from '../routes/pieces.mjs';
import { compare, heap, lineIndex, trackGraph } from '../routes/trace.mjs';
import { endStation, stationsOn } from './assign.mjs';

const DEGREE = 111195;                  // metres in one degree of latitude
const PARALLEL = { city: 20, long: 30 };                                       // tracks this close become one stretch (ruling R13)
const TOLERANCE = { city: 3, long: 10 }, LIMIT = { city: 10, long: 30 };       // for simplifying, and how far the result may be from its source
const NEAR = 1000;                      // an Amtrak station this close to a route is on it, as in assign.mjs
const CORRIDOR = 300;                   // mapped track this far from a shape may be followed, as in trace.mjs
const SERVED = 50;                      // a station this close to a shape must not lose its track
const PATCH = 2000;                     // parts of a shape without mapped track are narrowed down to about this length
const FAR_END = 400, SAME_END = 150;    // a track end this far from a station needs an entry in known.mjs, which may be this far from it
const STRAIGHT = 2000, NAMED = 50;      // the longest straight section, and how far the `near` of a known entry may be from what it names
const STOP = 150;                       // how far a stop of a route relation may be from the track
const DETOUR = 3, SLACK = 5000;         // the track between two stops may be this many times the straight way, and this much more
const MARGIN = 0.3;                     // degrees around the stops of a relation where its track is looked for
const CELL = 0.01;                      // size in degrees of the squares that pick the mapped track near the lines

const key = p => p[0] + ',' + p[1];
const rad = d => d * Math.PI / 180;
const spot = p => `${p[0].toFixed(5)}, ${p[1].toFixed(5)}`;
const nameOf = entry => `${entry.en} (${entry.type})`;
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export const isCity = type => !['hsr', 'cr', 'icr'].includes(type);

// The entries that assign placed, in the order of the table they come from.
export function entriesFor(table, { lines, osmOnly }) {
  const id = e => e.type + '\t' + e.en, placed = new Map([...lines, ...osmOnly].map(e => [id(e), e]));
  return table.filter(e => placed.has(id(e))).map(e => placed.get(id(e)));
}

// The values of OpenStreetMap's railway tag that fit the modes of official.mjs and the route values of route relations.
const TAGS = {
  tram: ['tram', 'light_rail'], light_rail: ['light_rail', 'tram'], subway: ['subway', 'light_rail'], rail: ['rail', 'light_rail', 'narrow_gauge'], train: ['rail', 'light_rail', 'narrow_gauge'],
  amtrak: ['rail'], cable: ['tram', 'narrow_gauge', 'funicular'], funicular: ['funicular', 'narrow_gauge'], monorail: ['monorail', 'light_rail'],
};
// How much dearer a mapped track is for a line of these modes: 1 if it fits. Track that is being built is never used.
export function wantFor(modes) {
  const fits = new Set(modes.flatMap(m => TAGS[m] ?? []));
  return ({ tags: t }) => {
    if (t.railway === 'construction') return Infinity;
    return (fits.has(t.railway) ? 1 : 3) * (t.service ? 3 : 1) * (t.usage === 'industrial' ? 3 : 1) * (t.railway === 'abandoned' ? 10 : 1);
  };
}

// The route relations that an OpenStreetMap take {name, operator?, network?, ref?} means: those whose name holds the take's name as whole
// words, in any case, and whose operator and network hold the take's and whose ref is the take's, where it gives them.
export function relationsFor(take, relations) {
  const low = text => text.toLowerCase(), words = text => ` ${low(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  return relations.filter(r => words(r.name).includes(words(take.name)) && (!take.ref || r.ref === take.ref)
    && ['operator', 'network'].every(k => !take[k] || low(r[k]).includes(low(take[k]))));
}

// The ways with one more point where they pass each spot within `reach` metres, so that a route can start and end right there.
function withFeet(ways, spots, reach) {
  if (!spots.length) return ways;
  const dy = reach / DEGREE, boxes = spots.map(p => ({ p, dx: dy / Math.cos(rad(p[1])) }));
  return ways.map(way => {
    let points = way.points;
    for (const { p, dx } of boxes) {
      let best = { metres: Infinity }, at = 0;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (Math.min(a[0], b[0]) > p[0] + dx || Math.max(a[0], b[0]) < p[0] - dx || Math.min(a[1], b[1]) > p[1] + dy || Math.max(a[1], b[1]) < p[1] - dy) continue;
        const foot = nearest(p, [a, b]);
        if (foot.metres < best.metres) { best = foot; at = i; }
      }
      if (best.metres > reach || [points[at - 1], points[at]].some(q => metres(q, best.point) < 0.5)) continue;
      points = [...points.slice(0, at), best.point, ...points.slice(at)];
    }
    return points === way.points ? way : { ...way, points };
  });
}

// The cheapest track that passes the stops in order, as a list of points, or {lost: the number of the stop that can't be reached}.
// A stop counts at any track within STOP metres. The graph has a point where each track passes a stop (withFeet).
function alongStops(graph, stops, want) {
  const { points, first, out, target, wayOf, ways } = graph, wants = new Map(), layers = [];
  const wanted = w => { if (!wants.has(w)) wants.set(w, want(ways[w])); return wants.get(w); };
  const nodesAt = stops.map(() => new Map());
  points.forEach((q, n) => stops.forEach(({ at }, k) => { if (Math.abs(q[1] - at[1]) * DEGREE <= STOP) { const d = metres(at, q); if (d <= STOP) nodesAt[k].set(n, d * 10); } }));
  let sources = nodesAt[0];
  if (!sources.size) return { lost: 0 };
  for (let k = 1; k < stops.length; k++) {
    const goals = nodesAt[k], costs = new Map(), lengths = new Map(), previous = new Map(), queue = heap(), reached = new Map();
    const limit = DETOUR * metres(stops[k - 1].at, stops[k].at) + SLACK;
    const offer = (n, cost, length, from) => { if (cost < (costs.get(n) ?? Infinity)) { costs.set(n, cost); lengths.set(n, length); previous.set(n, from); queue.push([cost, n]); } };
    for (const [n, cost] of sources) offer(n, cost, 0, null);
    for (let top, left = goals.size; left && (top = queue.pop());) {
      const [cost, n] = top;
      if (cost > costs.get(n)) continue;
      if (goals.has(n)) { reached.set(n, cost + goals.get(n)); left--; }
      for (let i = first[n]; i < first[n + 1]; i++) {
        const to = target[out[i]], d = metres(points[n], points[to]), length = lengths.get(n) + d;
        if (length <= limit && wanted(wayOf[out[i] >> 1]) < Infinity) offer(to, cost + d * wanted(wayOf[out[i] >> 1]), length, n);
      }
    }
    if (!reached.size) return { lost: k };
    layers.push(previous);
    sources = reached;
  }
  let node = [...sources].reduce((a, b) => b[1] < a[1] ? b : a)[0];
  const route = [node];
  for (const previous of layers.reverse()) for (let from; (from = previous.get(node)) !== null; node = from) route.push(from);
  return { points: route.reverse().map(n => points[n].slice()) };
}

// The shapes of a line's OpenStreetMap takes, from the stops of their route relations, and all those stops.
function shapesFromRelations(entry, relations, ways, problems) {
  const shapes = [], stations = [], modes = [];
  for (const take of entry.osm ?? []) {
    const found = relationsFor(take, relations);
    if (!found.length) problems.push(`${nameOf(entry)}: no OpenStreetMap route relation ${JSON.stringify(take)}`);
    for (const { id, name, route, stops } of found) {
      if (stops.length < 2) { problems.push(`${nameOf(entry)}: relation ${id} (${name}) has too few stops to find its track`); continue; }
      const [w, e, s, n] = [0, 1].flatMap(k => [Math.min(...stops.map(p => p.at[k])) - MARGIN, Math.max(...stops.map(p => p.at[k])) + MARGIN]);
      const local = ways.filter(way => way.points.some(p => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n));
      const track = alongStops(trackGraph(withFeet(local, stops.map(p => p.at), STOP)), stops, wantFor([route]));
      if (track.points) shapes.push(track.points);
      else problems.push(`${nameOf(entry)}: relation ${id} (${name}) has no mapped track to its stop ${stops[track.lost].name || track.lost + 1} at ${spot(stops[track.lost].at)}`);
      stations.push(...stops.map(p => p.at)); modes.push(route);
    }
  }
  return { shapes, stations, modes };
}

// The pieces of an international service up to its end station: cut where they pass it, without the parts that no other US station is on
// and that hang on no part with one. Returns {pieces, cuts}, the cuts being the spots where the pieces now end.
function cutAtEnd(pieces, end, others) {
  const parts = [], cuts = [], cutKeys = new Set();
  for (const piece of pieces) {
    const { metres: away, point } = nearest(end, piece);
    if (away > NEAR) { parts.push(piece); continue; }
    let best = Infinity, at = 1;
    for (let i = 1; i < piece.length; i++) { const d = nearest(end, [piece[i - 1], piece[i]]).metres; if (d < best) { best = d; at = i; } }
    cuts.push(point); cutKeys.add(key(point));
    for (const part of [[...piece.slice(0, at), point], [point, ...piece.slice(at)]]) if (lengthOf(part) > 1) parts.push(part);
  }
  const keys = parts.map(p => new Set(p.map(key).filter(k => !cutKeys.has(k)))), kept = new Set(), todo = [];
  parts.forEach((p, i) => { if (others.some(s => nearest(s, p).metres <= NEAR)) { kept.add(i); todo.push(i); } });
  while (todo.length) {
    const i = todo.pop();
    keys.forEach((k, j) => { if (!kept.has(j) && [...k].some(x => keys[i].has(x))) { kept.add(j); todo.push(j); } });
  }
  return { pieces: parts.filter((_, i) => kept.has(i)), cuts };
}

// The pieces of a line, ready to be followed. sections: shapes that join where they meet, as Amtrak's do. runs: whole runs over the same
// track, as timetables have them; of these the longest stays, and only what goes away from it of the others. options: as for piecesFrom.
export const joinShapes = (sections, runs, options = {}) => piecesFrom([...sections, ...thin(runs.map(dropZigzags), options.serve)], options);

// What one line runs on: {pieces, cuts, modes, stations, timetable}. stations are the stops of its agencies and relations and, for Amtrak,
// the Amtrak stations; which of them the line serves is not known yet. timetable: whether the pieces come from the official shapes.
function shapeOf(entry, official, ways, { breaks, spurs }, problems) {
  const services = entry.services ?? [], agencies = new Set(services.map(s => s.agency)), amtrak = agencies.has('Amtrak');
  const drawn = shapesFromRelations(entry, official.relations ?? [], ways, problems), long = list => list.filter(s => s.length > 1);
  const sections = long(services.filter(s => s.mode === 'amtrak').flatMap(s => s.shape)), runs = long([...services.filter(s => s.mode !== 'amtrak').flatMap(s => s.shape), ...drawn.shapes]);
  const stations = [...(official.stops ?? []).filter(s => agencies.has(s.agency)), ...(amtrak ? official.amtrakStations : [])].map(s => s.at).concat(drawn.stations);
  const result = { pieces: [], cuts: [], modes: [...services.map(s => s.mode), ...drawn.modes], stations, timetable: services.length > 0 };
  if (!sections.length && !runs.length) { problems.push(`${nameOf(entry)}: no route`); return result; }
  const indexes = [...sections, ...runs].map(s => lineIndex(s, SERVED)), serve = stations.filter(p => indexes.some(index => index(p, true)));
  const mine = list => list.filter(k => k.type === entry.type && k.en === entry.en);
  // A correction that fits nothing throws. The line then stays as it is, with the problem.
  try { result.pieces = joinShapes(sections, runs, { breaks: mine(breaks), spurs: mine(spurs), serve }); }
  catch (err) { problems.push(`known.mjs: ${nameOf(entry)}: ${err.message}`); result.pieces = joinShapes(sections, runs, { serve }); }
  if (!entry.end) return result;
  const on = services.flatMap(s => stationsOn(s, official.amtrakStations)), end = services.map(s => endStation(s, official.amtrakStations, entry.end)).find(s => s);
  if (!end) { problems.push(`${nameOf(entry)}: its end ${entry.end} is not a US station on it, so it is not drawn`); return { ...result, pieces: [] }; }
  const cut = cutAtEnd(result.pieces, end.at, on.filter(s => s !== end && s.code !== end.code).map(s => s.at));
  if (!cut.pieces.length) problems.push(`${nameOf(entry)}: nothing is left of it up to its end ${entry.end}`);
  return { ...result, ...cut };
}

// The ways that come near the lines. It keeps the network small: most of the mapped track carries only freight.
function waysNear(ways, lines) {
  const cells = new Set(), cell = (x, y) => Math.floor(x) * 2 ** 26 + Math.floor(y);
  const along = (points, visit) => points.some((b, i) => {
    const a = points[Math.max(0, i - 1)], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / (CELL / 2)));
    for (let k = 0; k <= n; k++) { const p = between(a, b, k / n); if (visit((p[0] + 180) / CELL, (p[1] + 90) / CELL)) return true; }
    return false;
  });
  for (const line of lines) along(line, (x, y) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) cells.add(cell(x + i, y + j)); });
  return ways.filter(way => along(way.points, (x, y) => cells.has(cell(x, y))));
}

function halves(line) {
  const half = lengthOf(line) / 2;
  let run = 0, i = 1;
  for (let d; run + (d = metres(line[i - 1], line[i])) < half; i++) run += d;
  const middle = between(line[i - 1], line[i], (half - run) / metres(line[i - 1], line[i]));
  return [[...line.slice(0, i), middle], [middle, ...line.slice(i)]];
}

// The mapped track along the pieces of a line: {ways, gaps} as servicesOnTrack gives them. Where a piece has no unbroken track, it is
// followed part by part; what is left without track is a problem that says where.
function onTrack(entry, { pieces, modes }, graph, problems) {
  const want = wantFor(modes), route = { ways: [], gaps: [] };
  let lost = [];
  const report = () => {
    if (lost.length) problems.push(`${nameOf(entry)}: no mapped track for ${(lost.reduce((sum, p) => sum + lengthOf(p), 0) / 1000).toFixed(1)} km from ${spot(lost[0][0])} to ${spot(lost.at(-1).at(-1))}`);
    lost = [];
  };
  const put = piece => {
    const found = servicesOnTrack([{ id: 0, pieces: [piece] }], graph, { want }).routes.get(0);
    if (found) { report(); route.ways = route.ways.concat(found.ways); route.gaps = route.gaps.concat(found.gaps); }
    else if (lengthOf(piece) <= PATCH) lost.push(piece);
    else halves(piece).forEach(put);
  };
  for (const piece of pieces) { put(piece); report(); }
  return route;
}

// How far a stretch is from the timetable shapes of its lines: the median and the worst distance, and where that is.
function besideShapes(points, indexes) {
  if (!indexes.length) return null;
  const spots = points.flatMap((b, i) => {
    const a = points[i - 1], n = i ? Math.max(1, Math.ceil(metres(a, b) / 25)) : 0;
    return i ? Array.from({ length: n }, (_, k) => between(a, b, (k + 1) / n)) : [b];
  });
  // Looking no farther than an index's squares is fast; a full search is only for a spot with no shape that near.
  const from = p => { const d = Math.min(...indexes.map(index => index(p, true)?.metres ?? Infinity)); return d < Infinity ? d : Math.min(...indexes.map(index => index(p).metres)); };
  const away = spots.map(from), sorted = away.toSorted((a, b) => a - b), worst = sorted.at(-1);
  return { median: sorted[sorted.length >> 1], worst, worstAt: spots[away.indexOf(worst)], against: 'timetable shape' };
}

// How far the stretches of a line are from its own mapped track, `route` as onTrack gives it, looking both ways: {worst, worstAt}.
export function offTrack(route, stretches) {
  const lines = [], point = text => text.split(',').map(Number);
  let on = null;
  route.ways.forEach((edge, i) => {
    const ends = edge.split('|');
    if (!ends.includes(on)) {
      // A new line. It starts at the end that the next edge doesn't go on from.
      on = route.ways[i + 1]?.split('|').includes(ends[0]) ? ends[1] : ends[0];
      lines.push([point(on)]);
    }
    on = ends[0] === on ? ends[1] : ends[0];
    lines.at(-1).push(point(on));
  });
  const drawn = stretches.map(s => s.points), index = list => list.map(points => lineIndex(points, CORRIDOR)), [own, there] = [lines, drawn].map(index);
  const all = [...drawn.map(p => besideShapes(p, own)), ...lines.map(p => besideShapes(p, there))].filter(Boolean);
  const { worst, worstAt } = all.reduce((a, b) => b.worst > a.worst ? b : a, { worst: 0, worstAt: null });
  return { worst, worstAt };
}

// For each known source, the stretches it names: of each layer the nearest one, if it is within NAMED metres. Map: stretch -> known entry.
function forcedSources(stretches, sources, problems) {
  const forced = new Map();
  for (const known of sources) {
    if (!known.why) problems.push(`known.mjs: the source at ${spot(known.near)} has no reason`);
    const best = new Map();
    for (const s of stretches) {
      if (known.layer && s.layer !== known.layer) continue;
      const d = nearest(known.near, s.points).metres;
      if (d <= NAMED && d < (best.get(s.layer)?.d ?? Infinity)) best.set(s.layer, { s, d });
    }
    if (!best.size) problems.push(`known.mjs: no stretch at ${spot(known.near)} for the source ${known.use}`);
    for (const { s } of best.values()) forced.set(s, { use: known.use, why: known.why ?? 'no reason given' });
  }
  return forced;
}

// Straight sections over STRAIGHT metres that are not known, and known ones that are not there.
function straightProblems(lines, stretches, known) {
  const problems = [], used = new Set();
  for (const s of stretches) for (let i = 1; i < s.points.length; i++) {
    const a = s.points[i - 1], b = s.points[i], d = metres(a, b);
    if (d <= STRAIGHT + 2) continue;           // rounding may add a metre at each end
    const fits = known.filter(k => k.why && nearest(k.near, [a, b]).metres <= NAMED);
    for (const k of fits) used.add(k);
    if (!fits.length) problems.push(`${s.services.map(n => nameOf(lines[n])).join(', ')}: a straight section of ${Math.round(d)} m from ${spot(a)} to ${spot(b)}`);
  }
  for (const k of known) if (!used.has(k)) problems.push(`known.mjs: no straight section over ${STRAIGHT} m at ${spot(k.near)}`);
  return problems;
}

// Track ends over FAR_END metres from a station that are not known, and known ones that are not there.
function endProblems(lines, ends, known) {
  const problems = [], used = new Set();
  lines.forEach((entry, i) => {
    for (const { at, away } of ends[i]) {
      const fits = known.filter(k => k.why && k.type === entry.type && k.en === entry.en && metres(k.at, at) < SAME_END);
      for (const k of fits) used.add(k);
      if (!fits.length) problems.push(`${nameOf(entry)}: the track ends at ${spot(at)}, ${away < Infinity ? `${Math.round(away)} m from a station` : 'and no station is known'}`);
    }
  });
  for (const k of known) if (!used.has(k)) problems.push(`known.mjs: ${nameOf(k)} has no far track end at ${spot(k.at)}`);
  return problems;
}

// The routes of all lines. lines: entries as assign gives them (entriesFor). official: what readOfficial gives, with the route relations of
// readRelations as `relations`. ways: OpenStreetMap's, from readWays. known: the tables of tables/known.mjs.
// Returns stretches: [{id, layer, services: numbers of the lines on it, points, source, why, stats}], the points simplified and in steps of
// 0.00001 degree; pieces: Map(number of the line -> its stretches' ids in order, one list per piece, each stretch once); gaps: Map(number of
// the line -> jumps between loose ends of the mapped track, {metres, from, to}), which are not drawn; and the problems.
// stats: how far the two sources are apart {median, worst, worstAt, against}, or null if only OpenStreetMap has the stretch.
export function routesFor(lines, official, ways, { breaks = [], spurs = [], straight = [], trackEnds = [], sources = [] } = {}) {
  const problems = [], shapes = lines.map(entry => shapeOf(entry, official, ways, { breaks, spurs }, problems));
  for (const k of [...breaks, ...spurs]) if (!lines.some(l => l.type === k.type && l.en === k.en)) problems.push(`known.mjs: ${nameOf(k)} is not a line`);
  const near = waysNear(ways, shapes.flatMap(s => s.pieces)), graph = trackGraph(withFeet(near, shapes.flatMap(s => s.cuts), CORRIDOR));
  const routes = new Map(), gaps = new Map();
  lines.forEach((entry, i) => {
    const route = onTrack(entry, shapes[i], graph, problems);
    gaps.set(i, route.gaps);
    if (route.ways.length) routes.set(i, route);
  });

  const layerOf = i => lines[i].type, raw = [];
  for (const [kind, city] of [['long', false], ['city', true]]) {
    const some = new Map([...routes].filter(([i]) => isCity(layerOf(i)) === city));
    for (const s of stretchesOf(some, layerOf, { parallel: PARALLEL[kind] })) raw.push({ ...s, id: raw.length, kind });
  }

  // Merging tracks side by side must not put a line on track it does not run on, or leave some of its own out.
  for (const [i, route] of routes) {
    const kind = isCity(layerOf(i)) ? 'city' : 'long', { worst, worstAt } = offTrack(route, raw.filter(s => s.services.includes(i)));
    if (worst > LIMIT[kind]) problems.push(`${nameOf(lines[i])}: its stretches are up to ${worst.toFixed(1)} m from its own mapped track, at ${spot(worstAt)}, more than ${LIMIT[kind]} m`);
  }

  const federal = official.network.length ? trackGraph(official.network) : null, forced = forcedSources(raw, sources, problems);
  const timetable = shapes.map(s => s.timetable ? s.pieces : []), indexes = timetable.map(pieces => pieces.map(p => lineIndex(p, CORRIDOR)));
  const stretches = [], numbers = new Map();
  for (const s of raw) {
    const city = s.kind === 'city', force = forced.get(s);
    // For a city line the comparison with the federal network would say nothing: that has no metros or trams.
    const shape = () => trackGraph(s.services.flatMap(i => timetable[i]).map((points, id) => ({ id, points })));
    const choice = chooseSource(s, city ? force?.use === 'official' ? shape() : null : federal, { city, force });
    if (force && choice.source !== force.use) problems.push(`known.mjs: the source ${force.use} is not used at ${spot(s.points[s.points.length >> 1])} for ${s.services.map(i => nameOf(lines[i])).join(', ')}: ${choice.why}`);
    const [points] = simplifyPieces([choice.points], TOLERANCE[s.kind]);
    if (points.length < 2) continue;           // shorter than the steps
    const drift = Math.max(compare(points, choice.points).worst, compare(choice.points, points).worst);
    if (drift > LIMIT[s.kind]) problems.push(`${s.services.map(i => nameOf(lines[i])).join(', ')}: a stretch is ${Math.round(drift)} m from its source near ${spot(points[0])}, more than ${LIMIT[s.kind]} m`);
    const { stats } = choice, measured = !city && stats ? { median: stats.median, worst: stats.worst, worstAt: stats.worstAt, against: 'federal network' } : besideShapes(s.points, s.services.flatMap(i => indexes[i]));
    numbers.set(s.id, stretches.length);
    stretches.push({ id: stretches.length, layer: s.layer, services: s.services.toSorted((a, b) => a - b), points, source: choice.source, why: choice.why, stats: measured });
  }

  const pieces = new Map(), ends = [];
  lines.forEach((_, i) => {
    const used = new Set(), list = [];
    for (const ids of assemble(i, routes, raw)) {
      let piece = null;
      for (const id of ids.filter(id => numbers.has(id)).map(id => numbers.get(id))) {
        if (used.has(id)) { piece = null; continue; }
        used.add(id);
        if (!piece) list.push(piece = []);
        piece.push(id);
      }
    }
    pieces.set(i, list);
    ends.push(looseEnds([...used].map(id => stretches[id].points)).map(at => ({ at, away: shapes[i].stations.reduce((d, s) => Math.min(d, metres(s, at)), Infinity) })).filter(e => e.away > FAR_END));
  });
  problems.push(...endProblems(lines, ends, trackEnds), ...straightProblems(lines, stretches, straight));
  return { stretches, pieces, gaps, problems };
}
