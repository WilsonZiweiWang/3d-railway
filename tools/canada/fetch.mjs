// Downloads everything the Canada build reads into downloads/canada. Run with: node tools/canada/fetch.mjs
// A file that is there already is kept; delete it to fetch it again. The Statistics Canada database is 444 MB.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { ask } from '../routes/overpass.mjs';
import { feeds } from './feeds.mjs';
import { queries } from './osm.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)), folder = path.join(root, 'downloads', 'canada');
const { files } = JSON.parse(fs.readFileSync(new URL('./sources.json', import.meta.url), 'utf8'));
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';

export async function sha256(file) {
  const hash = crypto.createHash('sha256');
  await pipeline(fs.createReadStream(file), hash);
  return hash.digest('hex');
}

async function download({ file, url, sha256: expected }) {
  const target = path.join(folder, file);
  if (!fs.existsSync(target)) {
    console.log('downloading', file);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: status ${response.status}`);
    await pipeline(response.body, fs.createWriteStream(target + '.part'));
    fs.renameSync(target + '.part', target);
  }
  const actual = await sha256(target);
  // Operators replace a feed under the same address, so another edition is only pointed out.
  if (actual !== expected) console.warn(`${file} differs from the edition in sources.json (${actual}); review the inventory before publishing`);
}

async function main() {
  fs.mkdirSync(path.join(folder, 'osm'), { recursive: true });
  await Promise.all(files.map(download));
  const missing = Object.values(feeds).filter(f => f.agency).map(f => `canadian_public_transit_network_database/gtfs/${f.agency}/gtfs.zip`).filter(f => !fs.existsSync(path.join(folder, f)));
  if (missing.length) {
    if (process.platform === 'linux') execFileSync('unzip', ['-oq', 'statcan.zip', ...missing], { cwd: folder });
    else execFileSync(tar, ['-xf', 'statcan.zip', ...missing], { cwd: folder });
  }
  for (const [name, query] of Object.entries(queries)) {
    const file = path.join(folder, 'osm', name);
    if (!fs.existsSync(file)) { console.log('asking OpenStreetMap for', name); fs.writeFileSync(file, await ask(query)); }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
