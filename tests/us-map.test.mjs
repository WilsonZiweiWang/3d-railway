// Checks the generated map of the United States against the tables it is made from. Needs no downloads: what only the sources can tell, such
// as whether a correction still fits them, tools/us/build.mjs checks when it builds the map.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm';
import { encode, lengthOf, metres, nearest } from '../tools/routes/geo.mjs';
import { offLand, within } from '../tools/routes/land.mjs';
import { angle, lookFrom } from '../tools/routes/trace.mjs';
import { assign } from '../tools/us/assign.mjs';
import { unmoveInset } from '../tools/us/outlines.mjs';
import { buildings } from '../tools/us/tables/building.mjs';
import * as known from '../tools/us/tables/known.mjs';
import { leftOut } from '../tools/us/tables/left-out.mjs';
import { lines as table } from '../tools/us/tables/lines.mjs';
import { insets } from '../tools/us/tables/outlines.mjs';

const AT_STOP = 50, GAP = 2000, ROUNDING = 5;   // metres; points are in steps of 0.00001 degree, so a section can come out a little longer
const NAMED = 50, THERE = 150;                  // how far the `near` of an entry may be from what it names, and an end or a turn from its entry
const STRAIGHT = 10;                            // points this close to a straight line are on it
const TURN = 30;                                // degrees between the two sides where a line turns back, as in tools/us/routes.mjs

const context = vm.createContext({ URLSearchParams });
vm.runInContext(fs.readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8') + ';globalThis.R = RailMaps', context);
vm.runInContext(fs.readFileSync(new URL('../data/us/map.js', import.meta.url), 'utf8'), context);
const R = context.R, real = JSON.parse(JSON.stringify(R.get('us')));
const official = fs.readFileSync(new URL('../tools/us/official.tsv', import.meta.url), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => { const [agency, route] = l.split('\t'); return { agency, route }; });

const called = l => `${l.name ?? l.en} (${l.type})`, spot = p => `${p[0].toFixed(5)}, ${p[1].toFixed(5)}`;
const same = l => k => k.type === l.type && k.en === l.name;

// The map in true places, that is with the insets moved back: lines [{type, name, parts: [{points, track}], stops: [{name, at}]}], track being
// the number of a shared track; stations [{name, at}] and the rings of the outlines.
function truly(map) {
  const frames = insets.map(i => ({ ...i, box: map.insets.find(f => f.name === i.name).box }));
  const back = p => { const frame = frames.find(f => within(p, f.box)); return frame ? unmoveInset(p, frame) : p; };
  const tracks = map.tracks.map(t => R.decodePath(t).map(back));
  return {
    lines: map.lines.map(l => ({
      type: l.type, name: l.name, parts: [l.path].flat().map(p => typeof p === 'number' ? { points: tracks[p], track: p } : { points: R.decodePath(p).map(back) }),
      stops: l.stops.map(s => ({ name: map.places[Array.isArray(s) ? s[0] : s][2], at: back([...R.stopAt(s, map.places)]) })),
    })),
    stations: Object.values(map.places).map(p => ({ name: p[2], at: back([p[0], p[1]]) })),
    rings: map.areas.list.flatMap(a => a.outlines.map(ring => R.decodeBorder(ring, map.outlineUnit).map(back))),
  };
}
const away = (p, line) => Math.min(...line.parts.map(part => nearest(p, part.points).metres));

const offLine = ({ lines }) => lines.flatMap(l => l.stops.map(s => ({ ...s, d: away(s.at, l) })).filter(s => s.d > AT_STOP).map(s => `${s.name} is ${Math.round(s.d)} m from ${called(l)}`));

// Finds points that are missing, not a break that the build bridged by a straight section: it puts points under 2 km apart on those. Such a
// section only straightProblems of tools/us/sources.mjs sees, when the map is built.
function gapProblems({ lines }) {
  const found = new Set(), used = new Set();
  for (const l of lines) for (const { points } of l.parts) for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], d = metres(a, b);
    if (d <= GAP + ROUNDING) continue;
    const fits = known.gaps.filter(k => k.why && same(l)(k) && nearest(k.near, [a, b]).metres <= NAMED);
    for (const k of fits) used.add(k);
    if (!fits.length) found.add(`${called(l)}: a gap of ${Math.round(d)} m from ${spot(a)} to ${spot(b)}`);
  }
  return [...found, ...known.gaps.filter(k => !used.has(k)).map(k => `known.mjs: ${called(k)} has no gap at ${spot(k.near)}`)];
}

const sea = ({ rings, stations }) => offLand(rings, stations);
function landProblems(drawn) {
  const off = sea(drawn), fits = s => k => k.why && metres(k.at, s.at) <= NAMED;
  return [...off.filter(s => !known.offLand.some(fits(s))).map(s => `${s.name} at ${spot(s.at)} is ${Math.round(s.away)} m from land`),
    ...known.offLand.filter(k => !off.some(s => fits(s)(k))).map(k => `known.mjs: no station off the land at ${spot(k.at)}`)];
}

function coverageProblems({ lines }) {
  const id = l => `${l.type}\t${l.name ?? l.en}`, there = new Set(lines.map(id)), wanted = [...table, ...buildings.map(b => ({ type: 'uc', en: b.en }))], names = new Set(wanted.map(id));
  const services = l => (l.take ?? []).map(t => t.osm ? 'OpenStreetMap ' + (t.osm.name ?? t.osm.ref) : `${t.agency} ${t.route}`).join(', ');
  return [...assign({ services: official }, table, leftOut).problems,
    ...wanted.filter(l => !there.has(id(l))).map(l => `${called(l)} is not on the map${l.take ? `: ${services(l)}` : ''}`), ...lines.filter(l => !names.has(id(l))).map(l => `${called(l)} is in no table`)];
}

// Sections that a layer draws more than once: on two shared tracks, on a shared track and in a line's own path, or in the paths of two lines.
function twiceProblems({ lines }) {
  const sections = new Map(), used = new Set(), found = new Map();
  lines.forEach((l, i) => { for (const { points, track } of l.parts) for (let k = 1; k < points.length; k++) {
    const ends = [points[k - 1], points[k]], key = l.type + ' ' + ends.map(String).sort().join(' ');
    if (!sections.has(key)) sections.set(key, { ends, type: l.type, lines: new Set(), drawings: new Set() });
    const s = sections.get(key);
    s.lines.add(l.name); s.drawings.add(track === undefined ? `the path of ${l.name}, line ${i}` : `track ${track}`);
  } });
  for (const { ends, type, lines: names, drawings } of sections.values()) {
    if (drawings.size < 2) continue;
    const list = [...names].sort(), fits = known.twice.filter(k => k.why && k.type === type && k.lines.toSorted().join() === list.join() && ends.every(p => metres(p, k.near) <= k.within));
    for (const k of fits) used.add(k);
    const name = `${list.join(', ')} (${type})`, text = `${name}: ${[...drawings].sort().join(' and ')} draw the same track`;
    if (!fits.length) { const one = found.get(text) ?? { metres: 0, at: ends[0] }; one.metres += lengthOf(ends); found.set(text, one); }
  }
  return [...[...found].map(([text, { metres: d, at }]) => `${text} for ${Math.round(d)} m at ${spot(at)}`), ...known.twice.filter(k => !used.has(k)).map(k => `known.mjs: ${k.lines.join(', ')} (${k.type}) draw nothing twice at ${spot(k.near)}`)];
}

// The points of a line that lie as good as straight round the spot nearest to `near`, as far as they go.
function straightRound(near, points) {
  const flat = (a, b) => points.slice(a, b + 1).every(p => nearest(p, [points[a], points[b]]).metres <= STRAIGHT);
  let [from, to] = points.slice(1).reduce((best, _, i) => { const d = nearest(near, [points[i], points[i + 1]]).metres; return d < best.d ? { d, ends: [i, i + 1] } : best; }, { d: Infinity }).ends;
  for (let grew = true; grew;) {
    grew = false;
    if (from > 0 && flat(from - 1, to)) { from--; grew = true; }
    if (to + 1 < points.length && flat(from, to + 1)) { to++; grew = true; }
  }
  return points.slice(from, to + 1);
}
const turnsNear = (p, line) => line.parts.some(({ points }) => points.some((q, i) => i && i + 1 < points.length && metres(p, q) <= THERE && angle(q, lookFrom(points, i, -1), lookFrom(points, i, 1)) < TURN));
const endsNear = (p, line) => line.parts.some(({ points }) => [points[0], points.at(-1)].some(q => metres(p, q) <= THERE));

// What each entry of known.mjs did, seen on the map: track left out is not there, track added or accepted is. gaps, offLand and twice have
// their own checks. Each says what is wrong, or nothing.
const left = at => (lines, k) => lines.some(l => away(k[at], l) <= NAMED) && `it runs at ${spot(k[at])}, which should be left out`;
const kept = (at, far = () => NAMED) => (lines, k) => !lines.some(l => away(k[at], l) <= far(k)) && `it does not run at ${spot(k[at])}`;
const shown = {
  links: (lines, k) => !lines.some(l => [k.from, k.to].every(p => away(p, l) <= NAMED)) && `no line runs from ${spot(k.from)} to ${spot(k.to)}`,
  breaks: kept('to'),
  spurs: left('at'),
  overruns: left('at'),
  extensions: kept('to', () => THERE),
  runs: left('near'),
  shapes: () => null,
  fills: kept('near'),
  moved: (lines, k) => k.whole ? null : kept('near', k => k.most)(lines, k),
  turns: (lines, k) => !lines.some(l => turnsNear(k.near, l)) && `it does not turn back at ${spot(k.near)}`,
  straight: (lines, k) => !lines.some(l => l.parts.some(({ points }) => nearest(k.near, points).metres <= NAMED && lengthOf(straightRound(k.near, points)) > GAP)) && `no straight section over ${GAP} m at ${spot(k.near)}`,
  trackEnds: (lines, k) => !lines.some(l => endsNear(k.at, l)) && `it does not end at ${spot(k.at)}`,
  sources: (lines, k) => !lines.some(l => away(k.near, l) <= NAMED + (k.most ?? 0)) && `no line runs at ${spot(k.near)}`,
};
function knownProblems({ lines }) {
  const problems = [];
  for (const [list, entries] of Object.entries(known)) for (const k of entries) {
    const label = `known.mjs, ${list}: ${k.en ? called(k) : k.lines ? k.lines.join(', ') : spot(k.near ?? k.at ?? k.from)}`;
    if (!k.why) problems.push(`${label} has no reason`);
    const own = lines.filter(l => k.en ? same(l)(k) : !k.layer || l.type === k.layer);
    if (!own.length) { problems.push(`${label} is not a line on the map`); continue; }
    const wrong = shown[list]?.(own, k);
    if (wrong) problems.push(`${label}: ${wrong}`);
  }
  return problems;
}
const unchecked = Object.keys(known).filter(list => !shown[list] && !['gaps', 'offLand', 'twice'].includes(list));

const drawn = truly(real);
test('every station is within 50 m of each line that lists it', () => assert.deepEqual(offLine(drawn), []));
test('no line has a gap over 2 km in a piece, unless it is known', () => assert.deepEqual(gapProblems(drawn), []));
test('every station is on land or within 300 m of it, unless it is known', () => assert.deepEqual(landProblems(drawn), []));
test('every official service is on the map under its line, or left out for a reason with a source', () => assert.deepEqual(coverageProblems(drawn), []));
test('no layer draws the same track twice, unless it is known', () => assert.deepEqual(twiceProblems(drawn), []));
test('every correction in known.mjs has a reason and shows on the map', () => { assert.deepEqual(unchecked, []); assert.deepEqual(knownProblems(drawn), []); });
test('the Blue Line of Little Rock runs unbroken along Main Street', () => {
  const line = drawn.lines.find(l => l.type === 'littlerock' && l.name === 'Blue Line');
  for (const p of [[-92.26771, 34.7557], [-92.26773, 34.7554], [-92.26774, 34.7551]]) assert.ok(away(p, line) < 5, `${Math.round(away(p, line))} m at ${spot(p)}`);
});

// The checks find what is wrong with a copy of the map, and name it.
const broken = change => { const map = structuredClone(real); change(map); return truly(map); };
const names = (problems, ...words) => { assert.equal(problems.length, 1, JSON.stringify(problems)); for (const w of words) assert.ok(problems[0].includes(w), `${w}: ${problems[0]}`); };
test('a station moved 5 km into Lake Michigan is named, as off its line and off the land', () => {
  const [key, place] = Object.entries(real.places).find(([, p]) => p[2] === '95th/Dan Ryan');
  const at = [-87.515, 41.8], bad = broken(map => { map.places[key] = [...at, ...place.slice(2)]; });
  assert.ok(offLine(bad).length && offLine(bad).every(p => p.includes(place[2]) && p.includes('Red Line (cta)')), JSON.stringify(offLine(bad)));
  names(landProblems(bad), place[2], 'from land');
});
test('a line that is gone is named, with its services', () => {
  names(coverageProblems(broken(map => { map.lines = map.lines.filter(l => l.name !== 'Cardinal'); })), 'Cardinal (cr) is not on the map', 'Amtrak Cardinal');
});
test('a shared stretch copied into a line\'s own path is named, with the line and the track', () => {
  const line = real.lines.findIndex(l => l.name === 'Cardinal'), track = real.lines[line].path.find(p => typeof p === 'number');
  names(twiceProblems(broken(map => { const l = map.lines[line]; l.path = l.path.map(p => p === track ? map.tracks[track] : p); })), 'Cardinal', `track ${track} `);
});
test('points missing from a line are named as a gap', () => {
  const bad = broken(map => {
    const l = map.lines.find(l => l.name === 'Cardinal'), i = l.path.findIndex(p => typeof p === 'string' && lengthOf(R.decodePath(p)) > 20000), points = R.decodePath(l.path[i]);
    l.path[i] = encode([points[0], ...points.filter(p => metres(p, points[0]) > 5000)]);
  });
  names(gapProblems(bad), 'Cardinal (cr): a gap of');
});
test('an entry of a table that nothing needs, or without a reason, is named', () => {
  const without = { ...drawn, lines: drawn.lines.filter(l => l.name !== 'N Judah' && l.name !== 'California High-Speed Rail') };
  names(knownProblems(without).filter(p => p.includes('spurs')), 'N Judah (munimetro)', 'not a line on the map');
  assert.equal(gapProblems(without).length, known.gaps.length); assert.match(gapProblems(without)[0], /known\.mjs: California High-Speed Rail \(uc\) has no gap/);
  assert.match(assign({ services: official.filter(s => s.route !== 'CapeFLYER') }, table, leftOut).problems.join(), /no official service: .*CapeFLYER/);
  assert.match(assign({ services: official }, table, leftOut.map(x => x.route === 'CapeFLYER' ? { ...x, why: '' } : x)).problems.join(), /CapeFLYER is left out without a reason/);
});
test('lines run where they run now: the Red Line to MidAmerica, the Texas Eagle and the E Line on one way only', () => {
  const line = (type, name) => drawn.lines.find(l => l.type === type && l.name === name), stops = l => l.stops.map(s => s.name);
  assert.ok(stops(line('stlouis', 'Red Line')).some(n => n.startsWith('MidAmerica')));
  assert.ok(!stops(line('denver', 'E Line')).includes('Evans Station'));
  const eagle = line('cr', 'Texas Eagle');
  assert.ok(away([-97.08849, 32.81133], eagle) < 100); assert.ok(away([-97.06467, 32.74277], eagle) > 3000);
});
