// Puts the lines of the US map on shared stretches of track: finds the mapped track each line runs on, cuts it into stretches that are
// drawn once per layer, and chooses a source for each stretch. Points are [lon, lat] in degrees; lengths are in metres.
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { assemble, edgeId, stretchesOf } from '../routes/network.mjs';
import { dropZigzags, looseEnds, piecesFrom, thin } from '../routes/pieces.mjs';
import { dropDeadEnds, joinEnds, mergeStretches, trimEnds } from '../routes/tidy.mjs';
import { angle, cut, follow, heap, joinSections, lineIndex, lookFrom, trackGraph } from '../routes/trace.mjs';
import { endStation, stationsOn } from './assign.mjs';
import { besideShapes, chooseSources, LIMIT, withPoints } from './sources.mjs';

const DEGREE = 111195;                  // metres in one degree of latitude
const PARALLEL = { city: 20, long: 30 };                                       // tracks this close become one stretch (ruling R13)
const NEAR = 1000;                      // an Amtrak station this close to a route is on it, as in assign.mjs
const CORRIDOR = 300;                   // mapped track this far from a shape may be followed, as in trace.mjs
const SERVED = 50;                      // a station this close to a shape must not lose its track
const FILL = 200;                       // a part of a shape is followed from this length on
const CHANGE = 400, PATCH = 2000;       // past a break the track is looked for from this far before it, by a part of the shape this long
const SHORTER = 0.7;                    // mapped track is at least this much of the length of the shape it follows
const CLOSE = [100, 50, 30];            // track this close to a shape is preferred, tried from the widest: from half to half, down to where tracks on a long
                                        // line count as one
const SCRAP = 0.1;                      // of the way that closer track sets right, this much of it may be missing
const ASTRAY = 200, ASTRAY_RUN = 300;   // a line this far from its own shape for this long is a problem: wide enough for the bends that coarse shapes cut,
                                        // and shorter than the way between two stations, so that the track of another line shows
const OWN = { city: 25, long: 45 }, OWN_RUN = 250;    // merging may put a line this far from its own mapped track, for so long over the limit (ruling R39)
const BESIDE = 25;                      // a shape this close to mapped track lies on it
const LONG_FILL = 500, GENTLE = 4;      // a longer break is a problem; the shape fills it from this many times the distance to the track
const TAIL = 3000;                      // the shape goes on up to this far past the end of the mapped track
const WRONG_SHAPE = 1.3;                // or mapped track does that is at most this many times as long
const FAR_END = 400, SAME_END = 150;    // a track end this far from a station needs an entry in known.mjs, which may be this far from it
const STOP = 150;                       // how far a stop of a route relation may be from the track
const DEAD_END = 2500, SLIP = 2000;     // a dead end up to this long goes unless a station needs it; ends of Amtrak's shapes this close are a slip
const PAST = 1500, AT_STATION = 150;    // shapes run on this far past the last station to turn or wait, by 1.2 km at most where that was looked at; what
                                        // is longer needs an entry in known.mjs. A station is on a line this close to it
const DETOUR = 3, SLACK = 5000;         // the track between two stops may be this many times the straight way, and this much more
const MARGIN = 0.3;                     // degrees around the stops of a relation where its track is looked for
const TURN = 30;                        // a line turns back where the ways on either side are fewer than this many degrees apart, as in trace.mjs
const HAIRPIN = 50, BACK = 10;          // one that goes back this close beside itself for longer than that, or is farther off its shape, shows on the map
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
// How much dearer a mapped track is for a line of these modes: 1 if it fits. Track that is being built is never used. The feeds call some
// lines another kind than OpenStreetMap, so track of another kind is only dearer, but Amtrak's trains never run on a subway or a tramway.
export function wantFor(modes) {
  const fits = new Set(modes.flatMap(m => TAGS[m] ?? []));
  return ({ tags: t }) => {
    const fit = fits.has(t.railway ?? t['disused:railway']);
    if (t.railway === 'construction' || t.railway === 'platform' || !fit && modes.includes('amtrak')) return Infinity;
    return (fit ? 1 : 3) * (t.service ? 3 : 1) * (['industrial', 'tourism'].includes(t.usage) ? 3 : 1) * (t.railway === 'abandoned' ? 10 : 1);
  };
}

const low = text => text.toLowerCase(), words = text => ` ${low(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

// The route relations that an OpenStreetMap take {name, operator?, network?, ref?} means: those whose name holds the take's name as whole
// words, in any case, and whose operator and network hold the take's and whose ref is the take's, where it gives them. A relation without a
// name is found by its ref and network.
export function relationsFor(take, relations) {
  return relations.filter(r => (!take.name || words(r.name).includes(words(take.name))) && (!take.ref || r.ref === take.ref)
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

// The ways with a point in the box round the spots, `margin` degrees wider on each side.
function waysIn(ways, spots, margin) {
  const [w, e, s, n] = [0, 1].flatMap(k => [Math.min(...spots.map(p => p[k])) - margin, Math.max(...spots.map(p => p[k])) + margin]);
  return ways.filter(way => way.points.some(p => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n));
}

// The shapes of a line's OpenStreetMap takes, from the stops of their route relations, and all those stops. A funicular whose relation has
// no stops takes the track of its name, with a station at each end.
function shapesFromRelations(entry, relations, ways, problems) {
  const shapes = [], stations = [], modes = [];
  for (const take of entry.osm ?? []) {
    const found = relationsFor(take, relations);
    if (!found.length) problems.push(`${nameOf(entry)}: no OpenStreetMap route relation ${JSON.stringify(take)}`);
    for (const { id, name, route, stops } of found) {
      const named = route === 'funicular' && stops.length < 2 ? ways.filter(way => way.tags.railway === route && words(way.tags.name ?? '') === words(name)).map(way => way.points) : [];
      if (named.length) { shapes.push(...named); stations.push(...looseEnds(joinSections(named))); modes.push(route); continue; }
      if (stops.length < 2) { problems.push(`${nameOf(entry)}: relation ${id} (${name}) has too few stops to find its track`); continue; }
      const local = waysIn(ways, stops.map(p => p.at), MARGIN);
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

// The mapped track between two spots as a section from the one to the other, or null if there is none or it makes a detour.
function trackBetween(a, b, ways, modes) {
  const local = withPoints(withFeet(waysIn(ways, [a, b], MARGIN / 6), [a, b], STOP), new Set()), { points } = alongStops(trackGraph(local), [{ at: a }, { at: b }], wantFor(modes));
  return points && lengthOf(points) < 1.5 * metres(a, b) + FILL ? [a, ...points, b].filter((p, k, all) => !k || key(p) !== key(all[k - 1])) : null;
}

// Amtrak's shapes have slips where the track goes on: two loose ends, each the nearest to the other, up to SLIP metres apart, at least one of
// them away from every station. Returns {pieces, slips}: the pieces with the mapped track between such ends, or a straight section where that
// makes a detour, and each such link as {metres, from, to, filled}.
function closeSlips(pieces, stations, ways) {
  const ends = looseEnds(pieces), far = p => stations.every(s => metres(s, p) > FAR_END);
  const nearestTo = p => ends.filter(q => q !== p).reduce((a, b) => a && metres(a, p) <= metres(b, p) ? a : b, null);
  const links = [], slips = [];
  for (const [i, a] of ends.entries()) {
    const b = nearestTo(a);
    if (b && metres(a, b) <= SLIP && nearestTo(b) === a && ends.indexOf(b) > i && (far(a) || far(b))) {
      const track = trackBetween(a, b, ways, ['amtrak']);
      links.push(track ?? [a, b]);
      slips.push({ metres: lengthOf(links.at(-1)), from: a, to: b, filled: track ? 'mapped track' : 'straight section' });
    }
  }
  return { pieces: links.length ? joinSections([...pieces, ...links]) : pieces, slips };
}

// The pieces with the mapped track from a loose end near `from` on to `to`, for each known extension. One that fits nothing throws.
function extended(pieces, extensions, ways, modes) {
  for (const { from, to } of extensions) {
    const end = looseEnds(pieces).find(p => metres(p, from) < SAME_END), track = end && trackBetween(end, to, ways, modes);
    if (!end) throw new Error(`no track ends at ${from}`);
    if (!track) throw new Error(`no mapped track from ${from} to ${to}`);
    pieces = joinSections([...pieces, track.slice(0, -1)]);
  }
  return pieces;
}

// What one line runs on: {pieces, cuts, modes, stations, timetable}. stations are the stops of its agencies and relations and, for Amtrak,
// the Amtrak stations; which of them the line serves is not known yet. timetable: whether the pieces come from the official shapes.
function shapeOf(given, official, ways, { breaks, spurs, extensions, runs: wrong, shapes }, problems) {
  // The official shape of some lines is known to be wrong. They follow their route relation.
  const other = shapes.filter(k => k.type === given.type && k.en === given.en).map(k => k.take), entry = other.length ? { ...given, services: given.services.map(s => ({ ...s, shape: [] })), osm: other } : given;
  const services = entry.services ?? [], agencies = new Set(services.map(s => s.agency)), amtrak = agencies.has('Amtrak');
  const drawn = shapesFromRelations(entry, official.relations ?? [], ways, problems), long = list => list.filter(s => s.length > 1);
  const whole = long(services.filter(s => s.mode === 'amtrak').flatMap(s => s.shape)), all = long([...services.filter(s => s.mode !== 'amtrak').flatMap(s => s.shape), ...drawn.shapes]);
  const mine = list => list.filter(k => k.type === entry.type && k.en === entry.en), bad = mine(wrong).map(k => [...whole, ...all].filter(run => nearest(k.near, run).metres < SERVED)), [sections, runs] = [whole, all].map(list => list.filter(run => !bad.flat().includes(run)));
  mine(wrong).forEach((k, i) => { if (!bad[i].length) problems.push(`known.mjs: ${nameOf(entry)}: no run passes ${spot(k.near)}`); });
  const stations = [...(official.stops ?? []).filter(s => agencies.has(s.agency)), ...(amtrak ? official.amtrakStations : [])].map(s => s.at).concat(drawn.stations);
  const result = { pieces: [], cuts: [], slips: [], modes: [...services.map(s => s.mode), ...drawn.modes], stations, timetable: services.length > 0 && !other.length };
  if (!sections.length && !runs.length) { problems.push(`${nameOf(entry)}: no route`); return result; }
  const indexes = [...sections, ...runs].map(s => lineIndex(s, SERVED)), serve = stations.filter(p => indexes.some(index => index(p, true)));
  // A correction that fits nothing throws. The line then stays as it is, with the problem.
  try { result.pieces = joinShapes(sections, runs, { breaks: mine(breaks), spurs: mine(spurs), serve }); }
  catch (err) { problems.push(`known.mjs: ${nameOf(entry)}: ${err.message}`); result.pieces = joinShapes(sections, runs, { serve }); }
  if (amtrak) Object.assign(result, closeSlips(result.pieces, stations, ways));
  const slipProblems = pieces => { for (const { metres: gap, from, to, filled } of result.slips) if (filled === 'straight section' && pieces.some(p => nearest(from, p).metres < 1)) problems.push(`${nameOf(entry)}: a slip in its shape is closed by a straight section of ${Math.round(gap)} m from ${spot(from)} to ${spot(to)}`); };
  try { result.pieces = extended(result.pieces, mine(extensions), ways, result.modes); } catch (err) { problems.push(`known.mjs: ${nameOf(entry)}: ${err.message}`); }
  if (!entry.end) { slipProblems(result.pieces); return result; }
  const on = services.flatMap(s => stationsOn(s, official.amtrakStations)), end = services.map(s => endStation(s, official.amtrakStations, entry.end)).find(s => s);
  if (!end) { problems.push(`${nameOf(entry)}: its end ${entry.end} is not a US station on it, so it is not drawn`); return { ...result, pieces: [] }; }
  const cut = cutAtEnd(result.pieces, end.at, on.filter(s => s !== end && s.code !== end.code).map(s => s.at));
  slipProblems(cut.pieces);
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

// The mapped track along the part of a piece from `start` to `length` metres, looking no farther than `corridor` metres from it: a list of
// {points, gaps, from, to, corridor}, part by part where it has no unbroken track. With `exact` a part also has to start and end beside its part of
// the piece.
function partsWithin(graph, piece, want, corridor, start, length, exact = false) {
  const parts = [], find = (from, to) => {
    const along = to - from > 1 ? cut(piece, from, to) : null, found = along && follow(graph, along, { want, corridor });
    if (found && exact && [0, -1].some(k => metres(found.points.at(k), along.at(k)) > CLOSE[1])) return null;
    // On a loop it may find a short round at the start alone.
    return found && lengthOf(found.points) > SHORTER * (to - from) - FILL ? { ...found, from, to, corridor } : null;
  };
  for (let from = start; from === start || length - from > FILL;) {
    const whole = find(from, length);
    if (whole) { parts.push(whole); break; }
    // The longest part that can be followed from here, and the next spot from where it goes on.
    let good = from, bad = length;
    while (bad - good > FILL / 2) { const middle = (good + bad) / 2; if (find(from, middle)) good = middle; else bad = middle; }
    if (good - from > FILL) parts.push(find(from, good));
    let next = Math.max(from + FILL, good - CHANGE);
    while (next < length && !(next + PATCH < length ? find(next, next + PATCH) : find(next, length))) next += FILL / 2;
    from = next;
  }
  return parts;
}

// The mapped track along a piece, part by part where it is broken. That happens where the track is not mapped, where the shape is far from
// it, and where a line changes to the track beside it over a crossover, which is not downloaded. The unbroken track of another line may then
// lead on within reach. So where a part leaves the shape, the track close to the shape takes its place, unless that is missing for longer
// than the part is away. That is done for each distance of CLOSE in turn. At the smaller ones the shape may be as wrong as the track, so there
// no more than SCRAP of that may be missing.
function trackParts(graph, piece, want) {
  const place = lineIndex(piece, CORRIDOR), size = lengthOf(piece);
  // A short loop through streets beside each other: looking farther off, or stopping short, could lead there and back through one of them.
  if (size < TAIL && metres(piece[0], piece.at(-1)) < size / 2) {
    // A ring whose shape stops just short of its start is closed, or the track would stay open there, too.
    const round = metres(piece[0], piece.at(-1)) <= PARALLEL.long ? [...piece, piece[0]].filter((p, i, all) => !i || key(p) !== key(all[i - 1])) : piece;
    const near = partsWithin(graph, round, want, CLOSE.at(-1), 0, lengthOf(round), true);
    if (near.length && !awayFrom([piece], near.map(p => p.points), CLOSE[1]).some(run => run.metres > FILL)) return near;
  }
  let parts = partsWithin(graph, piece, want, CORRIDOR, 0, size);
  for (const reach of CLOSE) parts = parts.flatMap(part => closerParts(graph, piece, want, part, reach, place));
  return parts;
}

// A part of the track along a piece, with the track within `reach` metres of the piece where the part leaves that and there is such track.
function closerParts(graph, piece, want, part, reach, place) {
  const spans = awayFrom([part.points], [piece], reach).filter(run => run.metres > FILL).flatMap(run => {
    const along = run.points.map(p => place(p).along), from = Math.max(part.from, Math.min(...along) - CHANGE), to = Math.min(part.to, Math.max(...along) + CHANGE);
    const near = partsWithin(graph, piece, want, reach, from, to);
    if (!near.length) return [];
    const missing = awayFrom([cut(piece, from, to)], near.map(p => p.points), reach).reduce((sum, r) => sum + r.metres, 0);
    return missing < run.metres * (reach === CLOSE[0] ? 1 : SCRAP) ? [{ from, to, near }] : [];
  }).sort((a, b) => a.from - b.from);
  const list = [], keep = (from, to) => { if (to - from > 1) list.push(...partsWithin(graph, piece, want, part.corridor, from, to)); };
  let done = part.from;
  for (const { from, to, near } of spans) {
    if (from < done) continue;
    keep(done, from);
    list.push(...near);
    done = to;
  }
  if (!list.length) return [part];
  keep(done, part.to);
  return list;
}

// The mapped track along the pieces of a line: {ways, gaps, fills} as servicesOnTrack gives the first two, but with no gaps left: where the
// mapped track is broken or stops short, the shape fills it, or, where the shape is wrong, other mapped track. fills: [{metres, from, to,
// filled}], filled being 'shape' or 'mapped track'. A long break that the shape fills is a problem that says where, unless `right` accepts
// it; so is a piece without track.
function onTrack(entry, { pieces, modes }, graph, right, problems) {
  const want = wantFor(modes), route = { ways: [], gaps: [], fills: [] };
  const fill = (points, shape, gap) => { if (gap > LONG_FILL && !right(points, shape)) problems.push(`${nameOf(entry)}: no mapped track for ${(gap / 1000).toFixed(1)} km from ${spot(points[0])} to ${spot(points.at(-1))}`); };
  for (const piece of pieces) {
    const parts = trackParts(graph, piece, want).flatMap(({ points, gaps }) => {
      // Each jump between loose ends parts the track, too.
      const jumps = new Set(gaps.map(g => key(g.from) + '>' + key(g.to))), split = [[points[0]]];
      for (let i = 1; i < points.length; i++) if (jumps.has(key(points[i - 1]) + '>' + key(points[i]))) split.push([points[i]]); else split.at(-1).push(points[i]);
      return split;
    });
    if (!parts.length && pieces.length > 1 && lengthOf(piece) <= FILL) continue;       // a scrap of the shape
    if (!parts.length) { problems.push(`${nameOf(entry)}: no mapped track for ${(lengthOf(piece) / 1000).toFixed(1)} km from ${spot(piece[0])} to ${spot(piece.at(-1))}`); continue; }
    const line = parts.reduce((before, next) => {
      const { track, inner, after } = joined(before, next, piece), from = track.at(-1), gap = lengthOf([from, ...inner, after[0]]);
      const on = gap > PARALLEL.long ? goesOn(graph, piece, want, track, after, OWN[isCity(entry.type) ? 'city' : 'long']) : null;
      if (on) return on;
      // A long break with mapped track between its ends, about as long: there the shape is wrong.
      const found = gap > LONG_FILL ? alongStops(graph, [{ at: from }, { at: after[0] }], want).points : null, mapped = found && lengthOf(found) < WRONG_SHAPE * gap + FILL;
      if (gap > PARALLEL.long) route.fills.push({ metres: gap, from, to: after[0], filled: mapped ? 'mapped track' : 'shape', points: [from, ...inner, after[0]] });
      if (mapped) return [...track, ...found, ...after];
      fill([from, ...inner, after[0]], inner, gap);
      return [...track, ...inner, ...after];
    });
    // The mapped track may stop short of an end of the shape.
    for (const first of [true, false]) {
      const shape = first ? piece.toReversed() : piece, last = lengthOf(shape), end = first ? line[0] : line.at(-1);
      if (nearest(shape.at(-1), line).metres < FILL) continue;
      const rest = cut(shape, Math.max(0, last - TAIL), last), foot = nearest(end, rest), left = lengthOf(rest) - foot.along, tail = cut(rest, foot.along + Math.min(GENTLE * foot.metres, left / 2), last), gap = metres(end, tail[0] ?? end) + lengthOf(tail);
      if (tail.length < 2 || foot.metres > CORRIDOR) {
        const missing = last - nearest(end, shape).along;
        if (missing > LONG_FILL) problems.push(`${nameOf(entry)}: no mapped track for ${(missing / 1000).toFixed(1)} km from ${spot(end)} to ${spot(shape.at(-1))}, the end of its shape`);
        continue;
      }
      route.fills.push({ metres: gap, from: end, to: tail.at(-1), filled: 'shape', points: [end, ...tail] });
      fill([end, ...tail], tail, gap);
      if (first) line.unshift(...tail.toReversed()); else line.push(...tail);
    }
    for (const way of [line, ...skippedLoops(graph, piece, want, line)]) for (let i = 1; i < way.length; i++) if (key(way[i - 1]) !== key(way[i])) route.ways.push(edgeId(way[i - 1], way[i]));
  }
  return route;
}

// The mapped track of the loops of a piece that `line`, the track found along it, leaves out: a terminus where the trains turn round, which the
// short way across cuts off.
function skippedLoops(graph, piece, want, line) {
  const found = [];
  let run = 0;
  const points = withPoints([{ points: piece }], new Set(), 50)[0].points, at = new Map(points.map((p, i) => [p, run += i ? metres(points[i - 1], p) : 0]));
  for (const { metres: size, points: away } of awayFrom([points], [line], OWN.long)) {
    if (size <= FILL || metres(away[0], away.at(-1)) > size / 2) continue;
    found.push(...partsWithin(graph, piece, want, CLOSE.at(-1), Math.max(0, at.get(away[0]) - FILL), Math.min(run, at.get(away.at(-1)) + FILL)).map(p => p.points));
  }
  return found;
}

// Two parts of a line's track that a gap lies between, as one, if there is no need to cross it: the one track goes on, though farther from the
// piece, to where it meets the other, or else to where it comes nearest to it, beside it. Of the two tracks the one with the shorter way to there
// goes on. Or null, also if the other track lies on the piece where this one is over `limit` metres off it, or does not run along with this one.
function goesOn(graph, piece, want, before, after, limit) {
  const extend = (a, b) => {
    const goal = cut(b, 0, TAIL).at(-1), way = goal && alongStops(graph, [{ at: a.at(-1) }, { at: goal }], want).points;
    if (!way || metres(way[0], a.at(-1)) > 1 || way.length > 1 && a.length > 1 && key(way[1]) === key(a.at(-2))) return null;
    const away = way.map(p => nearest(p, b).metres), meets = away.findIndex(d => d < 1), least = Math.min(...away), end = meets < 0 ? away.indexOf(least) : meets, on = way.slice(0, end + 1), along = nearest(way[end], b).along;
    if (least > PARALLEL.long || awayFrom([cut(b, 0, along)], [on], CLOSE[0]).length || awayFrom([on], [piece], CORRIDOR).length) return null;
    // As long as what it takes the place of: no detour, and nothing is lost.
    const size = lengthOf(on), instead = metres(a.at(-1), b[0]) + along;
    if (size > WRONG_SHAPE * instead || instead > WRONG_SHAPE * size) return null;
    const left = awayFrom([on], [piece], limit).map(run => ({ ...run, points: run.points.map(p => nearest(p, piece).point) }));
    if (left.some(run => onMapped(run, [{ points: b }], () => 1).some(part => part.metres > OWN_RUN))) return null;
    // Nor back the way it came: up a branch and down the next one.
    const rest = b.slice(b.length - cut(b, along, Infinity).length + 1), behind = a.slice(-200, -1), turns = turnsIn([...behind, ...on, ...rest.slice(0, 200)]);
    if (turns.some(i => i >= behind.length && i < behind.length + on.length)) return null;
    return { metres: size, a: [...a, ...on.slice(1)], b: rest };
  };
  const forward = extend(before, after), back = extend(after.toReversed(), before.toReversed());
  if (forward && !(back?.metres < forward.metres)) return [...forward.a, ...forward.b];
  return back ? [...back.b.toReversed(), ...back.a.toReversed()] : null;
}

// How to go from one part of a line's track to the next: the first without what lies beside the second, and the points of the shape between.
function joined(before, after, piece) {
  let track = before = closer(before, piece);
  after = closer(after.toReversed(), piece).reverse();
  // The two may lie beside each other for a while. The change is then where the next one starts, also between two points of the track if those
  // are too far away or would lead back.
  const near = before.slice(-200), away = near.map(p => metres(p, after[0])), least = away.indexOf(Math.min(...away)), foot = nearest(after[0], near), start = before.slice(0, before.length - near.length);
  if (away[least] <= PARALLEL.long) track = [...start, ...near.slice(0, least + 1)];
  if (foot.metres <= PARALLEL.long && (away[least] > PARALLEL.long || turnsIn([...near.slice(0, least + 1), ...after.slice(0, 200)]).some(i => i === least || i === least + 1))) track = [...start, ...cut(near, 0, foot.along)];
  const [a, b] = [track.at(-1), after[0]].map(p => nearest(p, piece)), inner = [];
  let run = 0;
  for (let i = 1; i < piece.length; i++) {
    run += metres(piece[i - 1], piece[i]);
    if (run > a.along + GENTLE * a.metres && run < b.along - GENTLE * b.metres) inner.push(piece[i]);
  }
  return { track, inner, after };
}

// A part of the track without the last of it that has already left the shape: before a break the track may lead off on to another line.
function closer(track, piece) {
  const at = lineIndex(piece, PARALLEL.long);
  let n = track.length, run = 0;
  for (; n > 1 && run < PATCH; n--) { if (at(track[n - 1], true)) return track.slice(0, n); run += metres(track[n - 1], track[n - 2]); }
  return track;
}

// Where lines are more than `limit` metres from every one of the others: [{metres, worst, points}], one for each run of spots that are.
function awayFrom(lines, others, limit) {
  const indexes = others.map(line => lineIndex(line, CORRIDOR)), runs = [];
  for (const line of lines) {
    let run = null;
    for (const p of withPoints([{ points: line }], new Set(), 50)[0].points) {
      const seen = Math.min(...indexes.map(find => find(p, true)?.metres ?? Infinity)), away = seen < Infinity ? seen : Math.min(...indexes.map(find => find(p).metres));
      if (away <= limit) { run = null; continue; }
      if (!run) runs.push(run = { metres: 0, worst: 0, points: [] });
      if (run.points.length) run.metres += metres(run.points.at(-1), p);
      run.worst = Math.max(run.worst, away);
      run.points.push(p);
    }
  }
  return runs;
}

// Returns a function that gives how far a spot is from the nearest of those ways that `fits` accepts, or Infinity if none is within `reach` metres.
function distanceTo(ways, reach) {
  const size = reach / DEGREE * 2, cells = new Map(), cell = (x, y) => (x + 1e6) * 4e6 + y + 1e6, squares = ([x, y]) => [Math.floor(x / size), Math.floor(y / size)];
  for (const way of ways) for (let i = 1; i < way.points.length; i++) {
    const [[a, b], [c, d]] = [way.points[i - 1], way.points[i]].map(squares);
    for (let x = Math.min(a, c); x <= Math.max(a, c); x++) for (let y = Math.min(b, d); y <= Math.max(b, d); y++) {
      const k = cell(x, y);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push({ way, i });
    }
  }
  return (p, fits) => {
    const [x, y] = squares(p), wide = Math.ceil(1 / Math.cos(rad(p[1])));
    let best = Infinity;
    for (let i = -wide; i <= wide; i++) for (let j = -1; j <= 1; j++) for (const { way, i: k } of cells.get(cell(x + i, y + j)) ?? []) if (fits(way)) best = Math.min(best, nearest(p, [way.points[k - 1], way.points[k]]).metres);
    return best <= reach ? best : Infinity;
  };
}

// Problems where a stretch from OpenStreetMap lies farther from every mapped track of its kind than merging can put it, and the shape does not
// fill a break there. fills: Map(number of the line -> its breaks, as onTrack gives them); modes: of each line.
export function offMapped(lines, stretches, ways, fills, modes) {
  const away = distanceTo(ways, CORRIDOR), problems = [];
  for (const { services, layer, source, points } of stretches) {
    if (source !== 'osm') continue;
    const limit = PARALLEL[isCity(layer) ? 'city' : 'long'], want = wantFor(services.flatMap(i => modes[i])), known = new Map(), fits = way => { if (!known.has(way)) known.set(way, want(way) < Infinity); return known.get(way); };
    const filled = services.flatMap(i => fills.get(i) ?? []).filter(f => f.filled === 'shape').map(f => lineIndex(f.points, limit));
    let run = null;
    const runs = [], spots = withPoints([{ points }], new Set(), 25)[0].points;
    for (const p of spots) {
      const far = away(p, fits);
      if (far <= limit || filled.some(find => find(p, true))) { run = null; continue; }
      if (!run) runs.push(run = { worst: 0, at: p, metres: 0, last: p });
      run.metres += metres(run.last, p); run.last = p;
      if (far > run.worst) { run.worst = far; run.at = p; }
    }
    for (const { worst, at, metres: size } of runs) problems.push(`${services.map(i => nameOf(lines[i])).join(', ')}: drawn from OpenStreetMap, but ${worst < Infinity ? `up to ${Math.round(worst)}` : `over ${CORRIDOR}`} m from mapped track of its kind for ${Math.round(size)} m, at ${spot(at)}`);
  }
  return problems;
}

// The parts of a run of spots, as awayFrom gives it, that lie on mapped track which fits the line.
function onMapped({ points, worst }, ways, want) {
  const tracks = waysIn(ways, points, CELL / 2).filter(w => want(w) < 3).map(w => lineIndex(w.points, BESIDE)), parts = [];
  let part = null;
  for (const p of points) {
    if (!tracks.some(find => find(p, true))) { part = null; continue; }
    if (!part) parts.push(part = { metres: 0, worst, points: [] }); else part.metres += metres(part.points.at(-1), p);
    part.points.push(p);
  }
  return parts;
}

// Where a line is not where its own shape is: `drawn` its stretches, `shape` its pieces, `left` the track that was left out on purpose.
// Problems are where the two are far apart, and where the shape lies on mapped track in `ways` that fits (`want`) but the line is drawn
// farther from it than merging puts it. A run that `moved` names is right, up to the distance `most` there; the entries used are marked.
// Returns {problems, undrawn}: undrawn are the parts of the shape that the line is not on, {metres, worst, at}.
function astray(entry, drawn, shape, left, { ways, want, moved, used }) {
  const known = moved.filter(k => k.why && k.type === entry.type && k.en === entry.en);
  const wrong = (runs, text) => runs.flatMap(run => {
    const fits = known.filter(k => k.whole || run.worst <= k.most && run.points.some(p => metres(p, k.near) < SAME_END));
    for (const k of fits) used.add(k);
    return fits.length ? [] : [`${nameOf(entry)}: ${text(run)}, at ${spot(run.points[run.points.length >> 1])}`];
  });
  const long = runs => runs.filter(run => run.metres > ASTRAY_RUN), off = awayFrom(shape, [...drawn, ...left], OWN.long);
  return {
    undrawn: off.filter(run => run.metres > FILL).map(run => ({ metres: run.metres, worst: run.worst, at: run.points[run.points.length >> 1] })),
    problems: [...wrong(long(awayFrom(drawn, shape, ASTRAY)), r => `it is drawn up to ${Math.round(r.worst)} m from its own shape for ${Math.round(r.metres)} m`),
      ...wrong(long(awayFrom(shape, [...drawn, ...left], ASTRAY)), r => `its shape is up to ${Math.round(r.worst)} m from what is drawn for ${Math.round(r.metres)} m`),
      ...wrong(off.filter(run => run.metres > OWN_RUN).flatMap(run => onMapped(run, ways, want)).filter(run => run.metres > OWN_RUN),
        r => `there is mapped track along its shape for ${Math.round(r.metres)} m, but it is drawn up to ${Math.round(r.worst)} m away`)],
  };
}

// How far the stretches of a line are from its own mapped track, `route` as onTrack gives it, looking both ways: {worst, worstAt, over}, over being the
// metres that are farther away than the limit.
export function offTrack(route, stretches, limit = Infinity) {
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
  const all = [[drawn, own], [lines, there]].map(([list, index]) => list.map(p => besideShapes(p, index, limit)).filter(Boolean));
  const { worst, worstAt } = all.flat().reduce((a, b) => b.worst > a.worst ? b : a, { worst: 0, worstAt: null });
  return { worst, worstAt, over: Math.max(...all.map(list => list.reduce((sum, m) => sum + m.over, 0))) };
}

// Whether merging put a line of this kind, 'city' or 'long', too far from its own mapped track. worst and over: as offTrack gives them, the metres
// counted whole (rulings R39 and R41).
export const strays = (kind, { worst, over }) => worst > OWN[kind] || Math.round(over) > OWN_RUN;

// The numbers of the points where a line turns back sharply.
const turnsIn = points => points.flatMap((p, i) => i && i + 1 < points.length && angle(p, lookFrom(points, i, -1), lookFrom(points, i, 1)) < TURN ? [i] : []);

// Lines as long as they go: joined wherever just two ends meet, also where that goes back the way it came, which joinSections leaves apart.
function chains(lines) {
  const list = new Set(lines.filter(l => l.length > 1).map(l => l.slice())), at = new Map(), ends = l => [key(l[0]), key(l.at(-1))];
  for (const l of list) for (const k of ends(l)) { if (!at.has(k)) at.set(k, []); at.get(k).push(l); }
  for (const [k, here] of at) {
    const [a, b] = here;
    if (here.length !== 2 || a === b) continue;
    const one = [...(key(a.at(-1)) === k ? a : a.toReversed()), ...(key(b[0]) === k ? b : b.toReversed()).slice(1)];
    list.delete(a); list.delete(b); list.add(one);
    for (const e of ends(one)) { const there = at.get(e); there.forEach((l, i) => { if (l === a || l === b) there[i] = one; }); }
  }
  return [...list];
}

// Where a line doubles back though no train turns there: it has no station near, and its timetable shape does not turn back there. shapes: {pieces,
// stations, timetable} of each line, as shapeOf gives them; pieces that are not from a timetable prove nothing.
// Returns [{line, at, metres, large}]: metres is how far the line goes back beside itself or, if that is more, how far off its shape it turns, and
// large whether that shows.
export function hairpins(lines, stretches, shapes) {
  return lines.flatMap((entry, line) => {
    const { pieces, stations, timetable } = shapes[line], known = [...stations, ...chains(timetable ? pieces : []).flatMap(p => turnsIn(p).map(i => p[i]))];
    return chains(stretches.filter(s => s.services.includes(line)).map(s => s.points)).flatMap(points => turnsIn(points).filter(i => known.every(p => metres(p, points[i]) > AT_STATION)).map(i => {
      const [back, on] = [points.slice(0, i + 1).toReversed(), points.slice(i)].map(way => withPoints([{ points: cut(way, 0, SLIP) }], new Set(), 5)[0].points), other = lineIndex(on, BACK);
      const apart = back.findIndex(p => !(other(p, true)?.metres <= BACK)), size = Math.max(lengthOf(apart < 0 ? back : back.slice(0, apart)), Math.min(...pieces.map(p => nearest(points[i], p).metres)));
      return { line, at: points[i], metres: size, large: size > HAIRPIN };
    }));
  });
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

// The ways, and one more for each known link between two of them. One that does not start and end at a point of the mapped track is a problem.
function withLinks(ways, links, problems) {
  const on = p => ways.some(way => way.points.some(q => key(q) === key(p)));
  return [...ways, ...links.filter(({ from, to }) => {
    const off = [from, to].filter(p => !on(p));
    problems.push(...off.map(p => `known.mjs: a link has no mapped track at ${spot(p)}`));
    return !off.length;
  }).map(({ from, to }, i) => ({ id: -1 - i, points: [from, to], tags: { railway: 'rail' } }))];
}

// The routes of all lines. lines: entries as assign gives them (entriesFor). official: what readOfficial gives, with the route relations of
// readRelations as `relations`. ways: OpenStreetMap's, from readWays. known: the tables of tables/known.mjs.
// Returns stretches: [{id, layer, services: numbers of the lines on it, points, source, why, stats, parts}], the points simplified and in
// steps of 0.00001 degree; pieces: Map(number of the line -> its stretches' ids in order, one list per piece, each stretch once); gaps:
// Map(number of the line -> the breaks in its mapped track, {metres, from, to, filled}), which are drawn along what fills them; dropped:
// Map(number of the line -> {at, metres, past, lines}, the track of its shape that is left out from the loose end `at`: dead ends, and, where past
// is true, what runs on past the last station; lines: its points); slips: Map(number of the line -> the slips of its shape that were closed,
// {metres, from, to, filled}); undrawn: Map(number of the line -> the other parts of its shape that it is not drawn on, {metres, worst, at}, worst
// being how far away it is drawn); hairpins: where lines double back, as hairpins gives them; and the problems.
// parts: a long stretch chooses its source between stations, {source, why, stats, metres} each; source, why and stats are of the worst.
// stats: how far the two sources are apart {median, worst, worstAt, against}, or null if only OpenStreetMap has the stretch.
export function routesFor(lines, official, mapped, { links = [], breaks = [], spurs = [], extensions = [], runs = [], shapes: wrong = [], fills = [], moved = [], overruns = [], turns = [], straight = [], trackEnds = [], sources = [] } = {}) {
  const problems = [], ways = withLinks(mapped, links, problems), shapes = lines.map(entry => shapeOf(entry, official, ways, { breaks, spurs, extensions, runs, shapes: wrong }, problems));
  for (const k of [...breaks, ...spurs, ...extensions, ...runs, ...wrong, ...fills, ...moved, ...overruns]) if (!lines.some(l => l.type === k.type && l.en === k.en)) problems.push(`known.mjs: ${nameOf(k)} is not a line`);
  const near = waysNear(ways, shapes.flatMap(s => s.pieces)), added = new Set(), graph = trackGraph(withPoints(withFeet(near, shapes.flatMap(s => s.cuts), CORRIDOR), added));
  const routes = new Map(), gaps = new Map(), used = new Set();
  // Whether the shape may fill a long break: where it runs along the federal network, or where that is known. points: the whole filling;
  // shape: the points of it that are on the shape.
  const right = entry => (points, shape) => {
    const federal = waysIn(official.network, points, 0.05).map(line => lineIndex(line.points, LIMIT.long));
    if (shape.length > 1 && withPoints([{ points: shape }], new Set())[0].points.every(p => federal.some(find => find(p, true)))) return true;
    const known = fills.filter(k => k.why && k.type === entry.type && k.en === entry.en && nearest(k.near, points).metres < SAME_END);
    for (const k of known) used.add(k);
    return known.length > 0;
  };
  lines.forEach((entry, i) => {
    const route = onTrack(entry, shapes[i], graph, right(entry), problems);
    gaps.set(i, route.fills);
    if (route.ways.length) routes.set(i, route);
  });
  for (const k of fills) if (!used.has(k)) problems.push(`known.mjs: ${nameOf(k)} has no break to fill at ${spot(k.near)}`);
  for (const { from, to } of links) if (![...routes.values()].some(route => route.ways.includes(edgeId(from, to)))) problems.push(`known.mjs: no line takes the link from ${spot(from)} to ${spot(to)}`);

  const layerOf = i => lines[i].type, raw = [], cutOff = new Set(), dropped = new Map(lines.map((_, i) => [i, []]));
  const servedAt = i => isCity(layerOf(i)) ? SERVED : AT_STATION;
  // A dead end stays if it ends at a station, if it alone passes one, or if it is known.
  const needed = (i, way, end, rest) => shapes[i].stations.some(s => metres(s, end) <= FAR_END || way.some(p => nearest(s, p).metres <= servedAt(i)) && rest.every(p => nearest(s, p).metres > servedAt(i)))
    || trackEnds.some(k => k.type === lines[i].type && k.en === lines[i].en && metres(k.at, end) < SAME_END);
  for (const [kind, city] of [['long', false], ['city', true]]) {
    const some = new Map([...routes].filter(([i]) => isCity(layerOf(i)) === city));
    const joined = joinEnds(joinEnds(stretchesOf(some, layerOf, { parallel: PARALLEL[kind] }), LIMIT[kind]), PARALLEL[kind]);
    // Merging tracks side by side must not put a line on track it does not run on, or leave some of its own out.
    for (const [i, route] of some) {
      const { worst, worstAt, over } = offTrack(route, joined.filter(s => s.services.includes(i)), LIMIT[kind]);
      if (strays(kind, { worst, over })) problems.push(`${nameOf(lines[i])}: its stretches are up to ${worst.toFixed(1)} m from its own mapped track, at ${spot(worstAt)}, and more than ${LIMIT[kind]} m for ${Math.round(over)} m`);
    }
    const tidied = dropDeadEnds(joined, DEAD_END, needed);
    for (const { service, ...d } of tidied.dropped) dropped.get(service).push(d);
    const trimmed = trimEnds(tidied.stretches, i => shapes[i].stations, { far: FAR_END, reach: AT_STATION, longest: (i, end) => {
      const known = overruns.find(k => k.why && k.type === lines[i].type && k.en === lines[i].en && metres(k.at, end) < SAME_END);
      if (known) cutOff.add(known);
      return known ? Infinity : PAST;
    } });
    for (const { service, ...d } of trimmed.trimmed) dropped.get(service).push({ ...d, past: true });
    for (const s of mergeStretches(trimmed.stretches)) raw.push({ ...s, id: raw.length, kind });
  }

  for (const k of overruns) if (!cutOff.has(k)) problems.push(`known.mjs: ${nameOf(k)} has no end past its last station at ${spot(k.at)}`);
  const timetable = shapes.map(shape => shape.timetable ? shape.pieces : []);
  const chosen = chooseSources(raw, { network: official.network, timetable, stations: shapes.map(shape => shape.stations), added, sources, straight, nameOf: i => nameOf(lines[i]) });
  const stretches = chosen.stretches.map(({ edges, kind, ...s }) => ({ ...s, services: s.services.toSorted((a, b) => a - b) }));
  const pieces = new Map(), ends = [];
  lines.forEach((_, i) => {
    const used = new Set(), list = [];
    for (const ids of assemble(i, routes, chosen.stretches)) {
      let piece = null;
      for (const id of ids) {
        if (used.has(id)) { piece = null; continue; }
        used.add(id);
        if (!piece) list.push(piece = []);
        piece.push(id);
      }
    }
    // A short link that joining ends made has no edge of the route: it goes next to a stretch that it meets.
    for (const s of chosen.stretches) if (s.services.includes(i) && !used.has(s.id)) {
      const meets = id => [s.points[0], s.points.at(-1)].some(p => [0, -1].some(k => key(stretches[id].points.at(k)) === key(p))), piece = list.find(p => p.some(meets));
      used.add(s.id);
      if (!piece) { list.push([s.id]); continue; }
      const at = piece.findIndex(meets);
      piece.splice(at === 0 && piece.length > 1 && !meets(piece[1]) ? 0 : at + 1, 0, s.id);
    }
    pieces.set(i, list);
    ends.push(looseEnds([...used].map(id => stretches[id].points)).map(at => ({ at, away: shapes[i].stations.reduce((d, s) => Math.min(d, metres(s, at)), Infinity) })).filter(e => e.away > FAR_END));
  });
  const settled = new Set(), undrawn = new Map();
  lines.forEach((entry, i) => {
    const drawn = pieces.get(i).flat().map(id => stretches[id].points);
    const found = drawn.length ? astray(entry, drawn, shapes[i].pieces, dropped.get(i).flatMap(d => d.lines), { ways: graph.ways, want: wantFor(shapes[i].modes), moved, used: settled }) : { problems: [], undrawn: [] };
    problems.push(...found.problems); undrawn.set(i, found.undrawn);
  });
  for (const k of moved) if (!settled.has(k)) problems.push(`known.mjs: ${nameOf(k)} is not far from its shape${k.near ? ` at ${spot(k.near)}` : ''}`);
  const doubled = hairpins(lines, stretches, shapes), taken = new Set();
  for (const h of doubled) {
    const fits = turns.filter(k => k.why && k.type === lines[h.line].type && k.en === lines[h.line].en && metres(k.near, h.at) < SAME_END);
    for (const k of fits) taken.add(k);
    if (h.large && !fits.length) problems.push(`${nameOf(lines[h.line])}: it doubles back for ${Math.round(h.metres)} m at ${spot(h.at)}, where it has no station and its shape goes on`);
  }
  for (const k of turns) if (!taken.has(k)) problems.push(`known.mjs: ${nameOf(k)} does not double back at ${spot(k.near)}`);
  problems.push(...endProblems(lines, ends, trackEnds), ...offMapped(lines, stretches, graph.ways, gaps, shapes.map(shape => shape.modes)), ...chosen.problems);
  return { stretches, pieces, gaps, slips: new Map(shapes.map((shape, i) => [i, shape.slips])), dropped, undrawn, hairpins: doubled, problems };
}
