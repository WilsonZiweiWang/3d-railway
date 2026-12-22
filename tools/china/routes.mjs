// Traces the lines of the China map along OpenStreetMap track, and keeps only routes that pass the quality checks.
import { encode, lengthOf, metres, nearest } from '../routes/geo.mjs';
import { simplifyPieces } from '../routes/pieces.mjs';
import { lineIndex, trackGraph } from '../routes/trace.mjs';
export { readChinaMap } from './source.mjs';

const MAX_MISSING = 0.1, STOP_LIMIT = 50, TOLERANCE = 10;
const END_REACH = 2000, STOP_REACH = 800, KEEP = 10, JOIN = 400, JOIN_COST = 10, SNAP_COST = 10;   // metres, except the costs
const DETOUR = 1.3, SLACK = 500, DEV_MIN = 1500, DEV_MAX = 8000, DEGREE = 111195, CELL = 0.005;

const coordinate = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
const placeAt = place => Array.isArray(place) ? [place[0], place[1]] : place?.at;
const nameOf = place => Array.isArray(place) ? place[2] : place?.name;
const stopsOf = line => line.points.filter(p => typeof p === 'string');

// The line's points as an ordered [lon, lat] guide; a loop returns to its start.
export function guidePoints(line, places) {
  if (!Array.isArray(line.points)) throw new Error(`${line.name}: no points to guide the route`);
  const guide = line.points.map(p => {
    if (typeof p === 'string') {
      const at = Object.hasOwn(places, p) ? placeAt(places[p]) : undefined;
      if (!coordinate(at)) throw new Error(`${line.name}: place "${p}" is missing or has no valid coordinates`);
      return at.slice();
    }
    if (!coordinate(p)) throw new Error(`${line.name}: invalid point ${JSON.stringify(p)}`);
    return p.slice();
  });
  if (line.loop && guide.length > 1) guide.push(guide[0].slice());
  return guide;
}

const rad = d => d * Math.PI / 180;
const cellOf = (x, y) => Math.floor(x) * 2 ** 26 + Math.floor(y);

// The nodes of one of the graph's sets of squares within `reach` metres of p, nearest first.
function nodesNear(graph, cells, p, reach) {
  const dy = reach / DEGREE, dx = dy / Math.max(0.01, Math.cos(rad(Math.abs(p[1]) + dy))), found = [];
  for (let x = Math.floor((p[0] + 180 - dx) / CELL); x <= (p[0] + 180 + dx) / CELL; x++)
    for (let y = Math.floor((p[1] + 90 - dy) / CELL); y <= (p[1] + 90 + dy) / CELL; y++)
      for (const node of cells.get(cellOf(x, y)) ?? []) {
        const d = metres(p, graph.points[node]);
        if (d <= reach) found.push({ node, metres: d });
      }
  return found.sort((a, b) => a.metres - b.metres || a.node - b.node);
}

// Where a route may start or end for an anchor: node -> how far the route is from it. A named stop needs track within STOP_LIMIT m, and both
// ends of that track count; any other end is the nearest nodes within END_REACH m. Returns null if there is none.
function candidates(graph, p, named) {
  const found = new Map();
  if (named) {
    const { points, first, out, target } = graph;
    for (const { node } of nodesNear(graph, graph.cells, p, STOP_REACH))
      for (let i = first[node]; i < first[node + 1]; i++) {
        const other = target[out[i]];
        if (nearest(p, [points[node], points[other]]).metres <= STOP_LIMIT) for (const n of [node, other]) found.set(n, metres(p, points[n]));
      }
  } else for (const { node, metres: d } of nodesNear(graph, graph.cells, p, END_REACH).slice(0, KEEP)) found.set(node, d);
  return found.size ? found : null;
}

function heap() {
  const items = [], less = (a, b) => a[0] < b[0] || a[0] === b[0] && a[1] < b[1];
  return {
    get size() { return items.length; },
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

// The cheapest track from the sources (node -> cost so far) to the goals (node -> cost to add) that stays within `dev` metres of `part`, the
// piece of the guide between two anchors. Loose ends up to JOIN m apart may be jumped, at JOIN_COST times the distance; a jump is fallback.
// If no goal can be reached, the goals are bridged straight from the sources, also as fallback.
// Returns {previous, reached}: previous: node -> {from, jump} or null at a source; reached: goal -> {cost, bridge}.
function leg(graph, part, sources, goals, dev) {
  const { points, first, out, target, loose } = graph, index = lineIndex(part, dev), costs = new Map(), previous = new Map(), queue = heap();
  const near = p => index(p, true);
  const offer = (n, cost, from, jump) => { if (cost < (costs.get(n) ?? Infinity)) { costs.set(n, cost); previous.set(n, from === null ? null : { from, jump }); queue.push([cost, n]); } };
  for (const [n, cost] of [...sources].sort((a, b) => a[0] - b[0])) offer(n, cost, null, false);
  let best = Infinity;
  for (let top; (top = queue.pop()) && top[0] <= best + 20000;) {
    const [cost, n] = top;
    if (cost > costs.get(n)) continue;
    if (goals.has(n)) best = Math.min(best, cost + goals.get(n));
    for (let i = first[n]; i < first[n + 1]; i++) {
      const to = target[out[i]], a = points[n], b = points[to], middle = near([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      if (middle) offer(to, cost + metres(a, b) * (1 + middle.metres / 2000), n, false);
    }
    if (loose[n] && previous.get(n)?.jump !== true)
      for (const { node: to, metres: d } of nodesNear(graph, graph.looseCells, points[n], JOIN)) if (to !== n && near(points[to])) offer(to, cost + d * JOIN_COST, n, true);
  }
  const reached = new Map();
  for (const [g, add] of goals) if (costs.has(g)) reached.set(g, { cost: costs.get(g) + add });
  if (!reached.size) {
    for (const [g, add] of goals) {
      let pick = null;
      for (const [s, cost] of [...sources].sort((a, b) => a[0] - b[0])) {
        const total = cost + metres(points[s], points[g]) * JOIN_COST + add;
        if (!pick || total < pick.cost) pick = { cost: total, bridge: s };
      }
      reached.set(g, pick);
    }
  }
  return { previous, reached };
}

// Traces a guide along the graph. Anchors are the guide's ends and its named stops: the route must pass each, so it can't take a parallel track
// that serves other stops, and between them it follows the cheapest track near the guide, however curved. Returns {points, solid, missing},
// where solid are the stretches of real track, or {reason}.
function trace(graph, guide, named) {
  const anchors = guide.map((_, i) => i).filter(i => i === 0 || i === guide.length - 1 || named[i]);
  const starts = anchors.map(i => candidates(graph, guide[i], named[i]));
  const bad = starts.findIndex(s => !s);
  if (bad >= 0) {
    const i = anchors[bad];
    return { reason: named[i] ? `no OSM track within ${STOP_LIMIT} m of stop "${named[i]}"` : `no OSM track within ${END_REACH / 1000} km of the guide ${i ? 'end' : 'start'}` };
  }
  let sources = new Map([...starts[0]].map(([n, d]) => [n, d * SNAP_COST])), legs = [];
  for (let k = 1; k < anchors.length; k++) {
    const part = guide.slice(anchors[k - 1], anchors[k] + 1).filter((p, i, all) => i === 0 || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
    const length = lengthOf(part), dev = Math.min(DEV_MAX, Math.max(DEV_MIN, length / 10));
    const goals = new Map([...starts[k]].map(([n, d]) => [n, d * SNAP_COST]));
    const { previous, reached } = leg(graph, part.length > 1 ? part : [part[0], part[0]], sources, goals, dev);
    legs.push({ previous, reached, length });
    sources = new Map([...reached].map(([n, r]) => [n, r.cost]));
  }
  let node = null, least = Infinity;
  for (const [n, cost] of sources) if (cost < least || cost === least && n < node) { least = cost; node = n; }
  const hops = [];
  for (const { previous, reached, length } of legs.toReversed()) {
    const sheet = [], bridge = reached.get(node).bridge;
    if (bridge !== undefined) { sheet.push({ from: bridge, to: node, jump: true }); node = bridge; }
    else for (let p; (p = previous.get(node)); node = p.from) sheet.push({ from: p.from, to: node, jump: p.jump });
    const run = sheet.reduce((sum, h) => sum + metres(graph.points[h.from], graph.points[h.to]), 0);
    if (run > DETOUR * length + SLACK) return { reason: `the only track between two stops is a detour of ${(run / 1000).toFixed(1)} km for ${(length / 1000).toFixed(1)} km of guide` };
    hops.push(...sheet);
  }
  hops.reverse();
  const at = n => graph.points[n].slice(), points = [], solid = [];
  let missing = 0, current = null;
  for (const h of hops) {
    if (h.jump) { missing += metres(at(h.from), at(h.to)); current = null; continue; }
    if (!current) solid.push(current = [at(h.from)]);
    current.push(at(h.to));
  }
  if (!hops.length) return { reason: 'the route has no track' };
  points.push(at(hops[0].from), ...hops.map(h => at(h.to)));
  // The ends of the guide may be away from the track: the guide supplies that.
  const lead = metres(guide[0], points[0]), tail = metres(guide.at(-1), points.at(-1));
  missing += lead + tail;
  if (lead > 1) points.unshift(guide[0].slice());
  if (tail > 1) points.push(guide.at(-1).slice());
  const lost = guide.findIndex(p => nearest(p, points).metres > DEV_MAX);
  if (lost >= 0) return { reason: `guide point ${lost + 1} is over ${DEV_MAX / 1000} km from the traced route` };
  return { points, solid, missing };
}

// Returns {overrides, report}: overrides by line name for accepted lines, and a report row for every line. Throws on an invalid guide, before anything is traced.
export function routesFor(map, ways) {
  const guides = map.lines.map(line => line.points === undefined && line.path !== undefined ? null : guidePoints(line, map.places));
  const graph = ways.length ? trackGraph(ways) : null, overrides = {}, report = [];
  map.lines.forEach((line, i) => {
    const guide = guides[i], row = { name: line.name, source: 'fallback', reason: '' };
    report.push(row);
    if (!guide) { row.reason = 'fallback: the line already has an exact path'; return; }
    row.km = Math.round(lengthOf(guide) / 10) / 100;
    if (!graph) { row.reason = 'fallback: no OSM track'; return; }
    const stops = stopsOf(line), keys = line.loop ? [...line.points, line.points[0]] : line.points;
    const named = keys.map(k => typeof k === 'string' && nameOf(map.places[k]) ? k : null);
    const traced = trace(graph, guide, named);
    if (traced.reason) { row.reason = `fallback: ${traced.reason}`; return; }
    const share = lengthOf(guide) > 0 ? traced.missing / lengthOf(guide) : 1;
    row.missing = Math.round(share * 1000) / 1000;
    if (share > MAX_MISSING) { row.reason = `fallback: ${(share * 100).toFixed(1)}% of the guide is filled from the fallback guide (limit ${MAX_MISSING * 100}%)`; return; }
    const far = named.find(k => k && !traced.solid.some(s => nearest(placeAt(map.places[k]), s).metres <= STOP_LIMIT));
    if (far) { row.reason = `fallback: stop "${far}" is over ${STOP_LIMIT} m from the traced route`; return; }
    const [piece] = simplifyPieces([traced.points], TOLERANCE);
    overrides[line.name] = { path: encode(piece), stops };
    row.source = 'osm'; row.reason = 'OSM track';
  });
  return { overrides, report };
}
