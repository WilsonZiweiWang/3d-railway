import assert from 'node:assert/strict';
import test from 'node:test';
import { buildGraph, checkRoute, route } from '../tools/france/graph.mjs';
import { lengthOf } from '../tools/routes/geo.mjs';

// A small network: points are [km east, km north] of 47 N 2 E.
const at = ([x, y]) => [2 + x / 75.94, 47 + y / 111.195];
function network(ways, crossings = []) {
  const nodes = {}, ids = new Map(), out = [];
  const node = p => {
    const key = p.join();
    if (!ids.has(key)) { ids.set(key, ids.size + 1); nodes[ids.get(key)] = at(p); }
    return ids.get(key);
  };
  ways.forEach(([points, tags], i) => out.push({ id: i + 1, nodes: points.map(node), tags: { railway: 'rail', usage: 'main', ...tags } }));
  return { graph: buildGraph({ nodes, ways: out, crossings: crossings.map(node) }), node };
}
const stop = (id, p, seconds) => ({ id, name: id, point: at(p), seconds });
const passes = (points, p) => points.some(q => Math.hypot((q[0] - at(p)[0]) * 75.94, (q[1] - at(p)[1]) * 111.195) < 0.05);

const LGV = [[0, 0], [1, .1], [50, 5], [99, .1], [100, 0]], OLD = [[0, 0], [1, -.1], [50, -3], [99, -.1], [100, 0]];
const two = () => network([[LGV, { highspeed: 'yes', maxspeed: '300' }], [OLD, { maxspeed: '140' }]]).graph;

test('takes the high-speed line for a TGV and the classic line for a train that may not use it', () => {
  const stops = [stop('A', [0, 0], 0), stop('B', [100, 0], 1500)];
  assert.ok(passes(route(two(), { stops, profile: 'highSpeed' }).points, [50, 5]));
  assert.ok(passes(route(two(), { stops, profile: 'train' }).points, [50, -3]));
});

test('never turns back at a junction, but may reverse at a scheduled stop', () => {
  // A branch joins the main line facing east; from the branch only the east can be reached without reversing.
  const { graph } = network([[[[0, 0], [10, 0]], {}], [[[10, 0], [20, 0]], {}], [[[0, -3], [8, -.2], [10, 0]], {}]]);
  const branch = stop('Branch', [0, -3], 0), west = stop('West', [0, 0], 900), east = stop('East', [20, 0], 900);
  assert.equal(route(graph, { stops: [branch, west], profile: 'train' }).issue.code, 'NO_PATH');
  const turned = route(graph, { stops: [branch, east, { ...west, seconds: 2000 }], profile: 'train' });
  assert.equal(turned.issue, null);
  assert.deepEqual(turned.reversals, ['East']);
});

test('a bridge is not a junction, and a flat crossing does not switch tracks', () => {
  const bridge = network([[[[0, 0], [5, 0], [10, 0]], {}], [[[5, -5], [5.0001, 5]], {}]]).graph;
  assert.equal(route(bridge, { stops: [stop('A', [0, 0], 0), stop('B', [5, 5], 900)], profile: 'train' }).issue.code, 'NO_PATH');
  const lines = [[[[0, 0], [5, 0]], {}], [[[5, 0], [10, 0]], {}], [[[0, -1], [5, 0]], {}], [[[5, 0], [10, 1]], {}]];
  const go = crossings => route(network(lines, crossings).graph, { stops: [stop('A', [0, 0], 0), stop('B', [10, 1], 900)], profile: 'train' });
  assert.equal(go([]).issue, null);
  assert.equal(go([[5, 0]]).issue.code, 'NO_PATH');
});

test('reports a missing link and never bridges it', () => {
  const { graph } = network([[[[0, 0], [10, 0]], {}], [[[10.2, 0], [20, 0]], {}]]);
  const found = route(graph, { stops: [stop('A', [0, 0], 0), stop('B', [10, 0], 500), stop('C', [20, 0], 900)], profile: 'train' });
  assert.deepEqual([found.issue.code, found.issue.from, found.issue.to], ['NO_PATH', 'B', 'C']);
  assert.equal(found.points.length, 0);
});

test('pairs the arms of a crossing as two through tracks where one of them bends', () => {
  const arm = degrees => [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)];
  const [a, b, c, d] = [225, 17, 0, 180].map(arm), lines = [a, b, c, d].map(end => [[[0, 0], end], { railway: 'tram' }]);
  const go = (from, to) => route(network(lines, [[0, 0]]).graph, { stops: [stop('A', from, 0), stop('B', to, 900)], profile: 'tram' }).issue?.code ?? null;
  assert.deepEqual([go(a, b), go(b, a), go(c, d), go(d, c)], [null, null, null, null]);
  assert.equal(go(b, d), 'NO_PATH');
});

test('keeps trains off trams and metros, and uses freight track only as a last resort', () => {
  const { graph } = network([[[[0, 0], [10, 0]], { railway: 'subway' }], [[[0, .05], [10, .05]], { usage: 'industrial' }]]);
  assert.equal(route(graph, { stops: [stop('A', [0, 0], 0), stop('B', [10, 0], 900)], profile: 'train' }).issue.code, 'NO_TRACK');
  assert.equal(route(graph, { stops: [stop('A', [0, 0], 0), stop('B', [10, 0], 900)], profile: 'metro' }).issue, null);
  const freight = network([[[[0, 0], [10, 0]], { usage: 'freight' }], [[[0, 0], [1, 1], [9, 1], [10, 0]], {}]]).graph;
  assert.ok(passes(route(freight, { stops: [stop('A', [0, 0], 0), stop('B', [10, 0], 900)], profile: 'train' }).points, [1, 1]));
});

test('rejects a route the timetable is too fast for, a detour, and a stop too far from its track', () => {
  const stops = [stop('A', [0, 0], 0), stop('B', [100, 0], 1500)];
  const slow = route(two(), { stops, profile: 'train' });
  assert.match(checkRoute(slow, stops, 'train'), /too fast/);
  const later = [stops[0], { ...stops[1], seconds: 3600 }];
  assert.equal(checkRoute(route(two(), { stops: later, profile: 'train' }), later, 'train'), null);

  const loop = network([[[[0, 0], [0, 20], [20, 20], [20, 0], [10, 0]], {}]]).graph;
  const round = [stop('C', [0, 0], 0), stop('D', [10, 0], 5000)], found = route(loop, { stops: round, profile: 'train' });
  assert.equal(found.issue, null);
  assert.match(checkRoute(found, round, 'train'), /detour/);
  assert.equal(checkRoute(found, round, 'train', new Set(['C|D'])), null);
  assert.ok(lengthOf(found.points) > 60000);
});

test('a stop published away from its platform stays with its own line when another track is nearer', () => {
  const { graph } = network([[[[0, 0], [10, 0], [20, 0]], {}], [[[8, .15], [12, .15]], {}]]);
  const found = route(graph, { stops: [stop('A', [0, 0], 0), stop('M', [10, .12], 500), stop('B', [20, 0], 1000)], profile: 'train' });
  assert.equal(found.issue, null);
  assert.ok(Math.abs(lengthOf(found.points) - 20000) < 60);
});

test('a train that leaves the country ends at the border cut that suits its next stop', () => {
  const { graph, node } = network([[[[0, 0], [10, 0], [20, 0]], {}], [[[10, 0], [12, .1], [20, 8]], {}]]);
  const exits = [[20, 0], [20, 8]].map(p => ({ node: node(p), point: at(p) }));
  const abroad = { id: 'x', name: 'Abroad', point: at([40, 25]), seconds: 2000, exits };
  const found = route(graph, { stops: [stop('A', [0, 0], 0), abroad], profile: 'train' });
  assert.ok(passes(found.points, [20, 8]));
});

test('a leg that was checked by hand is accepted in any spelling and direction', () => {
  const stops = [{ name: 'Pont-de-Dore', point: [3.48, 45.8] }, { name: 'Thiers', point: [3.54, 45.86] }], found = { legs: [{ metres: 18000, seconds: 900 }] };
  assert.match(checkRoute(found, stops, 'train'), /Possible detour/);
  assert.equal(checkRoute(found, stops, 'train', new Set(['Thiers|Pont de Dore'])), null);
  assert.match(checkRoute(found, stops, 'train', new Set(['Thiers|Lezoux'])), /Possible detour/);
});

test('a speed limit in miles per hour counts as such', () => {
  // The mph line is the faster of two lines of the same length, though its number is smaller; 125 mph is not yet high-speed track, and 186 mph is.
  const upper = [[0, 0], [50, 5], [100, 0]], lower = [[0, 0], [50, -5], [100, 0]], stops = [stop('A', [0, 0], 0), stop('B', [100, 0], 4000)];
  const through = (profile, limit, other) => passes(route(network([[upper, { maxspeed: limit }], [lower, { maxspeed: other }]]).graph, { stops, profile }).points, [50, 5]);
  assert.ok(through('train', '75 mph', '110'));
  assert.ok(!through('train', '60 mph', '110'));
  assert.ok(through('train', '125 mph', '140'));
  assert.ok(!through('train', '186 mph', '140'));
});
