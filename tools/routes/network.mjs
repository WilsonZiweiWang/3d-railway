// One network for a country's services: puts each service on the mapped track, cuts the track they use into stretches that are drawn
// once per layer, chooses a source for each stretch, and lists the stretches each service runs over.
// Points are [lon, lat] in degrees; lengths are in metres.
// An edge is one step of mapped track, named by its two end points, `lon,lat|lon,lat` with the lesser first, so it reads the same either way.
import { metres, lengthOf, nearest } from './geo.mjs';
import { compare, follow, lineIndex, returns } from './trace.mjs';

const DEGREE = 111195;                  // metres in one degree of latitude
const STEP = 25;                        // distance between the spots that are measured
const ALONGSIDE = 200;                  // tracks side by side for longer than this are one stretch
const SNAP = 5;                         // a spot put on a line this close to one of its points is that point
const CELL = 50;                        // size of the squares that a line's index sorts its segments into
const CORRIDOR = 300;                   // official track this far from a stretch may be followed
const OFF = 500;                        // the official route loses if it stays more than 30 m away for longer than this
const WRONG = 100;                      // or if it is ever farther away than this

const rad = d => d * Math.PI / 180;
const key = p => p[0] + ',' + p[1];
const point = text => text.split(',').map(Number);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const between = (a, b, t) => t <= 0 ? a.slice() : t >= 1 ? b.slice() : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// The id of the edge between two points.
export const edgeId = (a, b) => { const p = key(a), q = key(b); return p < q ? p + '|' + q : q + '|' + p; };
const copySeg = s => ({ services: new Set(s.services), edges: new Set(s.edges) });
const sameSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x));

// Follows each service's official shape onto the mapped track. services: [{id, pieces: [[lon, lat], ...][]}], graph from trackGraph.
// Returns {routes: Map(id -> {ways: edge ids in the order the service runs, gaps: follow's jumps}), problems}.
// A service keeps the pieces that could be followed; one with none has no route.
export function servicesOnTrack(services, graph, { want } = {}) {
  const routes = new Map(), problems = [];
  for (const { id, pieces } of services) {
    const ways = [], gaps = [];
    pieces.forEach((piece, k) => {
      const route = follow(graph, piece, { want });
      if (!route) { problems.push(`${id}: no mapped track along piece ${k + 1} of ${pieces.length}`); return; }
      const jumps = new Set(route.gaps.map(g => edgeId(g.from, g.to)));
      for (let i = 1; i < route.points.length; i++) {
        const a = route.points[i - 1], b = route.points[i], e = edgeId(a, b);
        if (!same(a, b) && !jumps.has(e)) ways.push(e);
      }
      gaps.push(...route.gaps);
    });
    if (ways.length) routes.set(id, { ways, gaps });
  }
  return { routes, problems };
}

// Cuts the track the services use into stretches, layer by layer: a stretch ends at a junction and wherever the set of its layer's
// services changes. Within a layer, tracks that run within `parallel` metres of each other for over 200 m become one stretch along
// their middle line, and a track that parts from them starts on that stretch. So do shorter tracks that join the same two points and
// lie wholly within `parallel` metres of each other, such as those between crossovers.
// Returns [{id, layer, services, points, edges}]; `edges` are the edges of mapped track the stretch stands for.
export function stretchesOf(routes, layerOf, { parallel = 30 } = {}) {
  const layers = new Map();
  for (const [id, { ways }] of routes) {
    const layer = layerOf(id);
    if (!layers.has(layer)) layers.set(layer, new Map());
    const edges = layers.get(layer);
    for (const e of ways) {
      if (!edges.has(e)) edges.set(e, new Set());
      edges.get(e).add(id);
    }
  }
  const stretches = [];
  for (const layer of [...layers.keys()].sort()) {
    // Tracks side by side are cut at different places, so what is left of them shows only once they are cut where services change.
    const merged = sameEnds(cutUp(alongside(chainsOf(layers.get(layer)).flatMap(c => unfold(c, parallel)), parallel)), parallel);
    for (const { points, segs } of cutUp(joinChains(merged))) {
      const services = new Set(segs[0].services), edges = new Set();
      for (const s of segs) for (const e of s.edges) edges.add(e);
      stretches.push({ id: stretches.length, layer, services: [...services].sort(), points, edges: [...edges].sort() });
    }
  }
  return stretches;
}

// The track of one layer as chains from junction to junction (or round a ring). A chain is {points, segs}: segs[i] holds the services
// and edges of the step from points[i] to points[i + 1].
function chainsOf(edges) {
  const around = new Map(), used = new Set(), chains = [];
  const sorted = [...edges.keys()].sort();
  for (const e of sorted) for (const n of e.split('|')) {
    if (!around.has(n)) around.set(n, []);
    around.get(n).push(e);
  }
  const walk = (start, first) => {
    const nodes = [start], segs = [];
    for (let n = start, e = first; e && !used.has(e);) {
      used.add(e);
      const [a, b] = e.split('|');
      n = a === n ? b : a;
      nodes.push(n);
      segs.push({ services: new Set(edges.get(e)), edges: new Set([e]) });
      const next = around.get(n);
      e = next.length === 2 ? (next[0] === e ? next[1] : next[0]) : null;
    }
    chains.push({ points: nodes.map(point), segs });
  };
  for (const n of [...around.keys()].sort()) if (around.get(n).length !== 2) for (const e of around.get(n)) if (!used.has(e)) walk(n, e);
  for (const e of sorted) if (!used.has(e)) walk(e.split('|')[0], e);       // what is left are rings
  return chains;
}

function boxOf(points) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
  return box;
}
function boxesMeet(a, b, reach) {
  const dy = reach / DEGREE, dx = dy / Math.max(0.01, Math.cos(rad(Math.max(Math.abs(a[1]), Math.abs(a[3])) + dy)));
  return a[0] - dx <= b[2] && b[0] - dx <= a[2] && a[1] - dy <= b[3] && b[1] - dy <= a[3];
}

// Spots every STEP metres along a line, and its end: {point, at}.
function spotsOf(points) {
  const spots = [];
  let run = 0, next = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = metres(a, b);
    for (; next <= run + d; next += STEP) spots.push({ point: between(a, b, d ? (next - run) / d : 0), at: next });
    run += d;
  }
  if (!spots.length || spots.at(-1).at < run) spots.push({ point: points.at(-1).slice(), at: run });
  return spots;
}

// The part of a chain between two distances from its start. Its ends are exact points of the chain where the cut falls on one.
function cutChain({ points, segs }, from, to) {
  const out = [], outSegs = [];
  let run = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = metres(a, b);
    if (d > 0 && run + d >= from && run <= to) {
      if (!out.length) out.push(between(a, b, (from - run) / d));
      const end = between(a, b, (to - run) / d);
      if (!same(end, out.at(-1))) { out.push(end); outSegs.push(copySeg(segs[i - 1])); }
    }
    run += d;
  }
  return { points: out, segs: outSegs };
}

// The longest stretch over ALONGSIDE metres where `other` stays within reach of the line that `near` indexes, as {from, to} along `other`.
function besideOf(near, other) {
  let best = null, start = null, last = null;
  for (const spot of [...spotsOf(other.points), null]) {
    if (spot && near(spot.point, true)) { start ??= spot; last = spot; continue; }
    if (start && last.at - start.at > ALONGSIDE && (!best || last.at - start.at > best.to - best.from)) best = { from: start.at, to: last.at };
    start = null;
  }
  return best;
}

// Puts spots on the chain, each as one of its points: an old one within SNAP metres, or a new one where the chain passes the spot.
// Returns those points, in the order of the spots.
function putOn(chain, spots) {
  const { points, segs } = chain, run = [0], find = lineIndex(points, CELL), extra = points.map(() => []);
  for (let i = 1; i < points.length; i++) run.push(run[i - 1] + metres(points[i - 1], points[i]));
  const found = spots.map(p => {
    const { point: spot, along } = find(p);
    let lo = 0, hi = points.length - 2;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (run[mid] <= along) lo = mid; else hi = mid - 1; }
    if (metres(spot, points[lo]) <= SNAP) return points[lo];
    if (metres(spot, points[lo + 1]) <= SNAP) return points[lo + 1];
    const near = extra[lo].find(e => metres(e.point, spot) <= SNAP);
    if (near) return near.point;
    extra[lo].push({ point: spot, along });
    return spot;
  });
  chain.points = [points[0]]; chain.segs = [];
  for (let i = 1; i < points.length; i++) {
    for (const { point } of extra[i - 1].sort((a, b) => a.along - b.along)) { chain.points.push(point); chain.segs.push(copySeg(segs[i - 1])); }
    chain.points.push(points[i]); chain.segs.push(segs[i - 1]);
  }
  return found;
}

// Puts the ends of chains that stood on a moved point where it went.
function moveEnds(chains, moved) {
  for (const c of chains) for (const end of [0, c.points.length - 1]) {
    const to = moved.get(key(c.points[end]));
    if (to) c.points[end] = to;
  }
}

// Cuts a chain that comes back beside itself, as where two tracks of a line meet at a terminus, so that its parts can become one stretch.
// Cuts that turn out not to matter are joined again by joinChains.
function unfold(chain, parallel) {
  const run = [0];
  for (let i = 1; i < chain.points.length; i++) run.push(run[i - 1] + metres(chain.points[i - 1], chain.points[i]));
  // `returns` looks at spots 100 m apart, so two that face each other may be that much farther away.
  const found = returns(chain.points, run, parallel + 100);
  if (!found.length) return [chain];
  const [from, to] = found.reduce((a, b) => b[1] - b[0] < a[1] - a[0] ? b : a), middle = (from + to) / 2;
  return [cutChain(chain, 0, middle), cutChain(chain, middle, Infinity)].flatMap(c => unfold(c, parallel));
}

// Tells whether a spot is within `parallel` metres of the line that `main` indexes and of every line added that runs beside it there, so that
// tracks on both sides of a line are no farther apart than that.
function withinAll(main, parallel) {
  const lines = [];
  return {
    add: points => lines.push(lineIndex(points, parallel)),
    spot: p => {
      const on = main(p, true);
      return on !== null && lines.every(line => { const beside = line(on.point, true); return !beside || metres(p, beside.point) <= parallel || line(p, true) !== null; });
    },
  };
}

// Makes one stretch of tracks that run side by side. The longest chain goes first: the parts of shorter chains that run beside it for
// over ALONGSIDE metres become part of it, and what is left of them starts on it. Each is measured against its tracks as mapped;
// only then does it move to the middle of all of them. Ends of other chains that stood on a moved point move with it.
function alongside(chains, parallel) {
  const alive = new Set(chains.map(c => ({ ...c, length: lengthOf(c.points), box: boxOf(c.points) }))), done = new Set();
  for (;;) {
    let main = null;
    for (const c of alive) if (!done.has(c) && (!main || c.length > main.length)) main = c;
    if (!main) return [...alive];
    done.add(main);
    const near = withinAll(lineIndex(main.points.slice(), parallel), parallel), parts = [];
    const queue = [...alive].filter(c => !done.has(c)).reverse();
    while (queue.length) {
      const other = queue.pop();
      if (!alive.has(other) || !boxesMeet(main.box, other.box, 2 * parallel)) continue;
      const beside = besideOf(near.spot, other);
      if (!beside) continue;
      const taken = absorb(main, other, beside, parallel);
      parts.push(taken);
      near.add(taken.part);
      alive.delete(other);
      const left = [cutChain(other, 0, beside.from), cutChain(other, beside.to, Infinity)];
      left[0].points.splice(-1, 1, taken.start); left[1].points.splice(0, 1, taken.end);
      for (const c of left) if (c.segs.length && lengthOf(c.points) > 0) {
        const chain = { ...c, length: lengthOf(c.points), box: boxOf(c.points) };
        alive.add(chain); queue.push(chain);
      }
      moveEnds(alive, taken.moved);
      for (const c of taken.past) alive.add({ ...c, length: lengthOf(c.points), box: boxOf(c.points) });
    }
    if (parts.length) moveEnds(alive, toMiddle(main, parts, parallel));
  }
}

// Makes the part of `other` from `beside.from` to `beside.to` part of main: main takes its services and edges there, but not where main
// goes farther than `parallel` from it, as round a loop that `other` runs straight past.
// Returns the part, the points of main where it starts and ends, where each of its points went, and `past`: chains of the part's own track
// from where main leaves it to where main comes back.
function absorb(main, other, beside, parallel) {
  const part = cutChain(other, beside.from, beside.to), on = putOn(main, part.points);
  const index = new Map(main.points.map((p, i) => [p, i])), at = on.map(p => index.get(p)), find = lineIndex(part.points, parallel + 1);
  const first = Math.min(at[0], at.at(-1)), last = Math.max(at[0], at.at(-1)), away = new Map(), past = [];
  const isAway = k => {
    if (!away.has(k)) away.set(k, spotsOf([main.points[k], main.points[k + 1]]).some(spot => !near(spot.point)));
    return away.get(k);
  };
  function near(p) { const spot = find(p, true); return spot && spot.metres <= parallel + 1; }
  part.segs.forEach((seg, j) => {
    for (let k = Math.min(at[j], at[j + 1]); k < Math.max(at[j], at[j + 1]); k++) {
      if (isAway(k)) continue;
      for (const s of seg.services) main.segs[k].services.add(s);
      for (const e of seg.edges) main.segs[k].edges.add(e);
    }
  });
  for (let k = first; k < last; k++) {
    if (!isAway(k)) continue;
    const leaves = main.points[k];
    while (k + 1 < last && isAway(k + 1)) k++;
    const returns = main.points[k + 1];
    if (!same(leaves, returns)) past.push(ownWay(part, leaves, returns));
  }
  return { part: part.points, start: on[0], end: on.at(-1), moved: new Map(part.points.map((p, j) => [key(p), on[j]])), past };
}

// The track of a chain between the spots nearest to two points beside it, as a chain from the one point to the other.
function ownWay(chain, from, to) {
  const [a, b] = [from, to].map(p => nearest(p, chain.points).along), way = cutChain(chain, Math.min(a, b), Math.max(a, b));
  if (!way.segs.length) {
    // The two are beside the same spot: a straight step, on the segment of the chain there.
    let run = 0, i = 1;
    while (i < chain.points.length - 1 && (run += metres(chain.points[i - 1], chain.points[i])) < a) i++;
    return { points: [from, to], segs: [copySeg(chain.segs[i - 1])] };
  }
  const points = way.points.slice(), ends = a <= b ? [from, to] : [to, from];
  points[0] = ends[0]; points[points.length - 1] = ends[1];
  return { points, segs: way.segs };
}

// Moves main to the middle of its own track and the parts beside it: each point to halfway between the two spots farthest apart of itself
// and the nearest spot of each part that runs beside it there, so that no track is farther from the line than half the width of them all.
// Where main takes a longer way than a part, it stays. Returns where each moved point went.
function toMiddle(main, parts, parallel) {
  const index = new Map(main.points.map((p, i) => [p, i])), beside = main.points.map(p => [p]);
  for (const { part, start, end } of parts) {
    const a = index.get(start), b = index.get(end), find = lineIndex(part, CELL);
    for (let k = Math.min(a, b); k <= Math.max(a, b); k++) {
      const { point: q, metres: away } = find(main.points[k]);
      if (away <= parallel) beside[k].push(q);
    }
  }
  const moved = new Map();
  main.points = main.points.map((p, k) => {
    if (beside[k].length === 1) return p;
    let widest = -1, to = null;
    beside[k].forEach((q, i) => { for (const r of beside[k].slice(i + 1)) { const d = metres(q, r); if (d > widest) { widest = d; to = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]; } } });
    moved.set(key(p), to);
    return to;
  });
  return moved;
}

// Makes one of chains that join the same two points and lie wholly within `parallel` metres of the longest of them, however short,
// such as the track between two crossovers where services change tracks.
function sameEnds(chains, parallel) {
  const groups = new Map(), alive = new Set(chains);
  for (const c of chains) {
    const p = key(c.points[0]), q = key(c.points.at(-1)), pair = p < q ? p + '|' + q : q + '|' + p;
    if (!groups.has(pair)) groups.set(pair, []);
    groups.get(pair).push(c);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const [keeper, ...others] = list.map(c => [c, lengthOf(c.points)]).sort((a, b) => b[1] - a[1]).map(([c]) => c);
    const near = lineIndex(keeper.points.slice(), parallel), parts = [];
    for (const other of others) {
      if (!spotsOf(other.points).every(spot => near(spot.point, true))) continue;
      const taken = absorb(keeper, other, { from: 0, to: Infinity }, parallel);
      parts.push(taken);
      alive.delete(other);
      moveEnds(alive, taken.moved);
      for (const c of taken.past) alive.add(c);
    }
    if (parts.length) moveEnds(alive, toMiddle(keeper, parts, parallel));
  }
  return [...alive];
}

const reversed = c => ({ points: c.points.toReversed(), segs: c.segs.toReversed() });

// Joins two chains that end at the same point where no other chain ends or passes.
function joinChains(chains) {
  const inner = new Set(), at = new Map(), alive = new Set(chains);
  for (const { points } of chains) for (let i = 1; i < points.length - 1; i++) inner.add(key(points[i]));
  for (const c of chains) for (const end of [c.points[0], c.points.at(-1)]) {
    const k = key(end);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(c);
  }
  for (const [k, list] of at) {
    const [a, b] = list;
    if (list.length !== 2 || a === b || inner.has(k)) continue;
    const before = key(a.points.at(-1)) === k ? a : reversed(a), after = key(b.points[0]) === k ? b : reversed(b);
    const joined = { points: [...before.points, ...after.points.slice(1)], segs: [...before.segs, ...after.segs] };
    alive.delete(a); alive.delete(b); alive.add(joined);
    inner.add(k);
    for (const end of [joined.points[0], joined.points.at(-1)]) {
      const there = at.get(key(end));
      there.forEach((c, i) => { if (c === a || c === b) there[i] = joined; });
    }
  }
  return [...alive];
}

// Cuts each chain where another one ends on it and where its services change.
function cutUp(chains) {
  const ends = new Set();
  for (const { points } of chains) { ends.add(key(points[0])); ends.add(key(points.at(-1))); }
  const parts = [];
  for (const { points, segs } of chains) {
    let from = 0;
    for (let i = 1; i < points.length; i++) {
      if (i < points.length - 1 && !ends.has(key(points[i])) && sameSet(segs[i - 1].services, segs[i].services)) continue;
      if (lengthOf(points.slice(from, i + 1)) > 0) parts.push({ points: points.slice(from, i + 1).map(p => p.slice()), segs: segs.slice(from, i) });
      from = i;
    }
  }
  return parts;
}

// Chooses the points to draw a stretch with. `force` ('osm' or 'official', or {use, why}) wins. City stretches take OpenStreetMap.
// Others take the official route that runs along them, unless there is none, it stays more than 30 m away for over 500 m, or it is
// plainly wrong: over 100 m away somewhere. The official route's ends are set to the stretch's own, so stretches still meet.
// `stats` measures the official route as it would be drawn against the stretch, both ways, so that a part either leaves out counts:
// compare(route, stretch), with longestOver30, worst and worstAt taken from whichever way is worse. It is null when there is no official route.
export function chooseSource(stretch, officialGraph, { city = false, force } = {}) {
  const own = stretch.points, use = typeof force === 'string' ? force : force?.use, reason = typeof force === 'string' ? 'forced' : force?.why;
  if (force && use !== 'osm' && use !== 'official') throw new Error(`stretch ${stretch.id}: cannot force the source "${use}"`);
  const route = officialGraph ? follow(officialGraph, own, { corridor: CORRIDOR }) : null;
  const drawn = route && [own[0].slice(), ...route.points.slice(1, -1).map(p => p.slice()), own.at(-1).slice()];
  const stats = route && bothWays(drawn, own);
  const osm = why => ({ points: own.map(p => p.slice()), source: 'osm', why, stats });
  const official = why => ({ points: drawn, source: 'official', why, stats });
  if (use === 'osm') return osm(reason);
  if (use === 'official') return route ? official(reason) : osm(`forced to official (${reason}), but there is no official track along it`);
  if (city) return osm('city line');
  if (!route) return osm('no official track along it');
  const worst = `up to ${Math.round(stats.worst)} m from OpenStreetMap`, over = `${Math.round(stats.longestOver30)} m at most over 30 m from OpenStreetMap`;
  if (stats.worst > WRONG) return osm(`official route plainly wrong: ${worst}`);
  return stats.longestOver30 > OFF ? osm(over) : official(`${over}, ${worst}`);
}

// compare(a, b), and the worse of the two ways for the longest stretch over 30 m and the worst distance.
function bothWays(a, b) {
  const there = compare(a, b), back = compare(b, a), worse = back.worst > there.worst ? back : there;
  return { ...there, longestOver30: Math.max(there.longestOver30, back.longestOver30), worst: worse.worst, worstAt: worse.worstAt };
}

// The stretches a service runs over, in order, one list per piece: a new piece starts where its route breaks, but not over one of its gaps.
export function assemble(serviceId, routes, stretches) {
  const route = routes.get(serviceId);
  if (!route) return [];
  const holders = new Map();
  for (const s of stretches) if (s.services.includes(serviceId)) for (const e of s.edges) {
    if (!holders.has(e)) holders.set(e, []);
    holders.get(e).push(s);
  }
  const byId = new Map(stretches.map(s => [s.id, s]));
  const meet = (s, t) => [s.points[0], s.points.at(-1)].some(a => same(a, t.points[0]) || same(a, t.points.at(-1)));
  const jumps = new Set(route.gaps.flatMap(g => [key(g.from) + '>' + key(g.to), key(g.to) + '>' + key(g.from)]));
  const pieces = [];
  let piece = null;
  route.ways.forEach((e, i) => {
    const ends = e.split('|'), before = route.ways[i - 1]?.split('|'), after = route.ways[i + 1]?.split('|');
    const joined = before && before.some(n => ends.includes(n) || ends.some(m => jumps.has(n + '>' + m)));
    if (!joined) pieces.push(piece = []);
    // The end the service comes from: the one it shares with the edge before, else the one it doesn't share with the edge after.
    const from = before?.find(n => ends.includes(n)) ?? (after?.includes(ends[0]) ? ends[1] : ends[0]);
    // An edge can stand for parts of several stretches. They go in the order they meet, starting from the stretch the service is on;
    // where none meets it, the one nearest to where the edge starts comes next.
    const left = [...(holders.get(e) ?? [])], p = point(from);
    for (let on = byId.get(piece.at(-1)); left.length;) {
      let i = left.indexOf(on);
      if (i < 0 && on) i = left.findIndex(s => meet(s, on));
      if (i < 0) i = left.reduce((best, s, j) => nearest(p, s.points).metres < nearest(p, left[best].points).metres ? j : best, 0);
      on = left.splice(i, 1)[0];
      if (piece.at(-1) !== on.id) piece.push(on.id);
    }
  });
  return pieces.filter(p => p.length);
}
