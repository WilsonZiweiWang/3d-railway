import { createReadStream, existsSync, mkdirSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifest, selection } from './tables.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const base = join(dir, '../../downloads');
for (const { path, url, sha256 } of manifest.downloads) {
  const target = join(base, path);
  mkdirSync(dirname(target), { recursive: true });
  const file = existsSync(target) ? target : target + '.part';
  if (file !== target) execFileSync('curl', ['-fL', '--retry', '3', '-C', '-', '-o', file, url], { stdio: 'inherit' });
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  if (hash.digest('hex').toUpperCase() !== sha256) throw Error('Checksum mismatch ' + file);
  if (file !== target) renameSync(file, target);
  console.log('Verified', path);
}
execFileSync('python', [join(dir,'extract.py'), join(base,'russia'), JSON.stringify(selection.map(s => +s.id)),
  JSON.stringify(manifest.platformStops ?? [])],
  { stdio: 'inherit' });
