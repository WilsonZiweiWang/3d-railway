// Downloads the reviewed relations and the basemap. Usage: node tools/india/fetch.mjs [--record]
// --record stores the checksum of a new selection in sources.json. Without it, a changed answer fails.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ask, saveAtomic } from '../routes/overpass.mjs';
import { fetchDownload } from '../russia/fetch.mjs';

const downloads = fileURLToPath(new URL('../../downloads', import.meta.url));
const manifest = new URL('./sources.json', import.meta.url);
const BATCH = 50;

export const checksum = data => createHash('sha256').update(JSON.stringify(data)).digest('hex').toUpperCase();
const order = elements => elements.toSorted((a, b) => a.type.localeCompare(b.type) || a.id - b.id);

export function routeQuery(ids, date) {
  return `[out:json][timeout:600][date:"${date}"];rel(id:${ids.join(',')})->.r;.r out body;`
    + 'node(r.r);out body;way(r.r)[railway];out body geom;';
}
export function gapQuery(boxes, date) {
  const parts = boxes.map(([w, s, e, n]) => `way(${s},${w},${n},${e})[railway=rail];`).join('');
  return `[out:json][timeout:600][date:"${date}"];(${parts});out body geom;`;
}

async function main(record) {
  const sources = JSON.parse(readFileSync(manifest));
  const folder = join(downloads, 'india');
  mkdirSync(folder, { recursive: true });
  await Promise.all(sources.downloads.map(download => fetchDownload(downloads, download)));
  const { date } = sources.osm, found = new Map();
  const ids = sources.services.map(s => s.relation).sort((a, b) => a - b);
  for (let i = 0; i < ids.length; i += BATCH) {
    const answer = JSON.parse(await ask(routeQuery(ids.slice(i, i + BATCH), date)));
    for (const element of answer.elements) found.set(element.type + element.id, element);
  }
  const boxes = sources.services.flatMap(s => s.connect ?? []);
  const connectors = boxes.length ? JSON.parse(await ask(gapQuery(boxes, date))).elements : [];
  const data = { date, elements: order([...found.values()]), connectors: order(connectors) };
  const sha256 = checksum(data);
  if (record) {
    sources.osm.sha256 = sha256;
    writeFileSync(manifest, JSON.stringify(sources, null, 2) + '\n');
  } else if (sha256 !== sources.osm.sha256) throw new Error('OpenStreetMap answer differs from the reviewed checksum: ' + sha256);
  saveAtomic(join(folder, 'osm.json'), JSON.stringify(data));
  console.log('Saved', data.elements.length, 'elements', sha256);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.includes('--record'));
