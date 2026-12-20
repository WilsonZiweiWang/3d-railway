import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lengthOf } from '../tools/routes/geo.mjs';
import { readWays } from '../tools/routes/overpass.mjs';
import { buildings } from '../tools/japan/tables/building.mjs';
import { buildingRoutes, gapProblems, waysForBuilding } from '../tools/japan/building.mjs';

const way = (id, name, points, tags = {}) => ({ id, tags: { name, ...tags }, points });

test('construction routes select named construction ways and explicit existing track only', () => {
  const ways = [
    way(1, 'North Line', [[0, 0], [1, 0]], { railway: 'construction' }),
    way(2, 'North Line service', [[2, 0], [3, 0]], { railway: 'construction' }),
    way(3, 'North Line', [[4, 0], [5, 0]], { railway: 'rail' }),
    way(4, 'Test track', [[6, 0], [7, 0]], { railway: 'rail' })
  ];
  const selected = waysForBuilding({ ways: [{ name: 'North Line', except: ['service'] }, { ids: [4] }] }, ways);
  assert.deepEqual(selected.map(w => w.id), [1, 4]);
});

test('route pieces join shuffled, reversed sections and simplify to encoded paths', () => {
  const entry = { en: 'Test Line', ways: [{ name: 'Test Line' }] };
  const ways = [
    way(1, 'Test Line', [[0.02, 0], [0.01, 0]], { railway: 'construction' }),
    way(2, 'Test Line', [[0, 0], [0.01, 0]], { railway: 'construction' })
  ];
  const [route] = buildingRoutes([entry], ways);
  assert.equal(route.pieces.length, 1);
  assert.equal(route.path.length, 1);
  assert.ok(lengthOf(route.pieces[0]) > 2000);
  assert.equal(route.path[0].split(',').length % 2, 0);
});

test('gaps over 1 km need an explicit, matching explanation', () => {
  const route = buildingRoutes([{ en: 'Test Line', ways: [{ name: 'Test Line' }] }], [
    way(1, 'Test Line', [[0, 0], [0.01, 0]], { railway: 'construction' }),
    way(2, 'Test Line', [[0.04, 0], [0.05, 0]], { railway: 'construction' })
  ])[0];
  assert.match(gapProblems([route]).join(), /Test Line: .* m gap/);
  route.between = [{ from: [0.01, 0], to: [0.04, 0], why: 'The source omits this section.' }];
  assert.deepEqual(gapProblems([route]), []);
});

const downloads = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'downloads', 'japan');
test('every under-construction route is sourced and has no unexplained large gap', { skip: !fs.existsSync(path.join(downloads, 'tracks')) && 'the OpenStreetMap downloads are not here' }, () => {
  const routes = buildingRoutes(buildings, readWays(path.join(downloads, 'tracks')));
  assert.equal(routes.length, buildings.length);
  assert.ok(routes.every(r => r.pieces.length && r.path.length));
  assert.deepEqual(gapProblems(routes), []);
});
