// Traces patterns, then compares those that have a shape in their timetable with it. Where a route leaves the shape, it is traced again
// through points on the shape. The drawn track is always OpenStreetMap's; the shape only tells which way the train goes.
import path from 'node:path';
import { rows } from '../france/gtfs.mjs';
import { countryOf, traceAll } from '../france/trace.mjs';
import { metres } from '../routes/geo.mjs';

const APART = 300;                      // metres from the route at which a point of the shape is off it
const LEAST = 1000;                     // metres of shape off the route that make a difference worth following
const EVERY = 4000;                     // metres between the points that the second route must pass
const CELL = 0.01;
const cellOf = ([x, y]) => Math.floor(x / CELL) + ',' + Math.floor(y / CELL);

// Tells how far a point is from a line, up to about 700 m.
function awayFrom(parts) {
  const cells = new Map();
  for (const part of parts) for (let i = 1; i < part.length; i++) {
    const [a, b] = [part[i - 1], part[i]], n = Math.max(1, Math.ceil(metres(a, b) / 100));
    for (let k = 0; k <= n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], cell = cellOf(p); if (cells.has(cell)) cells.get(cell).push(p); else cells.set(cell, [p]); }
  }
  return p => {
    let best = Infinity;
    for (const dx of [-CELL, 0, CELL]) for (const dy of [-CELL, 0, CELL]) for (const q of cells.get(cellOf([p[0] + dx, p[1] + dy])) ?? []) best = Math.min(best, metres(p, q));
    return best;
  };
}

// Where each stop is on the shape: the index of a point, never before that of the stop before it.
export function along(stops, shape) {
  let from = 0;
  return stops.map(({ point }) => {
    let best = Infinity, at = from;
    for (let i = from; i < shape.length; i++) {
      const away = metres(point, shape[i]);
      if (away < best) { best = away; at = i; }
      else if (best < APART && away > best + 1500) break;      // the train may come by again later
    }
    return from = at;
  });
}

// Metres of the shape that are off the route, and the points in those stretches that a second route should pass: [{at: index, point}].
export function strayed(parts, shape, inside) {
  const away = awayFrom(parts), points = [];
  let total = 0, run = [], length = 0;
  const end = () => {
    if (length >= LEAST) {
      total += length;
      let next = Math.min(EVERY, length) / 2, gone = 0;
      run.forEach((i, k) => { if (k) gone += metres(shape[run[k - 1]], shape[i]); if (gone >= next) { points.push({ at: i, point: shape[i] }); next = gone + EVERY; } });
    }
    run = []; length = 0;
  };
  shape.forEach((p, i) => { if (inside(p) && away(p) > APART) { if (run.length) length += metres(shape[i - 1], p); run.push(i); } else end(); });
  end();
  return { total, points };
}

const isLate = (stops, legs) => {
  let seconds = 0, from = stops[0];
  for (const [i, leg] of legs.entries()) {
    seconds += leg[3];
    const stop = stops[i + 1];
    if (stop.pass) continue;
    const planned = (stop.seconds ?? NaN) - (from.departs ?? from.seconds ?? NaN);
    if (planned > 0 && seconds > planned * 1.25 + 150) return true;
    seconds = 0; from = stop;
  }
  return false;
};

function shapesOf(patterns, folder) {
  const found = new Map(), feeds = Map.groupBy(patterns.filter(({ shape }) => shape), ({ feed }) => feed);
  for (const [feed, own] of feeds) {
    const wanted = new Set(own.map(({ shape }) => shape));
    for (const row of rows(path.join(folder, 'gtfs', feed), 'shapes', ['shape_id', 'shape_pt_sequence', 'shape_pt_lon', 'shape_pt_lat'], id => wanted.has(id))) {
      const key = feed + ':' + row.shape_id;
      if (!found.has(key)) found.set(key, []);
      found.get(key).push([Number(row.shape_pt_sequence), Number(row.shape_pt_lon), Number(row.shape_pt_lat)]);
    }
  }
  for (const [key, list] of found) found.set(key, list.sort((a, b) => a[0] - b[0]).map(([, x, y]) => [x, y]));
  return found;
}

// Like traceAll. A second route counts only if it can be trusted and is nearer to the shape than the first.
export async function guided(patterns, folder, reviewed) {
  const traced = await traceAll(patterns, folder, reviewed), shapes = shapesOf(patterns, folder), again = [];
  if (!shapes.size) return traced;
  const { inside } = countryOf(folder);
  patterns.forEach((pattern, i) => {
    const shape = pattern.shape && shapes.get(pattern.feed + ':' + pattern.shape);
    if (!shape || !traced[i].stops.length) return;
    const { total, points } = strayed(traced[i].parts, shape, inside);
    if (!total) return;
    const spots = along(pattern.stops, shape), stops = [];
    pattern.stops.forEach((stop, k) => {
      stops.push(stop);
      if (k === pattern.stops.length - 1) return;
      for (const { at, point } of points) if (at > spots[k] && at < spots[k + 1] && metres(point, stop.point) > 500 && metres(point, pattern.stops[k + 1].point) > 500) stops.push({ id: 'pass', name: `${stop.name} → ${pattern.stops[k + 1].name}`, point, seconds: null, departs: null, pass: true });
    });
    if (stops.length > pattern.stops.length) again.push({ i, shape, total, pattern: { ...pattern, stops } });
  });
  const second = await traceAll(again.map(({ pattern }) => pattern), folder, reviewed), left = [];
  let followed = 0;
  again.forEach(({ i, shape, total, pattern }, k) => {
    const found = second[k], own = new Set(pattern.stops.filter(({ pass }) => pass));
    const now = found.reason ? Infinity : strayed(found.parts, shape, inside).total;
    // With a stop abroad the legs don't match the stops one to one, so only trains inside the country are timed.
    const late = found.legs.length === pattern.stops.length - 1 && isLate(pattern.stops, found.legs);
    if (now < total && !late) { traced[i] = { ...found, stops: found.stops.filter(id => id !== 'pass') }; followed++; }
    if (!(now < LEAST) || late) left.push({ name: pattern.name, trips: pattern.trips, ends: [pattern.stops[0].name, pattern.stops.at(-1).name], kilometres: Math.round((late || now > total ? total : now) / 1000), why: late ? 'late' : found.reason ?? 'still apart', points: own.size });
  });
  console.log(`${shapes.size} shapes: ${again.length} routes differed, ${followed} now follow the timetable's own way, ${left.length} still differ somewhere`);
  if (process.env.GUIDE) for (const row of left.sort((a, b) => b.kilometres * b.trips - a.kilometres * a.trips).slice(0, 40)) console.log(JSON.stringify(row));
  return traced;
}
