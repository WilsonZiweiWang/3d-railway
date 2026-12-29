// Writes coverage.md from the inventory, the sources and the last build report.
// Usage: node tools/india/coverage.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { readInventory, readSources } from './adapter.mjs';
import { regions } from './presentation.mjs';

const [sources, inventory] = await Promise.all([readSources(), readInventory()]);
const report = JSON.parse(readFileSync(new URL('../../downloads/india/report.json', import.meta.url)));
if (report.validation.length || report.matches.length !== sources.services.length) throw new Error('Build India first');
const { figures } = report;
const cell = value => String(value).replaceAll('|', '\\|');
const link = url => `[source](${url.replaceAll('(', '%28').replaceAll(')', '%29')})`;
const rows = status => inventory.entries.filter(entry => entry.status === status);
const linesOf = id => new Set(sources.services.filter(s => s.inventory === id).map(s => s.line)).size;
const trains = sources.services.filter(s => s.train);
const note = entry => entry.note ? ' ' + entry.note : '';

const text = `# India coverage on ${sources.asOf.label}

This preview maps **${figures.operatingKm} km** of track used by operating passenger services and **${figures.stations} stations**
on ${new Set(sources.services.map(s => s.line)).size} lines. It covers selected services, not the whole network. The country ranking
that led to this map used total railway length and included freight. This map shows passenger
services, including the track they share with freight.

| Status | Entries |
| --- | ---: |
| Mapped | ${rows('mapped').length} |
| Partial | ${rows('partial').length} |
| Omitted | ${rows('omitted').length} |

## Mapped

| System or corridor | Lines | Evidence |
| --- | ---: | --- |
${rows('mapped').map(e => `| ${cell(e.name)}${cell(note(e))} | ${linesOf(e.id)} | ${link(e.source)} |`).join('\n')}

## Partial

| System or corridor | Lines | What is missing | Evidence |
| --- | ---: | --- | --- |
${rows('partial').map(e => `| ${cell(e.name)} | ${linesOf(e.id)} | ${cell(e.reason)} | ${link(e.source)} |`).join('\n')}

## Omitted

| System or corridor | Reason | Reference |
| --- | --- | --- |
${rows('omitted').map(e => `| ${cell(e.name)} | ${cell(e.reason)} | ${link(e.source)} |`).join('\n')}

## Train services

${inventory.timetableLimit}

| Train | Service | Mapped stops |
| --- | --- | ---: |
${trains.map(s => `| [${s.train}](${sources.evidence[s.evidence].url}) | ${cell(s.name.replace(s.train + ' ', ''))} | ${s.stops.length} |`).join('\n')}

Each suburban or regional line shows the stops of the one train listed. Other trains on the line may stop elsewhere.

## By region

| Region | Mapped km | Stations |
| --- | ---: | ---: |
${regions.map(r => `| ${r.name} | ${figures.regions[r.id].operatingKm} | ${figures.regions[r.id].stations} |`).join('\n')}

Regional lengths can add up to less than the total where a track crosses water or a generalized boundary.

## How the figures are counted

- Each line is drawn from one OpenStreetMap route relation in one direction.
- Track that several lines share is counted once.
- Stops with the same name within 500 m count as one station, or within 1 km at ${sources.largeStations.map(s => s.name).join(' and ')}. Metro systems and main-line railways are counted
  separately, and interchanges between stations with different names count as two.
- Lengths run between the first and last station, so they are slightly shorter than official metro lengths.

${readFileSync(new URL('./limits.md', import.meta.url), 'utf8').trim()}

## Attribution

The derived India map database is available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), separate from the software license.
Credit [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) boundaries are public domain.
`;
writeFileSync(new URL('./coverage.md', import.meta.url), text);
console.log('Wrote coverage.md');
