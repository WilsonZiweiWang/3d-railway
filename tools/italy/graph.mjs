// Routes trains over OpenStreetMap track. Nothing here joins track that OSM does not join.
import { metres } from '../routes/geo.mjs';
import { heap } from '../routes/trace.mjs';

const CELL = .01;                    // degrees, for finding track near a stop
const USED = .75;                    // a train prefers the track of the trains before it, so double track is drawn once
const AWAY = 12;                     // cost of each metre between a station and its track
const LEAST = .6 * USED;             // the lowest cost of a metre of track, see profiles
const TURN = 1500;                   // cost of turning back at a stop

// reach: how far a stop can be from its track. rail: usable kinds of track. cost: factor on the length of a way.
const service = { yard: 8, siding: 2.5, spur: 4, crossover: 1.3 };
const rail = new Set(['rail', 'light_rail', 'narrow_gauge']);
export const profiles = {
  highSpeed: { reach: 350, kinds: rail, cost: tags => tags.highspeed === 'yes' ? .6 : 1 },
  classic: { reach: 350, kinds: rail, cost: tags => tags.highspeed === 'yes' ? 4 : 1 },
  narrow: { reach: 250, kinds: new Set(['light_rail', 'narrow_gauge']), cost: tags => tags.railway === 'narrow_gauge' ? 1 : 2 },
  // The 950 mm trains of Potenza share two-gauge track with standard trains.
  narrowOrRail: { reach: 250, kinds: rail, cost: tags => tags.railway === 'narrow_gauge' ? 1 : tags.gauge?.includes('950') ? 1.2 : Infinity },
  metro: { reach: 250, kinds: new Set(['subway', 'light_rail', 'rail', 'monorail', 'narrow_gauge', 'funicular']), cost: tags => tags.railway === 'rail' ? 6 : 1 },
  narrowTram: { reach: 200, kinds: new Set(['tram', 'light_rail', 'narrow_gauge']), cost: () => 1 },
  rack: { reach: 200, kinds: new Set(['funicular', 'narrow_gauge', 'light_rail', 'rail', 'tram']), cost: tags => tags.railway === 'rail' ? 6 : 1 },
  mover: { reach: 150, kinds: new Set(['monorail', 'funicular']), cost: () => 1 },
  tram: { reach: 120, kinds: new Set(['tram', 'light_rail', 'monorail', 'funicular']), cost: () => 1 },
};
export const usable = tags => tags.usage !== 'freight' && tags.passenger !== 'no'
  && !['military', 'test', 'industrial'].includes(tags.usage);

export function trackGraph(ways) {
  const index = new Map(), nodes = [], edges = [], cells = new Map();
  const nodeOf = (id, point) => {
    if (!index.has(id)) { index.set(id, nodes.push({ point, edges: [] }) - 1); }
    return index.get(id);
  };
  const add = (a, b, way, at) => {
    const id = edges.push({ a, b, way, index: at, length: metres(nodes[a].point, nodes[b].point), used: false }) - 1;
    nodes[a].edges.push(id); nodes[b].edges.push(id);
    const [x, y] = nodes[a].point, [u, v] = nodes[b].point;
    for (let i = Math.floor(Math.min(x, u) / CELL); i <= Math.floor(Math.max(x, u) / CELL); i++) {
      for (let j = Math.floor(Math.min(y, v) / CELL); j <= Math.floor(Math.max(y, v) / CELL); j++) {
        const key = i + ',' + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(id);
      }
    }
  };
  for (const way of ways.filter(({ tags }) => usable(tags))) {
    for (let i = 1; i < way.points.length; i++) {
      const a = nodeOf(way.nodeIds[i - 1], way.points[i - 1]), b = nodeOf(way.nodeIds[i], way.points[i]);
      if (a !== b) add(a, b, way, i);
    }
  }
  return { nodes, edges, cells };
}

function project(p, a, b) {
  const kx = Math.cos(p[1] * Math.PI / 180), ax = (a[0] - p[0]) * kx, ay = a[1] - p[1], dx = (b[0] - a[0]) * kx, dy = b[1] - a[1];
  const size = dx * dx + dy * dy, t = size ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / size)) : 0;
  const point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return { t, point, away: metres(p, point) };
}

const factor = (graph, edge, profile, allow) => {
  const { tags } = edge.way;
  if (!profile.kinds.has(tags.railway)) return Infinity;
  if (allow && !allow(edge.way)) return Infinity;
  return profile.cost(tags) * (service[tags.service] ?? 1) * (edge.used ? USED : 1);
};

// The places on track where a train can stop, the nearest of each way.
function spotsAt(graph, stop, profile, allow) {
  const reach = stop.reach ?? profile.reach, best = new Map();
  const dy = reach / 111195, dx = dy / Math.cos(stop.point[1] * Math.PI / 180), [x, y] = stop.point, seen = new Set();
  for (let i = Math.floor((x - dx) / CELL); i <= Math.floor((x + dx) / CELL); i++) {
    for (let j = Math.floor((y - dy) / CELL); j <= Math.floor((y + dy) / CELL); j++) {
      for (const id of graph.cells.get(i + ',' + j) ?? []) {
        if (seen.has(id)) continue;
        seen.add(id);
        const edge = graph.edges[id];
        if (factor(graph, edge, profile, allow) === Infinity) continue;
        const spot = project(stop.point, graph.nodes[edge.a].point, graph.nodes[edge.b].point);
        if (spot.away <= reach && !(best.get(edge.way)?.away <= spot.away)) best.set(edge.way, { ...spot, id });
      }
    }
  }
  return [...best.values()].sort((a, b) => a.away - b.away || a.id - b.id).slice(0, 40);
}

// The state of a search is a directed edge, so a train cannot turn back between stops.
const state = (id, forward) => id * 2 + (forward ? 1 : 0);

/**
 * graph from trackGraph. stops: [{id, point, reach?, via?}] in order. A stop with via only guides the route.
 * mark: later trains prefer the track of this one.
 * Returns {points, legs: [points], edges, wayIds, stops: [{id, point}], reversals: [stop id], problems}. points is null if there is a problem.
 */
export function route(graph, stops, profileName, { allow, mark = true } = {}) {
  const profile = profiles[profileName], { nodes, edges } = graph;
  const spots = stops.map(stop => spotsAt(graph, stop, profile, allow));
  const bare = spots.findIndex(list => !list.length);
  const fail = text => ({ points: null, wayIds: [], stops: [], reversals: [], problems: [text] });
  if (bare >= 0) return fail('no track at ' + stops[bare].id);
  const weight = edge => edge.length * factor(graph, edge, profile, allow);

  // One arrival for each spot and direction: {cost, spot, forward, prior, path}.
  let arrivals = spots[0].flatMap(spot => [true, false].map(forward => ({ cost: spot.away * AWAY, spot, forward, prior: null, path: [] })));
  for (let n = 1; n < stops.length; n++) {
    const cost = new Map(), from = new Map(), queue = heap(), found = new Map();
    // No track costs less than LEAST for each metre, so track that leads away from the next stop is tried last or never.
    const goal = stops[n].point, slack = stops[n].reach ?? profile.reach;
    const ahead = node => LEAST * Math.max(0, metres(nodes[node].point, goal) - slack);
    const targets = new Map();
    for (const spot of spots[n]) { if (!targets.has(spot.id)) targets.set(spot.id, []); targets.get(spot.id).push(spot); }
    const finish = (spot, forward, total, start, last) => {
      const key = spots[n].indexOf(spot) * 2 + (forward ? 1 : 0), sum = total + spot.away * AWAY;
      if (!(found.get(key)?.cost <= sum)) found.set(key, { cost: sum, spot, forward, start, last });
    };
    const reach = (id, forward, total, before, start) => {
      const key = state(id, forward);
      if (total >= (cost.get(key) ?? Infinity)) return;
      cost.set(key, total); from.set(key, { before, start });
      queue.push([total + ahead(forward ? edges[id].b : edges[id].a), key, total]);
    };
    for (const arrival of arrivals) {
      const { spot, cost: base } = arrival, edge = edges[spot.id];
      for (const forward of [true, false]) {
        const start = { arrival, forward };
        const begin = base + (n > 1 && forward !== arrival.forward ? stops[n - 1].via ? Infinity : TURN : 0);
        if (begin === Infinity) continue;
        const full = weight(edge);
        for (const target of targets.get(spot.id) ?? []) {
          if (forward ? target.t >= spot.t : target.t <= spot.t) finish(target, forward, begin + full * Math.abs(target.t - spot.t), start, null);
        }
        const end = forward ? edge.b : edge.a, total = begin + full * (forward ? 1 - spot.t : spot.t);
        for (const next of nodes[end].edges) if (next !== spot.id) {
          if (factor(graph, edges[next], profile, allow) !== Infinity && !sharp(graph, edge, edges[next], end)) reach(next, edges[next].a === end, total, null, start);
        }
      }
    }
    let limit = Infinity;
    for (let entry; (entry = queue.pop()) && entry[0] <= limit;) {
      const [, key, total] = entry;
      if (total !== cost.get(key)) continue;
      const id = key >> 1, forward = (key & 1) === 1, edge = edges[id], full = weight(edge);
      for (const target of targets.get(id) ?? []) finish(target, forward, total + full * (forward ? target.t : 1 - target.t), null, key);
      if (found.size) limit = Math.min(...[...found.values()].map(f => f.cost)) + 4000;
      const end = forward ? edge.b : edge.a;
      for (const next of nodes[end].edges) if (next !== id) {
        if (factor(graph, edges[next], profile, allow) === Infinity || sharp(graph, edge, edges[next], end)) continue;
        reach(next, edges[next].a === end, total + full, key, null);
      }
    }
    if (!found.size) return fail('no track from ' + stops[n - 1].id + ' to ' + stops[n].id);
    arrivals = [...found.values()].map(({ cost: sum, spot, forward, start, last }) => {
      const path = [];
      let origin = start;
      for (let key = last; key !== null;) {
        path.push(key);
        const step = from.get(key);
        if (step.before === null) origin = step.start;
        key = step.before;
      }
      return { cost: sum, spot, forward, path: path.reverse(), prior: origin.arrival, left: origin.forward };
    });
  }

  const best = arrivals.reduce((a, b) => b.cost < a.cost ? b : a), legs = [];
  for (let leg = best; leg.prior; leg = leg.prior) legs.push(leg);
  legs.reverse();
  const points = [legs[0].prior.spot.point], wayIds = new Set(), used = new Set(), reversals = [], parts = [];
  let part;
  const push = point => { const last = points.at(-1); if (point[0] !== last[0] || point[1] !== last[1]) { points.push(point); part.push(point); } };
  const use = id => { if (mark) edges[id].used = true; used.add(id); wayIds.add(edges[id].way.id); };
  legs.forEach((leg, i) => {
    parts.push(part = [points.at(-1)]);
    if (i && leg.left !== leg.prior.forward) reversals.push(stops[i].id);
    use(leg.prior.spot.id);
    const first = edges[leg.prior.spot.id];
    if (leg.path.length) push(nodes[leg.left ? first.b : first.a].point);
    leg.path.forEach((key, k) => {
      use(key >> 1);
      const edge = edges[key >> 1];
      if (k < leg.path.length - 1) push(nodes[key & 1 ? edge.b : edge.a].point);
    });
    push(leg.spot.point);
  });
  return { points, legs: parts, edges: [...used], wayIds: [...wayIds], stops: stops.map((stop, i) => ({ id: stop.id, point: i ? legs[i - 1].spot.point : legs[0].prior.spot.point })), reversals, problems: [] };
}

// Trains do not take a turn of more than 100 degrees where two tracks meet.
function sharp({ nodes }, one, next, at) {
  const p = nodes[at].point, a = nodes[one.a === at ? one.b : one.a].point, b = nodes[next.a === at ? next.b : next.a].point;
  const k = Math.cos(p[1] * Math.PI / 180);
  const ux = (p[0] - a[0]) * k, uy = p[1] - a[1], vx = (b[0] - p[0]) * k, vy = b[1] - p[1];
  return ux * vx + uy * vy < -.17 * Math.hypot(ux, uy) * Math.hypot(vx, vy);
}
