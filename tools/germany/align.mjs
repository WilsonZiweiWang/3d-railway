// Fits a timetable pattern to its sourced shape and keeps the part inside Germany.
// Points are [lon, lat] in degrees; lengths are in metres.
import { lengthOf, metres } from '../routes/geo.mjs';
import { angle } from '../routes/trace.mjs';

export const STOP_METRES = 300;         // a stop may be this far from the shape: station points often stand at the entrance
const CROSSING = 2000;                  // a train that doesn't call in Germany counts from this far inside
const CELL = 0.02;                      // size in degrees of the squares that are wholly inside or outside
const HOP = 150, LONGEST = 12000;       // real track has points closer than LONGEST, and bends gently at the ends of edges over HOP
const BEND = 45, BOTH = 25, BACK = 150; // degrees; past BACK the train reverses
const DEGREE = 111195;

// The feed's border points, such as "Horka(Gr)", and the station for Ostritz, which is across the river in Poland.
const MARKER = /\((?:Gr|fr)\)$|^Krzewina Zgorzelecka/;
const cellOf = (x, y) => Math.floor(x / CELL) * 100000 + Math.floor(y / CELL);

// The polygons of a boundary relation that Overpass gives with its geometry.
export function boundaryOf([{ members }]) {
  const rings = role => {
    const ways = members.filter(member => member.type === 'way' && member.role === role)
      .map(member => member.geometry.map(({ lon, lat }) => [lon, lat]));
    const closed = [], key = p => p.join();
    while (ways.length) {
      const ring = ways.shift();
      while (key(ring[0]) !== key(ring.at(-1))) {
        const end = key(ring.at(-1)), i = ways.findIndex(way => key(way[0]) === end || key(way.at(-1)) === end);
        if (i < 0) throw new Error('The boundary is not closed at ' + end);
        const [way] = ways.splice(i, 1);
        ring.push(...(key(way[0]) === end ? way : way.toReversed()).slice(1));
      }
      closed.push(ring);
    }
    return closed;
  };
  return [...rings('outer'), ...rings('inner')];
}

// {inside(point), clip(points)} for the country with these rings: a point is inside when a line west from it crosses them an odd number of times.
export function borderOf(rings) {
  // The boundary's edges by row of latitude and by square, so that a look-up reads only those nearby.
  const rows = new Map(), mixed = new Map(), known = new Map();
  const put = (map, key, edge) => { const list = map.get(key); if (!list) map.set(key, [edge]); else if (list.at(-1) !== edge) list.push(edge); };
  for (const ring of rings) for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1], b = ring[i], edge = [a, b];
    for (let y = Math.floor(Math.min(a[1], b[1]) / CELL); y <= Math.floor(Math.max(a[1], b[1]) / CELL); y++) put(rows, y, edge);
    const steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / CELL * 2) + 1;
    for (let k = 0; k <= steps; k++) {
      const x = a[0] + (b[0] - a[0]) * k / steps, y = a[1] + (b[1] - a[1]) * k / steps;
      for (const dx of [-CELL, 0, CELL]) for (const dy of [-CELL, 0, CELL]) put(mixed, cellOf(x + dx, y + dy), edge);
    }
  }
  const cross = ([x, y]) => {
    let odd = false;
    for (const [a, b] of rows.get(Math.floor(y / CELL)) ?? []) {
      if (a[1] > y !== b[1] > y && a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) < x) odd = !odd;
    }
    return odd;
  };
  const inside = p => {
    const cell = cellOf(...p);
    if (mixed.has(cell)) return cross(p);
    if (!known.has(cell)) known.set(cell, cross(p));
    return known.get(cell);
  };

  // The parts of one edge that are inside.
  const split = (a, b) => {
    const near = new Set(), steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / CELL * 2) + 1;
    const at = t => t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k <= steps; k++) for (const edge of mixed.get(cellOf(...at(k / steps))) ?? []) near.add(edge);
    if (!near.size) return inside(a) ? [[a, b]] : [];
    const dx = b[0] - a[0], dy = b[1] - a[1], cuts = [0, 1];
    for (const [p, q] of near) {
      const ex = q[0] - p[0], ey = q[1] - p[1], area = dx * ey - dy * ex;
      if (!area) continue;
      const t = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / area, u = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / area;
      if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
    }
    cuts.sort((x, y) => x - y);
    const kept = [];
    for (let i = 1; i < cuts.length; i++) {
      if (cuts[i] === cuts[i - 1] || !cross(at((cuts[i - 1] + cuts[i]) / 2))) continue;
      if (kept.length && kept.at(-1)[1] === cuts[i - 1]) kept.at(-1)[1] = cuts[i];
      else kept.push([cuts[i - 1], cuts[i]]);
    }
    return kept.map(([from, to]) => [at(from), at(to)]);
  };
  const cuts = new Map();
  const cutEdge = (a, b) => {
    if (!cuts.has(a)) cuts.set(a, new Map());
    const from = cuts.get(a);
    if (!from.has(b)) from.set(b, split(a, b));
    return from.get(b);
  };
  const cut = points => {
    const parts = [];
    for (let i = 1; i < points.length; i++) for (const piece of cutEdge(points[i - 1], points[i])) {
      const last = parts.at(-1)?.at(-1);
      if (last && last[0] === piece[0][0] && last[1] === piece[0][1]) parts.at(-1).push(...piece.slice(1));
      else parts.push(piece.slice());
    }
    return parts;
  };
  return { inside, clip: cut };
}

// Shapes jump in a straight line where the feed's maker found no track. Splits a line at such hops.
export function splitHops(points) {
  const parts = [[points[0]]], hops = [];
  const bend = i => i <= 0 || i >= points.length - 1 ? 0 : 180 - angle(points[i], points[i - 1], points[i + 1]);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = metres(a, b);
    let hop = length > LONGEST;
    if (!hop && length >= HOP) {
      const bends = [bend(i - 1), bend(i)].map(degrees => degrees > BACK ? 0 : degrees);
      hop = Math.max(...bends) > BEND || Math.min(...bends) > BOTH;
    }
    if (hop) { hops.push([a, b]); parts.push([b]); } else parts.at(-1).push(b);
  }
  return { parts: parts.filter(part => part.length > 1), hops };
}

// Finds a spot for every stop, in order along the parts, with the least total distance. Returns {far} or {order: false} if there is none.
function fit(parts, stops) {
  let before = null;
  for (const stop of stops) {
    const [x, y] = stop.point, k = Math.cos(y * Math.PI / 180), reach = STOP_METRES / DEGREE;
    const spots = [];
    let base = 0, closest = Infinity;
    for (const part of parts) {
      for (let i = 1; i < part.length; i++) {
        const a = part[i - 1], b = part[i];
        const ax = (a[0] - x) * k, ay = a[1] - y, bx = (b[0] - x) * k, by = b[1] - y;
        if (closest < Infinity && (ax > reach && bx > reach || ax < -reach && bx < -reach || ay > reach && by > reach || ay < -reach && by < -reach)) continue;
        const dx = bx - ax, dy = by - ay, square = dx * dx + dy * dy;
        const t = square ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / square)) : 0;
        const away = Math.hypot(ax + dx * t, ay + dy * t) * DEGREE;
        closest = Math.min(closest, away);
        if (away <= STOP_METRES) spots.push({ at: base + i - 1 + t, cost: away });
      }
      base += part.length;
    }
    if (!spots.length) return { far: stop, metres: closest };
    spots.sort((a, b) => a.at - b.at);
    if (before) {
      let best = Infinity, i = 0;
      for (const spot of spots) {
        while (i < before.length && before[i].at <= spot.at + 1e-9) best = Math.min(best, before[i++].cost);
        spot.cost += best;
      }
      if (spots.every(spot => spot.cost === Infinity)) return { order: false, stop };
      before = spots.filter(spot => spot.cost < Infinity);
    } else before = spots;
  }
  return null;
}

// {eligible, parts, stops, shapeId, reason}. `parts` is the sourced track inside Germany, `stops` the German stations served, in order.
// `reason` tells why the pattern isn't fully represented, or is null. What the shape does support is still returned.
// Of the shapes that fit, the one whose longest edge is shortest is taken: a jump at the end of a shape has no bend to tell it by.
export function align(pattern, { stops, shapes }, border) {
  const calls = platforms => platforms.map(id => {
    const stop = stops.get(id), parent = stop?.parent || id;
    return { id: parent, name: stop?.name, point: stop?.point, home: stops.get(parent)?.point ?? stop?.point };
  }).filter(({ name, home }) => !MARKER.test(name ?? '') && (!home || border.inside(home))).map(({ home, ...stop }) => stop);
  let best = null, chosen = null;
  for (const id of pattern.shapeIds) {
    const shape = shapes.get(id);
    if (!shape || shape.length < 2) continue;
    const whole = splitHops(shape), domestic = border.clip(shape), parts = whole.parts.flatMap(part => border.clip(part));
    const hops = whole.hops.flatMap(hop => border.clip(hop)).map(part => [part[0], part.at(-1)]);
    for (const platforms of pattern.candidates.get(id).values()) {
      const served = calls(platforms);
      if (!served.length && domestic.reduce((sum, part) => sum + lengthOf(part), 0) < CROSSING) continue;
      const lost = served.find(({ point }) => !point), miss = lost ? null : fit(domestic, served);
      let reason = null;
      if (lost) reason = `No position for ${lost.name ?? lost.id}`;
      else if (!parts.length) reason = 'No usable shape inside Germany';
      else if (miss?.far) reason = `${miss.far.name} is ${Math.round(miss.metres)} m from the shape`;
      else if (miss) reason = `Stops are not in order along the shape at ${miss.stop.name}`;
      else if (hops.length) reason = `Gap of ${Math.round(hops.reduce((sum, [a, b]) => sum + metres(a, b), 0))} m in the shape near ${hops[0][0].join(', ')}`;
      const found = { eligible: true, shapeId: id, parts, reason,
        stops: served.filter(stop => stop.point && (!reason || parts.length && !fit(parts, [stop]))) };
      if (!reason) {
        const longest = Math.max(...parts.map(part => part.reduce((most, p, i) => i ? Math.max(most, metres(part[i - 1], p)) : 0, 0)));
        if (!chosen || longest < chosen.longest) chosen = { found, longest };
      } else if (!best || lengthOf(parts.flat()) > lengthOf(best.parts.flat())) best = found;
    }
  }
  if (chosen ?? best) return chosen?.found ?? best;
  const eligible = calls(pattern.stopIds).length > 0;
  const missing = !pattern.shapeIds.some(id => shapes.get(id)?.length > 1);
  return { eligible: eligible && missing, parts: [], stops: [], shapeId: null, reason: eligible && missing ? 'No shape in the feed' : null };
}
