// Traces the lines of the China map along OpenStreetMap track, and keeps only routes that pass the quality checks.
import { encode, lengthOf, nearest } from '../routes/geo.mjs';
import { simplifyPieces, trackAlong } from '../routes/pieces.mjs';
import { trackGraph } from '../routes/trace.mjs';
export { readChinaMap } from './source.mjs';

const MAX_MISSING = 0.1, STOP_LIMIT = 50, TOLERANCE = 10;

const coordinate = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
const placeAt = place => Array.isArray(place) ? [place[0], place[1]] : place?.at;
const nameOf = place => Array.isArray(place) ? place[2] : place?.name;
const stopsOf = line => line.points.filter(p => typeof p === 'string');

// The line's points as an ordered [lon, lat] guide; a loop returns to its start.
export function guidePoints(line, places) {
  if (!Array.isArray(line.points)) throw new Error(`${line.name}: no points to guide the route`);
  const guide = line.points.map(p => {
    if (typeof p === 'string') {
      const at = Object.hasOwn(places, p) ? placeAt(places[p]) : undefined;
      if (!coordinate(at)) throw new Error(`${line.name}: place "${p}" is missing or has no valid coordinates`);
      return at.slice();
    }
    if (!coordinate(p)) throw new Error(`${line.name}: invalid point ${JSON.stringify(p)}`);
    return p.slice();
  });
  if (line.loop && guide.length > 1) guide.push(guide[0].slice());
  return guide;
}

// Returns {overrides, report}: overrides by line name for accepted lines, and a report row for every line. Throws on an invalid guide, before anything is traced.
export function routesFor(map, ways) {
  const guides = map.lines.map(line => line.points === undefined && line.path !== undefined ? null : guidePoints(line, map.places));
  const graph = ways.length ? trackGraph(ways) : null, overrides = {}, report = [];
  map.lines.forEach((line, i) => {
    const guide = guides[i], row = { name: line.name, source: 'fallback', reason: '' };
    report.push(row);
    if (!guide) { row.reason = 'fallback: the line already has an exact path'; return; }
    row.km = Math.round(lengthOf(guide) / 10) / 100;
    if (!graph) { row.reason = 'fallback: no OSM track'; return; }
    const stops = stopsOf(line), named = stops.filter(k => nameOf(map.places[k]));
    const traced = trackAlong(graph, guide, { serve: named.map(k => placeAt(map.places[k])) });
    const share = lengthOf(guide) > 0 ? traced.missing / lengthOf(guide) : 1;
    row.missing = Math.round(share * 1000) / 1000;
    if (share > MAX_MISSING) { row.reason = `fallback: ${(share * 100).toFixed(1)}% of the guide has no OSM track (limit ${MAX_MISSING * 100}%)`; return; }
    const far = named.find(k => nearest(placeAt(map.places[k]), traced.points).metres > STOP_LIMIT);
    if (far) { row.reason = `fallback: stop "${far}" is over ${STOP_LIMIT} m from the traced route`; return; }
    const [piece] = simplifyPieces([traced.points], TOLERANCE);
    overrides[line.name] = { path: encode(piece), stops };
    row.source = 'osm'; row.reason = 'OSM track';
  });
  return { overrides, report };
}
