// Traces every line and says how well the two sources agree: `node tools/us/report.mjs [downloads folder]`. Writes report.md there.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lengthOf } from '../routes/geo.mjs';
import { readWays } from '../routes/overpass.mjs';
import { assign } from './assign.mjs';
import { DOWNLOADS } from './fetch.mjs';
import { FILES, readOfficial, readRelations } from './official.mjs';
import { entriesFor, relationsFor, routesFor } from './routes.mjs';
import * as known from './tables/known.mjs';
import { leftOut } from './tables/left-out.mjs';
import { lines } from './tables/lines.mjs';

const WORST = 100;                      // a difference this large has to be looked at
const spot = p => `${p[0].toFixed(5)}, ${p[1].toFixed(5)}`, whole = x => String(Math.round(x)), km = m => (m / 1000).toFixed(1);
const row = cells => `| ${cells.map(c => String(c).replaceAll('|', '\\|')).join(' | ')} |`, table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)];

// How much of a stretch comes from which source, if from both.
const parts = s => {
  const sum = new Map();
  for (const p of s.parts ?? []) sum.set(p.source, (sum.get(p.source) ?? 0) + p.metres);
  return sum.size > 1 ? [...sum].map(([source, m]) => `${source} ${km(m)} km`).join(', ') : '';
};

// entries and what routesFor gives for them; relations are only for the list of those that OpenStreetMap takes found.
export function reportText(entries, { stretches, pieces, gaps, dropped = new Map(), slips = new Map(), undrawn = new Map(), hairpins = [], problems }, relations = []) {
  const names = s => s.services.map(i => entries[i].en).join(', '), total = list => list.reduce((sum, s) => sum + lengthOf(s.points), 0);
  const of = i => pieces.get(i).flat().map(id => stretches[id]), far = stretches.filter(s => s.stats?.worst > WORST).sort((a, b) => b.stats.worst - a.stats.worst);
  const takes = entries.flatMap(e => (e.osm ?? []).map(take => `- ${e.en} (${e.type}): ${relationsFor(take, relations).map(r => `${r.id} ${r.name}`).join('; ') || 'NONE'}`));
  return [
    '# Routes of the US map', '',
    `${entries.length} lines on ${stretches.length} stretches, ${km(total(stretches))} km drawn, ${stretches.reduce((n, s) => n + s.points.length, 0)} points; ${stretches.filter(s => s.source === 'official').length} stretches from the official source.`,
    'The comparison shows where the two sources disagree. It cannot show which one is right.', '',
    '## Problems', '', ...(problems.length ? problems.map(p => `- ${p}`) : ['None.']), '',
    `## Worst difference over ${WORST} m`, '', ...far.map(s => `- ${s.id}, ${s.layer}, ${names(s)}: ${whole(s.stats.worst)} m from the ${s.stats.against} at ${spot(s.stats.worstAt)}, ${s.source}: ${s.why}`), '',
    '## To look at on the map', '', 'Places where a line doubles back a little, too short to be a problem.', '', ...hairpins.filter(h => !h.large).map(h => `- ${entries[h.line].en} (${entries[h.line].type}): ${whole(h.metres)} m at ${spot(h.at)}`), '',
    '## Relations of the lines from OpenStreetMap', '', ...takes, '',
    '## Lines', '', 'Filled: breaks in the mapped track and slips between loose ends of Amtrak\'s shape, in metres, where they start, and what fills them. Left out: track of the shape that is not drawn, and parts of the shape that the line is drawn away from.', '',
    ...table(['Line', 'Layer', 'Km', 'Pieces', 'Stretches', 'Filled', 'Left out'], entries.map((e, i) => [e.en, e.type, km(total(of(i))), pieces.get(i).length, of(i).length, [...gaps.get(i).map(g => `${whole(g.metres)} at ${spot(g.from)} by the ${g.filled}`), ...(slips.get(i) ?? []).map(g => `slip of the shape: ${whole(g.metres)} at ${spot(g.from)} by the ${g.filled}`)].join('; '),
      [...(dropped.get(i) ?? []).map(d => `${whole(d.metres)} m ${d.past ? 'past the last station' : 'dead end'} at ${spot(d.at)}`), ...(undrawn.get(i) ?? []).map(d => `${whole(d.metres)} m of the shape, up to ${whole(d.worst)} m away, at ${spot(d.at)}`)].join('; ')])), '',
    '## Stretches', '', 'Median and worst: distance in metres between the two sources, in the worst part. Parts: a long stretch chooses its source between stations.', '',
    ...table(['Stretch', 'Layer', 'Lines', 'Source', 'Median', 'Worst', 'Worst at', 'Against', 'Km', 'Why', 'Parts'], stretches.map(s =>
      [s.id, s.layer, names(s), s.source, ...(s.stats ? [s.stats.median.toFixed(1), whole(s.stats.worst), spot(s.stats.worstAt), s.stats.against] : ['', '', '', '']), km(lengthOf(s.points)), s.why, parts(s)])), '',
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2] ?? DOWNLOADS, official = { ...readOfficial(folder), relations: readRelations(path.join(folder, FILES.relations)) };
  const placed = assign(official, lines, leftOut);
  if (placed.problems.length) { console.error(placed.problems.join('\n')); process.exit(1); }
  const entries = entriesFor(lines, placed), result = routesFor(entries, official, readWays(path.join(folder, FILES.tracks)), known);
  fs.writeFileSync(path.join(folder, 'report.md'), reportText(entries, result, official.relations));
  console.log(`${entries.length} lines traced, see ${path.join(folder, 'report.md')}`);
  if (result.problems.length) { console.error(result.problems.join('\n')); process.exitCode = 1; }
}
