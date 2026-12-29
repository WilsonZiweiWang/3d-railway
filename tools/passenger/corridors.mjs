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

/**
 * The continuous track of one matched service between the first and last anchor, or null.
 * trace is {serviceId, stops}, with stop IDs in the service's direction of travel.
 */
export function traceCorridor(trace, { service, parts, stops, source }, toleranceMetres) {
  if (!trace || trace.serviceId !== service.id || trace.stops.length < 2
    || source !== 'osm' || parts.length !== 1) return null;
  const [track] = parts, spots = [];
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
  return { points, km: lengthOf(points) / 1000 };
}
