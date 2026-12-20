// Traces every line, places its stations, and says how well the two sources agree: `node tools/japan/report.mjs [downloads folder]`.
// Writes report.md and, beside it, routes.json: [{en, pieces, source, why, stats}] as routesFor gives them, in the order of tables/lines.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encode, metres, nearest } from '../routes/geo.mjs';
import { readWays } from '../routes/overpass.mjs';
import { trackStops } from '../routes/pieces.mjs';
import { assign, doubledText, isDoubled, sharedTrack } from './assign.mjs';
import { readOfficial } from './official.mjs';
import { graphOf, routesFor } from './routes.mjs';
import { placeProblems, placesFor, readingProblems } from './stations.mjs';
import { breaks, spurs, tips, trackEnds } from './tables/known.mjs';
import { leftOut } from './tables/left-out.mjs';
import { lines } from './tables/lines.mjs';

const FAR_END = 400, SAME_END = 150;    // a track end this far from a station needs an entry in known.mjs, which may be this far from it
const NEW_END = 100, BESIDE = 30;       // an end this far from any end in the official track is new; one this close to its line's own track should be joined to it
const spot = p => `${p[0].toFixed(5)}, ${p[1].toFixed(5)}`, whole = x => String(Math.round(x));

// The track ends of the routes that are far from a station of their line: {line, at, station, away, why}. why is missing if known.mjs doesn't have them.
export function farEnds(entries, routes, known = trackEnds) {
  return routes.flatMap((r, i) => r.stats.looseEnds.map(at => {
    const closest = entries[i].stations.map(s => ({ station: s.name, away: metres(s.at, at) })).reduce((a, b) => b.away < a.away ? b : a, { station: '', away: Infinity });
    return { line: r.en, at, ...closest, why: known.find(k => k.line === r.en && metres(k.at, at) < SAME_END)?.why };
  })).filter(e => e.away > FAR_END);
}

// Loose ends that the official track doesn't have, or that stop beside other track of their own line.
// At a station a platform may well lie beside another, and so may the tips of a switchback.
function wrongEnds(entry, route, { spurs, tips }) {
  const stops = [...trackStops(entry.sections.map(s => s.points)), ...spurs.filter(s => s.line === entry.en && s.to).map(s => s.to)];
  return route.stats.looseEnds.flatMap(end => {
    const text = `${entry.en}: the track ends at ${spot(end)}`;
    if (!stops.some(p => metres(p, end) < NEW_END)) return [`${text}, where the official track goes on`];
    if ([...entry.stations, ...tips.filter(t => t.line === entry.en)].some(s => metres(s.at, end) < SAME_END)) return [];
    // Track that passes by, not a piece that starts or ends here.
    const beside = route.pieces.filter(p => ![p[0], p.at(-1)].some(q => q.join() === end.join())).map(p => ({ p, ...nearest(end, p) })).filter(({ p, point, metres: gap }) => gap <= BESIDE && [p[0], p.at(-1)].every(q => metres(q, point) > 1));
    return beside.length ? [`${text}, ${beside[0].metres.toFixed(1)} m beside other track of the line`] : [];
  });
}

// What is wrong with the routes: ends that nobody looked at or that came apart, entries that are not needed any more, track drawn by two
// lines, and routes too far from their source.
export function problemsOf(entries, routes, known = { breaks, spurs, tips, trackEnds }) {
  const ends = farEnds(entries, routes, known.trackEnds), problems = ends.filter(e => !e.why).map(e => `${e.line}: the track ends at ${spot(e.at)}, ${whole(e.away)} m from ${e.station}`);
  for (const k of known.trackEnds) if (!ends.some(e => e.line === k.line && metres(e.at, k.at) < SAME_END)) problems.push(`known.mjs: ${k.line} has no far track end at ${spot(k.at)}`);
  for (const k of [...known.breaks, ...known.spurs]) if (!entries.some(l => l.en === k.line)) problems.push(`known.mjs: ${k.line} is not a line`);
  entries.forEach((entry, i) => problems.push(...wrongEnds(entry, routes[i], known)));
  problems.push(...sharedTrack(entries).filter(isDoubled).map(doubledText));
  for (const { en, stats: s } of routes) if (s.drift > s.limit) problems.push(`${en}: the route is ${whole(s.drift)} m from its source, more than ${s.limit} m`);
  return problems;
}

// found: what placesFor gives, for the part about stations.
export function reportText(entries, routes, problems, found = { places: {}, stops: [] }) {
  const count = f => routes.filter(f).length, total = f => routes.reduce((all, r) => all + f(r), 0), ends = farEnds(entries, routes), km = m => (m / 1000).toFixed(1);
  const row = cells => `| ${cells.join(' | ')} |`, table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)];
  const kinds = [['City lines', true], ['Long lines', false]].flatMap(([name, city]) => ['osm', 'official'].map(source => [name, source, count(r => r.stats.city === city && r.source === source)]));
  return [
    '# Routes of the Japan map', '',
    `${routes.length} lines, ${km(total(r => r.stats.length))} km, ${total(r => r.pieces.length)} pieces, ${total(r => r.stats.points)} points, ${whole(total(r => r.pieces.reduce((n, p) => n + encode(p).length, 0)) / 1000)} kB when encoded.`,
    'The comparison shows where the two sources disagree. It cannot show which one is right.', '',
    '## Problems', '', ...(problems.length ? problems.map(p => `- ${p}`) : ['None.']), '',
    '## Sources', '', ...table(['Lines', 'Source', 'Number'], kinds), '',
    ...stationText(found), '',
    '## Lines', '',
    'Median and worst: distance in metres between the two sources, measured both ways; the median is of the longest piece. Over 30: the longest stretch over 30 m away.',
    'Official km and OSM km: the length by each source. Filled: metres that OpenStreetMap does not have, taken from the official track. Gaps: jumps in the mapped track. Parts: how many stretches do not meet.', '',
    ...table(['Line', 'Source', 'Median', 'Worst', 'Worst at', 'Over 30', 'Km', 'Official km', 'OSM km', 'Pieces', 'Parts', 'Filled', 'Gaps', 'Why'], routes.map(({ en, source, why, pieces, stats: s }) =>
      [en, source, s.median.toFixed(1), whole(s.worst), spot(s.worstAt), whole(s.over30), km(s.length), km(s.officialLength), km(s.mappedLength), pieces.length, s.parts, whole(s.missing), s.gaps.map(g => whole(g.metres)).join(', '), why])), '',
    '## Worst difference over 100 m', '', ...routes.filter(r => r.stats.worst > 100).sort((a, b) => b.stats.worst - a.stats.worst).map(r => `- ${r.en}: ${whole(r.stats.worst)} m at ${spot(r.stats.worstAt)}, ${r.source}: ${r.why}`), '',
    `## Track ends more than ${FAR_END} m from a station`, '', ...ends.map(e => `- ${e.line}: ${spot(e.at)}, ${whole(e.away)} m from ${e.station}. ${e.why ?? 'NOT LOOKED AT'}`), '',
    '## Corrections to the official track', '', ...breaks.map(b => `- ${b.line}, joined at ${spot(b.from)}: ${b.why}`), ...spurs.map(s => `- ${s.line}, left out from ${spot(s.at)}: ${s.why}`), '',
  ].join('\n');
}

function stationText({ places, stops }) {
  const all = Object.values(places), own = stops.flatMap((list, i) => list.filter(Array.isArray).map(() => i)), count = r => all.filter(p => p.rank === r).length;
  return ['## Stations', '', `${all.length} places: ${[0, 1, 2, 3].map(r => `${count(r)} of rank ${r}`).join(', ')}.`,
    `${stops.reduce((n, list) => n + list.length, 0)} stops, ${own.length} of them away from their place, on ${new Set(own).size} lines.`];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2] ?? fileURLToPath(new URL('../../downloads/japan', import.meta.url));
  const { lines: entries, problems } = assign(readOfficial(folder), lines, leftOut);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  const routes = routesFor(entries, graphOf(readWays(path.join(folder, 'tracks')))), traced = entries.map((e, i) => ({ ...e, pieces: routes[i].pieces }));
  const names = JSON.parse(fs.readFileSync(path.join(folder, 'station-names.json'), 'utf8')).elements, found = placesFor(traced, names);
  const wrong = [...problemsOf(entries, routes), ...placeProblems(traced, found), ...readingProblems(found.places, names)];
  fs.writeFileSync(path.join(folder, 'routes.json'), JSON.stringify(routes));
  fs.writeFileSync(path.join(folder, 'report.md'), reportText(entries, routes, wrong, found));
  console.log(`${routes.length} lines traced, see ${path.join(folder, 'report.md')}`);
  if (wrong.length) { console.error(wrong.join('\n')); process.exitCode = 1; }
}
