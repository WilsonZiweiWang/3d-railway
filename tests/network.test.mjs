import test from 'node:test'; import assert from 'node:assert/strict';
import { metres, lengthOf, nearest } from '../tools/routes/geo.mjs';
import { compare, trackGraph } from '../tools/routes/trace.mjs';
import { servicesOnTrack, stretchesOf, chooseSource, assemble } from '../tools/routes/network.mjs';

// A flat sheet near 40 degrees north: at(x, y) is x metres east and y metres north of one spot.
const at = (x, y = 0) => [-75 + x / (111195 * Math.cos(40 * Math.PI / 180)), 40 + y / 111195];
const draw = list => list.map(([x, y]) => at(x, y));
// A straight track along y with a point every 50 m.
const straight = (from, to, y = 0) => Array.from({ length: Math.round(Math.abs(to - from) / 50) + 1 }, (_, i) => [from + Math.sign(to - from) * i * 50, y]);
const way = (id, list) => ({ id, tags: {}, points: draw(list) });
const service = (id, ...pieces) => ({ id, pieces: pieces.map(draw) });
const layerOf = id => id.split(':')[0];
const lengthOn = s => Math.round(lengthOf(s.points));
const about = (value, want, slack) => assert.ok(Math.abs(value - want) <= slack, `${value} is not ${want} \u00b1 ${slack}`);
const touch = (a, b) => [a[0], a.at(-1)].some(p => [b[0], b.at(-1)].some(q => metres(p, q) < 0.01));

function network(ways, services, options) {
  const { routes, problems } = servicesOnTrack(services, trackGraph(ways), {});
  assert.deepEqual(problems, []);
  return { routes, stretches: stretchesOf(routes, layerOf, options) };
}

test('servicesOnTrack puts each service on the track along its official shape', () => {
  const { routes, problems } = servicesOnTrack([service('cr:a', [[0, 5], [2000, 5]])], trackGraph([way(1, straight(0, 3000))]), {});
  assert.deepEqual(problems, []);
  assert.equal(routes.get('cr:a').ways.length, 40);
  assert.deepEqual(routes.get('cr:a').gaps, []);
});
test('servicesOnTrack names a service it cannot put on track', () => {
  const { routes, problems } = servicesOnTrack([service('cr:a', [[0, 5000], [2000, 5000]])], trackGraph([way(1, straight(0, 3000))]), {});
  assert.equal(problems.length, 1);
  assert.match(problems[0], /cr:a/);
  assert.equal(routes.has('cr:a'), false);
});

test('two services that share the middle third make three stretches', () => {
  const { stretches } = network([way(1, straight(0, 3000))], [service('cr:a', [[0, 0], [2000, 0]]), service('cr:b', [[3000, 0], [1000, 0]])]);
  assert.equal(stretches.length, 3);
  const sorted = stretches.toSorted((s, t) => s.points[0][0] + s.points.at(-1)[0] - t.points[0][0] - t.points.at(-1)[0]);
  assert.deepEqual(sorted.map(s => s.services), [['cr:a'], ['cr:a', 'cr:b'], ['cr:b']]);
  sorted.forEach(s => about(lengthOn(s), 1000, 1));
  assert.ok(sorted.every(s => s.layer === 'cr'));
  assert.equal(new Set(stretches.map(s => s.id)).size, 3);
});
test('services of two layers on one track each get a stretch with the same points', () => {
  const { stretches } = network([way(1, straight(0, 3000))], [service('hsr:a', [[0, 0], [3000, 0]]), service('cr:b', [[0, 0], [3000, 0]])]);
  assert.equal(stretches.length, 2);
  assert.deepEqual(stretches.map(s => s.layer).sort(), ['cr', 'hsr']);
  assert.deepEqual(stretches[0].points, stretches[1].points);
  assert.notEqual(stretches[0].id, stretches[1].id);
});
test('tracks 10 m apart for 2 km make one stretch along their middle', () => {
  const { stretches } = network([way(1, straight(0, 2000)), way(2, straight(0, 2000, 10))],
    [service('cr:a', [[0, 0], [2000, 0]]), service('cr:b', [[0, 10], [2000, 10]])]);
  assert.equal(stretches.length, 1);
  assert.deepEqual(stretches[0].services, ['cr:a', 'cr:b']);
  for (const p of stretches[0].points) about(nearest(p, draw([[0, 0], [2000, 0]])).metres, 5, 0.5);
});
test('no track is farther from the shared stretch than half of how far apart they may be, whichever side it is on', () => {
  for (const offs of [[0, 2, 4, 18], [0, 18, -18]]) {
    // The first is longest, so the others are laid on it.
    const lines = offs.map((y, i) => straight(0, i ? 2000 : 2400, y)), ways = lines.map((l, i) => way(i, l)), services = lines.map((l, i) => service(`city:${i}`, l));
    const { routes } = servicesOnTrack(services, trackGraph(ways)), stretches = stretchesOf(routes, layerOf, { parallel: 20 });
    for (const [i, y] of offs.entries()) {
      const own = stretches.filter(s => s.services.includes(`city:${i}`)), away = Math.min(...own.map(s => nearest(at(1000, y), s.points).metres));
      assert.ok(away <= 10.1, `${offs}: the track at ${y} is ${away} m away`);
    }
  }
});
test('tracks 60 m apart stay two stretches', () => {
  const { stretches } = network([way(1, straight(0, 2000)), way(2, straight(0, 2000, 60))],
    [service('cr:a', [[0, 0], [2000, 0]]), service('cr:b', [[0, 60], [2000, 60]])]);
  assert.equal(stretches.length, 2);
});
test('where tracks side by side part, the branch starts on the shared stretch', () => {
  const branch = [...straight(0, 2000, 10), [2100, 60], [2200, 200], [2300, 400]];
  const { stretches } = network([way(1, straight(0, 3000)), way(2, branch)],
    [service('cr:a', [[0, 0], [3000, 0]]), service('cr:b', [[0, 10], [2000, 10], [2300, 400]])]);
  const shared = stretches.filter(s => s.services.length === 2);
  assert.equal(shared.length, 1);
  about(lengthOn(shared[0]), 2000, 60);
  const own = stretches.filter(s => s.services.length === 1);
  assert.deepEqual(own.map(s => s.services[0]).sort(), ['cr:a', 'cr:b']);
  for (const s of own) assert.ok(touch(s.points, shared[0].points), s.services[0]);
});
test('a four-track corridor whose services change tracks at crossovers draws once', () => {
  const ys = [0, 5, 10, 15], ways = ys.map((y, i) => way('t' + i, straight(0, 12000, y)));
  for (let x = 2000; x < 12000; x += 2000) for (let i = 0; i < 3; i++) ways.push(way(`x${x}-${i}`, [[x, ys[i]], [x + 100, ys[i + 1]]]));
  // Each service keeps to one track for 3 km, then moves over to the next, up to the last.
  const services = [0, 1, 2, 3].map(s => service('cr:' + s, Array.from({ length: 13 }, (_, k) => [k * 1000, ys[Math.min(3, s + Math.floor(k / 3))]])));
  const { routes, stretches } = network(ways, services);
  const tracks = id => new Set(routes.get(id).ways.map(e => e.split('|')[0].split(',')[1])).size;
  assert.deepEqual(services.map(({ id }) => tracks(id)), [4, 3, 2, 1]);
  assert.equal(stretches.length, 1);
  assert.deepEqual(stretches[0].services, ['cr:0', 'cr:1', 'cr:2', 'cr:3']);
  about(lengthOn(stretches[0]), 12000, 50);
  for (const { id } of services) assert.deepEqual(assemble(id, routes, stretches), [[stretches[0].id]]);
});
test('tracks side by side that meet at a terminus make one stretch, also with a third beside them', () => {
  // The first two join at the east end, so together they are one chain that comes back beside itself.
  const out = [...straight(0, 6000), [6050, 5]], back = [...straight(0, 6000, 10), [6050, 5]];
  const { routes, stretches } = network([way(1, out), way(2, back), way(3, straight(2000, 5000, 18))],
    [service('cr:a', out), service('cr:b', back), service('cr:c', [[2000, 18], [5000, 18]])]);
  for (const s of stretches) for (const p of s.points) assert.ok(nearest(p, draw([[0, 5], [6050, 5]])).metres < 15, `${s.services} is ${nearest(p, draw([[0, 5], [6050, 5]])).metres} m off`);
  about(stretches.reduce((sum, s) => sum + lengthOn(s), 0), 6050, 60);
  // At the terminus itself a few metres may stay with one of them.
  assert.deepEqual(stretches.filter(s => lengthOn(s) > 60).map(s => s.services.join()).sort(), ['cr:a,cr:b', 'cr:a,cr:b', 'cr:a,cr:b,cr:c']);
  for (const id of ['cr:a', 'cr:b']) assert.equal(assemble(id, routes, stretches).length, 1);
});
for (const [height, name] of [[200, 'under'], [700, 'over']]) test(`a service that runs straight past a loop of ${name} 1 km is not drawn round it`, () => {
  // cr:a leaves the straight track for a loop and comes back 5 m farther on; cr:b runs straight on, 10 m beside it.
  const top = height + 50, loop = [...straight(0, 1000), [1100, height / 2], [1150, height], [1000, top], [850, height], [900, height / 2], [1005, 10], ...straight(1050, 2500)];
  const around = lengthOf(draw(loop.slice(20, 28))), own = draw(straight(0, 2500, 10));
  assert.equal(around > 1000, name === 'over', String(around));
  const { routes, stretches } = network([way(1, loop), way(2, straight(0, 2500, 10))], [service('cr:a', loop), service('cr:b', [[0, 10], [2500, 10]])]);
  const byId = new Map(stretches.map(s => [s.id, s])), [piece, ...more] = assemble('cr:b', routes, stretches);
  assert.equal(more.length, 0);
  const mine = piece.map(id => byId.get(id));
  about(mine.reduce((sum, s) => sum + lengthOf(s.points), 0), 2500, 70);
  for (const s of mine) assert.ok(compare(s.points, own).worst <= 31, `${compare(s.points, own).worst} m off`);
  mine.forEach((s, i) => assert.ok(i === 0 || touch(s.points, mine[i - 1].points), `a hole before stretch ${i} of ${mine.length}`));
  assert.ok(mine.some(s => s.services.length === 2), 'the rest is shared');
  const other = assemble('cr:a', routes, stretches);
  assert.equal(other.length, 1);
  assert.ok(other[0].some(id => byId.get(id).points.some(p => metres(p, at(1000, top)) < 1)), 'the loop itself stays');
});
test('parallel tracks of different layers are not merged', () => {
  const { stretches } = network([way(1, straight(0, 2000)), way(2, straight(0, 2000, 10))],
    [service('hsr:a', [[0, 0], [2000, 0]]), service('cr:b', [[0, 10], [2000, 10]])]);
  assert.equal(stretches.length, 2);
});

// An official network: a straight track, except for `off` metres that run 50 m to the side.
const officialWith = (off, from = 1000) => trackGraph([way('o', [...straight(0, from), ...straight(from + 10, from + off - 10, 50), ...straight(from + off, 3000)])]);
const stretchOf = (points, id = 0) => ({ id, layer: 'cr', services: ['cr:a'], points: draw(points) });

test('an official stretch 50 m off for 600 m loses to OpenStreetMap', () => {
  const choice = chooseSource(stretchOf(straight(0, 3000)), officialWith(600), {});
  assert.equal(choice.source, 'osm');
  assert.ok(choice.stats.longestOver30 > 500);
  assert.equal(typeof choice.why, 'string');
});
test('an official stretch 50 m off for 300 m is kept', () => {
  const choice = chooseSource(stretchOf(straight(0, 3000)), officialWith(300), {});
  assert.equal(choice.source, 'official');
  assert.ok(choice.points.some(p => nearest(p, draw([[0, 0], [3000, 0]])).metres > 40));
});
test('the measures are of the official route as drawn, so a chord where it stops short counts', () => {
  // A quarter circle of 600 m radius; the official track along it stops 380 m short, and the drawn route closes that with a straight chord.
  const arc = to => Array.from({ length: 61 }, (_, i) => { const a = i / 60 * to; return [600 * Math.cos(a), 600 * Math.sin(a)]; });
  const stretch = stretchOf(arc(Math.PI / 2)), choice = chooseSource(stretch, trackGraph([way('o', arc(Math.PI / 2 - 380 / 600))]), {});
  assert.equal(choice.source, 'official');
  assert.deepEqual(choice.points.at(-1), stretch.points.at(-1));
  about(choice.stats.worst, 31, 3);
  assert.ok(choice.stats.longestOver30 >= 50, String(choice.stats.longestOver30));
});
test('an official route over 100 m off on a short stretch is plainly wrong', () => {
  const choice = chooseSource(stretchOf(straight(0, 300)), trackGraph([way('o', straight(0, 300, 150))]), {});
  assert.equal(choice.source, 'osm');
  about(choice.stats.worst, 150, 2);
  assert.match(choice.why, /150 m/);
});
test('a city stretch takes OpenStreetMap', () => {
  const stretch = stretchOf(straight(0, 3000));
  const choice = chooseSource(stretch, officialWith(0), { city: true });
  assert.equal(choice.source, 'osm');
  assert.deepEqual(choice.points, stretch.points);
});
test('a forced source wins, with its reason', () => {
  assert.equal(chooseSource(stretchOf(straight(0, 3000)), officialWith(0), { force: { use: 'osm', why: 'official is out of date' } }).source, 'osm');
  const forced = chooseSource(stretchOf(straight(0, 3000)), officialWith(600), { force: { use: 'official', why: 'OpenStreetMap misses a new curve' } });
  assert.equal(forced.source, 'official');
  assert.match(forced.why, /new curve/);
  assert.equal(chooseSource(stretchOf(straight(0, 3000)), officialWith(600), { force: 'official' }).source, 'official');
});
test('a stretch without official track takes OpenStreetMap', () => {
  const choice = chooseSource(stretchOf(straight(0, 3000, 5000)), officialWith(0), {});
  assert.equal(choice.source, 'osm');
  assert.equal(choice.stats, null);
});
test('neighbouring stretches still meet after each takes the official route', () => {
  const official = trackGraph([way('o', straight(-20, 3020, 7))]);
  const left = chooseSource(stretchOf(straight(0, 1500), 0), official, {}), right = chooseSource(stretchOf(straight(1500, 3000), 1), official, {});
  assert.equal(left.source, 'official'); assert.equal(right.source, 'official');
  assert.deepEqual(left.points.at(-1), right.points[0]);
  assert.deepEqual(left.points[0], at(0, 0));
  assert.deepEqual(right.points.at(-1), at(3000, 0));
});

test('assemble lists a service\'s stretches in order', () => {
  const { routes, stretches } = network([way(1, straight(0, 3000))], [service('cr:a', [[0, 0], [3000, 0]]), service('cr:b', [[1000, 0], [2000, 0]])]);
  const pieces = assemble('cr:a', routes, stretches);
  assert.equal(pieces.length, 1);
  const byId = new Map(stretches.map(s => [s.id, s]));
  assert.deepEqual(pieces[0].map(id => byId.get(id).services.length), [1, 2, 1]);
  about(byId.get(pieces[0][0]).points.map(p => p[0]).reduce((a, b) => Math.min(a, b)), at(0)[0], 1e-9);
  assert.deepEqual(assemble('cr:b', routes, stretches), [[pieces[0][1]]]);
});
test('assemble of a service with a 2 km break gives two pieces', () => {
  const { routes, stretches } = network([way(1, straight(0, 6000))], [service('cr:a', [[0, 0], [2000, 0]], [[4000, 0], [6000, 0]])]);
  const pieces = assemble('cr:a', routes, stretches);
  assert.equal(pieces.length, 2);
  assert.deepEqual(pieces.map(p => p.length), [1, 1]);
});
test('assemble keeps a service together over a short jump in the track', () => {
  const { routes, stretches } = network([way(1, straight(0, 1500)), way(2, straight(1600, 3000))], [service('cr:a', [[0, 0], [3000, 0]])]);
  assert.equal(routes.get('cr:a').gaps.length, 1);
  assert.equal(assemble('cr:a', routes, stretches).length, 1);
});
test('assemble follows a service onto the track beside it', () => {
  const branch = [...straight(0, 2000, 10), [2100, 60], [2200, 200], [2300, 400]];
  const { routes, stretches } = network([way(1, straight(0, 3000)), way(2, branch)],
    [service('cr:a', [[0, 0], [3000, 0]]), service('cr:b', [[0, 10], [2000, 10], [2300, 400]])]);
  const byId = new Map(stretches.map(s => [s.id, s]));
  const pieces = assemble('cr:b', routes, stretches);
  assert.equal(pieces.length, 1);
  assert.deepEqual(pieces[0].map(id => byId.get(id).services.length), [2, 1]);
});
