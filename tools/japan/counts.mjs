// The number of stations on each line of the map, kept in line-stations.tsv. official.tsv doesn't show which part of a split line has a station,
// so this list lets the tests notice a line that was dropped or shortened when the downloads are not there.
// After a change to tables/lines.mjs or tables/left-out.mjs, run `node tools/japan/counts.mjs [downloads folder]` to write it again.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assign } from './assign.mjs';
import { readOfficial } from './official.mjs';
import { leftOut } from './tables/left-out.mjs';
import { lines } from './tables/lines.mjs';

export const COUNTS = new URL('./line-stations.tsv', import.meta.url);

const part = ({ from, to, via }) => from ? [from, ...(via ?? []), to].join(' > ') : 'all';
// One row for each official line that a line of the map takes from: name, operator, official line, the parts taken, and the stations passed.
export function takeRows(entry) {
  const takes = new Map();
  for (const t of entry.take) if (!t.trackOnly) { const key = t.operator + '\t' + t.line; takes.set(key, [...(takes.get(key) ?? []), part(t)]); }
  const passed = entry.passes ? ', not ' + entry.passes.join(', ') : '';
  return [...takes].map(([key, parts]) => [entry.en, key, parts.join(', ') + passed].join('\t'));
}

// The same rows with the number of stations (official groups) at the end. `assigned` is the result of assign with sections.
export function countRows(assigned) {
  return assigned.flatMap(entry => takeRows(entry).map(row => {
    const [, operator, line] = row.split('\t');
    return row + '\t' + new Set(entry.stations.filter(s => s.operator === operator && s.line === line).map(s => s.group)).size;
  }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2] ?? fileURLToPath(new URL('../../downloads/japan', import.meta.url));
  const { lines: assigned, problems } = assign(readOfficial(folder), lines, leftOut);
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
  else fs.writeFileSync(COUNTS, countRows(assigned).map(r => r + '\n').join(''));
}
