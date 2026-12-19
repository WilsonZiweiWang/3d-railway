// Distances and line simplifying for route tools. Points are [lon, lat] in degrees; lengths are in metres.
const EARTH = 6371008.8;
const rad = d => d * Math.PI / 180;

// Distance between two points along the surface (haversine).
export function metres(a, b) {
  const dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function lengthOf(points) {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += metres(points[i - 1], points[i]);
  return sum;
}

// The closest spot on a polyline to p: {metres: distance to it, point: [lon, lat], along: metres from the start of the polyline}.
// Each segment is flattened around p, which is exact enough for the short distances that matter here.
export function nearest(p, points) {
  const kx = Math.cos(rad(p[1])), best = { metres: Infinity, point: null, along: 0 };
  let before = 0;
  for (let i = 0; i < points.length; i++) {
    let spot = points[i], seg = 0;
    if (i > 0) {
      const a = points[i - 1], b = points[i];
      const ax = (a[0] - p[0]) * kx, ay = a[1] - p[1], dx = (b[0] - a[0]) * kx, dy = b[1] - a[1], len2 = dx * dx + dy * dy;
      const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len2));
      spot = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      seg = metres(a, spot);
    }
    const d = metres(p, spot);
    if (d < best.metres) { best.metres = d; best.point = spot; best.along = before + seg; }
    if (i > 0) before += metres(points[i - 1], points[i]);
  }
  return best;
}

// Douglas-Peucker in metres: drops points that lie within tolerance of the line between the points kept.
// Also keeps original points so that no gap is longer than maxGap, except where the source has a longer gap itself.
export function simplify(points, tolerance, maxGap = 2000) {
  const n = points.length;
  if (n < 3) return points.slice();
  const keep = new Array(n).fill(false);
  keep[0] = keep[n - 1] = true;
  const todo = [[0, n - 1]];
  while (todo.length) {
    const [lo, hi] = todo.pop();
    let far = -1, worst = tolerance;
    for (let i = lo + 1; i < hi; i++) {
      const d = nearest(points[i], [points[lo], points[hi]]).metres;
      if (d > worst) { worst = d; far = i; }
    }
    if (far >= 0) { keep[far] = true; todo.push([lo, far], [far, hi]); }
  }
  // Fill long gaps: from a kept point, step to the farthest original point within maxGap, or to the next one if none is.
  const run = [0];
  for (let i = 1; i < n; i++) run.push(run[i - 1] + metres(points[i - 1], points[i]));
  const kept = [...keep.keys()].filter(i => keep[i]), out = [];
  for (let k = 0; k + 1 < kept.length; k++) {
    const end = kept[k + 1];
    let cur = kept[k];
    out.push(points[cur]);
    while (run[end] - run[cur] > maxGap) {
      let next = cur + 1;
      while (next + 1 < end && run[next + 1] - run[cur] <= maxGap) next++;
      if (next === end) break;
      out.push(points[next]);
      cur = next;
    }
  }
  out.push(points[n - 1]);
  return out.map(p => p.slice());
}

// The delta text that decodePath in js/maps.js reads: whole steps of 1/unit degree, each written as the change from the one before.
export function encode(points, unit = 1e5) {
  const out = [];
  let x = 0, y = 0;
  for (const p of points) {
    const nx = Math.round(p[0] * unit), ny = Math.round(p[1] * unit);
    out.push(nx - x, ny - y); x = nx; y = ny;
  }
  return out.join(',');
}
