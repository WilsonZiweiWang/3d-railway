// Turns the shapes of all lines into tracks that are drawn once per layer, however many lines and timetable patterns use them.
// Points are [lon, lat] in degrees; lengths are in metres.
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { edgeId, stretchesOf } from '../routes/network.mjs';
import { metres } from '../routes/geo.mjs';

const CELL = 0.001;                     // size in degrees of the squares that hold the points
const ON_EDGE = 1.5;                    // a point this close to an edge is on it: shapes leave out points of straight track
const REACH = 0.00003;                  // the same in degrees, with room to spare
const SEAM = 45;                        // loose ends this close, one on each side of a cut, are one end
const SIZE = 12000;                     // edges worked on together; the time needed grows with the square of this
const DEGREE = 111195;

const cellOf = (x, y) => Math.floor(x / CELL) * 1e6 + Math.floor(y / CELL);

// lines: [{id, parts}]. Returns Map(id -> Set of edge ids), with every edge cut at the points that other shapes have on it.
export function nodedEdges(lines) {
  const grid = new Map(), points = new Map(), raw = new Map();
  const add = p => {
    const key = p.join();
    if (points.has(key)) return;
    points.set(key, p);
    const cell = cellOf(...p);
    if (grid.has(cell)) grid.get(cell).push(p); else grid.set(cell, [p]);
  };
  for (const { id, parts } of lines) for (const part of parts) {
    part.forEach(add);
    for (let i = 1; i < part.length; i++) {
      if (part[i][0] === part[i - 1][0] && part[i][1] === part[i - 1][1]) continue;
      const edge = edgeId(part[i - 1], part[i]);
      if (!raw.has(edge)) raw.set(edge, { a: part[i - 1], b: part[i], ids: new Set() });
      raw.get(edge).ids.add(id);
    }
  }
  const found = new Map(lines.map(({ id }) => [id, new Set()]));
  for (const { a, b, ids } of raw.values()) {
    const k = Math.cos(a[1] * Math.PI / 180), dx = (b[0] - a[0]) * k, dy = b[1] - a[1], square = dx * dx + dy * dy, size = Math.sqrt(square);
    const seen = new Set(), between = [];
    const steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / CELL * 2) + 1;
    for (let i = 0; i <= steps; i++) for (const ox of [-REACH, REACH]) for (const oy of [-REACH, REACH]) {
      const cell = cellOf(a[0] + (b[0] - a[0]) * i / steps + ox, a[1] + (b[1] - a[1]) * i / steps + oy);
      if (seen.has(cell)) continue;
      seen.add(cell);
      for (const p of grid.get(cell) ?? []) {
        const px = (p[0] - a[0]) * k, py = p[1] - a[1], t = (px * dx + py * dy) / square;
        if (t > 0 && t < 1 && Math.abs(px * dy - py * dx) / size * DEGREE < ON_EDGE) between.push([t, p]);
      }
    }
    between.sort((x, y) => x[0] - y[0] || x[1][0] - y[1][0] || x[1][1] - y[1][1]);
    let last = a;
    for (const p of [...between.map(([, p]) => p), b]) {
      if (p[0] === last[0] && p[1] === last[1]) continue;
      const edge = edgeId(last, p);
      for (const id of ids) found.get(id).add(edge);
      last = p;
    }
  }
  return found;
}

// Cuts a layer into columns of about `size` edges each, by the longitude of the middle of each edge.
function columnsOf(edges, size) {
  const middle = edge => { const [a, b] = edge.split('|'); return (parseFloat(a) + parseFloat(b)) / 2; };
  const all = new Map();
  for (const set of edges.values()) for (const edge of set) if (!all.has(edge)) all.set(edge, middle(edge));
  const count = Math.max(1, Math.ceil(all.size / size)), sorted = [...all.values()].sort((a, b) => a - b);
  const cuts = Array.from({ length: count - 1 }, (_, i) => sorted[Math.floor(sorted.length * (i + 1) / count)]);
  const columns = Array.from({ length: count }, () => new Map());
  for (const [id, set] of edges) for (const edge of set) {
    const x = all.get(edge), column = columns[cuts.filter(cut => x >= cut).length];
    if (!column.has(id)) column.set(id, []);
    column.get(id).push(edge);
  }
  return columns.filter(column => column.size);
}

const work = ways => stretchesOf(new Map([...ways].map(([id, edges]) => [id, { ways: edges }])), () => 'x').map(({ services, points }) => ({ services, points }));

// Each side of a cut moves track to the middle of its own neighbours, so the ends there can be a few metres apart.
function joinSeams(columns) {
  const ends = columns.flatMap((tracks, column) => tracks.flatMap(track => [0, track.points.length - 1].map(at => ({ track, at, column }))));
  const met = new Map(), grid = new Map();
  for (const { track, at, column } of ends) { const key = column + ' ' + track.points[at]; met.set(key, (met.get(key) ?? 0) + 1); }
  const loose = ends.filter(({ track, at, column }) => met.get(column + ' ' + track.points[at]) === 1);
  for (const end of loose) { const cell = cellOf(...end.track.points[end.at]); if (grid.has(cell)) grid.get(cell).push(end); else grid.set(cell, [end]); }
  for (const end of loose) {
    if (end.done) continue;
    const [x, y] = end.track.points[end.at];
    let best = null;
    for (const ox of [-CELL, 0, CELL]) for (const oy of [-CELL, 0, CELL]) for (const other of grid.get(cellOf(x + ox, y + oy)) ?? []) {
      if (other.done || other.column === end.column || !other.track.services.some(id => end.track.services.includes(id))) continue;
      const away = metres([x, y], other.track.points[other.at]);
      if (away <= SEAM && (!best || away < best.away)) best = { other, away };
    }
    if (!best) continue;
    const [p, q] = best.other.track.points[best.other.at], spot = [(x + p) / 2, (y + q) / 2];
    for (const side of [end, best.other]) { side.track.points[side.at] = spot.slice(); side.done = true; }
  }
}

// lines: [{id, layer, parts}]. Returns [{layer, services: [line id], points}]. Tracks of one layer within 30 m of each other are one.
export async function tracksOf(lines, { size = SIZE } = {}) {
  const layers = [...new Set(lines.map(({ layer }) => layer))].sort();
  const jobs = layers.flatMap(layer => {
    const columns = columnsOf(nodedEdges(lines.filter(line => line.layer === layer)), size);
    return columns.map(ways => ({ layer, ways, weight: [...ways.values()].reduce((sum, edges) => sum + edges.length, 0) }));
  });
  const results = new Array(jobs.length);
  if (jobs.reduce((sum, { weight }) => sum + weight, 0) < 5000) jobs.forEach(({ ways }, i) => { results[i] = work(ways); });
  else {
    const queue = [...jobs.keys()].sort((a, b) => jobs[b].weight - jobs[a].weight);
    await Promise.all(Array.from({ length: Math.min(queue.length, 12, Math.max(1, availableParallelism() - 2)) }, () => new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { tracks: true } });
      let current;
      const next = () => {
        current = queue.shift();
        if (current === undefined) { worker.terminate(); resolve(); } else worker.postMessage(jobs[current].ways);
      };
      worker.on('message', tracks => { results[current] = tracks; next(); });
      worker.on('error', reject);
      next();
    })));
  }
  return layers.flatMap(layer => {
    const columns = results.filter((_, i) => jobs[i].layer === layer);
    if (columns.length > 1) joinSeams(columns);
    return columns.flat().map(track => ({ layer, ...track }));
  });
}

if (!isMainThread && workerData?.tracks) parentPort.on('message', ways => parentPort.postMessage(work(ways)));
