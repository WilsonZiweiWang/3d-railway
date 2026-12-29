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

// One unbroken line through six stops. The country is two or three separate boxes,
// so the train leaves it between b and c and, with three boxes, again between d and e.
const box = (west, east) => [[[west,-1],[east,-1],[east,1],[west,1],[west,-1]]];
const crossings = [['b','c'],['d','e']];
function abroad(borderGaps, { boxes = [box(-1,1.5), box(1.6,3.5), box(3.6,6)], edit = () => {} } = {}) {
  const input = fixture();
  const points = [...'abcdef'].map((id, i) => [id, [i,0]]);
  input.places = Object.fromEntries(points.map(([id, point]) => [id, { name: id, point }]));
  input.services = [{ ...input.services[0], id: 's', inventoryIds: ['s','pair'],
    stops: points.map(([id, point]) => ({ id, stationId: id, point })) }];
  input.ways = points.slice(1).map(([, point], i) => ({ id: i + 1, serviceIds: ['s'],
    tags: { railway: 'rail' }, points: [points[i][1], point] }));
  input.expected = [{ id: 's', kind: 'corridor' },
    { id: 'pair', kind: 'corridor', trace: { serviceId: 's', stops: ['a','f'], ...borderGaps && { borderGaps } } }];
  input.omissions.pair = 'No trace yet';
  input.rules = { stopToleranceMetres: 1, boundaryPolygons: boxes };
  input.insets = [];
  edit(input);
  return compile(input).report;
}

test('declared border gaps are credited and leave the track abroad undrawn', () => {
  const { corridors: [row], eligible, figures, validation } = abroad(crossings);
  assert.deepEqual(validation, []);
  assert.equal(eligible, true);
  assert.equal(row.borderGaps, 2);
  assert(Math.abs(row.km - 556) < 1);
  assert(Math.abs(row.outsideKm - 22.2) < .1);
  assert(Math.abs(row.km - row.outsideKm - figures.operatingKm) < .2);
});

test('border gaps that are undeclared, extra, missing or elsewhere earn nothing', () => {
  const uncredited = (...args) => {
    const report = abroad(...args);
    assert.deepEqual(report.validation, []);
    assert.deepEqual(report.corridors, []);
    assert(report.audit.missing.includes('pair'));
    assert.equal(report.eligible, false);
  };
  uncredited(undefined);
  uncredited([]);
  uncredited([['b','c']]);
  uncredited([['b','c'],['c','d']]);
  uncredited([['d','e'],['b','c']]);
  uncredited([...crossings, ['e','f']]);
  const three = [box(-1,1.5), box(1.6,3.5), box(3.6,4.5), box(4.6,6)];
  uncredited(crossings, { boxes: three });
  // A short extra piece without a stop is still an extra break.
  uncredited(crossings, { boxes: [box(-1,1.5), box(1.53,1.57), box(1.6,3.5), box(3.6,6)] });
  // The declaration names two breaks, so a boundary that makes only one also fails.
  uncredited(crossings, { boxes: [box(-1,1.5), box(1.6,6)] });
});

test('a break in the mapped track earns nothing even where a border gap is declared', () => {
  for (const removed of [2, 3]) {
    const report = abroad(crossings, { edit: input => { input.ways = input.ways.filter(way => way.id !== removed); } });
    assert.deepEqual(report.corridors, []);
    assert(report.audit.missing.includes('pair'));
  }
});
