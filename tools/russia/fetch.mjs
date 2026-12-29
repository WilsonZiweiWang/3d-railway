import { createReadStream, existsSync, mkdirSync, renameSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifest, selection } from './tables.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));

// Composed services have no relation of their own. extract.py reads them from routes.json.
export const extractArguments = rows => rows.map(row => +row.id).filter(Number.isSafeInteger);

export async function fetchDownload(base, { path, url, sha256 }, run = execFileSync) {
  const target = join(base, path);
  mkdirSync(dirname(target), { recursive: true });
  const file = existsSync(target) ? target : target + '.part';
  if (file !== target) run('curl', ['-fL', '--retry', '3', '-C', '-', '-o', file, url], { stdio: 'inherit' });
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  if (hash.digest('hex').toUpperCase() !== sha256) {
    if (file !== target) unlinkSync(file);
    throw Error('Checksum mismatch ' + file);
  }
  if (file !== target) renameSync(file, target);
  console.log('Verified', path);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = join(dir, '../../downloads');
  // --extract reuses inputs that an earlier full run has verified.
  if (!process.argv.includes('--extract')) for (const download of manifest.downloads) await fetchDownload(base, download);
  execFileSync('python', [join(dir,'extract.py'), join(base,'russia'), JSON.stringify(extractArguments(selection)),
    JSON.stringify(manifest.platformStops ?? [])],
    { stdio: 'inherit' });
}
