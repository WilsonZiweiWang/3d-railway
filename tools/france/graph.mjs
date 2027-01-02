// Finds the track a train takes between its scheduled stops. Points are [longitude, latitude]; lengths are in metres, times in seconds.
//
// OpenStreetMap ways are joined only where they share a node, so a bridge is never a junction. A route is the quickest one
// that never turns back between stops: at each node the angle between two tracks tells whether a train can pass from one to
// the other. It may reverse at a scheduled stop, at a cost. OpenStreetMap's own route relations are not used.
import { metres } from '../routes/geo.mjs';
import { plain } from './inventory.mjs';

const DEGREE = 111195, rad = Math.PI / 180;
const CELL = 0.01;                      // degrees; squares that hold track for finding stops
const LOOK = 12;                        // metres along a track over which its direction at a node is taken
const SLACK = 400;                      // seconds past the best arrival at a stop for which other platforms are still tried
// Speed limits are in km/h unless they say mph.
const limitOf = ({ maxspeed }) => parseInt(maxspeed) * (/mph/.test(maxspeed) ? 1.609 : 1);
const HIGH = tags => tags.highspeed === 'yes' || limitOf(tags) > 220;

// cap: top speed in km/h. use: speed factor by kind of track. turn: sharpest bend in degrees. snap: metres to look for a stop, then a wider try.
// away: seconds per metre between stop and track. reverse: cost in seconds.
export const PROFILES = {
  highSpeed: { cap: 320, use: { rail: 1, narrow_gauge: .3 }, turn: 60, snap: [300, 900], away: .3, reverse: 240 },
  train: { cap: 200, use: { rail: 1, narrow_gauge: 1, light_rail: .8 }, classic: true, turn: 60, snap: [300, 900], away: .3, reverse: 240 },
  // For countries where conventional trains run on every main line, and where track tagged for freight may have passenger trains too.
  mainline: { cap: 200, use: { rail: 1, narrow_gauge: 1, light_rail: .8 }, shared: true, turn: 60, snap: [300, 900], away: .3, reverse: 240 },
  // Spain has three gauges, often side by side. Track whose gauge is not mapped may be any.
  iberian: { cap: 200, use: { rail: 1, narrow_gauge: 1, light_rail: .8 }, gauge: /1668/, shared: true, turn: 60, snap: [300, 900], away: .3, reverse: 240 },
  metre: { cap: 120, use: { rail: 1, narrow_gauge: 1, light_rail: 1, subway: 1, tram: 1 }, gauge: /1000/, shared: true, tourist: true, turn: 90, snap: [150, 500], away: .5, reverse: 180 },
  local: { cap: 120, use: { rail: 1, narrow_gauge: 1, light_rail: 1, subway: 1, tram: 1 }, turn: 100, snap: [150, 400], away: .5, reverse: 180 },
  tramTrain: { cap: 100, use: { rail: 1, narrow_gauge: 1, light_rail: 1, tram: 1 }, classic: true, turn: 80, snap: [120, 400], away: .5, reverse: 180 },
  metro: { cap: 100, use: { subway: 1, light_rail: .9, monorail: 1 }, turn: 110, snap: [150, 400], away: .5, reverse: 180 },
  tram: { cap: 70, use: { tram: 1, light_rail: 1 }, turn: 100, snap: [80, 250], away: 1, reverse: 180 },
};
const USUAL = { rail: 100, narrow_gauge: 80, light_rail: 60, tram: 40, subway: 60, monorail: 40 };

function speedOf(tags, profile) {
  const factor = profile.use[tags.railway];
  if (!factor || profile.gauge && tags.gauge && !profile.gauge.test(tags.gauge) || ['industrial', 'military', 'test'].includes(tags.usage) || tags.access === 'private' && tags.service) return 0;
  // A few trains do use track mapped as freight or tourist track, or a stretch of new line. It is a last resort for the others.
  const rare = profile.classic && HIGH(tags) ? .3 : tags.usage === 'freight' || tags.usage === 'tourism' && !profile.tourist ? .5 : tags['railway:traffic_mode'] === 'freight' ? profile.shared ? .8 : .5 : 1;
  const usual = HIGH(tags) ? 300 : tags.usage === 'branch' ? Math.min(80, USUAL[tags.railway]) : USUAL[tags.railway];
  const speed = Math.min(limitOf(tags) || usual, profile.cap) * factor * rare;
  // Stations have platforms on track mapped as sidings, so it may be used, but never as a short cut.
  return ['siding', 'yard', 'spur'].includes(tags.service) ? Math.min(speed, 40) / 4 : tags.service === 'crossover' ? Math.min(speed, 80) : speed;
}

// osm: {nodes: {id: point}, ways: [{nodes, tags}], crossings: [node id]}. Track between two junctions becomes one edge.
// Edge e has two directions, 2e and 2e + 1.
export function buildGraph({ nodes, ways, crossings = [] }) {
  const index = new Map(), points = [], links = [];
  const nodeOf = id => { let n = index.get(id); if (n === undefined) { index.set(id, n = points.length); points.push(nodes[id]); links.push([]); } return n; };
  const from = [], to = [], tagsOf = [], seen = new Set();
  for (const { nodes: ids, tags } of ways) for (let i = 1; i < ids.length; i++) {
    const a = nodeOf(ids[i - 1]), b = nodeOf(ids[i]), key = a < b ? a + ',' + b : b + ',' + a;
    if (a === b || seen.has(key)) continue;
    seen.add(key);
    links[a].push(from.length); links[b].push(from.length);
    from.push(a); to.push(b); tagsOf.push(tags);
  }
  const same = (p, q) => p === q || JSON.stringify(p) === JSON.stringify(q);
  const joint = n => links[n].length !== 2 || !same(tagsOf[links[n][0]], tagsOf[links[n][1]]);
  const edges = [], used = new Uint8Array(from.length);
  const grow = (start, first) => {
    const line = [start];
    let n = start, s = first;
    for (;;) {
      used[s] = 1;
      n = from[s] === n ? to[s] : from[s];
      line.push(n);
      if (n === start || joint(n)) break;
      s = links[n].find(other => !used[other]);
      if (s === undefined) break;
    }
    edges.push({ nodes: line, tags: tagsOf[first] });
  };
  for (let n = 0; n < points.length; n++) if (joint(n)) for (const s of links[n]) if (!used[s]) grow(n, s);
  for (let s = 0; s < from.length; s++) if (!used[s]) grow(from[s], s);

  const out = points.map(() => []), cells = new Map();
  edges.forEach((edge, e) => {
    edge.points = edge.nodes.map(n => points[n]);
    edge.along = [0];
    for (let i = 1; i < edge.points.length; i++) {
      edge.along.push(edge.along[i - 1] + metres(edge.points[i - 1], edge.points[i]));
      const [a, b] = [edge.points[i - 1], edge.points[i]];
      for (let x = Math.floor(Math.min(a[0], b[0]) / CELL); x <= Math.floor(Math.max(a[0], b[0]) / CELL); x++) {
        for (let y = Math.floor(Math.min(a[1], b[1]) / CELL); y <= Math.floor(Math.max(a[1], b[1]) / CELL); y++) {
          const cell = x * 1e6 + y;
          if (!cells.has(cell)) cells.set(cell, new Set());
          cells.get(cell).add(e);
        }
      }
    }
    edge.length = edge.along.at(-1);
    out[edge.nodes[0]].push(2 * e);
    out[edge.nodes.at(-1)].push(2 * e + 1);
  });
  // The direction in which each directed edge leaves its first node, as a unit vector.
  const leave = new Float64Array(edges.length * 4);
  edges.forEach(({ points: line }, e) => {
    for (const way of [0, 1]) {
      const list = way ? line.toReversed() : line, k = Math.cos(list[0][1] * rad);
      let i = 1;
      while (i + 1 < list.length && metres(list[0], list[i]) < LOOK) i++;
      const x = (list[i][0] - list[0][0]) * k, y = list[i][1] - list[0][1], size = Math.hypot(x, y) || 1;
      leave[(2 * e + way) * 2] = x / size; leave[(2 * e + way) * 2 + 1] = y / size;
    }
  });
  return { index, points, edges, out, cells, leave, crossings: new Set(crossings.map(id => index.get(id))), costs: new Map(), next: new Map(),
    dist: new Float64Array(edges.length * 2), prev: new Int32Array(edges.length * 2), stamp: new Uint32Array(edges.length * 2), done: new Uint32Array(edges.length * 2), round: 0 };
}

const headOf = (graph, d) => { const { nodes } = graph.edges[d >> 1]; return d & 1 ? nodes[0] : nodes.at(-1); };

function costsFor(graph, name) {
  if (!graph.costs.has(name)) {
    const profile = PROFILES[name];
    graph.costs.set(name, Float64Array.from(graph.edges, ({ length, tags }) => { const speed = speedOf(tags, profile); return speed ? length / speed * 3.6 : Infinity; }));
    graph.next.set(name, new Map());
  }
  return graph.costs.get(name);
}

// Where a train that comes to a flat crossing by one arm leaves it. The arms make two through tracks: the pairs that together bend least.
function throughOf({ out, leave }, cost, node, arm) {
  const arms = out[node].filter(n => cost[n >> 1] < Infinity), bend = (a, b) => Math.acos(Math.max(-1, Math.min(1, -(leave[a * 2] * leave[b * 2] + leave[a * 2 + 1] * leave[b * 2 + 1]))));
  if (arms.length !== 4) return arms.length < 3 ? null : arms.filter(n => n !== arm).reduce((a, b) => bend(arm, b) < bend(arm, a) ? b : a);
  const others = arms.filter(n => n !== arm), total = n => { const [p, q] = others.filter(other => other !== n); return bend(arm, n) + bend(p, q); };
  return others.reduce((a, b) => total(b) < total(a) ? b : a);
}

// The directed edges a train on d can go on to.
function nextOf(graph, name, d) {
  const known = graph.next.get(name);
  let list = known.get(d);
  if (list) return list;
  const cost = graph.costs.get(name), node = headOf(graph, d), { leave } = graph, limit = -Math.cos(PROFILES[name].turn * rad);
  // Leaving on d ^ 1 is going back; a way on is one that points away from it.
  const x = leave[(d ^ 1) * 2], y = leave[(d ^ 1) * 2 + 1];
  const options = graph.out[node].filter(n => n !== (d ^ 1) && cost[n >> 1] < Infinity).map(n => [leave[n * 2] * x + leave[n * 2 + 1] * y, n]).filter(([dot]) => dot <= limit);
  const over = graph.crossings.has(node) ? throughOf(graph, cost, node, d ^ 1) : null;
  list = options.map(([, n]) => n).filter(n => over === null || n === over);
  known.set(d, list);
  return list;
}

// Spots on usable track within reach of a stop: one per edge, the nearest.
function spotsNear(graph, cost, [x, y], reach) {
  const found = [], k = Math.cos(y * rad), dx = reach / DEGREE / k, dy = reach / DEGREE, near = new Set();
  for (let i = Math.floor((x - dx) / CELL); i <= Math.floor((x + dx) / CELL); i++) for (let j = Math.floor((y - dy) / CELL); j <= Math.floor((y + dy) / CELL); j++) {
    for (const e of graph.cells.get(i * 1e6 + j) ?? []) near.add(e);
  }
  for (const e of near) {
    if (cost[e] === Infinity) continue;
    const { points, along } = graph.edges[e];
    let best = reach, at = -1;
    for (let i = 1; i < points.length; i++) {
      const ax = (points[i - 1][0] - x) * k, ay = points[i - 1][1] - y, vx = (points[i][0] - points[i - 1][0]) * k, vy = points[i][1] - points[i - 1][1];
      const square = vx * vx + vy * vy, t = square ? Math.min(1, Math.max(0, -(ax * vx + ay * vy) / square)) : 0;
      const away = Math.hypot(ax + vx * t, ay + vy * t) * DEGREE;
      if (away < best) { best = away; at = along[i - 1] + (along[i] - along[i - 1]) * t; }
    }
    if (at >= 0) found.push({ edge: e, at, away: best });
  }
  return found;
}

class Heap {
  constructor() { this.keys = []; this.values = []; }
  push(key, value) {
    const { keys, values } = this;
    let i = keys.length;
    while (i > 0) { const up = i - 1 >> 1; if (keys[up] <= key) break; keys[i] = keys[up]; values[i] = values[up]; i = up; }
    keys[i] = key; values[i] = value;
  }
  pop() {
    const { keys, values } = this, top = [keys[0], values[0]], key = keys.pop(), value = values.pop(), n = keys.length;
    if (n) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && keys[c + 1] < keys[c]) c++; if (keys[c] >= key) break; keys[i] = keys[c]; values[i] = values[c]; i = c; }
      keys[i] = key; values[i] = value;
    }
    return top;
  }
  get size() { return this.keys.length; }
}

// Spots at a stop: {edge, at, away, extra}. A stop abroad has `exits`, the places where track is cut at the border.
function spotsOf(graph, name, stop) {
  const cost = costsFor(graph, name), profile = PROFILES[name];
  if (stop.exits) {
    return stop.exits.flatMap(({ node, point }) => (graph.out[graph.index.get(node)] ?? []).filter(d => cost[d >> 1] < Infinity)
      .map(d => ({ edge: d >> 1, at: d & 1 ? graph.edges[d >> 1].length : 0, away: 0, extra: metres(point, stop.point) / 30 })));
  }
  for (const reach of profile.snap) {
    const found = spotsNear(graph, cost, stop.point, reach);
    if (found.length) return found.map(spot => ({ ...spot, extra: spot.away * profile.away }));
  }
  return [];
}

/**
 * stops: [{id, name, point, seconds, exits?, pass?}], in order; a train can't turn at a point it only passes. Returns {points, legs, reversals, issue}.
 * legs: [{metres, seconds, away}] where seconds is the shortest running time at the limits and away the distance from the leg's last stop to its track.
 */
export function route(graph, { stops, profile: name }) {
  const cost = costsFor(graph, name), { reverse } = PROFILES[name], { dist, prev, stamp, done, edges } = graph;
  const fail = (code, i) => ({ points: [], legs: [], reversals: [], issue: { code, from: stops[i - 1]?.name ?? null, to: stops[i].name } });
  const layers = [];
  for (let i = 0; i < stops.length; i++) {
    const spots = spotsOf(graph, name, stops[i]);
    if (!spots.length) return fail('NO_TRACK', i);
    layers.push(spots);
  }
  // A state is a spot with the direction the train faces.
  let states = layers[0].flatMap((spot, s) => [0, 1].map(way => ({ spot, d: 2 * spot.edge + way, cost: spot.extra, before: null, path: null, turned: false })));
  for (let i = 1; i < stops.length; i++) {
    const round = ++graph.round, heap = new Heap(), origin = new Map(), targets = new Map(), best = new Map();
    layers[i].forEach((spot, t) => { if (!targets.has(spot.edge)) targets.set(spot.edge, []); targets.get(spot.edge).push([spot, t]); });
    let nearest = Infinity;
    const arrive = (d, spot, t, total, from, last) => {
      const key = t * 2 + (d & 1), sum = total + spot.extra;
      if (sum < (best.get(key)?.cost ?? Infinity)) { best.set(key, { cost: sum, d, spot, from, last }); nearest = Math.min(nearest, sum); }
    };
    const offer = (d, total, back) => { if (stamp[d] !== round || total < dist[d]) { stamp[d] = round; dist[d] = total; prev[d] = back; heap.push(total, d); return true; } return false; };
    for (const state of states) {
      const { d, spot } = state, { length } = edges[d >> 1], gone = d & 1 ? length - spot.at : spot.at, rate = cost[d >> 1] / (length || 1);
      for (const [other, t] of targets.get(d >> 1) ?? []) {
        const there = d & 1 ? length - other.at : other.at;
        if (there > gone + 1) arrive(d, other, t, state.cost + (there - gone) * rate, state, -1);
      }
      if (offer(d, state.cost + (length - gone) * rate, -1)) origin.set(d, state);
    }
    while (heap.size) {
      const [total, d] = heap.pop();
      if (total > nearest + SLACK) break;
      if (done[d] === round || total > dist[d]) continue;
      done[d] = round;
      for (const n of nextOf(graph, name, d)) {
        const own = cost[n >> 1], { length } = edges[n >> 1];
        for (const [other, t] of targets.get(n >> 1) ?? []) arrive(n, other, t, total + (n & 1 ? length - other.at : other.at) / (length || 1) * own, null, d);
        if (done[n] !== round) offer(n, total + own, d);
      }
    }
    if (!best.size) return fail('NO_PATH', i);
    const reached = [];
    for (const found of best.values()) {
      if (found.cost > nearest + SLACK) continue;
      let from = found.from;
      const path = [];
      if (!from) { let d = found.last; for (; prev[d] !== -1; d = prev[d]) path.push(d); path.push(d); path.reverse(); from = origin.get(d); }
      reached.push({ spot: found.spot, d: found.d, cost: found.cost, before: from, path, turned: false });
    }
    // Facing the other way after a reversal. Kept only if that is cheaper than arriving that way.
    const facing = new Map(reached.map(state => [state.d + ':' + state.spot.at, state]));
    states = reached.slice();
    if (i < stops.length - 1 && !stops[i].exits && !stops[i].pass) for (const state of reached) {
      const key = (state.d ^ 1) + ':' + state.spot.at, other = facing.get(key);
      if (!other || other.cost > state.cost + reverse) states.push({ ...state, d: state.d ^ 1, arrived: state.d, cost: state.cost + reverse, turned: true });
    }
  }
  let state = states.reduce((a, b) => b.cost < a.cost ? b : a);
  const legs = [], reversals = [];
  for (let i = stops.length - 1; i > 0; i--) {
    if (state.turned) reversals.unshift(stops[i].name);
    legs.unshift(legOf(graph, cost, state));
    state = state.before;
  }
  const points = [];
  for (const leg of legs) for (const p of leg.points) if (!points.length || p[0] !== points.at(-1)[0] || p[1] !== points.at(-1)[1]) points.push(p);
  return { points, legs: legs.map(({ points: line, ...leg }, i) => ({ ...leg, away: stops[i + 1].exits ? 0 : leg.away, from: stops[i].exits ? 0 : leg.from })), reversals, issue: null };
}

const spotPoint = ({ points, along }, at) => {
  let i = 1;
  while (i < points.length - 1 && along[i] < at) i++;
  const t = along[i] > along[i - 1] ? (at - along[i - 1]) / (along[i] - along[i - 1]) : 0;
  return [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t];
};

function legOf({ edges }, cost, { spot, d, before, path, arrived = d }) {
  const points = [];
  let length = 0, seconds = 0;
  // The part of a directed edge between two distances from the edge's own start.
  const add = (way, from, to) => {
    const edge = edges[way >> 1], low = Math.min(from, to), high = Math.max(from, to);
    const middle = edge.points.filter((_, i) => edge.along[i] > low && edge.along[i] < high);
    points.push(spotPoint(edge, from), ...(way & 1 ? middle.reverse() : middle), spotPoint(edge, to));
    length += high - low;
    seconds += (high - low) / (edge.length || 1) * cost[way >> 1];
  };
  const end = way => way & 1 ? 0 : edges[way >> 1].length, start = way => way & 1 ? edges[way >> 1].length : 0;
  if (!path.length) add(arrived, before.spot.at, spot.at);
  else {
    path.forEach((way, i) => add(way, i ? start(way) : before.spot.at, end(way)));
    add(arrived, start(arrived), spot.at);
  }
  return { points, metres: length, seconds, away: spot.away, from: before.spot.away };
}

// Why a route can't be trusted, or null. `reviewed` holds legs "from|to" whose long way round was checked by hand.
export function checkRoute({ legs, issue }, stops, name, reviewed = new Set()) {
  const known = (...names) => { const legOf = list => list.map(plain).sort().join('|'), own = legOf(names); return [...reviewed].some(leg => legOf(leg.split('|')) === own); };
  if (issue) return `${issue.code}: ${issue.from ?? ''} – ${issue.to}`;
  for (const [i, leg] of legs.entries()) {
    const a = stops[i], b = stops[i + 1], label = `${a.name} – ${b.name}`, direct = metres(a.point, b.point);
    if (a.exits || b.exits) continue;
    const planned = (b.seconds ?? NaN) - (a.departs ?? a.seconds ?? NaN);
    if (planned > 0 && leg.seconds > planned * 1.25 + 150 && !known(a.name, b.name)) return `The timetable is too fast for this route: ${label}, ${Math.round(planned / 60)} min for ${Math.round(leg.metres / 1000)} km`;
    if (leg.metres > direct * 1.6 + 3000 && !known(a.name, b.name)) return `Possible detour: ${label}, ${Math.round(leg.metres / 1000)} km for ${Math.round(direct / 1000)} km direct`;
  }
  return null;
}
