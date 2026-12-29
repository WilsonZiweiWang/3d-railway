import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory, patterns } from '../tools/south-africa/services.mjs';
import sources from '../tools/south-africa/sources.json' with { type: 'json' };

test('each target region and intercity has a recorded disposition', () => {
  for (const id of ['gautrain', 'gauteng', 'western-cape', 'kwazulu-natal', 'eastern-cape', 'intercity']) {
    assert.ok(inventory.some(row => row.id === id), 'Missing coverage review for ' + id);
  }
  for (const row of inventory) {
    assert.ok(sources.evidence[row.evidenceId], 'Unknown source on ' + row.id);
    if (row.status !== 'open') assert.ok(row.reason, 'Missing reason on ' + row.id);
  }
});

test('every selected pattern uses active dated evidence', () => {
  assert.ok(patterns.length > 0);
  const byId = new Map(inventory.map(row => [row.id, row]));
  for (const pattern of patterns) {
    const source = sources.evidence[pattern.evidenceId];
    assert.ok(source?.operating && source.date && source.url, 'Missing operating evidence on ' + pattern.id);
    assert.ok(pattern.inventoryIds.length > 0);
    for (const id of pattern.inventoryIds) assert.equal(byId.get(id)?.status, 'open', id);
    assert.ok(!pattern.inventoryIds.includes('shosholoza-meyl'));
  }
});

test('current notices keep closed and unconfirmed sections out of the patterns', () => {
  const byId = new Map(inventory.map(row => [row.id, row]));
  const used = new Set(patterns.flatMap(p => p.inventoryIds));
  const closed = ['reunion-umlazi', 'koedoespoort-pienaarspoort', 'umgeni-effingham-duffs-road', 'north-coast',
    'winklespruit-kelso', 'bluff', 'springs', 'daveyton', 'lawley-vereeniging', 'kliprivier-vereeniging',
    'malmesbury', 'worcester', 'shosholoza-meyl', 'intercity'];
  for (const id of closed) assert.equal(byId.get(id)?.status, 'excluded', id);
  for (const id of ['kariega', 'crossmoor', 'lenasia']) assert.equal(byId.get(id)?.status, 'unresolved', id);
  for (const row of inventory) if (row.status !== 'open') assert.ok(!used.has(row.id), row.id + ' is drawn');
  for (const row of inventory) if (row.status === 'open' && row.kind !== 'stop') assert.ok(used.has(row.id), row.id + ' is not drawn');
});

test('every pattern lists its stops and one source of reviewed track', () => {
  for (const { id, stops, relationId, wayIds } of patterns) {
    assert.ok(stops.length >= 2 && stops.every(Number.isSafeInteger), 'Missing ordered stop IDs on ' + id);
    assert.equal(new Set(stops).size, stops.length, 'Repeated stop on ' + id);
    assert.ok(Number.isSafeInteger(relationId) !== (wayIds?.length > 0), 'Expected a relation or way list on ' + id);
  }
});
