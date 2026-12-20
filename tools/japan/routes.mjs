// Turns a line from assign.mjs into its final route: from the ministry's track or from OpenStreetMap, cleaned and simplified.
// Points are [lon, lat] in degrees; lengths are in metres.
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { looseEnds, meetLike, partsOf, piecesFrom, simplifyPieces, trackAlong, trackStops } from '../routes/pieces.mjs';
import { compare, lineIndex, trackGraph } from '../routes/trace.mjs';
import { breaks, spurs, tips } from './tables/known.mjs';

const FAR_OFF = 500;                    // a long line uses OpenStreetMap if more than this is over 30 m away in one stretch
const LONGER = 0.05;                    // an OpenStreetMap route that differs more in length is not trusted
const MISSING = 0.1;                    // up to this share of the route may be official, where the mapped track is broken
const LOST = 100;                       // a route that stays farther than this from one of the line's stations took a wrong turn
const DOOR = 100, TOUCH = 30;           // how far an end may move to the line it goes on over (`shares`), and to another line that it joins
const OPEN = 400;                       // an end this far from its line's stations is a junction on the open track, not a terminus
const TOLERANCE = { city: 3, long: 10 }, LIMIT = { city: 10, long: 30 };       // for simplifying, and how far the result may be from its source

// The railway classes of the ministry (N02_001) that are ordinary railways. All others are metros, trams, monorails, cable cars and so on.
const ORDINARY = ['11', '12'];
export const isCity = entry => !['hsr', 'cr', 'icr'].includes(entry.type) || !entry.sections.some(s => ORDINARY.includes(s.kind));

// The values of OpenStreetMap's railway tag that fit a line.
function tagsFor(entry) {
  const kinds = new Set(entry.sections.map(s => s.kind)), has = (...list) => list.some(k => kinds.has(k));
  if (has('13')) return ['funicular'];
  if (has('14', '15', '22', '23')) return ['monorail'];
  if (entry.thin) return ['tram', 'light_rail'];
  if (has('24', '25') || has('16') && entry.type === 'icr') return ['light_rail', 'monorail', 'guideway'];
  if (!['hsr', 'cr', 'icr'].includes(entry.type)) return ['subway'];
  return has('21') ? ['light_rail', 'tram', 'rail', 'subway'] : ['rail', 'narrow_gauge', 'light_rail'];
}

const coreOf = name => name.replace(/^\d+号線(?=.)/, '').replace(/(線|ライン)$/, '');
// How much dearer a mapped track is for this line: 1 if its kind, name or operator fit. Track that is being built is never used.
export function wantFor(entry) {
  const tags = tagsFor(entry), names = [...new Set([entry.ja, ...entry.take.map(t => t.line)].map(coreOf))].filter(n => n.length > 1);
  const operators = [...new Set(entry.take.map(t => t.operator))];
  return ({ tags: t }) => {
    if (t.railway === 'construction') return Infinity;
    const name = t.name ?? '', named = names.some(n => name.includes(n));
    let cost = named ? 1 : operators.some(o => (t.operator ?? '').includes(o) || name.includes(o)) ? 1.5 : 2;
    if (!tags.includes(t.railway ?? 'guideway')) cost *= 3;
    if (!named && (t.highspeed === 'yes') !== (entry.type === 'hsr')) cost *= 3;
    return ['industrial', 'freight'].includes(t.usage) ? cost * 2 : cost;
  };
}

export const graphOf = ways => trackGraph(ways);

const sum = pieces => pieces.reduce((all, p) => all + lengthOf(p), 0);

// The largest distance of the pieces from any of the source lines.
function drift(pieces, source) {
  const indexes = source.filter(s => s.length > 1).map(s => lineIndex(s, 300));
  let worst = 0;
  for (const p of pieces) for (let i = 1; i < p.length; i++) {
    const n = Math.max(1, Math.ceil(metres(p[i - 1], p[i]) / 25));
    for (let k = 0; k <= n; k++) {
      const q = [0, 1].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * k / n);
      worst = Math.max(worst, indexes.reduce((d, index) => Math.min(d, index(q, true)?.metres ?? Infinity), Infinity));
    }
  }
  return worst;
}

// The route of one line: {pieces, source: 'official' | 'osm', why, stats}. `graph` is graphOf the ways of OpenStreetMap.
// `known` holds the decisions of tables/known.mjs. An entry of the line with `route` and `why` wins over the rules.
export const routeFor = (entry, graph, known) => { const { from, ...route } = trace(entry, graph, known); return route; };

// The same with `from`: the track that the route was made of. Official track is in it for an OpenStreetMap route only where it fills a gap.
function trace(entry, graph, known = { breaks, spurs, tips }) {
  const city = isCity(entry), kind = city ? 'city' : 'long', mine = list => list.filter(x => x.line === entry.en);
  const serve = entry.stations.filter(s => !s.on).map(s => s.at), ends = mine(known.tips).map(t => t.at);
  let official = piecesFrom(entry.sections.map(s => s.points), { breaks: mine(known.breaks), spurs: mine(known.spurs), serve, tips: ends });
  for (const t of ends) if (!looseEnds(official).some(p => metres(p, t) < 2)) throw new Error(`${entry.en}: no track ends at ${t}`);
  if (entry.loop) official = official.filter(p => p[0].join() === p.at(-1).join());      // a full circle, without the tracks beside it
  if (!official.length) throw new Error(`${entry.en}: no ${entry.loop ? 'closed loop' : 'track'}`);
  const want = wantFor(entry), found = official.map(p => trackAlong(graph, p, { want, serve })), total = sum(official);
  const checks = official.map((p, i) => ({ there: compare(found[i].points, p), back: compare(p, found[i].points) }));
  const all = checks.flatMap(c => [c.there, c.back]), over = Math.max(...all.map(c => c.longestOver30)), worst = all.reduce((a, b) => b.worst > a.worst ? b : a);

  // The route from OpenStreetMap, and what is wrong with it.
  const missing = found.reduce((all, f) => all + f.missing, 0);
  // A second track that OpenStreetMap doesn't have is left out of its route.
  const extra = (p, i) => i > 0 && found[i].missing > lengthOf(p) / 2 && looseEnds(official.filter(q => q !== p)).length <= looseEnds(official).length && partsOf(official.filter(q => q !== p)) <= partsOf(official)
    && !serve.some(s => nearest(s, p).metres < LOST && official.every(q => q === p || nearest(s, q).metres > LOST));
  const used = official.map((p, i) => i).filter(i => !extra(official[i], i)), mapped = meetLike(used.map(i => found[i].points), used.map(i => official[i]), serve, ends);
  const off = found.reduce((all, f, i) => all + Math.abs(lengthOf(f.points) - lengthOf(official[i])), 0) / total;
  const awayFrom = at => Math.min(...mapped.map(p => nearest(at, p).metres));
  const lost = entry.stations.filter(s => !s.on).map(s => ({ name: s.name, away: awayFrom(s.at) })).filter(s => s.away > LOST).sort((a, b) => b.away - a.away);
  let trouble = '';
  if (missing > total * MISSING) trouble = `OpenStreetMap has no unbroken track for ${(missing / 1000).toFixed(1)} of ${(total / 1000).toFixed(1)} km`;
  else if (off > LONGER) trouble = `the length of the OpenStreetMap route differs by ${(off * 100).toFixed(1)}%`;
  else if (lost.length) trouble = `the OpenStreetMap route is ${Math.round(lost[0].away)} m from ${lost[0].name}`;
  else if (partsOf(mapped) !== partsOf(official)) trouble = `the OpenStreetMap route falls into ${partsOf(mapped)} parts, not ${partsOf(official)}`;

  let source, why;
  if (entry.route) { source = entry.route; why = entry.why; }
  else if (city || over > FAR_OFF) {
    why = city ? 'city line' : `${Math.round(over)} m in one stretch are over 30 m from the official track`;
    source = trouble ? 'official' : 'osm';
    if (trouble) why += `, but ${trouble}`;
  } else { source = 'official'; why = missing > total * MISSING ? trouble : 'the two sources agree'; }
  if (source === 'osm' && missing > 30) why += `; ${(missing / 1000).toFixed(2)} km are official, where the mapped track is broken`;

  const full = source === 'osm' ? mapped : official, pieces = simplifyPieces(full, TOLERANCE[kind]);
  const from = source === 'osm' ? used.map(i => found[i].points) : [...official, ...entry.sections.map(s => s.points)];
  return { pieces, source, why, from, stats: {
    city, length: sum(pieces), officialLength: total, mappedLength: sum(mapped), missing, gaps: found.flatMap(f => f.gaps),
    median: checks[0].there.median, worst: worst.worst, worstAt: worst.worstAt, over30: over,
    drift: drift(pieces, from), limit: LIMIT[kind], parts: partsOf(pieces), looseEnds: looseEnds(pieces), points: pieces.reduce((n, p) => n + p.length, 0),
  } };
}

// The routes of all lines, in the same order. Where a line goes on over track that another line draws (`shares`), its end is put on that
// line. So is an end on the open track that touches another line in the official track. At a station the ends stay as they are.
export function routesFor(lines, graph, known) {
  const traced = lines.map(l => trace(l, graph, known)), steps = p => p.map(x => Math.round(x * 1e5) / 1e5);
  const boxes = lines.map(l => l.sections.map(({ points }) => ({ points, box: [0, 1].map(k => [Math.min(...points.map(p => p[k])) - 1e-5, Math.max(...points.map(p => p[k])) + 1e-5]) })));
  const touches = (p, i) => boxes[i].some(({ points, box }) => box.every(([from, to], k) => p[k] >= from && p[k] <= to) && nearest(p, points).metres < 1);
  lines.forEach((line, n) => {
    const { pieces, stats, from } = traced[n], shared = (line.shares ?? []).map(name => lines.findIndex(l => l.en === name));
    const doors = trackStops(line.sections.map(s => s.points)).map(at => ({ at, others: lines.map((l, i) => i).filter(i => i !== n && touches(at, i)) })).filter(d => d.others.length);
    const joined = [];                   // the routes that ends were put on: the last stretch changes over to them
    for (const piece of pieces) for (const side of [0, -1]) {
      const end = piece.at(side), door = doors.filter(d => metres(d.at, end) < DOOR).sort((a, b) => metres(a.at, end) - metres(b.at, end))[0];
      if (!door || !stats.looseEnds.some(p => metres(p, end) < 1)) continue;
      const open = line.stations.every(s => metres(s.at, end) > OPEN), limit = i => shared.includes(i) ? DOOR : open ? TOUCH : 0;
      const near = door.others.flatMap(i => traced[i].pieces.map(p => ({ ...nearest(end, p), route: p, limit: limit(i) }))).filter(s => s.metres <= s.limit);
      if (!near.length) continue;
      const { point, metres: gap, route } = near.reduce((a, b) => b.metres < a.metres ? b : a), goal = steps(point);
      if (goal.join() === end.join()) continue;
      // The last point moves over if there is room for a gentle way there. Otherwise one more is added.
      const gentle = piece.length > 2 && metres(piece.at(side === 0 ? 1 : -2), end) > 3 * gap;
      if (side === 0) piece.splice(0, gentle ? 1 : 0, goal); else piece.splice(gentle ? piece.length - 1 : piece.length, gentle ? 1 : 0, goal);
      joined.push(route);
    }
    if (joined.length) Object.assign(stats, { looseEnds: looseEnds(pieces), length: sum(pieces), points: pieces.reduce((all, p) => all + p.length, 0), drift: drift(pieces, [...from, ...joined]) });
  });
  return traced.map(({ from, ...route }, i) => ({ en: lines[i].en, ...route }));
}
