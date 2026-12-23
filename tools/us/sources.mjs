// Chooses where the points of each stretch of the US map come from, part by part between stations, and checks what comes out.
// Points are [lon, lat] in degrees; lengths are in metres.
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { chooseSource } from '../routes/network.mjs';
import { simplifyPieces } from '../routes/pieces.mjs';
import { cutStretch } from '../routes/tidy.mjs';
import { compare, cut, follow, lineIndex, trackGraph } from '../routes/trace.mjs';

const TOLERANCE = { city: 3, long: 10 };                                       // for simplifying
export const LIMIT = { city: 10, long: 30 };                                   // how far a route may be from its source
const CORRIDOR = 300;                   // track this far from a stretch may be followed, as in trace.mjs
const AT_STATION = 400, APART = 500;    // a long stretch is cut at the stations this close to it, into parts at least this long
const FILL = 200;                       // track gets a point at least this often
const LOOK = 100;                       // where the two sources are farther apart than this, known.mjs must say which one is right
const STRAIGHT = 2000, NAMED = 50;      // the longest straight section, and how far the `near` of a known entry may be from what it names

const key = p => p[0] + ',' + p[1];
const spot = p => `${p[0].toFixed(5)}, ${p[1].toFixed(5)}`;
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// The ways with extra points, so that no two are more than `step` metres apart: a route can only start, end or change over at a point.
// `added` collects the extra ones, as text.
export function withPoints(ways, added, step = FILL) {
  return ways.map(way => {
    const points = way.points.flatMap((b, i, all) => {
      const n = i ? Math.ceil(metres(all[i - 1], b) / step) : 1;
      return Array.from({ length: Math.max(1, n) }, (_, k) => {
        if (k + 1 >= n) return b;
        const p = between(all[i - 1], b, (k + 1) / n);
        added.add(key(p));
        return p;
      });
    });
    return points.length === way.points.length ? way : { ...way, points };
  });
}

// How far a stretch is from the timetable shapes of its lines: the median and the worst distance, where that is, and with a limit also
// `over`, the metres of it that are farther away.
export function besideShapes(points, indexes, limit) {
  if (!indexes.length) return null;
  const spots = points.flatMap((b, i) => {
    const a = points[i - 1], n = i ? Math.max(1, Math.ceil(metres(a, b) / 25)) : 0;
    return i ? Array.from({ length: n }, (_, k) => between(a, b, (k + 1) / n)) : [b];
  });
  // Looking no farther than an index's squares is fast; a full search is only for a spot with no shape that near.
  const from = p => { const d = Math.min(...indexes.map(index => index(p, true)?.metres ?? Infinity)); return d < Infinity ? d : Math.min(...indexes.map(index => index(p).metres)); };
  const away = spots.map(from), sorted = away.toSorted((a, b) => a - b), worst = sorted.at(-1);
  const over = limit === undefined ? {} : { over: away.reduce((sum, d, i) => sum + (i && d > limit ? metres(spots[i - 1], spots[i]) : 0), 0) };
  return { median: sorted[sorted.length >> 1], worst, worstAt: spots[away.indexOf(worst)], against: 'timetable shape', ...over };
}

// For each known source, the parts it names: of each layer the nearest one, if it is within NAMED metres. Map: stretch -> known entry.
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
    for (const { s } of best.values()) forced.set(s, { use: known.use, most: known.most, why: known.why ?? 'no reason given' });
  }
  return forced;
}

// The sections of a line over STRAIGHT metres without a point of its source. `added` holds the points that withPoints put there.
function longSections(points, added) {
  const sections = [];
  let section = [points[0]];
  for (const p of points.slice(1)) {
    section.push(p);
    if (added.has(key(p)) && p !== points.at(-1)) continue;
    if (lengthOf(section) > STRAIGHT + 2) sections.push(section);
    section = [p];
  }
  return sections;
}

// How far the other source's track along a section is from being just as straight: from the section, or, where the two only lie side by
// side, from the straight way between its own ends. Infinity if it has no track there.
function apart(section, other) {
  if (!(other?.length > 1)) return Infinity;
  return Math.min(Math.max(compare(section, other).worst, compare(other, section).worst), compare(other, [other[0], other.at(-1)]).worst);
}

// Long sections that neither the other source follows nor known.mjs has, and known ones that are not there. bare: [{section, services, kind,
// away}], away as `apart` gives it.
function straightProblems(bare, known, nameOf) {
  const problems = [], used = new Set();
  for (const { section, services, kind, away } of bare) {
    const fits = known.filter(k => k.why && nearest(k.near, section).metres <= NAMED);
    for (const k of fits) used.add(k);
    if (!fits.length && away > LIMIT[kind]) problems.push(`${services.map(nameOf).join(', ')}: a straight section of ${Math.round(lengthOf(section))} m from ${spot(section[0])} to ${spot(section.at(-1))}, ${away < Infinity ? `but the other source bends by ${Math.round(away)} m` : 'which the other source lacks'}`);
  }
  for (const k of known) if (!used.has(k)) problems.push(`known.mjs: no straight section over ${STRAIGHT} m at ${spot(k.near)}`);
  return problems;
}

// The part of a stretch between two stations, with its source chosen: {...part, drawn: its points, source, why, stats, bare}.
function choosePart(part, force, { federal, near, timetable, indexes, added }) {
  const { kind, services, points } = part, city = kind === 'city', own = lineIndex(points, CORRIDOR);
  // For a city line the comparison with the federal network would say nothing: that has no metros or trams.
  const shape = () => trackGraph(services.flatMap(i => timetable[i]).map((line, id) => ({ id, points: line })));
  const reference = city ? force?.use === 'official' ? shape() : null : federal, choose = how => chooseSource(part, reference, { city, force: how });
  const bareOf = choice => longSections(choice.points, added).map(section => ({ section, services, kind, away: apart(section, choice.source === 'official'
    ? cut(points, ...[section[0], section.at(-1)].map(p => own(p).along).sort((a, b) => a - b))
    : follow(reference ?? shape(), section, { corridor: CORRIDOR })?.points) }));
  let choice = choose(force), bare = bareOf(choice);
  // Where the federal network has no point for so long and the mapped track is somewhere else, it has left out a bend.
  const bent = bare.reduce((a, b) => b.away > (a?.away ?? LIMIT[kind]) ? b : a, null);
  if (!force && choice.source === 'official' && bent) {
    choice = choose({ use: 'osm', why: `the official route leaves out a bend: straight for ${Math.round(lengthOf(bent.section))} m where OpenStreetMap bends by ${Math.round(bent.away)} m` });
    bare = bareOf(choice);
  }
  // A stretch goes on where the one before it ends. If the federal line does not come near that spot, it would be led there and back by a spike.
  const step = !force && choice.source === 'official' ? Math.max(...[points[0], points.at(-1)].map(p => Math.min(...near(p).map(line => nearest(p, line).metres)))) : 0;
  if (step > LIMIT[kind]) {
    choice = choose({ use: 'osm', why: `the federal line is ${step < Infinity ? `${Math.round(step)} m` : 'far'} from an end of the stretch, which it shares with others` });
    bare = bareOf(choice);
  }
  const { stats } = choice, measured = !city && stats ? { median: stats.median, worst: stats.worst, worstAt: stats.worstAt, against: 'federal network' } : besideShapes(points, services.flatMap(i => indexes[i]));
  return { ...part, drawn: choice.points, source: choice.source, why: choice.why, stats: measured, bare };
}

// Chooses the sources of the stretches `raw`, each with its kind, 'city' or 'long'. A long stretch is cut at its stations, and at the
// `cuts` of known sources, first, so that one bad spot does not decide for a thousand kilometres; parts next to each other with the same source stay
// one stretch.
// network: the federal ways. timetable: for each line its pieces from the official shapes. stations: for each line. added: the points that
// withPoints put into the ways. sources, straight: as in tables/known.mjs. nameOf: the name of a line, by number.
// Returns {stretches, problems}, stretches with points simplified in steps of 0.00001 degree, and with source and parts: [{source, why, stats,
// metres}] in order. why and stats of a stretch are those of the part where the sources are farthest apart.
export function chooseSources(raw, { network, timetable, stations, added, sources, straight, nameOf }) {
  const problems = [], stretches = [], bare = [], indexes = timetable.map(pieces => pieces.map(p => lineIndex(p, CORRIDOR)));
  const federal = network.length ? trackGraph(withPoints(network, added)) : null, names = services => services.map(nameOf).join(', ');
  // The federal ways with a point within about 1 km of a spot; no section of a way is longer than FILL (withPoints).
  const lines = network.length ? withPoints(network, new Set()).map(way => way.points) : [], near = p => lines.filter(line => line.some(q => Math.abs(q[0] - p[0]) < 0.01 && Math.abs(q[1] - p[1]) < 0.01));
  let next = raw.length;
  const groups = raw.map(s => {
    if (s.kind === 'city') return [s];
    const near = lineIndex(s.points, AT_STATION);
    const cuts = sources.filter(k => !k.layer || k.layer === s.layer).flatMap(k => k.cuts ?? []);
    return cutStretch(s, [...new Map([...s.services.flatMap(i => stations[i]), ...cuts].map(p => [key(p), p])).values()].filter(p => near(p, true)), () => next++, APART);
  });
  const forced = forcedSources(groups.flat(), sources, problems);
  for (const group of groups) {
    const runs = [];
    for (const part of group) {
      const force = forced.get(part), done = choosePart(part, force, { federal, near, timetable, indexes, added });
      bare.push(...done.bare);
      if (force && done.source !== force.use) problems.push(`known.mjs: the source ${force.use} is not used at ${spot(part.points[part.points.length >> 1])} for ${names(part.services)}: ${done.why}`);
      if (done.stats?.worst > LOOK && !(done.stats.worst <= force?.most)) problems.push(`${names(part.services)}: the two sources are up to ${Math.round(done.stats.worst)} m apart at ${spot(done.stats.worstAt)}, and known.mjs ${force?.most ? `accepts ${force.most} m` : 'does not say which one is right'}`);
      if (runs.at(-1)?.[0].source === done.source) runs.at(-1).push(done); else runs.push([done]);
    }
    for (const run of runs) {
      const { layer, services, kind, source } = run[0], drawn = run.flatMap((p, i) => i ? p.drawn.slice(1) : p.drawn), [points] = simplifyPieces([drawn], TOLERANCE[kind]);
      if (points.length < 2) continue;         // shorter than the steps
      const drift = Math.max(compare(points, drawn).worst, compare(drawn, points).worst);
      if (drift > LIMIT[kind]) problems.push(`${names(services)}: a stretch is ${Math.round(drift)} m from its source near ${spot(points[0])}, more than ${LIMIT[kind]} m`);
      const { why, stats } = run.reduce((a, b) => (b.stats?.worst ?? -1) > (a.stats?.worst ?? -1) ? b : a);
      stretches.push({ id: stretches.length, layer, services, kind, points, source, why, stats, parts: run.map(p => ({ source, why: p.why, stats: p.stats, metres: lengthOf(p.points) })), edges: run.flatMap(p => p.edges) });
    }
  }
  return { stretches, problems: [...problems, ...straightProblems(bare, straight, nameOf)] };
}
