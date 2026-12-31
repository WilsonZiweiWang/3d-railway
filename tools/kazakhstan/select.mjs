// Route every line over ordinary passenger track and keep only the track it uses.
// Run after extract.py. The result, selected.json, is committed and is all the build needs.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { match } from '../passenger/routes.mjs';
import { lengthOf, nearest } from '../routes/geo.mjs';
import { patterns, expectedKm, rules } from './services.mjs';

const rail = JSON.parse(await readFile(new URL('../../downloads/kazakhstan/rail.json', import.meta.url), 'utf8'));
const kinds = { icr: ['rail'], cr: ['rail'], almaty: ['subway'], astana: ['light_rail'], pavlodar: ['tram'], oskemen: ['tram'], temirtau: ['tram'] };
const service = ({ id, stops }) => ({ id, status: 'open',
  stops: stops.map(([, stop]) => ({ id: String(stop), point: rail.stops[stop] })) });

// Ways near the box around a line's stops. Intercity lines may bend far outside the box of their ends.
function candidates(pattern) {
  const points = pattern.stops.map(([, stop]) => rail.stops[stop]);
  const margin = { icr: 1.5, cr: 1 }[pattern.layer] ?? .15;
  const [w, s] = [0, 1].map(axis => Math.min(...points.map(p => p[axis])) - margin);
  const [e, n] = [0, 1].map(axis => Math.max(...points.map(p => p[axis])) + margin);
  return rail.ways.filter(way => kinds[pattern.layer].includes(way.tags.railway)
    && way.points.some(([x, y]) => x >= w && x <= e && y >= s && y <= n))
    .map(way => ({ ...way, serviceIds: [pattern.id] }));
}

// The path's vertices are track vertices, except where a stop falls between two of them.
function used(path, ways) {
  const middles = path.slice(1).map((b, i) => [(path[i][0] + b[0]) / 2, (path[i][1] + b[1]) / 2]);
  return ways.filter(({ tags, points }) => {
    if (['yard', 'spur', 'siding'].includes(tags.service)) return false;
    const [w, s] = [0, 1].map(axis => Math.min(...points.map(p => p[axis])) - 1e-5);
    const [e, n] = [0, 1].map(axis => Math.max(...points.map(p => p[axis])) + 1e-5);
    return middles.some(p => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n && nearest(p, points).metres < .1);
  });
}

const links = new Map(), failures = [];
for (const pattern of patterns) {
  const ways = candidates(pattern), row = service(pattern);
  const { parts, issues, source } = match(row, ways, rules);
  if (source !== 'osm' || parts.length !== 1 || issues.length) {
    failures.push(pattern.id);
    console.log(pattern.id, 'FAILED', JSON.stringify(issues));
    continue;
  }
  // With fewer tracks to choose from, the shortest path can change a little. Repeat until it settles.
  let path = parts[0], kept = used(path, ways);
  for (let turn = 0; ; turn++) {
    const again = match(service(pattern), kept, rules);
    assert.ok(turn < 6 && again.parts.length === 1 && !again.issues.length, pattern.id + ' does not settle');
    const settled = Math.abs(lengthOf(again.parts[0]) - lengthOf(path)) < 1;
    path = again.parts[0];
    if (settled) break;
    kept = used(path, kept);
  }
  for (const { id } of kept) links.set(id, [...links.get(id) ?? [], pattern.id]);
  const km = lengthOf(path) / 1000, special = kept.filter(way => way.tags.service);
  const far = row.stops.map((stop, i) => [pattern.stops[i][0], Math.round(nearest(stop.point, path).metres)])
    .filter(([, metres]) => metres > 40);
  console.log(pattern.id, km.toFixed(1), 'km, expected', expectedKm[pattern.id], '·', kept.length, 'ways',
    special.map(way => way.id + ' ' + way.tags.service).join(', '), far.length ? 'far ' + far.join(' ') : '');
}
if (failures.length) {
  console.error('Not written. Failed: ' + failures.join(', '));
  process.exitCode = 1;
} else {
  const ways = rail.ways.filter(way => links.has(way.id)).sort((a, b) => a.id - b.id)
    .map(({ id, tags, nodeIds, points }) => ({ id, serviceIds: links.get(id), tags, nodeIds, points }));
  const text = JSON.stringify({ stops: rail.stops, land: rail.land, ways })
    .replace(/(\{"id":|"(?:stops|land|ways|KAZ|RUS|CHN|KGZ|UZB|TKM|TJK|AZE|MNG)":)/g, '\n$1');
  await writeFile(new URL('./selected.json', import.meta.url), text + '\n');
  console.log(ways.length, 'ways');
}
