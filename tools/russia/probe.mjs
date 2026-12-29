// Runs one selected service through the matcher: node tools/russia/probe.mjs <serviceId>
import { fileURLToPath } from 'node:url';
import { lengthOf, nearest } from '../routes/geo.mjs';
import { match } from '../passenger/routes.mjs';
import { read } from './adapter.mjs';

const id = process.argv[2];
const { services, ways, places, rules } = await read(fileURLToPath(new URL('../../downloads/russia', import.meta.url)));
const service = services.find(s => s.id === id);
if (!service) throw Error('Service is not selected: ' + id);
const allowed = new Set(rules.exceptions[id]?.allowWayIds);
const members = ways.filter(way => way.serviceIds.includes(id));
const { parts, issues } = match(service, allowed.size ? ways : members, rules);
const name = key => {
  const stop = service.stops.find(s => s.id === key);
  return key + ' ' + places[stop.stationId].name;
};
for (const { code, stopId, fromStopId } of issues)
  console.log(code, stopId ? name(stopId) : '', fromStopId ? '(after ' + name(fromStopId) + ')' : '');
if (parts.length === 1 && !issues.length) {
  console.log('OK', (lengthOf(parts[0]) / 1000).toFixed(1) + ' km', service.stops.length + ' stops');
} else {
  process.exitCode = 1;
  const failed = issues.find(issue => issue.stopId)?.stopId;
  const point = service.stops.find(stop => stop.id === failed)?.point;
  const close = point ? members.map(way => ({ way, away: nearest(point, way.points).metres }))
    .filter(({ away }) => away <= 500).sort((a, b) => a.away - b.away) : [];
  for (const { way: { id: key, tags }, away } of close) {
    const barred = tags.usage === 'freight' || tags.passenger === 'no';
    const usable = !barred && (allowed.has(key) || !['siding', 'spur', 'yard'].includes(tags.service));
    console.log(' ', key, away.toFixed(1) + ' m', usable ? 'eligible' : barred ? 'BARRED' : 'needs review', JSON.stringify(tags));
  }
}
