import test from 'node:test';
import assert from 'node:assert/strict';
import { traceCorridor } from '../tools/passenger/corridors.mjs';
import { compile } from '../tools/passenger/build.mjs';
import { fixture } from './fixtures/passenger.mjs';

const parts = [[[0,0],[1,0],[2,0]]];
const stops = [['a',0],['b',1],['c',2]].map(([id,x]) => ({ id, stationId: id, point: [x,0] }));
const match = { service: { id: 's' }, parts, stops, source: 'osm' };
const run = (ids, change) => traceCorridor({ serviceId: 's', stops: ids }, { ...match, ...change }, 1);

test('a corridor can be a subpath', () => {
  const { points, km } = run(['a','b']);
  assert.deepEqual(points, [[0,0],[1,0]]);
  assert(Math.abs(km - 111.2) < .1);
  assert.deepEqual(run(['b','c']).points, [[1,0],[2,0]]);
});

test('anchors between track vertices cut the path exactly', () => {
  const middle = [{ id: 'm', point: [.5,0] }, { id: 'n', point: [1.5,0] }];
  assert.deepEqual(run(['m','n'], { stops: middle }).points, [[.5,0],[1,0],[1.5,0]]);
});

test('wrong order, missing stop, split track and non-OSM track earn nothing', () => {
  assert.equal(run(['b','a']), null);
  assert.equal(run(['a','x']), null);
  assert.equal(run(['a']), null);
  assert.equal(run(['a','c'], { parts: [[[0,0],[.9,0]],[[1.1,0],[2,0]]] }), null);
  assert.equal(run(['a','c'], { source: 'official' }), null);
  assert.equal(traceCorridor({ serviceId: 'other', stops: ['a','b'] }, match, 1), null);
});

test('stops served in order but passed in another order on the track earn nothing', () => {
  const backwards = [{ id: 'c', point: [2,0] }, { id: 'a', point: [0,0] }];
  assert.equal(run(['c','a'], { stops: backwards }), null);
});

function pair(trace) {
  const input = fixture();
  input.expected.push({ id: 'pair', kind: 'corridor', trace });
  input.services[0].inventoryIds.push('pair');
  input.omissions.pair = 'No trace yet';
  return compile(input);
}

test('the compiler credits a corridor from its traced service', () => {
  const { report } = pair({ serviceId: 'slow', stops: ['slowa','b'] });
  assert(!report.audit.missing.includes('pair'));
  assert.equal(report.eligible, true);
  assert.equal(report.corridors[0].id, 'pair');
  assert.equal(report.corridors[0].serviceId, 'slow');
  assert.equal(report.corridors[0].stops, 2);
});

test('an untraced corridor blocks release despite a claimed inventory ID', () => {
  for (const trace of [null, { serviceId: 'slow', stops: ['b','slowa'] }]) {
    const { report, files } = pair(trace);
    assert(report.audit.missing.includes('pair'));
    assert.equal(report.eligible, false);
    assert.deepEqual(report.corridors, []);
    assert(Object.keys(files).length);
  }
});
