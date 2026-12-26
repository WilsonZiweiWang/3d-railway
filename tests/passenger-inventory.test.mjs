import assert from 'node:assert/strict';
import test from 'node:test';
import { audit } from '../tools/passenger/inventory.mjs';

const corridor = { id: 'c', kind: 'corridor' };
const system = { id: 'metro', kind: 'system' };
const stop = { id: 'stop', kind: 'stop' };
const construction = { id: 'extension', kind: 'construction' };
const service = (inventoryIds, changes) => ({
  inventoryIds, status: 'open', publicYearRound: true, mode: 'rail',
  officialRef: 'Operator timetable', ...changes
});

test('an empty import leaves the expected corridor missing even with an omission', function emptyImport() {
  const result = audit([corridor], [], { c: 'No track match' });
  assert.deepEqual(result.missing, ['c']);
  assert.equal(result.eligible, false);
});

test('a documented missing stop is allowed alongside a represented system', function minorGap() {
  const result = audit([system, stop], [service(['metro'], { mode: 'subway' })], { stop: 'Platform unmatched' });
  assert.deepEqual(result, { eligible: true, missing: ['stop'], errors: [] });
});

test('a documented missing system blocks publication', () => {
  const result = audit([system], [], { metro: 'No track match' });
  assert.deepEqual(result.missing, ['metro']);
  assert.equal(result.eligible, false);
});

test('an undocumented gap blocks publication', () => {
  const result = audit([system, stop], [service(['metro'])], { stop: ' ' });
  assert.deepEqual(result.missing, ['stop']);
  assert.equal(result.eligible, false);
  assert.match(result.errors.join('\n'), /omission.*stop/i);
});

test('duplicate expected inventory IDs block publication', () => {
  const result = audit([corridor, corridor], [service(['c'])], {});
  assert.equal(result.eligible, false);
  assert.match(result.errors.join('\n'), /duplicate.*c/i);
});

test('mapped services need official evidence', () => {
  const result = audit([corridor], [service(['c'], { officialRef: ' ' })], {});
  assert.deepEqual(result.missing, ['c']);
  assert.equal(result.eligible, false);
  assert.match(result.errors.join('\n'), /official.*evidence/i);
});

test('coverage is the union of IDs across services and stopping patterns', () => {
  const result = audit([system, stop], [service(['metro']), service(['metro', 'stop'])], {});
  assert.deepEqual(result, { eligible: true, missing: [], errors: [] });
});

test('seasonal, freight and abandoned records do not earn coverage', () => {
  const result = audit([corridor], [
    service(['c'], { publicYearRound: false }),
    service(['c'], { mode: 'freight' }),
    service(['c'], { status: 'abandoned' })
  ], { c: 'No eligible service' });
  assert.deepEqual(result.missing, ['c']);
  assert.equal(result.eligible, false);
});

test('suspensions and construction require year-round passenger intent', () => {
  const expected = [corridor, construction];
  const rows = [
    service(['c'], { status: 'suspended', officialRef: 'Operator suspension notice' }),
    service(['extension'], { status: 'construction', officialRef: 'Operator construction notice' })
  ];
  assert.deepEqual(audit(expected, rows, {}), { eligible: true, missing: [], errors: [] });
  const result = audit(expected, rows.map(row => ({ ...row, publicYearRound: false })), {});
  assert.deepEqual(result.missing, ['c', 'extension']);
});

test('only construction records cover construction inventory and vice versa', () => {
  const result = audit([corridor, construction], [
    service(['extension']),
    service(['c'], { status: 'construction' })
  ], {});
  assert.deepEqual(result.missing, ['c', 'extension']);
  assert.equal(result.eligible, false);
});

test('unknown inventory references block publication', () => {
  const result = audit([corridor], [service(['c', 'unknown'])], {});
  assert.equal(result.eligible, false);
  assert.match(result.errors.join('\n'), /unknown.*inventory/i);
});
