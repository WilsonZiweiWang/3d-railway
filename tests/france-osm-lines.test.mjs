import assert from 'node:assert/strict';
import test from 'node:test';
import { corsicaPatterns, services } from '../tools/france/corsica.mjs';
import { differences } from '../tools/france/evidence.mjs';
import { osmLines, osmPatterns } from '../tools/france/osm-lines.mjs';

const stops = Object.fromEntries(['A', 'B', 'C', 'D'].map((name, i) => [i + 1, { point: [2 + i / 100, 48], tags: { name } }]));
const route = (id, nodes, tags = {}) => ({ id, tags, members: nodes.map(node => ['n', node, 'stop']) });
const line = (relations, more = {}) => ({ category: 'metro', system: 'paris', label: 'M0', relations, operator: 'RATP', page: 'https://example.org/', ...more });

test('names every Paris and Lyon line without an open timetable once, with an operator page', () => {
  const labels = system => osmLines.filter(row => row.system === system).map(({ category, label }) => category + ' ' + label);
  assert.equal(labels('paris').filter(label => label.startsWith('metro')).length, 18);
  assert.equal(labels('paris').filter(label => label.startsWith('tram')).length, 15);
  assert.deepEqual(labels('lyon'), [...'ABCD'].map(x => 'metro ' + x).concat(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'Rhônexpress'].map(x => 'tram ' + x)));
  assert.equal(new Set(osmLines.flatMap(({ relations }) => relations)).size, osmLines.flatMap(({ relations }) => relations).length);
  for (const { page } of osmLines) assert.match(page, /^https:\/\//);
});

test('both directions are one pattern, and a branch is another', () => {
  const found = osmPatterns([route(1, [1, 2, 3]), route(2, [3, 2, 1]), route(3, [1, 2, 4])], stops, [line([1, 2, 3])]);
  assert.deepEqual(found.map(pattern => pattern.stops.map(({ name }) => name).join('')).sort(), ['ABC', 'ABD']);
});

test('stops outside the extract become one mark abroad, and a line can end where trains do', () => {
  const [tram] = osmPatterns([route(1, [90, 91, 1, 2])], stops, [line([1])]);
  assert.deepEqual(tram.stops.map(({ name, abroad }) => [name, Boolean(abroad)]), [['abroad', true], ['A', false], ['B', false]]);
  const [cut] = osmPatterns([route(1, [1, 2, 3, 4])], stops, [line([1], { until: 'C', drop: ['D'] })]);
  assert.equal(cut.stops.at(-1).name, 'C');
  const [back] = osmPatterns([route(1, [4, 3, 2, 1])], stops, [line([1], { until: 'C', drop: ['D'] })]);
  assert.deepEqual(back.stops.map(({ name }) => name), ['C', 'B', 'A']);
});

test('adds a stop left out of a relation only between the neighbours that were checked', () => {
  const insert = [['A', 'C', '2']];
  assert.deepEqual(osmPatterns([route(1, [3, 1])], stops, [line([1], { insert })])[0].stops.map(({ name }) => name), ['C', 'B', 'A']);
  assert.throws(() => osmPatterns([route(1, [1, 4, 3])], stops, [line([1], { insert })]), /no longer neighbours/);
  // A run that ends at one of the two is left as it is, but some run must have both.
  const both = osmPatterns([route(1, [4, 1, 3]), route(2, [4, 1])], stops, [line([1, 2], { insert })]);
  assert.deepEqual(both.map(pattern => pattern.stops.map(({ name }) => name).join('')).sort(), ['DA', 'DABC']);
  assert.throws(() => osmPatterns([route(2, [4, 1])], stops, [line([2], { insert })]), /no run has both/);
  assert.throws(() => osmPatterns([], stops, [line([5])]), /not in the extract/);
});

test('the comparison with an operator finds a missing stop, an extra one and a wrong order', () => {
  const list = (...names) => [{ stops: names }];
  assert.deepEqual(differences(list('Gare', 'Église Saint-Paul', 'Port'), list('Gare', 'Eglise St-Paul', 'Port')), { missing: [], extra: [], order: [] });
  assert.deepEqual(differences(list('A1', 'B1'), list('A1', 'C1')), { missing: ['C1'], extra: ['B1'], order: [] });
  assert.equal(differences(list('A1', 'C1', 'B1'), list('A1', 'B1', 'C1')).order.length, 1);
});

test('Corsica takes its services from the winter timetable and its positions from the open one', () => {
  const names = [...new Set(services.flatMap(service => service.stops))];
  const found = corsicaPatterns([{ stops: names.map((name, i) => ({ id: 'c' + i, name, point: [9, 42 + i / 100] })) }]);
  assert.equal(found.length, services.length);
  assert.deepEqual([found[0].stops[0].name, found[0].stops.at(-1).name], ['Bastia', 'Ajaccio']);
  assert.throws(() => corsicaPatterns([{ stops: [] }]), /No position for/);
});
