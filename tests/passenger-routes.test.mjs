import assert from 'node:assert/strict';
import test from 'node:test';
import { match } from '../tools/passenger/routes.mjs';

const a = [0, 0], b = [0.1, 0];
const rules = { stopToleranceMetres: 150, disagreementMetres: 100 };
const way = (id, points, tags = {}) => ({ id, points, serviceIds: ['s'], tags });
const service = (points, extra = {}) => ({
  id: 's', stops: points.map((point, index) => ({ id: String(index), point })),
  operator: 'Operator', corridor: 'Main', branch: 'North', layer: 'regional', ...extra,
});

test('a closer freight fork cannot displace the passenger alignment', () => {
  const passengerPath = [a, [0.05, 0.03], [0.1, 0.001]];
  const freightFork = [way(1, passengerPath), way(2, [a, b], { usage: 'freight' })];
  assert.deepEqual(match(service([a, b]), freightFork, rules).parts, [passengerPath]);
});

test('disconnected ways remain disconnected even across a short gap', () => {
  const result = match(service([a, b]), [
    way(1, [a, [0.05, 0]]), way(2, [[0.0501, 0], b]),
  ], rules);
  assert.equal(result.parts.length, 0);
  assert.equal(result.issues[0].code, 'DISCONNECTED_STOPS');
});

test('OSM nodes with different IDs do not join even at identical coordinates', () => {
  const junction = [0.05, 0];
  const result = match(service([a, b]), [
    { ...way(1, [a, junction]), nodeIds: [1, 2] },
    { ...way(2, [junction, b]), nodeIds: [3, 4] },
  ], rules);
  assert.deepEqual(result.parts, []);
});

test('a long relation follows intermediate geometry in either stop order', () => {
  const p = [0.5, 0.5], q = [1, 0.6], r = [1.5, 0], end = [2, 0];
  const ways = [way(3, [end, r]), way(1, [p, a]), way(2, [p, q, r])];
  assert.deepEqual(match(service([a, end]), ways, rules).parts, [[a, p, q, r, end]]);
  assert.deepEqual(match(service([end, a]), ways, rules).parts, [[end, r, q, p, a]]);
});

test('a stop pattern cannot reverse over the same track without a cited exception', () => {
  const c = [0.04, 0], d = [0.07, 0];
  const pattern = service([a, d, c, b]);
  const ways = [way(1, [a, c, d, b])];
  const exact = { ...rules, stopToleranceMetres: 0 };
  const result = match(pattern, ways, exact);
  assert.deepEqual(result.parts, []);
  assert.equal(result.issues[0].code, 'UNDOCUMENTED_REVERSAL');
  assert.deepEqual(match(pattern, ways, {
    ...exact,
    exceptions: { s: { evidence: 'operator reversal instruction', reverseAtStopIds: ['1', '2'] } },
  }).parts, [[a, c, d, c, d, b]]);
});

test('a documented shape wins with equal endpoint error and better intermediate stop alignment', () => {
  const intermediate = [0.05, 0.00117];
  const pattern = service([a, intermediate, b], {
    officialShape: { points: [a, intermediate, b], evidence: 'operator shape' },
  });
  const result = match(pattern, [way(1, [a, [0.05, 0], b])], rules);
  assert.equal(result.source, 'official');
  assert.deepEqual(result.parts, [[a, intermediate, b]]);
});

test('loops at stops cannot justify retracing a corridor in the wrong order', () => {
  const bStop = [0.04, 0], cStop = [0.07, 0];
  const result = match(service([a, cStop, bStop, b]), [
    way(1, [a, bStop, cStop, b]),
    way(2, [cStop, [0.071, 0.001], [0.072, 0.001], cStop]),
    way(3, [bStop, [0.041, 0.001], [0.042, 0.001], bStop]),
  ], { ...rules, stopToleranceMetres: 0 });
  assert.deepEqual(result.parts, []);
  assert.ok(result.issues.some(issue => issue.code === 'UNDOCUMENTED_REVERSAL'));
});

test('an evidenced detour remains available when a shorter loop would retrace track', () => {
  const middle = [0.04, 0], far = [0.07, 0], detour = [0.07, 0.06];
  const result = match(service([a, far, middle]), [
    way(1, [a, middle, far]),
    way(2, [far, [0.071, 0.001], [0.072, 0.001], far]),
    way(3, [far, detour, middle]),
  ], { ...rules, stopToleranceMetres: 0 });
  assert.deepEqual(result.parts, [[a, middle, far, detour, middle]]);
});

test('a cycle preserves the longer approach needed to finish in one circuit', () => {
  const c = [0.1, 0.1], z = [0, 0.15];
  const result = match(service([a, c, b, a]), [way(1, [a, b, c, z, a])], rules);
  assert.deepEqual(result.parts, [[a, z, c, b, a]]);
  assert.deepEqual(result.issues, []);
});

test('many stops on a simple line match without repeatedly searching the rest of the line', () => {
  const points = Array.from({ length: 20_001 }, (_, i) => [i / 100_000, 0]);
  const stops = points.filter((_, i) => i % 100 === 0);
  const start = performance.now();
  const result = match(service(stops), [way(1, points)], { ...rules, stopToleranceMetres: 0 });
  assert.deepEqual(result.parts, [points]);
  assert.ok(performance.now() - start < 2500, 'simple line matching exceeded 2.5 seconds');
});

test('a different branch and unreviewed ways are ineligible', () => {
  const p = [0.05, 0.05];
  const ways = [
    way(1, [a, p, b]),
    { ...way(2, [a, b]), branch: 'South' },
    { id: 3, points: [a, b] },
  ];
  assert.deepEqual(match(service([a, b]), ways, rules).parts, [[a, p, b]]);
});

test('two stopping patterns use different routes on the same corridor', () => {
  const p = [0.05, 0.02];
  const ways = [way(1, [a, p, b]), way(2, [a, b])];
  assert.deepEqual(match(service([a, p, b]), ways, rules).parts, [[a, p, b]]);
  assert.deepEqual(match(service([a, b]), ways, rules).parts, [[a, b]]);
});

test('a passenger stop can snap to the interior of an evidenced edge', () => {
  const stop = [0.05, 0.0002];
  assert.deepEqual(match(service([stop, b]), [way(1, [a, b])], rules).parts, [[[0.05, 0], b]]);
});

test('a border crossing ends at the reviewed boundary with the last domestic stop intact', () => {
  const domestic = [0.05, 0];
  const boundary = [[-1, -1], [0.075, -1], [0.075, 1], [-1, 1], [-1, -1]];
  const result = match(service([a, domestic, b]), [way(1, [a, domestic, b])], {
    ...rules, boundaryPolygons: [[boundary]],
  });
  assert.deepEqual(result.parts, [[a, domestic, [0.075, 0]]]);
  assert.ok(result.issues.some(issue => issue.code === 'BORDER_CLIPPED'));
});

test('ambiguity polygons omit the disputed section without bridging the gap', () => {
  const ring = [[0.025, -1], [0.075, -1], [0.075, 1], [0.025, 1], [0.025, -1]];
  const result = match(service([a, b]), [way(1, [a, b])], {
    ...rules, ambiguousPolygons: [[ring]],
  });
  assert.deepEqual(result.parts, [[a, [0.025, 0]], [[0.075, 0], b]]);
  assert.ok(result.issues.some(issue => issue.code === 'AMBIGUOUS_BORDER'));
});

test('a wrapped boundary retains the short segment across the antimeridian', () => {
  const start = [179.5, 0], end = [-177, 0];
  const boundary = [[179, -1], [-178, -1], [-178, 1], [179, 1], [179, -1]];
  const result = match(service([start, end]), [way(1, [start, end])], {
    ...rules, boundaryPolygons: [[boundary]],
  });
  assert.deepEqual(result.parts, [[start, [-178, 0]]]);
  assert.equal(result.issues[0].code, 'BORDER_CLIPPED');
});

test('a documented official shape with better stop alignment wins and records disagreement', () => {
  const p = [0.05, 0.02];
  const result = match(service([a, b], {
    officialShape: { points: [b, p, a], evidence: 'published operator shape' },
  }), [way(1, [[0, 0.001], [0.1, 0.001]])], rules);
  assert.deepEqual(result.parts, [[a, p, b]]);
  assert.equal(result.source, 'official');
  assert.ok(result.issues.some(issue => issue.code === 'GEOMETRY_DISAGREEMENT'));
});

test('a documented exception can endorse an untagged way for one service', () => {
  const result = match(service([a, b]), [{ id: 1, points: [a, b] }], {
    ...rules, exceptions: { s: { evidence: 'reviewed relation member', allowWayIds: [1] } },
  });
  assert.deepEqual(result.parts, [[a, b]]);
  assert.equal(result.source, 'osm');
});

test('a documented exception can endorse a passenger platform spur', () => {
  const result = match(service([a, b]), [way(1, [a, b], { service: 'siding' })], {
    ...rules, exceptions: { s: { evidence: 'operator platform track plan', allowWayIds: [1] } },
  });
  assert.deepEqual(result.parts, [[a, b]]);
});

test('documented construction follows mapped works and stays unavailable to open services', () => {
  const ways = [way(1, [a, b], { railway: 'construction', construction: 'light_rail' })];
  const project = service([a, b], { status: 'construction', officialRef: 'operator project report' });
  assert.deepEqual(match(project, ways, rules).parts, [[a, b]]);
  assert.deepEqual(match(service([a, b], { status: 'open' }), ways, rules).parts, []);
  assert.deepEqual(match({ ...project, officialRef: '' }, ways, rules).parts, []);
  assert.deepEqual(match(project, [way(2, [a, b], { railway: 'proposed' })], rules).parts, []);
});

test('an officially suspended service can use its intact disused track but not abandoned track', () => {
  const suspended = service([a, b], { status: 'suspended', officialRef: 'operator suspension notice' });
  const intact = [way(1, [a, b], { railway: 'disused' })];
  assert.deepEqual(match(suspended, intact, rules).parts, [[a, b]]);
  assert.deepEqual(match(service([a, b]), intact, rules).parts, []);
  assert.deepEqual(match(suspended, [way(1, [a, b], { railway: 'abandoned' })], rules).parts, []);
});
