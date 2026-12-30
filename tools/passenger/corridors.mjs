import { lengthOf, nearest } from '../routes/geo.mjs';

// The first place at or after `from` where the track passes the point. A position is
// a segment index plus the fraction along it. Follow one approach to its closest spot.
function passes(track, point, from, tolerance) {
  let best = null;
  for (let i = Math.floor(from); i < track.length - 1; i++) {
    const a = track[i], b = track[i + 1];
    const spot = nearest(point, [a, b]);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const position = i + (length ? Math.hypot(spot.point[0] - a[0], spot.point[1] - a[1]) / length : 0);
    if (spot.metres > tolerance || position < from - 1e-9) {
      if (best) break;
    } else if (!best || spot.metres < best.metres) best = { ...spot, position };
  }
  return best;
}

// The stops on either side of each break, as [last before, first after], or null if a
// piece has no stop or the stops do not follow the pieces in order.
function breaks(parts, stops, tolerance) {
  const found = [];
  let part = 0, from = 0, last = null;
  for (const stop of stops) {
    let spot = passes(parts[part], stop.point, from, tolerance);
    if (!spot) {
      if (!last || ++part === parts.length) return null;
      spot = passes(parts[part], stop.point, 0, tolerance);
      if (!spot) return null;
      found.push([last.id, stop.id]);
    }
    from = spot.position;
    last = stop;
  }
  return part === parts.length - 1 ? found : null;
}

/**
 * The continuous track of one matched service between the first and last anchor, or null.
 * trace is {serviceId, stops, borderGaps?}, with stop IDs in the service's direction of travel.
 *
 * borderGaps is an approved exception for a train that leaves the country and returns. It
 * names every break as [last stop before, first stop after]. `whole` is the same service
 * matched without the national boundary. It must be unbroken, and the pieces inside the
 * boundary must break exactly where declared. The result then includes the track abroad.
 */
export function traceCorridor(trace, { service, parts, stops, source, whole }, toleranceMetres) {
  if (!trace || trace.serviceId !== service.id || trace.stops.length < 2 || source !== 'osm') return null;
  const { borderGaps } = trace;
  if (borderGaps) {
    if (!borderGaps.length || whole?.source !== 'osm' || whole.issues.length || whole.parts.length !== 1
      || parts.length !== borderGaps.length + 1
      || JSON.stringify(breaks(parts, stops, toleranceMetres)) !== JSON.stringify(borderGaps)) return null;
  } else if (parts.length !== 1) return null;
  const [track] = borderGaps ? whole.parts : parts, spots = [];
  let next = 0, from = 0;
  for (const id of trace.stops) {
    const index = stops.findIndex((stop, i) => i >= next && stop.id === id);
    if (index < 0) return null;
    // Pass the calls between anchors too, so a repeated station cannot match early.
    for (; next <= index; next++) {
      const spot = passes(track, stops[next].point, from, toleranceMetres);
      if (!spot) return null;
      from = spot.position;
      if (next === index) spots.push(spot);
    }
  }
  const first = spots[0], last = spots.at(-1);
  if (last.position <= first.position) return null;
  const points = [first.point, ...track.slice(Math.floor(first.position) + 1, Math.ceil(last.position)), last.point]
    .filter((p, i, all) => !i || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
  const km = lengthOf(points) / 1000;
  if (!borderGaps) return { points, km };
  const inside = parts.reduce((sum, part) => sum + lengthOf(part), 0);
  return { points, km, outsideKm: (lengthOf(track) - inside) / 1000 };
}
