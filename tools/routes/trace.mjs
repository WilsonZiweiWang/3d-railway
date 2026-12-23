// Joins official track sections into long pieces, finds the mapped track that runs along a piece, and compares two routes.
// Points are [lon, lat] in degrees; lengths are in metres.
import { metres, lengthOf, nearest } from './geo.mjs';

const DEGREE = 111195;                  // metres in one degree of latitude
const LOOK = 30;                        // a line's direction at a point is taken over this distance, so one short kink doesn't count
const TURN = 30;                        // a bend sharper than this many degrees means going back
const BACK = 60;                        // several bends within this distance that add up to going back count as one
const JOIN = 400, JOIN_COST = 10;       // the widest gap that may be joined, and how much dearer it is than track
const END_COST = 40;                    // a route may start at a node farther away than the nearest one, at this cost per metre more
const CELL = 0.005;                     // size in degrees of the squares that hold the graph's nodes
const STEP = 25;                        // distance between the spots that compare measures
const RETURN_STEP = 100;                // distance between the spots where a piece is checked for coming back near itself

const rad = d => d * Math.PI / 180;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const tidy = points => points.filter((p, i) => i === 0 || !same(p, points[i - 1]));
const square = (x, y) => Math.floor(x) * 2 ** 26 + Math.floor(y);

// The angle at p between the ways to a and to b: 180 is straight on, 0 is back the same way.
export function angle(p, a, b) {
  const k = Math.cos(rad(p[1])), ax = (a[0] - p[0]) * k, ay = a[1] - p[1], bx = (b[0] - p[0]) * k, by = b[1] - p[1];
  return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180 / Math.PI;
}

// The same for a line that arrives at p from a and leaves q for b, where q is a little farther on.
const angleOver = (p, a, q, b) => angle(p, a, [b[0] - q[0] + p[0], b[1] - q[1] + p[1]]);

// The spot LOOK metres along the points from number i, going forward (by = 1) or backward (by = -1).
export function lookFrom(points, i, by) {
  for (let left = LOOK; points[i + by]; i += by) {
    const a = points[i], b = points[i + by], d = metres(a, b);
    if (d >= left) return [a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d];
    left -= d;
  }
  return points[i];
}

// Whether the line turns back, in one sharp bend or in several within BACK metres. It compares the LOOK metres before one point
// with those after the same point or a later one. Only what the last segment adds is judged: the points that only now have
// LOOK metres of line after them, or, if the line ends here, those that have less. `legs` are the lengths of the segments.
function turnsBack(line, legs, ends) {
  // `before` is the way from q to the start of the last segment. Points with LOOK metres by then were judged earlier.
  for (let q = line.length - 2, before = 0; q > 0 && before < LOOK + 0.001; before += legs[--q]) {
    if (ends !== before + legs.at(-1) < LOOK) continue;
    const ahead = lookFrom(line, q, 1);
    for (let p = q, between = 0; p > 0 && between <= BACK; between += legs[--p])
      if (angleOver(line[p], lookFrom(line, p, -1), line[q], ahead) < TURN) return true;
  }
  return false;
}

function comparePoints(a, b) {
  for (let i = 0; i < a.length && i < b.length; i++) if (!same(a[i], b[i])) return a[i][0] - b[i][0] || a[i][1] - b[i][1];
  return a.length - b.length;
}
const forward = points => { const back = points.toReversed(); return comparePoints(points, back) <= 0 ? points : back; };

// Joins sections that share an end point, in either direction, into as few pieces as it can; the longest comes first.
// Where more than two meet, the straightest pair goes first. A pair that would go back the way it came is not joined.
export function joinSections(sections) {
  // A fixed direction and order first, so that the order of the input can't matter.
  const list = sections.map(tidy).filter(s => s.length > 1).map(forward).sort(comparePoints)
    .filter((s, i, all) => i === 0 || comparePoints(s, all[i - 1]) !== 0);
  // End number 2i is the start of section i, and 2i + 1 is its end.
  const meeting = new Map(), mate = new Array(list.length * 2).fill(-1);
  const tip = e => e % 2 ? list[e >> 1].at(-1) : list[e >> 1][0];
  for (let e = 0; e < mate.length; e++) {
    const key = tip(e).join();
    if (!meeting.has(key)) meeting.set(key, []);
    meeting.get(key).push(e);
  }
  for (const ends of meeting.values()) {
    const look = ends.map(e => lookFrom(list[e >> 1], e % 2 ? list[e >> 1].length - 1 : 0, e % 2 ? -1 : 1)), pairs = [];
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const bend = angle(tip(ends[i]), look[i], look[j]);
      if (bend >= TURN) pairs.push([bend, ends[i], ends[j]]);
    }
    pairs.sort((p, q) => q[0] - p[0] || p[1] - q[1] || p[2] - q[2]);
    for (const [, a, b] of pairs) if (mate[a] < 0 && mate[b] < 0) { mate[a] = b; mate[b] = a; }
  }
  const used = new Set(), pieces = [];
  const walk = from => {
    const points = [tip(from).slice()];
    for (let e = from; e >= 0 && !used.has(e >> 1); e = mate[e ^ 1]) {
      used.add(e >> 1);
      const s = list[e >> 1];
      points.push(...(e % 2 ? s.toReversed() : s).slice(1).map(p => p.slice()));
    }
    pieces.push(same(points[0], points.at(-1)) ? points : forward(points));
  };
  for (let e = 0; e < mate.length; e++) if (mate[e] < 0 && !used.has(e >> 1)) walk(e);
  for (let e = 0; e < mate.length; e += 2) if (!used.has(e >> 1)) walk(e);      // what is left are rings
  return pieces.map(points => ({ points, length: lengthOf(points) })).sort((a, b) => b.length - a.length || comparePoints(a.points, b.points)).map(p => p.points);
}

// All tracks as one network. Ways meet only where they share a point with exactly the same coordinates.
// Edge e joins two neighbouring points of a way; its two directions are the steps 2e and 2e + 1.
export function trackGraph(ways) {
  // A fixed direction and order first, so that neither can decide between two routes that are equally good.
  const sorted = ways.map(way => ({ way, line: forward(way.points) }))
    .sort((a, b) => a.way.id < b.way.id ? -1 : a.way.id > b.way.id ? 1 : comparePoints(a.line, b.line));
  const ids = new Map(), points = [], target = [], wayOf = [];
  const node = p => {
    const key = p[0] + ',' + p[1];
    let n = ids.get(key);
    if (n === undefined) { ids.set(key, n = points.length); points.push(p); }
    return n;
  };
  sorted.forEach(({ line }, number) => {
    for (let i = 1, a = line.length ? node(line[0]) : 0; i < line.length; i++) {
      const b = node(line[i]);
      if (a !== b) { target.push(b, a); wayOf.push(number); }
      a = b;
    }
  });
  // The steps that leave node n are out[first[n]] to out[first[n + 1] - 1].
  const first = new Uint32Array(points.length + 1), out = new Uint32Array(target.length);
  for (const n of target) first[n + 1]++;
  for (let n = 0; n < points.length; n++) first[n + 1] += first[n];
  const next = first.slice();
  for (let s = 0; s < target.length; s++) out[next[target[s ^ 1]]++] = s;
  // A loose end has one neighbour, even if the way there is in the data twice.
  const cells = new Map(), looseCells = new Map(), loose = new Uint8Array(points.length);
  const put = (map, n) => {
    const key = square((points[n][0] + 180) / CELL, (points[n][1] + 90) / CELL);
    if (map.has(key)) map.get(key).push(n); else map.set(key, [n]);
  };
  for (let n = 0; n < points.length; n++) {
    put(cells, n);
    const to = target[out[first[n]]];
    loose[n] = first[n + 1] > first[n] ? 1 : 0;
    for (let i = first[n] + 1; i < first[n + 1]; i++) if (target[out[i]] !== to) loose[n] = 0;
    if (loose[n]) put(looseCells, n);
  }
  return { ways: sorted.map(w => w.way), points, target, wayOf, first, out, cells, looseCells, loose };
}

// The nodes in one of the graph's two sets of squares that lie within reach of p, with their distances.
function around(graph, cells, p, reach) {
  const dy = reach / DEGREE, dx = dy / Math.max(0.01, Math.cos(rad(Math.abs(p[1]) + dy))), found = [];
  for (let x = Math.floor((p[0] + 180 - dx) / CELL); x <= (p[0] + 180 + dx) / CELL; x++)
    for (let y = Math.floor((p[1] + 90 - dy) / CELL); y <= (p[1] + 90 + dy) / CELL; y++)
      for (const node of cells.get(square(x, y)) ?? []) {
        const d = metres(p, graph.points[node]);
        if (d <= reach) found.push({ node, metres: d });
      }
  return found;
}

// The same answers as nearest in geo.mjs, without scanning a long line each time: its segments are sorted into squares at least `size` metres wide.
// With `only`, spots farther than `size` give null, at once.
export function lineIndex(points, size) {
  let top = 0;
  for (const p of points) top = Math.max(top, Math.abs(p[1]));
  const h = size * 1.01 / DEGREE, w = h / Math.max(0.01, Math.cos(rad(Math.min(90, top + 1))));
  const cells = new Map(), before = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], parts = Math.ceil(Math.max(Math.abs(b[0] - a[0]) / w, Math.abs(b[1] - a[1]) / h, 1e-9));
    before.push(before[i - 1] + metres(a, b));
    // A long segment goes in part by part; each part touches at most 2 x 2 squares.
    for (let k = 0; k < parts; k++) {
      const x = [k, k + 1].map(t => Math.floor((a[0] + (b[0] - a[0]) * t / parts + 180) / w)).sort((m, n) => m - n);
      const y = [k, k + 1].map(t => Math.floor((a[1] + (b[1] - a[1]) * t / parts + 90) / h)).sort((m, n) => m - n);
      for (let cx = x[0]; cx <= x[1]; cx++) for (let cy = y[0]; cy <= y[1]; cy++) {
        const key = square(cx, cy), list = cells.get(key);
        if (!list) cells.set(key, [i]); else if (list.at(-1) !== i) list.push(i);
      }
    }
  }
  return (p, only = false) => {
    const k = Math.cos(rad(p[1])), cx = Math.floor((p[0] + 180) / w), cy = Math.floor((p[1] + 90) / h);
    for (let ring = 1; only || (2 * ring + 1) ** 2 < points.length; ring *= 2) {
      let best = Infinity, seg = 0;
      for (let x = cx - ring; x <= cx + ring; x++) for (let y = cy - ring; y <= cy + ring; y++) for (const i of cells.get(square(x, y)) ?? []) {
        const a = points[i - 1], b = points[i], ax = (a[0] - p[0]) * k, ay = a[1] - p[1], dx = (b[0] - a[0]) * k, dy = b[1] - a[1];
        const len2 = dx * dx + dy * dy, t = len2 === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len2));
        const d = (ax + dx * t) ** 2 + (ay + dy * t) ** 2;
        if (d < best || d === best && i < seg) { best = d; seg = i; }
      }
      if (seg) {
        const spot = nearest(p, [points[seg - 1], points[seg]]);
        if (spot.metres <= size * ring) return { ...spot, along: before[seg - 1] + spot.along };
      }
      if (only) return null;
    }
    return nearest(p, points);
  };
}

// The part of a line between two distances from its start.
export function cut(points, from, to) {
  const part = [];
  let run = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = metres(a, b), on = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (run + d >= from && run <= to) {
      if (!part.length) part.push(on(Math.max(0, (from - run) / d)));
      part.push(run + d <= to ? b : on((to - run) / d));
    }
    run += d;
  }
  return tidy(part);
}

// A binary heap of [cost, state], cheapest first; equal costs come out by state, so the result is always the same.
export function heap() {
  const items = [], less = (a, b) => a[0] < b[0] || a[0] === b[0] && a[1] < b[1];
  return {
    push(item) {
      let i = items.length;
      for (let up; i > 0 && less(item, items[up = (i - 1) >> 1]); i = up) items[i] = items[up];
      items[i] = item;
    },
    pop() {
      const top = items[0], last = items.pop();
      if (items.length) {
        let i = 0;
        for (let down; (down = 2 * i + 1) < items.length; i = down) {
          if (down + 1 < items.length && less(items[down + 1], items[down])) down++;
          if (!less(items[down], last)) break;
          items[i] = items[down];
        }
        items[i] = last;
      }
      return top;
    },
  };
}

// The stretches after which a piece is back within `reach` metres of itself, as [from, to] in metres from its start. `run` is the way to each point.
// A wide bend doesn't count: the stretch must be over 1 km and over 4 times as long as the way across.
export function returns(piece, run, reach) {
  const spots = [], cells = new Map(), found = [], w = reach / DEGREE / Math.cos(rad(piece[0][1])), h = reach / DEGREE;
  for (let i = 1, next = 0; i < piece.length; i++) for (; next <= run[i]; next += RETURN_STEP) {
    const t = run[i] === run[i - 1] ? 0 : (next - run[i - 1]) / (run[i] - run[i - 1]), a = piece[i - 1], b = piece[i];
    spots.push({ at: next, point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] });
  }
  for (const spot of spots) {
    const x = Math.floor((spot.point[0] + 180) / w), y = Math.floor((spot.point[1] + 90) / h);
    let last = null;                    // the latest earlier spot that counts makes the shortest stretch
    for (let cx = x - 1; cx <= x + 1; cx++) for (let cy = y - 1; cy <= y + 1; cy++) for (const other of cells.get(square(cx, cy)) ?? []) {
      const long = spot.at - other.at, across = metres(spot.point, other.point);
      if (long > Math.max(1000, 4 * across) && across <= reach && (!last || other.at > last.at)) last = other;
    }
    if (last) found.push([last.at, spot.at]);
    const key = square(x, y);
    if (cells.has(key)) cells.get(key).push(spot); else cells.set(key, [spot]);
  }
  return found;
}

// The places a route has to pass, in order, so that it can't skip part of the piece. Each is either a spot (`point`: the start, the end, or
// where the piece turns back) or any node along a stretch of the piece: a loop has three such stretches, or the shortest route would leave it out.
function stopsOf(piece, corridor) {
  const run = [0], seen = new Map(), turns = [], loops = [];
  for (let i = 1; i < piece.length; i++) run.push(run[i - 1] + metres(piece[i - 1], piece[i]));
  const spot = i => ({ point: piece[i], at: run[i], from: run[i], to: run[i] }), size = run.at(-1);
  for (let i = 1; i + 1 < piece.length; i++)
    if (angle(piece[i], piece[i - 1], piece[i + 1]) < TURN && angle(piece[i], lookFrom(piece, i, -1), lookFrom(piece, i, 1)) < TURN) turns.push(spot(i));
  const stretches = (start, length) => [1, 2].map(k => ({ at: start + length * k / 3, from: start + length * (k / 3 - 1 / 6), to: start + length * (k / 3 + 1 / 6) }));
  if (same(piece[0], piece.at(-1)) && !turns.length) return { ring: true, size, stops: stretches(0, size) };
  piece.forEach((p, i) => {
    const key = p.join();
    if (seen.has(key)) loops.push([run[seen.get(key)], run[i]]);
    seen.set(key, i);
  });
  // A long piece that ends near its start is a loop too: the shortest route would hardly leave the spot.
  if (size > 2 * JOIN && metres(piece[0], piece.at(-1)) < JOIN) loops.push([0, size]);
  // So does one that comes back near itself, like a spiral that crosses over its own track: the shortest route could change over there.
  loops.push(...returns(piece, run, corridor * 2));
  const stops = [...turns];
  for (const [from, to] of loops.sort((a, b) => a[1] - a[0] - (b[1] - b[0])))
    if (!stops.some(s => s.at > from && s.at < to)) stops.push(...stretches(from, to - from));
  return { ring: false, size, stops: [spot(0), ...stops.sort((a, b) => a.at - b.at), spot(piece.length - 1)] };
}

// Finds the track that runs along an official piece, or null if there is none without a break.
// Only track within `corridor` metres of the piece counts. The route is the cheapest one, where an edge costs
// length x (1 + metres from the piece at its middle / 25) x want(way). It may jump between loose ends up to 400 m apart at 10 times the
// distance; `gaps` lists each jump as {metres, from, to}. It turns back only where the piece does, so it can't go up a branch and return:
// a bend under 30 degrees counts, and so do several within 60 m that add up to one.
// Where the track ends early, the route may stop up to 400 m short of the piece; comparing the piece with the route shows that.
export function follow(graph, piece, { corridor = 300, want = () => 1 } = {}) {
  const line = tidy(piece);
  if (line.length < 2) return null;
  const { ring, size, stops } = stopsOf(line, corridor), { points, target } = graph;
  if (!ring) return finish(search(graph, line, line, stops, corridor, want));
  // A closed loop has no real start. Go round twice, then keep one round: from the first hop that comes again, with the same track before it, to where it does.
  const twice = [...line, ...line.slice(1)], shift = by => s => ({ ...s, at: s.at + by, from: s.from + by, to: s.to + by });
  const end = at => ({ point: line[0], at, from: at, to: at }), seam = { at: size, from: size * 5 / 6, to: size * 7 / 6 };
  const hops = search(graph, twice, line, [end(0), ...stops, seam, ...stops.map(shift(size)), end(size * 2)], corridor, want);
  const seen = new Map();
  for (let i = 0; i < (hops?.length ?? 0); i++) {
    const { state } = hops[i];
    if (seen.has(state)) {
      const round = hops.slice(seen.get(state), i), away = round.map(h => metres(points[h.from], line[0]));
      const start = away.indexOf(away.reduce((a, b) => Math.min(a, b)));
      return finish([...round.slice(start), ...round.slice(0, start)]);
    }
    seen.set(state, i);
  }
  return null;

  function finish(hops) {
    if (!hops?.length) return null;
    return {
      points: [hops[0].from, ...hops.map(h => h.to)].map(n => points[n].slice()),
      gaps: hops.filter(h => h.jump).map(h => ({ metres: metres(points[h.from], points[h.to]), from: points[h.from].slice(), to: points[h.to].slice() })),
    };
  }
}

// The cheapest way past all stops, as a list of hops {from, to, jump, state} between nodes, or null.
// What may follow at a node depends on how the route got there, so a state of the search is the last stretch of a route: `trail` holds its
// nodes and `legs` the metres between them, as far back as turnsBack can look. `jump` tells if the last hop was a jump.
// A trail of one node may leave in any direction. `whole` is the piece itself; `line` may go round it twice.
function search(graph, line, whole, stops, corridor, want) {
  const { points, target, first, out, wayOf } = graph, states = [], ids = new Map();
  const stateOf = (trail, legs, jump) => {
    const key = trail.join() + (jump ? ' jump' : '');
    let id = ids.get(key);
    if (id === undefined) { ids.set(key, id = states.length); states.push({ trail, legs, jump }); }
    return id;
  };
  const at = id => states[id].trail.at(-1), alone = n => stateOf([n], [], false);
  const turned = (trail, legs, ends) => trail.length > 2 && turnsBack(trail.map(n => points[n]), legs, ends);
  // The state after one more hop, or null if the route has turned back.
  const onward = (id, n, length, jump) => {
    let trail = [...states[id].trail, n], legs = [...states[id].legs, length];
    if (turned(trail, legs, false)) return null;
    let from = legs.length;
    for (let sum = 0; from > 0 && sum < BACK + 2 * LOOK;) sum += legs[--from];
    if (from > 0) { trail = trail.slice(from); legs = legs.slice(from); }
    return stateOf(trail, legs, jump);
  };
  const wants = new Map(), jumps = new Map();
  const wanted = w => { if (!wants.has(w)) wants.set(w, want(graph.ways[w])); return wants.get(w); };
  // The jumps from a loose end. They may not turn back either: not at either end, and not by coming home on a track beside the first.
  const jumpsFrom = e => {
    if (jumps.has(e)) return jumps.get(e);
    const list = [], a = points[e], behind = points[target[out[first[e]]]];
    for (const { node: f, metres: d } of around(graph, graph.looseCells, a, JOIN)) {
      if (f === e) continue;
      const b = points[f], ahead = points[target[out[first[f]]]];
      if (angle(a, behind, b) >= TURN && angle(b, a, ahead) >= TURN && angleOver(a, behind, b, ahead) >= TURN) list.push({ to: f, length: d });
    }
    jumps.set(e, list);
    return list;
  };
  const onWhole = lineIndex(whole, corridor), size = lengthOf(whole);
  let sources = null;
  const layers = [];
  for (let k = 1; k < stops.length; k++) {
    const here = stops[k - 1], goal = stops[k], last = k === stops.length - 1;
    const part = cut(line, here.from, goal.to);
    const index = part.length > 1 ? lineIndex(part, corridor) : (p, only, d = metres(p, part[0] ?? goal.point)) => d <= corridor ? { metres: d } : null;
    const inside = new Map(), edges = new Map();
    const near = n => { if (!inside.has(n)) inside.set(n, index(points[n], true) !== null); return inside.get(n); };
    const edgeOf = s => {
      const e = s >> 1;
      if (!edges.has(e)) {
        const a = points[target[s]], b = points[target[s ^ 1]], middle = index([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], true), length = metres(a, b);
        edges.set(e, { length, cost: middle ? length * (1 + middle.metres / 25) * wanted(wayOf[e]) : Infinity });
      }
      return edges.get(e);
    };
    // What it costs to count a node as the spot of a stop: nothing for the nearest one. Others count too, because the nearest
    // often belongs to another line that crosses here. Track may end as far from the spot as a jump may reach.
    const spotCosts = p => {
      const found = around(graph, graph.cells, p, Math.max(corridor, JOIN)).filter(c => near(c.node)), least = found.reduce((d, c) => Math.min(d, c.metres), Infinity);
      return new Map(found.map(c => [c.node, (c.metres - least) * END_COST]));
    };
    if (k === 1) sources = new Map([...spotCosts(here.point)].map(([n, cost]) => [alone(n), { cost, from: null }]));
    const costs = new Map(), previous = new Map(), queue = heap(), reached = new Map(), spots = goal.point && spotCosts(goal.point), passes = new Map();
    const isPassed = n => {
      if (!passes.has(n)) {
        const along = onWhole(points[n], true)?.along;
        passes.set(n, along !== undefined && [0, size, 2 * size].some(round => along + round >= goal.from - 0.01 && along + round <= goal.to + 0.01));
      }
      return passes.get(n);
    };
    const offer = (state, cost, from) => {
      if (state !== null && cost < (costs.get(state) ?? Infinity)) { costs.set(state, cost); previous.set(state, from); queue.push([cost, state]); }
    };
    const reach = (state, cost, from) => { if (cost < (reached.get(state)?.cost ?? Infinity)) reached.set(state, { cost, from }); };
    for (const [state, { cost }] of sources) if (near(at(state))) offer(state, cost, null);
    let best = Infinity;
    for (let top; (top = queue.pop()) && top[0] < best;) {
      const [cost, state] = top;
      if (cost > costs.get(state)) continue;
      const { trail, legs, jump } = states[state], n = trail.at(-1), back = trail.length > 1 ? points[trail.at(-2)] : null;
      if (!spots) { if (isPassed(n)) reach(state, cost, state); }
      else if (spots.has(n) && !turned(trail, legs, true)) {
        reach(alone(n), cost + spots.get(n), state);
        if (last) best = Math.min(best, cost + spots.get(n));
      }
      for (let i = first[n]; i < first[n + 1]; i++) {
        const to = target[out[i]];
        if (!near(to) || back && !jump && angle(points[n], back, points[to]) < TURN) continue;
        const edge = edgeOf(out[i]);
        if (edge.cost < Infinity) offer(onward(state, to, edge.length, false), cost + edge.cost, state);
      }
      if (!jump && graph.loose[n]) for (const { to, length } of jumpsFrom(n)) if (near(to)) offer(onward(state, to, length, true), cost + length * JOIN_COST, state);
    }
    if (!reached.size) return null;
    layers.push({ previous, reached });
    sources = reached;
  }
  // Walk back from the cheapest end through each layer to its start.
  let state = null, least = Infinity;
  for (const [s, { cost }] of sources) if (cost < least || cost === least && s < state) { least = cost; state = s; }
  const hops = [];
  for (const { previous, reached } of layers.reverse()) {
    state = reached.get(state).from;
    for (let from; (from = previous.get(state)) !== null; state = from) hops.push({ from: at(from), to: at(state), jump: states[state].jump, state });
  }
  return hops.reverse();
}

// How far a route is from another one, measured every 25 m along the first: the median and the worst distance and where that is,
// the share in percent that lies within 10 m and 30 m, and the longest stretch that stays more than 30 m away.
// It looks one way only. To find parts that the first route leaves out, compare the other way round as well.
export function compare(points, reference) {
  const index = lineIndex(reference, 300), spots = [];
  let run = 0, next = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = metres(a, b);
    for (; next <= run + d; next += STEP) {
      const t = d === 0 ? 0 : (next - run) / d;
      spots.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    run += d;
  }
  if (next - STEP < run || !spots.length) spots.push(points.at(-1));
  const away = spots.map(p => index(p).metres), sorted = away.toSorted((a, b) => a - b), half = sorted.length >> 1;
  const within = limit => 100 * away.filter(d => d <= limit).length / away.length;
  const worst = sorted.at(-1);
  let longest = 0, over = 0;
  for (const d of away) { over = d > 30 ? over + 1 : 0; longest = Math.max(longest, over); }
  return {
    median: sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2,
    within10: within(10), within30: within(30), worst, worstAt: spots[away.indexOf(worst)].slice(), longestOver30: Math.min(longest * STEP, run),
  };
}
