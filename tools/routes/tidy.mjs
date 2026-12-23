// Cleans the stretches that network.mjs makes: joins ends of a service that lie side by side, leaves out short dead ends, cuts track past
// the last station, and makes one stretch of two that carry the same services. Points are [lon, lat] in degrees; lengths are in metres.
// They change nothing in the stretches they get and return new ones, {id, layer, services, points, edges}, with their old ids.
import { lengthOf, metres, nearest } from './geo.mjs';
import { lineIndex } from './trace.mjs';

const key = p => p[0] + ',' + p[1];
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const endsOf = s => [s.points[0], s.points.at(-1)];
const copy = s => ({ ...s, services: s.services.slice(), points: s.points.map(p => p.slice()), edges: s.edges.slice() });

// How many of these stretches end at each spot: Map(key -> [stretches]). A ring is there twice.
function endsAt(stretches) {
  const at = new Map();
  for (const s of stretches) for (const p of endsOf(s)) { if (!at.has(key(p))) at.set(key(p), []); at.get(key(p)).push(s); }
  return at;
}
// The ends of these stretches where only one of them ends, each with that stretch.
function looseOf(own) {
  const at = endsAt(own);
  return own.flatMap(s => endsOf(s).filter(p => at.get(key(p)).length === 1).map(p => ({ s, p })));
}

function byService(stretches) {
  const lists = new Map();
  for (const s of stretches) for (const id of s.services) { if (!lists.has(id)) lists.set(id, []); lists.get(id).push(s); }
  return [...lists].sort(([a], [b]) => a < b ? -1 : 1);
}

// Cuts a stretch at spots beside it, but not within `apart` metres of its ends or of another cut. Each edge goes to the part it runs
// beside. The first part keeps the id; the ids of the others come from `next`, a function.
export function cutStretch(s, spots, next, apart = 0) {
  const find = lineIndex(s.points, 50), length = lengthOf(s.points), cuts = [];
  for (const { along, point } of spots.map(p => find(p)).sort((a, b) => a.along - b.along))
    if (along > apart && length - along > apart && along - (cuts.at(-1)?.along ?? 0) > apart) cuts.push({ along, point });
  const parts = [...cuts, null].map((_, k) => ({ ...s, id: k ? next() : s.id, services: s.services.slice(), points: [k ? cuts[k - 1].point.slice() : s.points[0]], edges: [] }));
  let run = 0, k = 0;
  s.points.forEach((p, i) => {
    if (!i) return;
    run += metres(s.points[i - 1], p);
    while (k < cuts.length && cuts[k].along <= run) { if (!same(parts[k].points.at(-1), cuts[k].point)) parts[k].points.push(cuts[k].point.slice()); k++; }
    if (!same(parts[k].points.at(-1), p)) parts[k].points.push(p);
  });
  for (const e of s.edges) {
    const [a, b] = e.split('|').map(t => t.split(',').map(Number)), { along } = find([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    parts[cuts.filter(c => c.along < along).length].edges.push(e);
  }
  return parts.filter(t => t.points.length > 1);
}

// Joins the loose ends of each service to its own track that passes or ends within `reach` metres of them, so that its stretches meet.
// Every stretch of the layer that ends at such a spot then ends at the same one, and one that lay between the two is gone.
export function joinEnds(stretches, reach) {
  let list = stretches.map(copy), next = Math.max(-1, ...list.map(s => s.id)) + 1;
  const layers = new Set(list.map(s => s.layer));
  for (const layer of layers) {
    const services = new Set(list.filter(s => s.layer === layer).flatMap(s => s.services));
    for (const service of [...services].sort()) for (const tried = new Set(); ;) {
      const own = list.filter(s => s.layer === layer && s.services.includes(service)), loose = looseOf(own).find(e => !tried.has(key(e.p)));
      if (!loose) break;
      const { s, p } = loose;
      tried.add(key(p));
      // The nearest end of its other stretches, or else the nearest spot on them.
      const others = own.filter(o => o !== s), ends = others.flatMap(endsOf).concat(endsOf(s).filter(q => !same(q, p) && lengthOf(s.points) > 4 * reach));
      let goal = ends.map(q => ({ q, d: metres(p, q) })).reduce((a, b) => b.d < a.d ? b : a, { d: Infinity });
      if (goal.d > reach) {
        const on = others.map(o => ({ o, ...nearest(p, o.points) })).reduce((a, b) => b.metres < a.metres ? b : a, { metres: Infinity });
        if (on.metres > reach) continue;
        const parts = cutStretch(on.o, [p], () => next++);
        if (parts.length < 2) continue;
        list = list.flatMap(o => o === on.o ? parts : [o]);
        goal = { q: parts[1].points[0] };
      }
      for (const t of list) if (t.layer === layer) for (const side of [0, -1]) if (same(t.points.at(side), p)) t.points = moved(t.points, side, goal.q, reach);
      list = list.filter(t => t.points.length > 1 && !(same(...endsOf(t)) && lengthOf(t.points) <= 4 * reach));
    }
  }
  return list;
}

// The line with its end put at a spot nearby, without the points that lie nearer to that spot than its end did.
function moved(points, side, goal, reach) {
  const line = side ? points.slice() : points.toReversed(), gap = Math.min(reach, metres(line.at(-1), goal));
  line.pop();
  while (line.length > 1 && metres(line.at(-1), goal) <= gap) line.pop();
  if (!same(line.at(-1), goal)) line.push(goal.slice());
  return side ? line : line.reverse();
}

// The stretches of a service from a loose end back to where it has other track, and how long they are. `own` are all its stretches.
function wayBack(own, { s, p }) {
  const at = endsAt(own), way = [s];
  let end = endsOf(s).find(q => !same(q, p)) ?? p;
  for (let here; (here = at.get(key(end))).length === 2 && here[0] !== here[1];) {
    const on = here.find(t => t !== way.at(-1));
    if (way.includes(on)) break;
    way.push(on);
    end = same(on.points[0], end) ? on.points.at(-1) : on.points[0];
  }
  return { way, size: way.reduce((sum, t) => sum + lengthOf(t.points), 0) };
}

// Leaves out the short dead ends of each service: track up to `longest` metres from a loose end back to where the service has other track,
// or that hangs on nothing. `keep(service, points of the dead end, its loose end, points of the service's other stretches)` may save one.
// Returns {stretches, dropped: [{service, at, metres, lines}]}, lines being the points of what went.
export function dropDeadEnds(stretches, longest, keep) {
  const list = stretches.map(copy), dropped = [];
  for (const [service] of byService(list)) for (let again = true; again;) {
    again = false;
    const own = list.filter(s => s.services.includes(service)), found = [];
    for (const loose of looseOf(own)) {
      const { way, size } = wayBack(own, loose), rest = own.filter(t => !way.includes(t));
      if (size <= longest && rest.length && !keep(service, way.map(t => t.points), loose.p, rest.map(t => t.points))) found.push({ way, size, p: loose.p });
    }
    if (!found.length) continue;
    const { way, size, p } = found.reduce((a, b) => b.size < a.size ? b : a);
    for (const t of way) t.services = t.services.filter(x => x !== service);
    dropped.push({ service, at: p, metres: size, lines: way.map(t => t.points) });
    again = true;
  }
  return { stretches: list.filter(s => s.services.length), dropped };
}

// Whether stretches all hang together.
function connected(own) {
  const at = endsAt(own), seen = new Set(own.slice(0, 1)), todo = [...seen];
  while (todo.length) for (const p of endsOf(todo.pop())) for (const t of at.get(key(p))) if (!seen.has(t)) { seen.add(t); todo.push(t); }
  return seen.size === own.length;
}

// Cuts the track of a service that runs on past its last station: from a loose end more than `far` metres from every station back to the
// first station within `reach` metres of the track, if that is at most `longest(service, loose end)` metres back and before any other track of the service.
// A service in more than one piece stays as it is: its loose ends may be at a break.
// `stationsOf(service)` gives spots. Returns {stretches, trimmed: [{service, at, metres, lines}]}.
export function trimEnds(stretches, stationsOf, { far, reach, longest }) {
  let list = stretches.map(copy), next = Math.max(-1, ...list.map(s => s.id)) + 1;
  const trimmed = [];
  for (const [service, all] of byService(list)) {
    if (!connected(all)) continue;
    const stations = stationsOf(service), loose = looseOf(list.filter(s => s.services.includes(service))).filter(({ p }) => stations.every(q => metres(p, q) > far));
    for (const { p } of loose) {
      const own = list.filter(s => s.services.includes(service)), start = looseOf(own).find(e => same(e.p, p));
      if (!start) continue;
      const passed = [], limit = longest(service, p);
      let run = 0, end = p;
      for (const t of wayBack(own, start).way) {
        const points = same(t.points[0], end) ? t.points : t.points.toReversed(), size = lengthOf(points), find = lineIndex(points, reach);
        const first = stations.map(q => find(q, true)).filter(Boolean).reduce((a, b) => b.along < a.along ? b : a, { along: Infinity });
        if (first.along < Infinity && run + first.along <= limit) {
          const parts = cutStretch(t, [first.point], () => next++), beyond = parts.length > 1 ? [parts.find(s => endsOf(s).some(q => same(q, end)))] : first.along > size / 2 ? parts : [];
          list = list.flatMap(s => s === t ? parts : [s]);
          for (const s of [...passed, ...beyond]) s.services = s.services.filter(x => x !== service);
          trimmed.push({ service, at: p, metres: run + first.along, lines: [...passed, ...beyond].map(s => s.points) });
          break;
        }
        run += size;
        if (run > limit) break;
        passed.push(t);
        end = points.at(-1);
      }
    }
  }
  return { stretches: list.filter(s => s.services.length), trimmed };
}

// Makes one stretch of two of the same layer and services that end where nothing else of the layer ends.
export function mergeStretches(stretches) {
  const list = new Set(stretches.map(copy)), label = s => s.layer + '\t' + s.services.join('\t');
  for (const layer of new Set(stretches.map(s => s.layer))) {
    const at = endsAt([...list].filter(s => s.layer === layer));
    for (const [k, here] of at) {
      const [a, b] = here;
      if (here.length !== 2 || a === b || label(a) !== label(b)) continue;
      const before = key(a.points.at(-1)) === k ? a.points : a.points.toReversed(), after = key(b.points[0]) === k ? b.points : b.points.toReversed();
      const one = { ...a, points: [...before, ...after.slice(1)], edges: [...new Set([...a.edges, ...b.edges])].sort() };
      list.delete(a); list.delete(b); list.add(one);
      for (const p of endsOf(one)) { const there = at.get(key(p)); there.forEach((t, i) => { if (t === a || t === b) there[i] = one; }); }
    }
  }
  return [...list].sort((a, b) => a.id - b.id);
}
