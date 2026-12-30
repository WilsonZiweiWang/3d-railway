// Trace every pattern over the full railway extract and keep only the track that trains use.
// Run after extract.py: node tools/brazil/select.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { match } from '../passenger/routes.mjs';
import { approximate, outlined, patterns, stationTracks } from './services.mjs';

const rail = JSON.parse(await readFile(new URL('../../downloads/brazil/rail.json', import.meta.url), 'utf8'));
const stations = new Map(rail.stations.map(s => [String(s.id), s.point]));
const position = id => (approximate[id] ?? outlined[id])?.point ?? stations.get(String(id));
const heavy = ['rail'], metro = ['subway', 'monorail'], light = ['light_rail', 'tram', 'monorail'];
const kinds = { vale: heavy, 'sp-trains': heavy, trensrj: heavy, 'sp-metro': metro, metrorio: metro, bh: metro,
  brasilia: metro, 'porto-alegre': metro, gru: light, santos: light, 'vlt-carioca': light, 'santa-teresa': [...light, 'narrow_gauge'],
  'salvador-vlt': light };
const any = [...heavy, ...metro, ...light];
const keep = ['railway', 'service', 'usage', 'passenger', 'oneway', 'name'];
const box = (points, margin = 0) => points.reduce(([w, s, e, n], [x, y]) =>
  [Math.min(w, x - margin), Math.min(s, y - margin), Math.max(e, x + margin), Math.max(n, y + margin)], [180, 90, -180, -90]);
const meets = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const boxes = new Map(rail.ways.map(way => [way.id, box(way.points)]));

// Places where a trace doubles back, which no train does between stops: the shortest path sometimes
// zigzags over a crossover. On the light rail streets of Rio it can also take the other direction's track.
const heading = ([x, y], [u, v]) => Math.atan2((u - x) * Math.cos(y * Math.PI / 180), v - y) * 180 / Math.PI;
const hairpins = line => {
  const points = line.reduce((kept, p) => { if (!kept.length || metres(kept.at(-1), p) > 8) kept.push(p); return kept; }, []);
  return points.slice(1, -1).filter((p, i) => {
    const turn = Math.abs(heading(points[i], p) - heading(p, points[i + 2]));
    return Math.min(turn, 360 - turn) > 120;
  });
};
const wrongWay = (line, ways) => ways.filter(({ tags, points }) => {
  if (tags.oneway !== 'yes') return false;
  const from = nearest(points[0], line), to = nearest(points.at(-1), line);
  return from.metres < .5 && to.metres < .5 && to.along < from.along;
});
const faults = (line, ways, oneWay) => {
  const turns = hairpins(line), against = oneWay ? wrongWay(line, ways) : [];
  return { turns, against, score: turns.length * 1000 + against.reduce((sum, w) => sum + lengthOf(w.points), 0) };
};

const used = new Map(), stops = {};
let failed = false;
for (const { id, system, stops: calls } of patterns) {
  for (const [key] of calls) stops[key] = position(key) ?? (() => { throw Error('Unknown station ' + key + ' on ' + id); })();
  const service = { id, stops: calls.map(([key]) => ({ id: String(key), point: stops[key] })) };
  const area = box(service.stops.map(s => s.point), system === 'vale' ? .5 : .1);
  const allowWayIds = stationTracks[id];
  const rules = { stopToleranceMetres: 50, ...(allowWayIds ? { exceptions: { [id]: { evidence: 'services.mjs', allowWayIds } } } : {}) };
  let ways = rail.ways.filter(way => (kinds[system] ?? any).includes(way.tags.railway) && meets(boxes.get(way.id), area))
    .map(way => ({ ...way, serviceIds: [id] }));
  let { parts: [line], issues } = match(service, ways, rules);
  if (!line) {
    failed = true;
    console.error(id, JSON.stringify(issues));
    continue;
  }
  const oneWay = system === 'vlt-carioca', shortest = lengthOf(line), dropped = [];
  for (let now = faults(line, ways, oneWay); now.score && dropped.length < 40;) {
    const suspects = new Set([...now.against, ...ways.filter(w => now.turns.some(p => nearest(p, w.points).metres < 9))]);
    let best;
    for (const way of suspects) {
      const rest = ways.filter(w => w !== way), [path] = match(service, rest, rules).parts;
      if (!path || lengthOf(path) > shortest * 1.05 + 500) continue;
      const next = faults(path, rest, oneWay);
      if (!best || next.score < best.next.score) best = { way, rest, path, next };
    }
    if (!best || best.next.score >= now.score) break;
    ({ rest: ways, path: line, next: now } = best);
    dropped.push(best.way.id);
  }
  const left = faults(line, ways, oneWay);
  if (left.score) console.error(id, 'still doubles back at', JSON.stringify(left.turns), 'or runs against', left.against.map(w => w.id).join(' '));
  const middles = line.slice(1).map((b, i) => [(line[i][0] + b[0]) / 2, (line[i][1] + b[1]) / 2]);
  const own = ways.filter(way => {
    if (['siding', 'spur', 'yard'].includes(way.tags.service) && !allowWayIds?.includes(way.id)) return false;
    const [w, s, e, n] = boxes.get(way.id);
    return middles.some(p => p[0] >= w - 1e-5 && p[0] <= e + 1e-5 && p[1] >= s - 1e-5 && p[1] <= n + 1e-5
      && nearest(p, way.points).metres < .3);
  });
  const again = match(service, own, rules).parts[0];
  if (!again || Math.abs(lengthOf(again) - lengthOf(line)) > 1) throw Error('The kept track changes the route of ' + id + ': ' + lengthOf(line) + ' to ' + (again && lengthOf(again)));
  for (const { id: key, points, tags } of own) {
    if (!used.has(key)) used.set(key, { id: key, points, serviceIds: [],
      tags: Object.fromEntries(keep.filter(k => tags[k]).map(k => [k, tags[k]])) });
    used.get(key).serviceIds.push(id);
  }
  console.log(id, (lengthOf(line) / 1000).toFixed(2) + ' km', own.filter(w => ['siding', 'spur', 'yard'].includes(w.tags.service)).map(w => w.id).join(' '));
}
if (failed) process.exit(1);
const { boundary, states, neighbours } = rail;
await writeFile(new URL('./selected.json', import.meta.url), JSON.stringify({ stops,
  ways: [...used.values()].sort((a, b) => a.id - b.id), boundary, states, neighbours }) + '\n');
