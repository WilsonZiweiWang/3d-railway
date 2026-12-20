import test from 'node:test'; import assert from 'node:assert/strict';
import { lengthOf, metres, nearest } from '../tools/routes/geo.mjs';
import { dropZigzags, looseEnds, meetLike, partsOf, piecesFrom, simplifyPieces, trackAlong, trackStops } from '../tools/routes/pieces.mjs';
import { graphOf, isCity, routeFor, routesFor, wantFor } from '../tools/japan/routes.mjs';
import { problemsOf, reportText } from '../tools/japan/report.mjs';
import { breaks, spurs, tips, trackEnds } from '../tools/japan/tables/known.mjs';
import { lines } from '../tools/japan/tables/lines.mjs';

// Made-up tracks on a flat sheet near 35 degrees north: at(x, y) is x metres east and y metres north of one spot.
const at = (x, y = 0) => [139 + x / (111195 * Math.cos(35 * Math.PI / 180)), 35 + y / 111195], draw = list => list.map(([x, y]) => at(x, y));
// A track through the spots, with a point about every 50 m.
const track = (...spots) => draw(spots.flatMap(([x, y], i) => {
  if (!i) return [[x, y]];
  const [a, b] = spots[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 50));
  return Array.from({ length: n }, (_, k) => [a + (x - a) * (k + 1) / n, b + (y - b) * (k + 1) / n]);
}));
const circle = (r, n = 48) => draw(Array.from({ length: n + 1 }, (_, i) => [r * Math.cos(i % n / n * 2 * Math.PI), r * Math.sin(i % n / n * 2 * Math.PI)]));
const way = (id, points, tags = {}) => ({ id, points, tags: { railway: 'rail', name: 'JR試験線', ...tags } });
const none = { breaks: [], spurs: [], tips: [] };
// A line of the map as assign gives it. Kind 12 is an ordinary railway, 21 a tram.
const line = (sections, more = {}) => ({ en: 'Test Line', ja: '試験線', zh: '试验线', type: 'icr', take: [{ operator: '試験鉄道', line: '試験線' }],
  sections: sections.map(points => ({ kind: more.kind ?? '12', points })), stations: [], ...more });
const stop = (name, x, y = 0) => ({ name, at: at(x, y) });
const km = pieces => pieces.reduce((sum, p) => sum + lengthOf(p), 0) / 1000;
const about = (value, want, slack) => assert.ok(Math.abs(value - want) <= slack, `${value} is not ${want} \u00b1 ${slack}`);
const isOn = (pieces, p, slack = 12) => pieces.some(q => nearest(p, q).metres <= slack);
// Every end of a piece that should meet another one is exactly a point of it.
const meets = (pieces, p) => pieces.filter(q => q.some(s => metres(s, p) < 15)).length > 1 && new Set(pieces.flatMap(q => q.filter(s => metres(s, p) < 15).map(String))).size === 1;

const straight = track([0, 0], [10000, 0]);
const bulge = (length, off) => track([0, 0], [4000, 0], [4060, off], [4060 + length, off], [4120 + length, 0], [10000, 0]);

test('a long line keeps the official route where the two sources agree', () => {
  const r = routeFor(line([straight]), graphOf([way(1, track([0, 8], [10000, 8]))]), none);
  assert.equal(r.source, 'official'); assert.ok(r.why); assert.equal(r.stats.city, false);
  assert.ok(r.pieces[0].every(p => Math.abs(p[1] - 35) < 1e-5)); about(r.stats.median, 8, 0.5);
});
test('a long line uses OpenStreetMap only if over 500 m in one stretch are over 30 m away', () => {
  assert.equal(routeFor(line([straight]), graphOf([way(1, bulge(400, 50))]), none).source, 'official');
  const r = routeFor(line([straight]), graphOf([way(1, bulge(700, 50))]), none);
  assert.equal(r.source, 'osm'); assert.match(r.why, /over 30 m/);
  assert.ok(isOn(r.pieces, at(4400, 50))); about(r.stats.worst, 50, 1);
});
test('a city line uses OpenStreetMap even if the two agree', () => {
  const tram = line([straight], { type: 'tram', thin: true, kind: '21' });
  assert.ok(isCity(tram)); assert.ok(!isCity(line([straight]))); assert.ok(isCity(line([straight], { kind: '21' }))); assert.ok(isCity(line([straight], { type: 'tokyo' })));
  const r = routeFor(tram, graphOf([way(1, track([0, 8], [10000, 8]), { railway: 'tram' })]), none);
  assert.equal(r.source, 'osm'); assert.ok(isOn(r.pieces, at(5000, 8), 1)); assert.ok(r.stats.drift <= 10);
});
test('a city line falls back to the official route, with the reason', () => {
  const tram = line([straight], { type: 'tram', thin: true, kind: '21', stations: [stop('端', 9900)] });
  for (const [ways, why] of [
    [[], /no unbroken track/],
    [[way(1, track([0, 0], [4000, 0])), way(2, track([6000, 0], [10000, 0]))], /no unbroken track for 2\.\d of 10\.0 km/],
    [[way(1, track([0, 0], ...Array.from({ length: 19 }, (_, i) => [500 * (i + 1), i % 2 ? 0 : 280]), [10000, 0]))], /length .* differs by \d/],
  ]) {
    const r = routeFor(tram, graphOf(ways), none);
    assert.equal(r.source, 'official'); assert.match(r.why, why); about(km(r.pieces), 10, 0.01);
  }
});
test('the table wins over the rules', () => {
  const graph = graphOf([way(1, bulge(700, 50))]);
  const kept = routeFor(line([straight], { route: 'official', why: 'because' }), graph, none);
  assert.deepEqual([kept.source, kept.why], ['official', 'because']);
  assert.equal(routeFor(line([straight], { route: 'osm', why: 'because' }), graphOf([way(1, track([0, 8], [10000, 8]))]), none).source, 'osm');
});
test('track that is being built is never used, and the line\'s own track is cheapest', () => {
  const want = wantFor(line([straight]));
  assert.equal(want({ tags: { railway: 'construction', name: 'JR試験線' } }), Infinity);
  const own = want({ tags: { railway: 'rail', name: 'JR試験線' } });
  for (const t of [{ railway: 'rail', name: '別線' }, { railway: 'tram', name: 'JR試験線' }, { railway: 'rail', highspeed: 'yes', name: '新幹線' }, {}]) assert.ok(want({ tags: t }) > own);
});

// A branch leaves the main line at 5000 and goes north-east.
const branch = track([5000, 0], [5600, 150], [8000, 2500]);
for (const source of ['official', 'osm']) test(`pieces still share the junction exactly after simplifying: ${source}`, () => {
  // On the other map the branch starts from a second track, 6 m to the north.
  const ways = [way(1, track([0, 0], [10000, 0])), way(2, track([4700, 6], [5000, 6], [5600, 156], [8000, 2506]))];
  const r = routeFor(line([track([0, 0], [5000, 0]), track([5000, 0], [10000, 0]), branch], { route: source, why: 'test' }), graphOf(ways), none);
  assert.equal(r.pieces.length, 2); assert.equal(partsOf(r.pieces), 1); assert.equal(looseEnds(r.pieces).length, 3);
  assert.ok(r.pieces.flat().length < 20, 'not simplified'); assert.ok(isOn(r.pieces, at(8000, 2503)));
});
test('simplifyPieces keeps a junction that lies on a straight line', () => {
  const [a, b] = simplifyPieces([straight, branch], 10);
  assert.equal(a.length > 2 && a.some(p => p.join() === b[0].join()), true);
});
for (const source of ['official', 'osm']) test(`a closed loop stays one closed piece: ${source}`, () => {
  const ring = circle(2000), side = track([1950, -260], [1960, 0], [1950, 260]);
  const sections = [ring.slice(0, 20), ring.slice(19, 37), ring.slice(36)], r = routeFor(line([...sections, side], { loop: true, route: source, why: 'test' }), graphOf([way(1, circle(2005))]), none);
  assert.equal(r.pieces.length, 1); assert.deepEqual(r.pieces[0][0], r.pieces[0].at(-1)); about(km(r.pieces), 4 * Math.PI, 0.1);
  assert.throws(() => routeFor(line(sections.slice(1), { loop: true }), graphOf([]), none), /no closed loop/);
});
test('a depot spur goes through known.mjs, and an entry that fits nothing throws', () => {
  const sections = [track([0, 0], [5000, 0]), track([5000, 0], [10000, 0]), track([5000, 0], [5800, 200]), track([5800, 200], [6800, 900])], graph = graphOf([way(1, straight)]);
  assert.equal(routeFor(line(sections), graph, none).pieces.length, 2);
  const r = routeFor(line(sections), graph, { ...none, spurs: [{ line: 'Test Line', at: at(6800, 900) }, { line: 'Other Line', at: at(1, 1) }] });
  assert.equal(r.pieces.length, 1); about(km(r.pieces), 10, 0.01);
  assert.throws(() => routeFor(line(sections), graph, { ...none, spurs: [{ line: 'Test Line', at: at(6000, 900) }] }), /no track ends at/);
  // With `to` the track is cut there.
  about(km(piecesFrom([straight], { spurs: [{ at: at(10000), to: at(9010, 20) }] })), 9.01, 0.005);
});
test('a break in the official track is joined where known.mjs says so', () => {
  for (const gap of [5, 150]) {
    const list = [track([0, 0], [5000, 0]), track([5000 + gap, 0], [10000, 0])];
    const pieces = piecesFrom(list, { breaks: [{ from: at(5000), to: at(5000 + gap) }] });
    assert.equal(pieces.length, 1); about(km(pieces), 10, 0.01);
    if (gap > 30) assert.equal(partsOf(piecesFrom(list)), 2);
  }
  assert.throws(() => piecesFrom([straight], { breaks: [{ from: at(5000), to: at(0) }] }), /no section ends at/);
  assert.throws(() => piecesFrom([straight], { breaks: [{ from: at(0), to: at(0, 500) }] }), /no track at/);
  const open = circle(2000).slice(1), [ring] = piecesFrom([open], { breaks: [{ from: open[0], to: open.at(-1) }] });
  assert.deepEqual(ring[0], ring.at(-1));
});

// Up to a tip, back over a second leg to another tip, and on. The legs are close to each other near the tips.
const legs = [track([0, 0], [3000, 0], [3100, 0]), track([3000, 0], [1600, 160], [1500, 170]), track([1600, 160], [4600, 700])];
for (const source of ['official', 'osm']) test(`a switchback keeps all its legs and tips: ${source}`, () => {
  const ways = legs.map((points, i) => way(i + 1, points));
  const r = routeFor(line(legs, { route: source, why: 'test' }), graphOf(ways), none);
  assert.equal(partsOf(r.pieces), 1);
  for (const p of [at(1500), at(2300, 80), at(3100), at(1500, 170), at(4600, 700)]) assert.ok(isOn(r.pieces, p, 15), `${source}: ${p}`);
  about(km(r.pieces), 3.1 + 1.51 + 3.05, 0.2);
});
test('a middle leg that is near one track or the other all the way still joins them', () => {
  const up = track([-2000, 0], [1000, 0]), middle = track([1000, 0], [600, 45]), on = track([600, 45], [3000, 245]);
  const pieces = piecesFrom([up, middle, on]);
  assert.equal(partsOf(pieces), 1); assert.equal(pieces.length, 3);
});
test('a long branch is put on a shorter main line, and not the other way round', () => {
  // The two mapped tracks run side by side but don't connect.
  const main = [track([0, 0], [3000, 0]), track([3000, 0], [6000, 0])], long = track([3000, 0], [3600, 150], [15000, 9000]);
  const ways = [way(1, track([0, 0], [6000, 0])), way(2, track([2500, 6], [3000, 6], [3600, 156], [15000, 9006]))];
  const r = routeFor(line([...main, long], { route: 'osm', why: 'test' }), graphOf(ways), none);
  assert.equal(partsOf(r.pieces), 1); assert.equal(r.pieces.length, 2); assert.equal(looseEnds(r.pieces).length, 3);
});
test('two tracks side by side become one, and stay two where they part', () => {
  const side = (off, from = 3000, to = 6000) => [track([from, 0], [from + 100, off], [to - 100, off], [to, 0])];
  const main = [track([0, 0], [3000, 0]), track([3000, 0], [6000, 0]), track([6000, 0], [10000, 0])];
  assert.equal(piecesFrom([...main, ...side(20)]).length, 1);
  const apart = piecesFrom([...main, ...side(400)]);
  assert.equal(partsOf(apart), 1); assert.equal(looseEnds(apart).length, 2); assert.ok(isOn(apart, at(4500, 0)) && isOn(apart, at(4500, 400)));
  // A short side track 45 m away goes, unless a station is there.
  const short = [track([3000, 0], [3050, 55], [3300, 55], [3350, 0])], cut = [track([0, 0], [3000, 0]), track([3000, 0], [3350, 0]), track([3350, 0], [10000, 0])];
  assert.equal(piecesFrom([...cut, ...short]).length, 1);
  assert.ok(isOn(piecesFrom([...cut, ...short], { serve: [at(3150, 56)] }), at(3150, 55)));
});
test('a branch that left from the second track now leaves from the first', () => {
  const pieces = piecesFrom([track([0, 0], [3000, 0]), track([3000, 0], [6000, 0]), track([6000, 0], [10000, 0]),
    track([3000, 0], [3100, 15], [4500, 15]), track([4500, 15], [5900, 15], [6000, 0]), track([4500, 15], [5000, 200], [5000, 3000])]);
  assert.equal(pieces.length, 2); assert.equal(partsOf(pieces), 1); assert.equal(looseEnds(pieces).length, 3);
});
test('a short dead end beyond a junction goes', () => {
  const pieces = piecesFrom([track([0, 0], [5000, 0]), track([5000, 0], [5150, 0]), track([5000, 0], [5600, 200], [9000, 3000])]);
  assert.equal(pieces.length, 1); assert.equal(looseEnds(pieces).length, 2);
});
test('a short dead end stays where trains turn back', () => {
  // The way round is smooth, but trains go to the end of the stub and back.
  const sections = [track([0, 0], [5000, 0]), track([5000, 0], [5300, 0]), track([5000, 0], [5600, 120], [9000, 3000])], graph = graphOf(sections.map((points, i) => way(i, points)));
  const known = { ...none, tips: [{ line: 'Test Line', at: at(5300) }] };
  assert.equal(looseEnds(routeFor(line(sections), graph, none).pieces).length, 2);
  for (const route of ['official', 'osm']) assert.ok(looseEnds(routeFor(line(sections, { route, why: 'test' }), graph, known).pieces).some(p => metres(p, at(5300)) < 2), route);
  assert.throws(() => routeFor(line(sections), graph, { ...none, tips: [{ line: 'Test Line', at: at(5200) }] }), /no track ends at/);
});
test('small zigzags go and a switchback stays', () => {
  const p = dropZigzags(draw([[0, 0], [500, 0], [490, 1], [1000, 0]]));
  about(lengthOf(p), 1000, 0.5);
  const slip = draw([[0, 0], [500, 0], [490, 1], [1000, 0]]);
  assert.deepEqual(piecesFrom([slip]), [dropZigzags(slip)]);
  assert.equal(dropZigzags(legs[0].concat(legs[1])).length, legs[0].length + legs[1].length);
});
test('a section\'s end that touches the middle of another section is a junction', () => {
  const pieces = piecesFrom([draw([[0, 0], [10000, 0]]), track([5000, 0], [5000, 3000])]);
  assert.equal(partsOf(pieces), 1); assert.equal(looseEnds(pieces).length, 3);
});

test('trackAlong fills a break with the piece and says how much', () => {
  const r = trackAlong(graphOf([way(1, track([0, 5], [4500, 5])), way(2, track([5500, 5], [10000, 5]))]), straight);
  assert.ok(r.missing >= 999 && r.missing < 2600, String(r.missing)); about(lengthOf(r.points), 10000, 5);
  about(trackAlong(graphOf([]), straight).missing, 10000, 1);
});
test('trackAlong does not follow another line away from a station', () => {
  // The mapped main track passes the station 200 m away. The track through the station is dear and doesn't connect.
  const ways = [way(1, track([0, 0], [3000, 0], [3500, 200], [5500, 200], [6000, 0], [10000, 0])), way(2, track([2900, 8], [6100, 8]))];
  const graph = graphOf(ways), want = w => w.id === 2 ? 100 : 1, away = r => nearest(at(4500), r.points).metres;
  assert.ok(away(trackAlong(graph, straight, { want, serve: [at(4500)] })) < 20); assert.ok(away(trackAlong(graph, straight, { want })) > 150);
});
test('a route that misses a station is not used', () => {
  const r = routeFor(line([straight], { stations: [stop('中央', 4400, 0), stop('端', 100)], type: 'tram', thin: true, kind: '21' }), graphOf([way(1, bulge(800, 140))]), none);
  assert.ok(isOn(r.pieces, at(4400, 0), 100) && isOn(r.pieces, at(9900)));
});
test('a line that goes on over another line\'s track ends on that line\'s route', () => {
  const main = line([track([0, 0], [5000, 0]), track([5000, 0], [10000, 0])], { en: 'Main Line', route: 'osm', why: 'test' });
  const own = line([branch], { en: 'Branch Line', shares: ['Main Line'], stations: [{ ...stop('西', 100), on: 'Main Line' }] });
  const [m, b] = routesFor([main, own], graphOf([way(1, track([0, -25], [10000, -25]))]), none);
  assert.deepEqual([m.source, b.source], ['osm', 'official']);
  const start = b.pieces[0].find(p => metres(p, at(5000)) < 60);
  assert.ok(nearest(start, m.pieces[0]).metres < 1);
});
test('the order and direction of the sections make no difference', () => {
  const list = [track([0, 0], [5000, 0]), track([5000, 0], [10000, 0]), branch, track([5000, 0], [5800, -300], [6200, -300], [7000, 0]), ...legs.map(l => l.map(([x, y]) => [x, y + 0.1]))];
  const first = piecesFrom(list);
  assert.deepEqual(piecesFrom(list.map(s => s.toReversed()).reverse()), first);
  assert.deepEqual(piecesFrom([...list.slice(3), ...list.slice(0, 3)]), first);
});

test('the report lists far track ends, and what is missing or stale in known.mjs', () => {
  const entry = line([straight], { stations: [stop('西', 100), stop('中央', 9000)] }), routes = routesFor([entry], graphOf([way(1, straight)]), none);
  const known = { breaks: [], spurs: [], tips: [], trackEnds: [] }, end = { line: 'Test Line', at: at(10000, 10), why: 'It goes on to the harbour.' };
  assert.match(problemsOf([entry], routes, known).join(), /Test Line: the track ends at 139\.\d+, 35\.\d+, 1000 m from 中央/);
  assert.deepEqual(problemsOf([entry], routes, { ...known, trackEnds: [end] }), []);
  assert.match(problemsOf([entry], routes, { ...known, trackEnds: [end, { ...end, at: at(0) }] }).join(), /no far track end/);
  assert.match(problemsOf([entry], routes, { ...known, trackEnds: [end], spurs: [{ line: 'Old Line', at: at(0) }] }).join(), /Old Line is not a line/);
  const text = reportText([entry], routes, []);
  assert.match(text, /\| Long lines \| official \| 1 \|/); assert.match(text, /\| Test Line \| official \| 0\.0 \|/);
});
test('known.mjs names lines of the map and gives a reason for everything', () => {
  for (const k of [...breaks, ...spurs, ...tips, ...trackEnds]) { assert.ok(lines.some(l => l.en === k.line), k.line); assert.match(k.why, /^[A-Z].*\.$/); }
  for (const l of lines) if (l.route || l.why) assert.ok(['official', 'osm'].includes(l.route) && l.why, l.en);
});

test('a loop that ends on its own line still does on another track', () => {
  // The line runs 6 km, goes round a ring of 1 km radius and ends on itself.
  const spots = [...Array.from({ length: 120 }, (_, i) => [i * 50 - 6000, 0]), ...Array.from({ length: 81 }, (_, i) => { const a = -Math.PI / 2 + i / 80 * 2 * Math.PI; return [1000 * Math.cos(a), 1000 + 1000 * Math.sin(a)]; })];
  const piece = draw(spots), route = draw(spots.map(([x, y]) => [x, y + 10]));
  piece[piece.length - 1] = piece[120].slice(); route[route.length - 1] = at(-5, 22);
  assert.equal(looseEnds([piece]).length, 1);
  for (const [r, p] of [[route, piece], [route.toReversed(), piece.toReversed()]]) {
    const pieces = meetLike([r], [p]);
    assert.equal(looseEnds(pieces).length, 1); about(km(pieces), 6 + 2 * Math.PI, 0.05);
  }
});
test('a piece whose junction goes with a short link is put on the track beside it', () => {
  // The second track of the main line starts with it and goes. The line from the west passes 34 m away and met that second track.
  const main = track([450, 34], [1000, 25], [9000, 0]), second = track([450, 34], [1000, 0], [2000, -5], [3000, 18.75]), west = track([0, 0], [450, 0], [1000, 0]);
  const pieces = piecesFrom([main, second, west]);
  assert.equal(partsOf(pieces), 1); assert.deepEqual(looseEnds(pieces).map(String).sort(), [at(0), at(9000)].map(String).sort());
});
test('trackStops finds where track ends, also where two tracks begin side by side', () => {
  const stops = trackStops([track([0, 0], [1000, 20], [2000, 0]), track([0, 0], [1000, -20], [2000, 0]), track([2000, 0], [5000, 0]), track([2000, 0], [3000, 900])]);
  assert.deepEqual(stops.map(String).sort(), [at(0), at(5000), at(3000, 900)].map(String).sort());
});
test('an end on the open track is put on the line it joins, and an end at a station stays', () => {
  const main = line([track([0, 0], [5000, 0]), track([5000, 0], [10000, 0])], { en: 'Main Line', route: 'osm', why: 'test' }), graph = graphOf([way(1, track([0, -20], [10000, -20]))]);
  for (const [x, joins] of [[7000, true], [5050, false]]) {
    const [m, b] = routesFor([main, line([branch], { en: 'Branch Line', stations: [stop('北', x, x === 7000 ? 1500 : 0)] })], graph, none);
    assert.equal(nearest(b.pieces[0].find(p => metres(p, at(5000)) < 60), m.pieces[0]).metres < 1, joins);
  }
  const far = routesFor([main, line([branch], { en: 'Branch Line' })], graphOf([way(1, track([0, -45], [10000, -45]))]), none);
  assert.ok(nearest(far[1].pieces[0][0], far[0].pieces[0]).metres > 40);
});
test('the distance from the source is measured again after an end moved', () => {
  const osm = { route: 'osm', why: 'test' }, main = line([track([0, 0], [5000, 0]), track([5000, 0], [10000, 0])], { en: 'Main Line', ...osm }), own = line([branch], { en: 'Branch Line', shares: ['Main Line'] });
  const [, b] = routesFor([main, own], graphOf([way(1, track([0, -50], [10000, -50]))]), none);
  about(routeFor(own, graphOf([]), none).stats.drift, 0, 10); about(b.stats.drift, 30, 15);      // between the two lines
});
test('the report finds ends that came apart and track that two lines draw', () => {
  const known = { breaks: [], spurs: [], tips: [], trackEnds: [] }, graph = graphOf([]);
  const problems = (entries, change = () => {}) => { const routes = routesFor(entries, graph, none); change(routes); return problemsOf(entries, routes, known).join('\n'); };
  const loop = line([track([0, 0], [10000, 0]), track([5000, 0], [5000, 2000])], { stations: [stop('西', 0), stop('東', 10000), stop('北', 5000, 2000)] });
  assert.equal(problems([loop]), '');
  const cut = r => { r[0].pieces = [track([0, 0], [10000, 0]), track([5020, 300], [5000, 2000])]; r[0].stats.looseEnds = looseEnds(r[0].pieces); };
  assert.match(problems([loop], cut), /ends at .*, where the official track goes on/);
  const pair = line([track([0, 0], [10000, 0]), track([2000, 20], [4000, 900])], { stations: [stop('西', 0), stop('東', 10000), stop('北', 4000, 900)] });
  const beside = r => { r[0].pieces = [track([0, 0], [10000, 0]), track([2000, 20], [4000, 900])]; r[0].stats.looseEnds = looseEnds(r[0].pieces); };
  assert.match(problems([pair], beside), /20\.0 m beside other track/);
  const short = [track([0, 0], [1000, 0]), track([1000, 0], [4000, 0]), track([4000, 0], [10000, 0])], long = [track([0, 0], [10000, 0])];
  assert.match(problems([line(short), line(long, { en: 'Other Line' })]), /Test Line and Other Line both draw 10\.0 km of the same track/);
});
