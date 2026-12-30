import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { checkMap } from './check-data.mjs';
import { buildAustralia } from '../tools/australia/build.mjs';

const coordinates = [[151, -33], [151.01, -33], [151.02, -33], [151.01, -33.01]];
const stops = coordinates.map((point, index) => ({ id: String(index), name: `Stop ${index}`, point }));
const trip = (...indices) => ({ stops: indices.map(index => stops[index]), shape: indices.map(index => coordinates[index]) });
const route = { source: 'fixture', id: 'branch', name: 'Branch', operator: 'Rail', type: 2 };

test('resolves Australia through the normal map link', () => {
  const source = readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8');
  const chosen = vm.runInNewContext(`${source}\nRailMaps.choose('?map=australia')`, { URLSearchParams });
  assert.equal(chosen.id, 'australia');
  assert.equal(chosen.folder, 'data/australia');
});

test('maps a branch and retains its stops at the verified coordinates', () => {
  const { map, issues } = buildAustralia({ services: [{ ...route, trips: [trip(0, 1, 2), trip(0, 1, 3)] }] });
  assert.deepEqual(issues, []);
  assert.equal(map.lines.length, 1);
  assert.equal(map.lines[0].path.length, 2);
  assert.equal(map.lines[0].stops.length, 4);
  assert.deepEqual(checkMap(map, 'australia', {}).errors, []);
});

test('records an unresolved alignment without drawing a direct link', () => {
  const { map, issues } = buildAustralia({ services: [{ ...route, trips: [{ stops: [stops[0], stops[2]] }] }] });
  assert.equal(map.lines.length, 0);
  assert.match(issues[0], /Branch.*no verified path/);
});

test('reconciles a short working with an already mapped path when its own shape is truncated', () => {
  const incomplete = { stops: [stops[0], stops[1]], shape: [coordinates[0], [151.001, -33]] };
  const { map, issues } = buildAustralia({ services: [{ ...route, trips: [trip(0, 1, 2), incomplete] }] });
  assert.equal(map.lines.length, 1);
  assert.equal(typeof map.lines[0].path, 'string');
  assert.deepEqual(issues, []);
});

test('the Australian release reconciles to its passenger inventory', () => {
  const scripts = ['../js/maps.js', '../data/australia/map.js'].map(file => readFileSync(new URL(file, import.meta.url), 'utf8'));
  const map = vm.runInNewContext(`${scripts.join('\n')}\nRailMaps.get('australia')`, { URLSearchParams });
  assert.equal(map.lines.length, 168);
  const keys = new Set(map.lines.flatMap(line => line.stops.map(([key]) => key)));
  assert.equal(keys.size, 2728);
  for (const [name, stops] of [
    ['Indian Pacific', ['East Perth', 'Kalgoorlie', 'Adelaide Parklands Terminal', 'Sydney Central']],
    ['The Ghan', ['Adelaide Parklands Terminal', 'Alice Springs', 'Katherine', 'Darwin']],
    ['Spirit of Queensland', ['Roma Street', 'Rockhampton', 'Townsville', 'Cairns']],
    ['Australind', ['Perth', 'Pinjarra', 'Bunbury Terminal']]
  ]) {
    const line = map.lines.find(line => line.name === name);
    assert.ok(line, name);
    const names = new Set(line.stops.map(([key]) => map.places[key][2]));
    for (const stop of stops) assert.ok(names.has(stop), `${name}: ${stop}`);
  }
  for (const name of ['Melbourne XPT', 'M1 Metro North West and Bankstown Line', '1 East Coburg - South Melbourne Beach']) {
    assert.ok(map.lines.some(line => line.name === name), name);
  }
  assert.ok(map.lines.every(line => !/replacement|coach|tourist tram|freight/i.test(line.name)));
  assert.deepEqual(checkMap(map, 'australia', {}).errors, []);
});
