import { lengthOf } from '../routes/geo.mjs';
import { clip, indexBoundary, inPolygons } from './routes.mjs';

export const stationKey = stop => stop.stationId ?? stop.id;

// Insert cuts from overlapping patterns (an express may pass a local stop).
// Index all vertices along both axes, then test only points on the same straight edge.
// Canonical IDs ignore direction and sub-millimetre rounding at intersections.
export function physicalTracks(matches) {
  const nodes = new Map(), edges = new Map();
  function node(p) {
    const id = [p[0] === 180 ? -180 : p[0], p[1]].map(x => Math.round(x * 1e9)).join(',');
    if (!nodes.has(id)) {
      const n = { id: nodes.size, p, edges: [] };
      nodes.set(id, n);
    }
    return nodes.get(id);
  }
  const lines = matches.flatMap(({ service, parts }) =>
    parts.map(part => ({ service, vertices: part.map(node) })));

  const axes = [0,1].map(axis => [...nodes.values()].sort((a,b) => a.p[axis] - b.p[axis]));
  function range(axis, low, high) {
    const list = axes[axis];
    function lower(value) {
      let start = 0, end = list.length;
      while (start < end) {
        const mid = Math.floor((start + end) / 2);
        if (list[mid].p[axis] < value) start = mid + 1;
        else end = mid;
      }
      return start;
    }
    return { list, start: lower(low - 1e-10), end: lower(high + 1e-10) };
  }
  function connect(a, b, service) {
    const id = a.id < b.id ? a.id + ':' + b.id : b.id + ':' + a.id;
    if (!edges.has(id)) {
      const edge = { a, b, members: [] };
      edges.set(id, edge);
      a.edges.push(edge);
      b.edges.push(edge);
    }
    const { members } = edges.get(id);
    if (members.at(-1) !== service) members.push(service);
  }
  for (const { service, vertices } of lines) {
    for (let i = 1; i < vertices.length; i++) {
      const a = vertices[i - 1], b = vertices[i];
      if (a === b) continue;
      const [x, y] = a.p;
      const delta = lon => lon - x - 360 * Math.round((lon - x) / 360);
      const dx = delta(b.p[0]), dy = b.p[1] - y, len = Math.hypot(dx, dy);
      // Select the narrower index interval. Use latitude on wrapping edges.
      const vertical = range(1, Math.min(y,b.p[1]), Math.max(y,b.p[1]));
      const horizontal = Math.abs(b.p[0]-x) >= 180 ? vertical
        : range(0, Math.min(x,b.p[0]), Math.max(x,b.p[0]));
      const { list, start, end } = horizontal.end-horizontal.start < vertical.end-vertical.start
        ? horizontal : vertical;
      const cuts = [];
      for (let j = start; j < end; j++) {
        const n = list[j];
        if (n === a || n === b) continue;
        const px = delta(n.p[0]), py = n.p[1] - y;
        if (Math.abs(px * dy - py * dx) > len * 1e-10) continue;
        const t = (px * dx + py * dy) / (len * len);
        if (t > 0 && t < 1) cuts.push([n,t]);
      }
      let last = a;
      for (const [n] of [...cuts].sort((a, b) => a[1] - b[1])) {
        connect(last, n, service);
        last = n;
      }
      connect(last, b, service);
    }
  }

  // Shared runs terminate at junctions and changes in service membership.
  const tracks = [];
  for (const edge of edges.values()) {
    if (edge.used) continue;
    edge.used = true;
    const { members } = edge;
    function extend(n) {
      const points = [n.p];
      while (n.edges.length === 2) {
        const next = n.edges.find(e => !e.used);
        if (!next || next.members.length !== members.length ||
            !members.every((m, i) => m === next.members[i])) break;
        next.used = true;
        n = n === next.a ? next.b : next.a;
        points.push(n.p);
      }
      return points;
    }
    tracks.push({ members, points: extend(edge.a).reverse().concat(extend(edge.b)) });
  }
  return tracks;
}

export function bounds(points) {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const [x, y] of points) {
    w = Math.min(w, x); s = Math.min(s, y); e = Math.max(e, x); n = Math.max(n, y);
  }
  // Broad-phase filtering must never discard an antimeridian crossing.
  return e - w > 180 ? [-180, s, 180, n] : [w, s, e, n];
}

const overlap = ([w,s,e,n], [x,y,r,t]) => w <= r && x <= e && s <= t && y <= n;
const km = metres => Math.round(metres / 100) / 10;

export function figures(input, matches, tracks = physicalTracks(matches)) {
  const stations = new Set();
  for (const { service, stops } of matches) {
    if (service.status === 'open') for (const stop of stops) stations.add(stationKey(stop));
  }
  const regions = input.regions.map(({ id, polygons }) => ({
    id, polygons, boxes: polygons.map(p => bounds(p[0])), length: 0,
  }));
  let total = 0;
  for (const { members, points } of tracks) {
    if (!members.some(m => m.status === 'open')) continue;
    total += lengthOf(points);
    for (let i = 0; i < points.length - 1; i += 256) {
      const chunk = points.slice(i, i + 257), box = bounds(chunk);
      for (const region of regions) {
        if (!region.boxes.some(b => overlap(b, box))) continue;
        for (const part of clip(chunk, region.polygons)) region.length += lengthOf(part);
      }
    }
  }
  return {
    operatingKm: km(total), stations: stations.size,
    regions: Object.fromEntries(regions.map(({ id, polygons, length }) => {
      const boundary = indexBoundary(polygons);
      const count = [...stations].filter(key => inPolygons(input.places[key].point, boundary)).length;
      return [id, { operatingKm: km(length), stations: count }];
    })),
  };
}
