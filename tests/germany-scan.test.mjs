import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { scan, scanNumbers } from '../tools/germany/scan.mjs';

async function table(t, text) {
  const dir = await mkdtemp(join(tmpdir(), 'germany-scan-'));
  t.after(() => rm(dir, { recursive: true }));
  await writeFile(join(dir, 'table.txt'), text);
  return join(dir, 'table.txt');
}

test('returns the wanted rows in file order whatever the number of parts', async t => {
  const lines = Array.from({ length: 500 }, (_, i) => `v${i},k${i % 7},ü${i}`);
  const file = await table(t, '\uFEFFvalue,key,name\r\n' + lines.join('\r\n'));
  const expected = lines.map(line => line.split(',')).filter(row => ['k2', 'k5'].includes(row[1]))
    .map(([value, key, name]) => [key, name, value]);
  for (const parts of [1, 3, 16]) {
    assert.deepEqual(await scan(file, 'key', new Set(['k2', 'k5']), ['name', 'value'], parts), expected);
  }
});

test('rejects quoted fields, short rows and missing columns instead of misreading them', async t => {
  const quoted = await table(t, 'key,value\na,"1,2"\n');
  await assert.rejects(scan(quoted, 'key', new Set(['a']), ['value']), /quoted/i);
  const short = await table(t, 'key,value\na\n');
  await assert.rejects(scan(short, 'key', new Set(['a']), ['value']), /field count/i);
  const missing = await table(t, 'key,value\na,1\n');
  await assert.rejects(scan(missing, 'key', new Set(['a']), ['other']), /column/i);
});

test('collects number columns by key, joining rows split between parts', async t => {
  const rows = Array.from({ length: 300 }, (_, i) => `s${Math.floor(i / 60)},${i / 8},${-i}`);
  const file = await table(t, 'id,lat,lon\n' + rows.join('\n') + '\n');
  for (const parts of [1, 7]) {
    const found = await scanNumbers(file, 'id', new Set(['s1', 's4']), ['lon', 'lat'], parts);
    assert.deepEqual([...found.keys()], ['s1', 's4']);
    assert.deepEqual([...found.get('s1')], Array.from({ length: 60 }, (_, i) => [-(60 + i), (60 + i) / 8]).flat());
  }
  const bad = await table(t, 'id,lat\ns1,\n');
  await assert.rejects(scanNumbers(bad, 'id', new Set(['s1']), ['lat']), /number/i);
});
