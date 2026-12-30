// Downloads the sources listed in sources.json to downloads/germany, checks them and unpacks the timetable.
// Files that are already there are only checked. Run with: node tools/germany/fetch.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ask, saveAtomic } from '../routes/overpass.mjs';

export const folder = fileURLToPath(new URL('../../downloads/germany/', import.meta.url));
export const sources = JSON.parse(fs.readFileSync(new URL('./sources.json', import.meta.url), 'utf8'));

export async function hashOf(file) {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file, { highWaterMark: 1 << 22 })) hash.update(chunk);
  return hash.digest('hex');
}

// Throws unless every file is the one the manifest names.
export const verify = () => Promise.all(sources.downloads.map(async ({ file, sha256 }) => {
  const found = await hashOf(path.join(folder, file));
  if (found !== sha256) throw new Error(`${file} is not the pinned snapshot: its SHA-256 is ${found}`);
}));

async function main() {
  fs.mkdirSync(folder, { recursive: true });
  for (const { file, url, query } of sources.downloads) {
    const target = path.join(folder, file);
    if (fs.existsSync(target)) continue;
    console.log('Fetching ' + file);
    if (query) saveAtomic(target, JSON.stringify(JSON.parse(await ask(query)).elements));
    else {
      execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', '--continue-at', '-', '--output', target + '.part', url], { stdio: 'inherit' });
      fs.renameSync(target + '.part', target);
    }
  }
  await verify();
  const feed = path.join(folder, 'feed');
  if (!fs.existsSync(path.join(feed, 'stop_times.txt'))) {
    fs.mkdirSync(feed, { recursive: true });
    const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
    execFileSync(tar, ['-xf', path.join(folder, 'timetable.zip'), '-C', feed], { stdio: 'inherit' });
  }
  console.log('All sources match the pinned snapshot');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
