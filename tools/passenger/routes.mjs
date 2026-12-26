import { metres } from '../routes/geo.mjs';
import { heap, lineIndex } from '../routes/trace.mjs';

const DEGREE = 111195;
const END_COST = 40;
const EPSILON = 1e-10;
const boundaryCache = new WeakMap();
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const longitudeNear = (lon, reference) => lon + 360 * Math.round((reference - lon) / 360);
const canonical = point => point[0] >= -180 && point[0] <= 180 ? point
  : [longitudeNear(point[0], 0), point[1]];
const interpolate = (a, b, t) => t === 0 ? a : t === 1 ? b
  : [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
const near = (point, reference) => [longitudeNear(point[0], reference), point[1]];
const unwrap = (points, origin) => {
  let previous = origin;
  return points.map(point => {
    const result = near(point, previous);
    previous = result[0];
    return result;
  });
};

function eligible(way, service, exception) {
  const tags = way.tags ?? {};
  if (tags.usage === 'freight' || tags.passenger === 'no'
    || ['abandoned', 'proposed', 'razed'].includes(tags.railway)) return false;
  if ((tags.railway === 'construction') !== (service.status === 'construction')) return false;
  if (tags.railway === 'disused' && service.status !== 'suspended') return false;
  if (exception?.excludeWayIds?.includes(way.id)) return false;
  if (['operator', 'corridor', 'branch', 'layer'].some(key =>
    way[key] !== undefined && service[key] !== way[key])) return false;
  if (exception?.allowWayIds?.includes(way.id)) return true;
  return way.serviceIds?.includes(service.id) && !['spur', 'siding', 'yard'].includes(tags.service);
}

// Project onto the actual edge. Reject by its bounding box before computing the projection.
function project(stop, a, b, tolerance) {
  const p = near(stop.point, a[0]);
  if (p[1] < Math.min(a[1], b[1]) - stop.dy || p[1] > Math.max(a[1], b[1]) + stop.dy
    || p[0] < Math.min(a[0], b[0]) - stop.dx || p[0] > Math.max(a[0], b[0]) + stop.dx) return null;
  const dx = (b[0] - a[0]) * stop.scale, dy = b[1] - a[1];
  const length2 = dx * dx + dy * dy;
  if (!length2) return null;
  const t = Math.max(0, Math.min(1,
    ((p[0] - a[0]) * stop.scale * dx + (p[1] - a[1]) * dy) / length2));
  const point = canonical(interpolate(a, b, t));
  const error = metres(stop.point, point);
  return error <= tolerance ? { t, point, error } : null;
}

// Like trackGraph, build a bidirectional graph. Use OSM topology where supplied, and insert
// stop candidates only on existing edges. Coordinate-only input can share exact vertices.
function passengerGraph(ways, stops, tolerance) {
  const nodes = new Map(), points = [], edges = [];
  const spots = stops.map(() => new Map());
  const addNode = point => {
    edges.push([]);
    return points.push(point) - 1;
  };
  const vertex = (point, id) => {
    const key = id === undefined ? 'point:' + point.join(',') : 'node:' + id;
    if (!nodes.has(key)) nodes.set(key, addNode(point));
    return nodes.get(key);
  };
  const addEdge = (a, b) => {
    if (a === b) return;
    const distance = metres(points[a], points[b]);
    edges[a].push([b, distance]);
    edges[b].push([a, distance]);
  };
  const ordered = ways.toSorted((a, b) => String(a.id).localeCompare(String(b.id), 'en'));
  for (const way of ordered) {
    for (let i = 1; i < way.points.length; i++) {
      const a = way.points[i - 1], b = near(way.points[i], a[0]);
      const start = vertex(a, way.nodeIds?.[i - 1]), end = vertex(way.points[i], way.nodeIds?.[i]);
      const cuts = [];
      for (const [index, stop] of stops.entries()) {
        const snap = project(stop, a, b, tolerance);
        if (snap) cuts.push({ ...snap, index });
      }
      cuts.sort((a, b) => a.t - b.t);
      let last = start, lastT = 0;
      for (const { t, index, point, error } of cuts) {
        const node = t === lastT ? last : t === 1 ? end : addNode(point);
        addEdge(last, node);
        last = node;
        lastT = t;
        spots[index].set(node, Math.min(error, spots[index].get(node) ?? Infinity));
      }
      addEdge(last, end);
    }
  }
  return { points, edges, spots };
}

// Retry only when an earlier approach prevents progress or costs an extra lap.
// Exclude the conflicting edge on its original leg, leaving later legs free to
// use it. Bound retries even when a relation has many overlapping branches.
const MAX_RETRIES = 8;
const edgeKey = (from, to) => from + ',' + to;
function followStops(graph, stops, exception) {
  const pending = [new Set()], seen = new Set();
  let best;
  for (const excluded of pending) {
    const result = traceStops(graph, stops, exception, excluded);
    if (!best || result.points && (!best.points || result.cost < best.cost)) best = result;
    for (const conflict of result.conflicts ?? []) {
      if (pending.length > MAX_RETRIES) break;
      const next = new Set([...excluded, conflict]);
      const key = [...next].sort().join('|');
      if (!seen.has(key)) {
        seen.add(key);
        pending.push(next);
      }
    }
  }
  return best;
}

// Each candidate carries the track used since its last documented reversal.
function traceStops({ points, edges, spots }, stops, exception, excluded) {
  const missing = spots.findIndex(candidates => !candidates.size);
  if (missing >= 0) return { failedAt: missing, code: 'UNMATCHED_STOP' };
  let starts = new Map([...spots[0]].map(([node, error]) => [node, {
    cost: error * END_COST, error, endpointError: error, stopError: error, traversed: new Map(),
  }]));
  for (let index = 1; index < stops.length; index++) {
    const costs = new Map(), previous = new Map(), origins = new Map(), reached = new Map(), queue = heap();
    const targets = spots[index], last = index === stops.length - 1;
    const mayReverse = exception?.reverseAtStopIds?.includes(stops[index - 1].id);
    const offer = (node, cost, from, origin) => {
      if (cost >= (costs.get(node) ?? Infinity)) return;
      costs.set(node, cost);
      previous.set(node, from);
      origins.set(node, origin);
      queue.push([cost, node]);
    };
    for (const [node, start] of starts) offer(node, start.cost, null, node);
    const blocked = new Set();
    let bestEnd = Infinity;
    for (let entry; reached.size < targets.size && (entry = queue.pop()) && entry[0] <= bestEnd;) {
      const [cost, node] = entry;
      if (cost !== costs.get(node)) continue;
      const origin = origins.get(node), start = starts.get(origin);
      if (targets.has(node)) {
        const path = [];
        for (let step = node; previous.get(step) !== null; step = previous.get(step)) path.push(step);
        const error = targets.get(node);
        const score = {
          cost: cost + error * END_COST, error: Math.max(start.error, error),
          endpointError: start.endpointError + (last ? error : 0),
          stopError: start.stopError + error,
          path: path.reverse(), prior: start, first: origin,
        };
        reached.set(node, score);
        if (last) bestEnd = Math.min(bestEnd, score.cost);
      }
      for (const [next, distance] of edges[node]) {
        if (excluded.size && excluded.has(index + ':' + edgeKey(node, next))) continue;
        const reverse = edgeKey(next, node);
        if (!mayReverse && start.traversed.has(reverse)) {
          if (blocked.size < MAX_RETRIES) blocked.add(start.traversed.get(reverse) + ':' + reverse);
          continue;
        }
        offer(next, cost + distance, node, origin);
      }
    }
    if (!reached.size) return {
      failedAt: index, code: blocked.size ? 'UNDOCUMENTED_REVERSAL' : 'DISCONNECTED_STOPS',
      conflicts: blocked,
    };
    for (const score of reached.values()) {
      const prior = score.prior.traversed;
      score.traversed = mayReverse ? new Map() : reached.size === 1 ? prior : new Map(prior);
      score.conflicts = score.prior.conflicts ?? [];
      let behind = score.first;
      for (const node of score.path) {
        const edge = edgeKey(behind, node);
        if (score.traversed.has(edge) && score.conflicts.length < MAX_RETRIES) {
          score.conflicts = [...score.conflicts, score.traversed.get(edge) + ':' + edge];
        }
        score.traversed.set(edge, index);
        behind = node;
      }
    }
    for (const start of starts.values()) delete start.traversed;
    starts = reached;
  }
  const best = [...starts.values()].reduce((a, b) => a.cost <= b.cost ? a : b);
  const legs = [];
  let first = best.first;
  for (let leg = best; leg.prior; leg = leg.prior) {
    first = leg.first;
    legs.push(leg.path);
  }
  const line = [first, ...legs.reverse().flat()].map(node => points[node]);
  return line.length > 1
    ? { points: line, error: best.error, endpointError: best.endpointError, stopError: best.stopError,
      cost: best.cost, conflicts: best.conflicts }
    : { failedAt: stops.length - 1, code: 'DISCONNECTED_STOPS' };
}

// Search both orientations of the documented, continuous shape. For each snap keep the
// least stop error of all valid earlier snaps, including repeated visits on loop services.
function officialDirection(points, stops, tolerance) {
  let previous = [];
  for (const [index, stop] of stops.entries()) {
    const candidates = [];
    let best, prior = 0;
    for (let i = 1; i < points.length; i++) {
      const snap = project(stop, points[i - 1], points[i], tolerance);
      if (!snap) continue;
      const position = i - 1 + snap.t;
      while (prior < previous.length && previous[prior].position <= position) {
        const candidate = previous[prior++];
        if (!best || candidate.cost < best.cost) best = candidate;
      }
      if (index && !best) continue;
      candidates.push({
        ...snap, position, start: best?.start ?? { position, point: snap.point },
        cost: (best?.cost ?? 0) + snap.error, error: Math.max(best?.error ?? 0, snap.error),
        endpointError: (best?.endpointError ?? 0) + (!index || index === stops.length - 1 ? snap.error : 0),
        prior: best,
      });
    }
    if (!candidates.length) return null;
    previous = candidates;
  }
  const best = previous.filter(snap => snap.position > snap.start.position)
    .reduce((a, b) => !a || b.cost < a.cost ? b : a, null);
  if (!best) return null;
  const snaps = [];
  for (let snap = best; snap; snap = snap.prior) snaps.push(snap);
  const line = [best.start.point];
  let next = Math.floor(best.start.position) + 1;
  for (const snap of snaps.reverse().slice(1)) {
    for (; next < snap.position; next++) line.push(canonical(points[next]));
    line.push(snap.point);
  }
  return {
    points: line.filter((point, i) => !i || !same(line[i - 1], point)),
    cost: best.cost, error: best.error, endpointError: best.endpointError,
  };
}

// A bounded, two-way variant of trace.compare: report excursions beyond the country
// tolerance without a nearest-line fallback that scans an entire distant route.
function disagrees(a, b, tolerance) {
  const origin = a[0][0];
  const left = unwrap(a, origin), right = unwrap(b, origin);
  const outside = (points, reference) => {
    const index = lineIndex(reference, tolerance);
    for (let i = 1; i < points.length; i++) {
      const count = Math.max(1, Math.ceil(metres(points[i - 1], points[i]) / 25));
      for (let step = 0; step <= count; step++) {
        if (!index(interpolate(points[i - 1], points[i], step / count), true)) return true;
      }
    }
    return false;
  };
  return outside(left, right) || outside(right, left);
}

const cross = (ax, ay, bx, by) => ax * by - ay * bx;

// Index ring edges by latitude so a route need only inspect nearby boundary edges.
export function indexBoundary(polygons) {
  if (!polygons) return null;
  if (!boundaryCache.has(polygons)) boundaryCache.set(polygons, polygons.map(polygon => {
    const origin = polygon[0][0][0];
    const rings = polygon.map(rawRing => {
      const ring = unwrap(rawRing, origin);
      const bands = new Map();
      let left = Infinity, right = -Infinity;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[j], b = ring[i];
        if (same(a, b)) continue;
        left = Math.min(left, b[0], a[0]);
        right = Math.max(right, b[0], a[0]);
        const edge = [a, b];
        for (let y = Math.floor(Math.min(a[1], b[1]) - EPSILON);
          y <= Math.floor(Math.max(a[1], b[1]) + EPSILON); y++) {
          if (!bands.has(y)) bands.set(y, []);
          bands.get(y).push(edge);
        }
      }
      return { bands, left, right };
    });
    return { center: (rings[0].left + rings[0].right) / 2, rings };
  }));
  return boundaryCache.get(polygons);
}

function ringInside([x, y], { bands, left, right }) {
  if (x < left - EPSILON || x > right + EPSILON) return false;
  let inside = false;
  for (const [[ax, ay], [bx, by]] of bands.get(Math.floor(y)) ?? []) {
    if (x >= Math.min(ax, bx) - EPSILON && x <= Math.max(ax, bx) + EPSILON
      && y >= Math.min(ay, by) - EPSILON && y <= Math.max(ay, by) + EPSILON
      && Math.abs(cross(bx - ax, by - ay, x - ax, y - ay))
        <= EPSILON * Math.hypot(bx - ax, by - ay)) return true;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export const inPolygons = (point, polygons) => polygons.some(({ center, rings: [outer, ...holes] }) => {
  const shifted = near(point, center);
  return ringInside(shifted, outer) && !holes.some(ring => ringInside(shifted, ring));
});

function intersections(a, b, { bands, left, right }, cuts) {
  if (Math.max(a[0], b[0]) < left || Math.min(a[0], b[0]) > right) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], length2 = dx * dx + dy * dy;
  if (!length2) return;
  const minY = Math.floor(Math.min(a[1], b[1])), maxY = Math.floor(Math.max(a[1], b[1]));
  const edges = minY === maxY ? bands.get(minY) ?? [] : new Set();
  for (let y = minY; y < maxY + 1 && minY !== maxY; y++) {
    for (const edge of bands.get(y) ?? []) edges.add(edge);
  }
  for (const [[x, y], [bx, by]] of edges) {
    const sx = bx - x, sy = by - y;
    const ax = x - a[0], ay = y - a[1], denominator = cross(dx, dy, sx, sy);
    if (denominator === 0) {
      if (Math.abs(cross(ax, ay, dx, dy)) <= EPSILON * Math.sqrt(length2)) {
        for (const [px, py] of [[x, y], [bx, by]]) {
          const t = ((px - a[0]) * dx + (py - a[1]) * dy) / length2;
          if (t > 0 && t < 1) cuts.push(t);
        }
      }
      continue;
    }
    const t = cross(ax, ay, sx, sy) / denominator;
    const u = cross(ax, ay, dx, dy) / denominator;
    if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
  }
}

// Policy follows the UN Geospatial cartographic disclaimers and disputed-boundary notes:
// https://www.un.org/geospatial/en/mapsgeo/webservices
// A country adapter supplies independently licensed polygons reviewed against that guidance.
// Ambiguous territory is removed, and a boundary intersection only becomes a geometry vertex.
export function clip(line, domestic, ambiguous, issue = () => {}) {
  if (!domestic && !ambiguous?.length) return [line];
  const inside = indexBoundary(domestic), excluded = indexBoundary(ambiguous);
  const polygons = [...inside ?? [], ...excluded ?? []];
  const parts = [];
  let part = [], foreign = false, disputed = false;
  const finish = () => {
    if (part.length > 1) parts.push(part);
    part = [];
  };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = near(line[i], a[0]);
    const cuts = [0, 1];
    for (const { center, rings } of polygons) {
      const shiftedA = near(a, center);
      const shiftedB = near(b, shiftedA[0]);
      for (const ring of rings) intersections(shiftedA, shiftedB, ring, cuts);
    }
    cuts.sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) {
      const from = cuts[k - 1], to = cuts[k];
      if (to - from <= EPSILON) continue;
      const middle = interpolate(a, b, (from + to) / 2);
      const outside = inside && !inPolygons(middle, inside);
      const uncertain = excluded && inPolygons(middle, excluded);
      if (outside || uncertain) {
        foreign ||= !!outside;
        disputed ||= !!uncertain;
        finish();
        continue;
      }
      const start = from === 0 ? line[i - 1] : canonical(interpolate(a, b, from));
      const end = to === 1 ? line[i] : canonical(interpolate(a, b, to));
      if (!part.length) part.push(start);
      if (!same(part.at(-1), end)) part.push(end);
    }
  }
  finish();
  if (foreign) issue('BORDER_CLIPPED');
  if (disputed) issue('AMBIGUOUS_BORDER');
  return parts;
}

/**
 * Compile an ordered passenger stopping pattern to {parts, source, issues}. Input points
 * and output vertices are [longitude, latitude] in degrees.
 *
 * service: {id, stops: [{id, point}], operator, corridor, branch, layer, status?, officialRef?,
 *           officialShape?: {points, evidence}}. Evidence is a nonempty citation string.
 * ways: [{id, points, serviceIds, nodeIds?, tags?, operator?, corridor?, branch?, layer?}].
 * nodeIds must parallel points when supplied. Use OSM node IDs for OSM topology.
 * rules: {stopToleranceMetres?, disagreementMetres?, boundaryPolygons?, ambiguousPolygons?,
 *         exceptions?: {[serviceId]: {evidence, allowWayIds?, excludeWayIds?, preferOfficial?,
 *                                     reverseAtStopIds?}}}.
 * Polygons are GeoJSON MultiPolygon coordinate arrays. ID comparisons use strict equality.
 * source is 'osm', 'official' or null. Issues have {code, serviceId, stopId?, fromStopId?}.
 */
export function match(service, ways, rules = {}) {
  const { stopToleranceMetres = 150, disagreementMetres = 100 } = rules;
  if (!Number.isFinite(stopToleranceMetres) || stopToleranceMetres < 0
    || !Number.isFinite(disagreementMetres) || disagreementMetres <= 0) {
    throw new RangeError('Route stop tolerance must be nonnegative and disagreement tolerance must be positive');
  }
  const { stops, officialShape } = service;
  const issues = [];
  const issue = (code, details) => issues.push({ code, serviceId: service.id, ...details });
  const construction = service.status === 'construction';
  if ((construction || service.status === 'suspended')
    && (typeof service.officialRef !== 'string' || !service.officialRef.trim())) {
    issue('STATUS_WITHOUT_EVIDENCE');
    return { parts: [], source: null, issues };
  }
  if (stops.length < 2) {
    issue('INSUFFICIENT_STOPS');
    return { parts: [], source: null, issues };
  }
  const stopSearch = stops.map(stop => {
    const dy = stopToleranceMetres / DEGREE, latitude = Math.abs(stop.point[1]);
    const scale = Math.cos(stop.point[1] * Math.PI / 180);
    const dx = dy / Math.max(0.000001, Math.cos((latitude + dy) * Math.PI / 180));
    return { ...stop, dy, dx, scale };
  });
  const reviewed = rules.exceptions?.[service.id];
  const exception = typeof reviewed?.evidence === 'string' && reviewed.evidence.trim() ? reviewed : null;
  const supported = ways.filter(way => eligible(way, service, exception));
  const traced = followStops(passengerGraph(supported, stopSearch, stopToleranceMetres), stops, exception);
  if (traced.code) issue(traced.code, {
    stopId: stops[traced.failedAt].id,
    ...(traced.failedAt ? { fromStopId: stops[traced.failedAt - 1].id } : {}),
  });
  let official;
  if (officialShape) {
    if (typeof officialShape.evidence === 'string' && officialShape.evidence.trim()
      && officialShape.points?.length >= 2) {
      const points = unwrap(officialShape.points, stops[0].point[0]);
      const forward = officialDirection(points, stopSearch, stopToleranceMetres);
      const backward = officialDirection(points.toReversed(), stopSearch, stopToleranceMetres);
      official = !forward || backward && backward.cost < forward.cost ? backward : forward;
    }
    if (!official) issue('OFFICIAL_SHAPE_UNMATCHED');
  }
  if (official && traced.points && disagrees(official.points, traced.points, disagreementMetres)) {
    issue('GEOMETRY_DISAGREEMENT');
  }
  const useOfficial = !construction && official && (!traced.points || exception?.preferOfficial
    || official.error <= traced.error && (official.endpointError < traced.endpointError
      || official.endpointError === traced.endpointError && official.cost < traced.stopError));
  const selected = useOfficial ? official : traced;
  if (!selected.points) return { parts: [], source: null, issues };
  const parts = clip(selected.points, rules.boundaryPolygons, rules.ambiguousPolygons, issue);
  return { parts, source: parts.length ? useOfficial ? 'official' : 'osm' : null, issues };
}
