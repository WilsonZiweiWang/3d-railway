import { createReadStream } from 'node:fs';
import { readFile, writeFile, access, mkdir } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { readGtfs } from './services.mjs';

const feeds = [
  { id: 'nsw', archive: 'nsw.zip', url: 'https://www.data.nsw.gov.au/data/en/dataset/2-timetables-complete-gtfs' },
  { id: 'qld', archive: 'qld.zip', url: 'https://www.data.qld.gov.au/dataset/general-transit-feed-specification-gtfs-translink' },
  { id: 'sa', archive: 'sa.zip', url: 'https://www.adelaidemetro.com.au/developer-info' },
  ...[1, 2, 3, 10].map(branch => ({
    id: `vic-${branch}`, archive: `${branch}/google_transit.zip`,
    url: 'https://opendata.transport.vic.gov.au/dataset/gtfs-schedule',
    replacement: trip => /-R:/.test(trip.route_id),
    replacementStop: stop => /bus replacement|replacement bus|coach stop/i.test(stop.name)
  }))
];

const tables = ['agency', 'routes', 'trips', 'stops', 'stop_times', 'shapes'].map(table => table + '.txt');
const exists = async name => access(name).then(() => true, () => false);

async function* zipLines(archive, file) {
  const tar = spawn('tar', ['-xOf', archive, file], { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] });
  const closed = once(tar, 'close');
  yield* createInterface({ input: tar.stdout, crlfDelay: Infinity });
  const [code] = await closed;
  if (code !== 0) throw new Error(`Could not read ${file} in ${archive}`);
}

export async function readFeeds(folder) {
  for (const branch of [1, 2, 3, 10]) {
    const member = `${branch}/google_transit.zip`;
    if (!await exists(path.join(folder, member))) {
      await mkdir(path.join(folder, String(branch)), { recursive: true });
      execFileSync('tar', ['-xf', path.join(folder, 'vic.zip'), '-C', folder, member], { windowsHide: true });
    }
  }
  const services = [];
  for (const feed of feeds) {
    const archive = path.join(folder, feed.archive);
    const local = path.join(folder, feed.id);
    const unpacked = await exists(path.join(local, 'routes.txt'));
    const files = Object.fromEntries(tables.map(file => [file, () => unpacked
      ? createInterface({ input: createReadStream(path.join(local, file)), crlfDelay: Infinity })
      : zipLines(archive, file)]));
    const routes = await readGtfs(files, feed);
    console.log(`${feed.id}: ${routes.length} rail routes, ${routes.reduce((total, route) => total + route.trips.length, 0)} patterns`);
    services.push(...routes);
  }
  return services;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = path.resolve(process.argv[2] ?? 'downloads/australia');
  const services = await readFeeds(folder);
  await writeFile(path.join(folder, 'services.json'), JSON.stringify(services));
}
