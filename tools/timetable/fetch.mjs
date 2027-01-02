// Downloads and checks the pinned sources of a country, listed in tools/<country>/sources.json, into downloads/<country>.
// Files that are already there are only checked. Run with: node tools/timetable/fetch.mjs <country>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashOf } from '../france/fetch.mjs';

const TABLES = ['agency', 'routes', 'trips', 'stops', 'stop_times', 'calendar', 'calendar_dates'];

export function sourcesOf(country) {
  const folder = fileURLToPath(new URL(`../../downloads/${country}/`, import.meta.url));
  const sources = JSON.parse(fs.readFileSync(new URL(`../${country}/sources.json`, import.meta.url), 'utf8'));
  // Throws unless every file with one of these uses is the one the manifest names.
  const verify = uses => Promise.all(sources.downloads.filter(({ use }) => uses.includes(use)).map(async ({ file, sha256 }) => {
    const found = await hashOf(path.join(folder, file));
    if (found !== sha256) throw new Error(`${file} is not the pinned snapshot: its SHA-256 is ${found}`);
  }));
  return { folder, sources, verify };
}

function unpack(folder, { id, file, sha256, shapes }) {
  const target = path.join(folder, 'gtfs', id), mark = path.join(target, 'from.sha256'), tables = shapes ? [...TABLES, 'shapes'] : TABLES, state = sha256 + ' ' + tables;
  if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === state) return;
  fs.mkdirSync(target, { recursive: true });
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar', zip = path.join(folder, file);
  const names = execFileSync(tar, ['-tf', zip], { encoding: 'utf8' }).split(/\r?\n/);
  const wanted = names.filter(name => tables.includes(path.posix.basename(name, '.txt')) && !name.includes('/'));
  execFileSync(tar, ['-xf', zip, '-C', target, ...wanted]);
  fs.writeFileSync(mark, state);
}

async function main(country) {
  const { folder, sources, verify } = sourcesOf(country);
  for (const { file, url } of sources.downloads) {
    const target = path.join(folder, file);
    if (fs.existsSync(target)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    console.log('Fetching ' + file);
    execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', '--continue-at', '-', '--output', target + '.part', url], { stdio: 'inherit' });
    fs.renameSync(target + '.part', target);
  }
  await verify(['track', 'outline', 'timetable']);
  // A country's own script unpacks those marked as prepared.
  for (const source of sources.downloads.filter(({ use, prepared }) => use === 'timetable' && !prepared)) unpack(folder, source);
  console.log('All sources match the pinned snapshot');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv[2]);
