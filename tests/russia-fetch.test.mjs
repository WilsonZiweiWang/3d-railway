import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractArguments, fetchDownload } from '../tools/russia/fetch.mjs';

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'russia-fetch-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const download = {
    path: 'sample.pbf', url: 'https://example.invalid/sample.pbf',
    sha256: createHash('sha256').update('good').digest('hex').toUpperCase(),
  };
  const target = join(base, download.path);
  const part = target + '.part';
  const fetch = expectedPrefix => fetchDownload(base, download, (command, args) => {
    assert.equal(command, 'curl');
    assert.equal(args[args.indexOf('-o') + 1], part);
    assert.equal(args[args.indexOf('-C') + 1], '-');
    const prefix = existsSync(part) ? readFileSync(part, 'utf8') : '';
    assert.equal(prefix, expectedPrefix);
    appendFileSync(part, 'good'.slice(prefix.length));
  });
  return { target, part, fetch };
}

test('Russia download discards a bad partial before retrying from scratch', async t => {
  const { target, part, fetch } = fixture(t);
  writeFileSync(part, 'xx');
  await assert.rejects(fetch('xx'), /Checksum mismatch/);
  assert.equal(existsSync(part), false);
  assert.equal(existsSync(target), false);
  await fetch('');
  assert.equal(readFileSync(target, 'utf8'), 'good');
});

test('Russia download resumes a valid partial and publishes the verified file', async t => {
  const { target, part, fetch } = fixture(t);
  writeFileSync(part, 'go');
  await fetch('go');
  assert.equal(existsSync(part), false);
  assert.equal(readFileSync(target, 'utf8'), 'good');
});

test('Russia extraction asks OpenStreetMap only for real relations', () => {
  assert.deepEqual(extractArguments([{ id: '12' }, { id: 'composed-x' }, { id: '7' }]), [12, 7]);
});
