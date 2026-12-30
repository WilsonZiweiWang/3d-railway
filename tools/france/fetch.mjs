// Downloads the sources listed in sources.json to downloads/france, checks them and unpacks the timetables.
// Files that are already there are only checked. Run with: node tools/france/fetch.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const folder = fileURLToPath(new URL('../../downloads/france/', import.meta.url));
export const sources = JSON.parse(fs.readFileSync(new URL('./sources.json', import.meta.url), 'utf8'));
const TABLES = ['agency', 'routes', 'trips', 'stops', 'stop_times', 'calendar', 'calendar_dates'];

export async function hashOf(file) {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file, { highWaterMark: 1 << 22 })) hash.update(chunk);
  return hash.digest('hex');
}

// Throws unless every file with one of these uses is the one the manifest names.
export const verify = uses => Promise.all(sources.downloads.filter(({ use }) => uses.includes(use)).map(async ({ file, sha256 }) => {
  const found = await hashOf(path.join(folder, file));
  if (found !== sha256) throw new Error(`${file} is not the pinned snapshot: its SHA-256 is ${found}`);
}));

function unpack({ id, file }) {
  const target = path.join(folder, 'gtfs', id);
  if (fs.existsSync(path.join(target, 'stop_times.txt'))) return;
  fs.mkdirSync(target, { recursive: true });
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  const names = execFileSync(tar, ['-tf', path.join(folder, file)], { encoding: 'utf8' }).split(/\r?\n/);
  const wanted = names.filter(name => TABLES.includes(path.posix.basename(name, '.txt')) && !path.posix.dirname(name).includes('..'));
  execFileSync(tar, ['-xf', path.join(folder, file), '-C', target, ...wanted]);
  for (const name of wanted) if (name.includes('/')) fs.renameSync(path.join(target, name), path.join(target, path.posix.basename(name)));
}

async function main() {
  for (const { file, url } of sources.downloads) {
    const target = path.join(folder, file);
    if (fs.existsSync(target)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    console.log('Fetching ' + file);
    execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', '--continue-at', '-', '--output', target + '.part', url], { stdio: 'inherit' });
    fs.renameSync(target + '.part', target);
  }
  await verify(['track', 'outline', 'timetable', 'evidence']);
  sources.downloads.filter(({ use }) => ['timetable', 'evidence'].includes(use)).forEach(unpack);
  console.log('All sources match the pinned snapshot');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
