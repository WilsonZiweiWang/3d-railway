// Makes the land from the ministry's prefecture borders: each prefecture with its rings, and every coast and border once. Also finds stations in the sea.
// Points are [lon, lat] in degrees; lengths are in metres.
import { metres, nearest, simplify } from '../routes/geo.mjs';
import { offLand as accepted } from './tables/known.mjs';
import { areas, leftOut } from './tables/outlines.mjs';

const STEPS = 10000;                    // points are whole steps of 1/10000 degree
const TOLERANCE = { coast: 250, inland: 500 };      // for simplifying. Borders between two prefectures are in the data three times and lie beside no shore, so they get fewer points
const SMALL = 30;                       // a ring under this many square km needs a station
const SHORE = 300;                      // a station may be this far outside the simplified coast
const KM = 111.195;                     // in one degree of latitude

const step = p => p.map(x => Math.round(x * STEPS) / STEPS);
const key = p => p.join(), edgeKey = (p, q) => [key(p), key(q)].sort().join(' ');
const boxOf = points => [0, 1].map(k => Math.min(...points.map(p => p[k]))).concat([0, 1].map(k => Math.max(...points.map(p => p[k]))));
const within = ([x, y], [w, s, e, n]) => x >= w && x <= e && y >= s && y <= n;
const edgesOf = ring => ring.slice(1).map((p, i) => [ring[i], p]);

// The size of a closed ring in square km.
function sizeOf(ring) {
  const twice = edgesOf(ring).reduce((sum, [p, q]) => sum + (p[0] - ring[0][0]) * (q[1] - ring[0][1]) - (q[0] - ring[0][0]) * (p[1] - ring[0][1]), 0);
  return Math.abs(twice) / 2 * KM * KM * Math.cos(ring[0][1] * Math.PI / 180);
}

const inside = (at, ring) => edgesOf(ring).reduce((odd, [p, q]) =>
  (p[1] > at[1]) !== (q[1] > at[1]) && at[0] < (q[0] - p[0]) * (at[1] - p[1]) / (q[1] - p[1]) + p[0] ? !odd : odd, false);
// Gives the function that tells whether a point is inside a ring.
function insideOf(ring) {
  const box = boxOf(ring);
  return at => within(at, box) && inside(at, ring);
}

// geojson: the prefectures, with the name in N03_001. stations: [{at}].
// areas: [{name: {en, ja, zh}, box, rings, labelAt?}], the largest ring first, every ring closed. The box holds only rings with stations.
// borders: lines that together have every edge of the rings once.
export function outlinesFor(geojson, stations, tables = {}) {
  const { areas: names, leftOut: gone, tolerance } = { areas, leftOut, tolerance: TOLERANCE, ...tables };
  const rings = geojson.features.flatMap(({ properties: { N03_001: ja }, geometry: { type, coordinates } }) => (type === 'Polygon' ? [coordinates] : coordinates).map(([source, ...holes]) => {
    if (!Object.hasOwn(names, ja)) throw new Error(`${ja} is not in tables/outlines.mjs`);
    if (holes.length) throw new Error(`${ja} has a hole, which is not handled`);
    const holds = insideOf(source);
    return { ja, source, served: stations.some(s => holds(s.at)) };
  })).filter(({ source }) => { const [w, s, e, n] = boxOf(source); return !gone.some(({ box }) => within([w, s], box) && within([e, n], box)); });

  const owners = ownersOf(rings), kept = new Set(rings.filter(r => r.served || sizeOf(r.source) >= SMALL));
  // A small part that borders on a ring that stays does too, or the land would have a hole.
  for (const ring of kept) for (const edge of edgesOf(ring.source)) for (const other of owners.get(edgeKey(...edge))) kept.add(other);
  const list = rings.filter(r => kept.has(r)), shapes = simpleShapes(list, tolerance);
  list.forEach((r, i) => { r.points = shapes[i]; if (r.points.length < 4) throw new Error(`${r.ja}: a ring at ${key(r.source[0])} is too small to draw`); });

  const found = [...new Set(list.map(r => r.ja))].map(ja => {
    const own = list.filter(r => r.ja === ja).sort((a, b) => sizeOf(b.points) - sizeOf(a.points)), served = own.filter(r => r.served), { en, zh, labelAt } = names[ja];
    return { name: { en, ja, zh }, box: boxOf((served.length ? served : own).flatMap(r => r.points)), rings: own.map(r => r.points), ...(labelAt && { labelAt }) };
  });
  return { areas: found, borders: trails(list.map(r => r.points)) };
}

// Which rings have each edge.
function ownersOf(rings) {
  const owners = new Map();
  for (const ring of rings) for (const edge of edgesOf(ring.source)) {
    const k = edgeKey(...edge);
    if (owners.has(k)) owners.get(k).push(ring); else owners.set(k, [ring]);
  }
  return owners;
}

// The rings with fewer points, in steps. Each is cut where its neighbours change, and the parts that two rings share are simplified once.
function simpleShapes(rings, tolerance) {
  const owners = ownersOf(rings), edgeTolerance = new Map();
  let crossed = [];
  for (const factor of [0.5, 0.25, 0.1, 0.05]) {
    const shapes = simplified(rings, tolerance, owners, edgeTolerance);
    crossed = [];
    shapes.forEach((shape, i) => { if (selfCrosses(shape)) crossed.push(i); });
    if (!crossed.length) return shapes;
    for (const i of crossed) for (const edge of edgesOf(rings[i].source)) {
      const k = edgeKey(...edge), base = owners.get(k).length > 1 ? tolerance.inland : tolerance.coast;
      edgeTolerance.set(k, base * factor);
    }
  }
  const shapes = simplified(rings, tolerance, owners, edgeTolerance);
  crossed = [];
  shapes.forEach((shape, i) => { if (selfCrosses(shape)) crossed.push(i); });
  if (!crossed.length) return shapes;
  const names = [...new Set(crossed.map(i => rings[i].ja))];
  throw new Error(`Simplified outlines still have self-intersections${names.length ? ': ' + names.join(', ') : ''}`);
}

function selfCrosses(ring) {
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n = ring.length - 1;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = cross(ring[i], ring[i + 1], ring[j]), b = cross(ring[i], ring[i + 1], ring[j + 1]);
    const c = cross(ring[j], ring[j + 1], ring[i]), d = cross(ring[j], ring[j + 1], ring[i + 1]);
    if (a * b < 0 && c * d < 0) return true;
  }
  return false;
}

function simplified(rings, tolerance, owners, edgeTolerance) {
  const corners = new Set(), done = new Map();
  for (const { source } of rings) {
    const edges = edgesOf(source).map(e => owners.get(edgeKey(...e)));
    edges.forEach((own, i) => { const before = edges.at(i - 1); if (own.length !== before.length || own.some(r => !before.includes(r))) corners.add(key(source[i])); });
  }
  const shorter = part => {
    const back = [key(part[0]), key(part[1])].join() > [key(part.at(-1)), key(part.at(-2))].join(), line = back ? part.toReversed() : part;
    const edge = edgeKey(line[0], line[1]), threshold = edgeTolerance.get(edge) ?? (owners.get(edge).length > 1 ? tolerance.inland : tolerance.coast);
    const name = [line[0], line[1], line.at(-1)].map(key).join(' ') + ' ' + threshold;
    if (!done.has(name)) done.set(name, simplify(line, threshold, Infinity).map(step));
    return back ? done.get(name).toReversed() : done.get(name);
  };
  return rings.map(({ source }) => {
    const open = source.slice(0, -1), first = Math.max(0, open.findIndex(p => corners.has(key(p)))), round = [...open.slice(first), ...open.slice(0, first), open[first]];
    const cuts = [0, ...[...round.keys()].slice(1, -1).filter(i => corners.has(key(round[i]))), round.length - 1];
    return withoutSpikes(cuts.slice(1).flatMap((end, i) => shorter(round.slice(cuts[i], end + 1)).slice(1)));
  });
}

// A closed ring without repeated points, and without places where it goes out and straight back.
function withoutSpikes(points) {
  const out = [];
  for (const p of points) {
    if (out.length && key(out.at(-1)) === key(p)) continue;
    if (out.length > 1 && key(out.at(-2)) === key(p)) out.pop(); else out.push(p);
  }
  for (;;) {
    if (out.length > 1 && key(out[0]) === key(out.at(-1))) out.pop();
    else if (out.length > 2 && key(out[1]) === key(out.at(-1))) out.shift();
    else if (out.length > 2 && key(out[0]) === key(out.at(-2))) out.pop();
    else return [...out, out[0]].map(p => p.slice());
  }
}

// All edges of the rings, each once, in as few lines as they can be drawn without lifting the pen.
function trails(rings) {
  const at = new Map(), ways = new Map(), used = new Set();
  for (const ring of rings) for (const [p, q] of edgesOf(ring)) {
    if (ways.get(key(p))?.has(key(q))) continue;
    for (const [a, b] of [[p, q], [q, p]]) { at.set(key(a), a); if (!ways.has(key(a))) ways.set(key(a), new Set()); ways.get(key(a)).add(key(b)); }
  }
  const walk = from => {
    const line = [from];
    for (let next; (next = [...ways.get(line.at(-1))].find(k => !used.has([line.at(-1), k].sort().join(' ')))) !== undefined; line.push(next)) used.add([line.at(-1), next].sort().join(' '));
    return line.map(k => at.get(k).slice());
  };
  const lines = [], odd = [...ways].filter(([, to]) => to.size % 2).map(([k]) => k);
  // First the spots where an odd number of edges meet, as a line has to end there; what is left are rings.
  for (const k of [...odd, ...ways.keys()]) { const line = walk(k); if (line.length > 1) lines.push(line); }
  return lines;
}

// The stations that are in the sea: outside every ring and over 300 m from each. stations: [{at, ...}]. They come with `away`, the distance to the land.
export function offLand(rings, stations) {
  const list = rings.map(ring => ({ ring, holds: insideOf(ring) }));
  return stations.filter(s => !list.some(r => r.holds(s.at))).map(s => ({ ...s, away: rings.reduce((least, ring) => Math.min(least, nearest(s.at, ring).metres), Infinity) })).filter(s => s.away > SHORE);
}

// What is wrong with the stations off the land: one that tables/known.mjs doesn't have, or an entry that is not needed. stations: [{key, ja, at}].
export function landProblems(rings, stations, known = accepted) {
  const off = offLand(rings, stations), names = new Map(stations.map(s => [s.key, s.ja]));
  return [
    ...off.filter(s => !known.some(k => k.station === s.key)).map(s => `${s.key} ${s.ja} is ${Math.round(s.away)} m from land`),
    ...known.filter(k => names.get(k.station) !== k.ja).map(k => `known.mjs: ${k.station} is ${names.get(k.station) ?? 'no station'}, not ${k.ja}`),
    ...known.filter(k => names.get(k.station) === k.ja && !off.some(s => s.key === k.station)).map(k => `known.mjs: ${k.station} ${k.ja} is on land, so its entry is not needed`),
  ];
}
