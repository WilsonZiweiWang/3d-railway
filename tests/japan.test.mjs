import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { assign } from '../tools/japan/assign.mjs';
import { COUNTS, countRows, takeRows } from '../tools/japan/counts.mjs';
import { FOLDER, readOfficial } from '../tools/japan/official.mjs';
import { changes } from '../tools/japan/tables/changes.mjs';
import { leftOut } from '../tools/japan/tables/left-out.mjs';
import { lines } from '../tools/japan/tables/lines.mjs';
import { newStations, openings, renamedStations } from '../tools/japan/tables/openings.mjs';
import { systems } from '../tools/japan/tables/systems.mjs';

// A small made-up country. Stations lie on a flat row, 0.01 degrees (about 900 m) apart, each with a platform 0.002 degrees long.
const round = n => Math.round(n * 1e5) / 1e5;
const station = (operator, line, name, x, y = 35) => ({ operator, line, name, code: name + line, group: name, at: [round(x), y], points: [[round(x - 0.001), y], [round(x + 0.001), y]] });
// The official records of one line: `names` from west to east, the first at x.
function official(operator, line, names, x = 139, y = 35) {
  const stations = names.map((n, i) => station(operator, line, n, x + i * 0.01, y)), sections = [];
  stations.forEach((s, i) => {
    sections.push({ operator, line, kind: '12', owner: '4', points: s.points });
    if (i) sections.push({ operator, line, kind: '12', owner: '4', points: [stations[i - 1].points[1], s.points[0]] });
  });
  return { sections, stations };
}
const both = (...lists) => ({ sections: lists.flatMap(l => l.sections), stations: lists.flatMap(l => l.stations) });
const entry = (en, ...take) => ({ en, ja: en, zh: en, type: 'cr', take });
const names = line => line.stations.map(s => s.name).sort();
const row = official('JR', 'North Line', ['A', 'B', 'C', 'D']);
const has = (problems, ...words) => assert.ok(problems.some(p => words.every(w => p.includes(w))), JSON.stringify(problems));

test('a whole line gets all its stations and sections', () => {
  const { lines, problems } = assign(row, [entry('North', { operator: 'JR', line: 'North Line' })], []);
  assert.deepEqual(problems, []);
  assert.equal(lines[0].en, 'North');
  assert.deepEqual(names(lines[0]), ['A', 'B', 'C', 'D']);
  assert.equal(lines[0].sections.length, row.sections.length);
});
test('a split at a station puts that station on both parts and draws no track twice', () => {
  const { lines, problems } = assign(row, [
    entry('West', { operator: 'JR', line: 'North Line', from: 'A', to: 'B' }),
    entry('East', { operator: 'JR', line: 'North Line', from: 'B', to: 'D' })], []);
  assert.deepEqual(problems, []);
  assert.deepEqual(names(lines[0]), ['A', 'B']); assert.deepEqual(names(lines[1]), ['B', 'C', 'D']);
  // The two parts meet in the middle of B, and the track beyond the middle of A and D stays with its line.
  const xs = line => line.sections.flatMap(s => s.points.map(p => p[0]));
  assert.equal(Math.min(...xs(lines[0])), 138.999); assert.equal(Math.max(...xs(lines[0])), 139.01);
  assert.equal(Math.min(...xs(lines[1])), 139.01); assert.equal(Math.max(...xs(lines[1])), 139.031);
});
test('a section used twice is a problem, unless the line may overlap', () => {
  const whole = entry('North', { operator: 'JR', line: 'North Line' }), part = entry('Part', { operator: 'JR', line: 'North Line', from: 'B', to: 'C' });
  has(assign(row, [whole, part], []).problems, 'JR', 'North Line', 'North', 'Part', 'B');
  const { lines, problems } = assign(row, [whole, { ...part, overlap: true }], []);
  assert.deepEqual(problems, []);
  assert.deepEqual(names(lines[1]), ['B', 'C']);
});
test('a line or stretch that nobody takes is a problem', () => {
  has(assign(row, [], []).problems, 'JR', 'North Line');
  has(assign(row, [entry('West', { operator: 'JR', line: 'North Line', from: 'A', to: 'B' })], []).problems, 'JR', 'North Line', 'C');
});
test('a missing stretch between two taken stations is a problem', () => {
  has(assign(row, [
    entry('West', { operator: 'JR', line: 'North Line', from: 'A', to: 'B' }),
    entry('East', { operator: 'JR', line: 'North Line', from: 'C', to: 'D' })], []).problems, 'JR', 'North Line', 'B', 'C');
});
test('what is left out is not a problem', () => {
  const why = { why: 'Closed.', source: 'https://example.com/' };
  assert.deepEqual(assign(row, [], [{ operator: 'JR', line: 'North Line', ...why }]).problems, []);
  const { lines, problems } = assign(row, [entry('West', { operator: 'JR', line: 'North Line', from: 'A', to: 'B' })],
    [{ operator: 'JR', line: 'North Line', from: 'B', to: 'D', ...why }]);
  assert.deepEqual(problems, []); assert.deepEqual(names(lines[0]), ['A', 'B']);
  const closed = assign(row, [entry('North', { operator: 'JR', line: 'North Line' })], [{ operator: 'JR', line: 'North Line', stations: ['C'], ...why }]);
  assert.deepEqual(closed.problems, []); assert.deepEqual(names(closed.lines[0]), ['A', 'B', 'D']);
  has(assign(row, [entry('North', { operator: 'JR', line: 'North Line' })], [{ operator: 'JR', line: 'North Line' }]).problems, 'JR', 'North Line', 'North');
});
test('unknown names are problems', () => {
  const take = t => assign(row, [entry('North', { operator: 'JR', line: 'North Line', ...t })], []).problems;
  has(take({ from: 'X', to: 'D' }), 'JR', 'North Line', 'X');
  has(take({ from: 'A', to: 'D', via: ['Y'] }), 'JR', 'North Line', 'Y');
  has(take({ from: 'A' }), 'JR', 'North Line', 'to');
  has(assign(row, [entry('South', { operator: 'JR', line: 'South Line' })], []).problems, 'JR', 'South Line');
  has(assign(row, [entry('North', { operator: 'JR', line: 'North Line' })], [{ operator: 'JR', line: 'North Line', stations: ['Z'] }]).problems, 'Z');
});
test('via settles a choice of ways', () => {
  // B to C also goes round by E.
  const e = station('JR', 'North Line', 'E', 139.015, 35.01), b = row.stations[1].points[1], c = row.stations[2].points[0];
  const loop = both(row, { stations: [e], sections: [e.points, [b, e.points[0]], [e.points[1], c]].map(points => ({ operator: 'JR', line: 'North Line', points })) });
  const direct = entry('Direct', { operator: 'JR', line: 'North Line', from: 'A', to: 'D' });
  has(assign(loop, [direct], []).problems, 'JR', 'North Line', 'E');
  const round = { ...entry('Round', { operator: 'JR', line: 'North Line', from: 'A', to: 'D', via: ['E'] }), overlap: true };
  const { lines, problems } = assign(loop, [direct, round], []);
  assert.deepEqual(problems, []);
  assert.deepEqual(names(lines[0]), ['A', 'B', 'C', 'D']); assert.deepEqual(names(lines[1]), ['A', 'B', 'C', 'D', 'E']);
});
test('a line finds its own track where two lie side by side', () => {
  // A second track from A to D, 100 m to the north, with platforms of its own at A and D.
  const north = [['A', 139], ['D', 139.03]].map(([n, x]) => ({ ...station('JR', 'North Line', n, x, 35.001) }));
  const side = [...north.map(s => s.points), [north[0].points[1], north[1].points[0]], [north[0].points[0], row.stations[0].points[0]]].map(points => ({ operator: 'JR', line: 'North Line', points }));
  const { lines, problems } = assign(both(row, { stations: north, sections: side }), [
    entry('Local', { operator: 'JR', line: 'North Line', from: 'A', to: 'D', via: ['C'] }),
    entry('Express', { operator: 'JR', line: 'North Line', from: 'A', to: 'D' })], []);
  assert.deepEqual(problems, []);
  assert.deepEqual([...new Set(names(lines[1]))], ['A', 'D']);
  assert.ok(lines[1].sections.some(s => s.points === side[2].points));
});
test('the same station at both ends means all the track that connects to it', () => {
  const { lines, problems } = assign(both(row, official('JR', 'North Line', ['X', 'Y'], 139, 35.1)), [
    entry('North', { operator: 'JR', line: 'North Line', from: 'A', to: 'D' }), entry('Far', { operator: 'JR', line: 'North Line', from: 'X', to: 'X' })], []);
  assert.deepEqual(problems, []);
  assert.deepEqual(names(lines[1]), ['X', 'Y']);
});
test('a side track without stations goes with the line it leaves', () => {
  const b = row.stations[1].points[1], c = row.stations[2].points[0], d = row.stations[3].points[1];
  const extra = [[b, [139.015, 35.001], c], [d, [139.05, 35]]].map(points => ({ operator: 'JR', line: 'North Line', points }));
  const { lines, problems } = assign(both(row, { stations: [], sections: extra }), [
    entry('West', { operator: 'JR', line: 'North Line', from: 'A', to: 'B' }),
    entry('East', { operator: 'JR', line: 'North Line', from: 'B', to: 'D' })], []);
  assert.deepEqual(problems, []);
  assert.equal(lines[1].sections.filter(s => extra.some(x => x.points === s.points)).length, 2);
});
test('lines that share track: one draws it and both have the stations', () => {
  // The metro comes in from E and runs over the same track as the JR line from B to D.
  const metro = official('Metro', 'Line 1', ['E', 'F', 'B', 'C', 'D'], 138.99), shared = both(row, {
    stations: metro.stations.map(s => 'EF'.includes(s.name) ? { ...s, at: [s.at[0], 35.02] } : s),
    // E, F and the track between them, and the start of the track from F to B, are off the JR line.
    sections: metro.sections.map((s, i) => i < 3 ? { ...s, points: s.points.map(p => [p[0], 35.02]) } : i === 4 ? { ...s, points: [[s.points[0][0], 35.02], s.points[1]] } : s),
  });
  const north = entry('North', { operator: 'JR', line: 'North Line' }), one = entry('Line 1', { operator: 'Metro', line: 'Line 1' });
  has(assign(shared, [north, one], []).problems, 'North', 'Line 1', 'B', 'C', 'D');
  const { lines, problems } = assign(shared, [north, { ...one, shares: ['North'] }], []);
  assert.deepEqual(problems, []);
  assert.equal(lines[0].sections.length, row.sections.length); assert.equal(lines[1].sections.length, 4);
  assert.deepEqual(names(lines[1]), ['B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(lines[1].stations.map(s => s.on || '').sort(), ['', '', 'North', 'North', 'North']);
  has(assign(shared, [north, { ...one, shares: ['Other'] }], []).problems, 'Line 1', 'Other');
});
test('shared track is found by where it lies, not by how it is cut into sections', () => {
  // The express has one section from A to D and goes on to E; the local line has a station in between.
  const local = official('JR', 'North Line', ['A', 'B', 'C', 'D']), points = [...new Map(local.sections.flatMap(s => s.points).map(p => [p[0], p])).values()].sort((a, b) => a[0] - b[0]);
  const e = station('Metro', 'Express', 'E', 139.05), ends = [{ ...station('Metro', 'Express', 'A', 139) }, { ...station('Metro', 'Express', 'D', 139.03) }, e];
  const express = { stations: ends, sections: [points.slice(0, -1), [...points.slice(-2), e.points[0]], e.points].map(p => ({ operator: 'Metro', line: 'Express', points: p })) };
  const north = entry('North', { operator: 'JR', line: 'North Line' }), one = entry('Express', { operator: 'Metro', line: 'Express' });
  has(assign(both(local, express), [north, one], []).problems, 'North', 'Express', 'both draw');
  const { lines, problems } = assign(both(local, express), [north, { ...one, shares: ['North'] }], []);
  assert.deepEqual(problems, []);
  // Only the way from D's platform to E is left, and it still starts on the local line.
  const xs = lines[1].sections.flatMap(s => s.points.map(p => p[0]));
  assert.equal(Math.min(...xs), 139.031); assert.equal(Math.max(...xs), 139.051);
  assert.deepEqual(lines[1].stations.map(s => [s.name, s.on]), [['A', 'North'], ['D', 'North'], ['E', undefined]]);
  assert.equal(lines[0].sections.length, local.sections.length);
});
test('two lines that cross or lie side by side share no track', () => {
  const across = { stations: [station('Coast', 'Across', 'X', 139.015, 34.99), station('Coast', 'Across', 'Y', 139.015, 35.01)], sections: [{ operator: 'Coast', line: 'Across', points: [[139.015, 34.99], [139.015, 35.01]] }] };
  const beside = official('Coast', 'Beside', ['P', 'Q', 'R', 'S'], 139, 35.0001);
  const take = (en, line) => entry(en, { operator: 'Coast', line });
  assert.deepEqual(assign(both(row, across, beside), [entry('North', { operator: 'JR', line: 'North Line' }), take('Across', 'Across'), take('Beside', 'Beside')], []).problems, []);
});
test('a line can share a stretch of the same official line, and pass stations', () => {
  const { lines, problems } = assign(row, [entry('West', { operator: 'JR', line: 'North Line', from: 'A', to: 'C' }),
    { ...entry('East', { operator: 'JR', line: 'North Line', from: 'B', to: 'D' }), shares: ['West'] }], []);
  assert.deepEqual(problems, []);
  assert.deepEqual(lines[1].stations.map(s => [s.name, s.on]).sort(), [['B', 'West'], ['C', 'West'], ['D', undefined]]);
  const pass = { ...entry('North', { operator: 'JR', line: 'North Line' }), passes: ['C'] };
  has(assign(row, [pass], []).problems, 'JR', 'North Line', 'C', 'no other line');
  const branch = official('Coast', 'Branch', ['C', 'G'], 139.02);
  const passing = assign(both(row, branch), [pass, entry('Branch', { operator: 'Coast', line: 'Branch' })], []);
  assert.deepEqual(passing.problems, []); assert.deepEqual(names(passing.lines[0]), ['A', 'B', 'D']);
  has(assign(row, [{ ...entry('North', { operator: 'JR', line: 'North Line' }), passes: ['Z'] }], []).problems, 'North', 'Z');
});
test('a junction station may be drawn by both lines', () => {
  const branch = official('Coast', 'Branch', ['D', 'G'], 139.03);
  assert.deepEqual(assign(both(row, branch), [entry('North', { operator: 'JR', line: 'North Line' }), entry('Branch', { operator: 'Coast', line: 'Branch' })], []).problems, []);
});
test('without sections only names and stations are checked', () => {
  const list = { stations: row.stations.map(({ operator, line, group, name }) => ({ operator, line, group, name })) };
  const north = entry('North', { operator: 'JR', line: 'North Line' });
  const whole = assign(list, [north], []);
  assert.deepEqual(whole.problems, []); assert.equal(whole.lines[0].sections, undefined); assert.equal(whole.lines[0].stations.length, 4);
  has(assign(list, [], []).problems, 'JR', 'North Line');
  has(assign(list, [entry('West', { operator: 'JR', line: 'North Line', from: 'A', to: 'X' })], []).problems, 'X');
  has(assign(list, [north, entry('Again', { operator: 'JR', line: 'North Line' })], []).problems, 'North', 'Again');
});

// The tables themselves.
const LAYERS = ['hsr', 'cr', 'icr'];
test('every line has three names, and a layer or system that exists', () => {
  for (const l of lines) {
    for (const k of ['en', 'ja', 'zh']) assert.ok(typeof l[k] === 'string' && l[k].trim() === l[k] && l[k], `${l.en}: ${k}`);
    for (const f of ['services', 'alsoCalled']) if (l[f]) for (const k of ['en', 'ja', 'zh']) assert.ok(l[f][k], `${l.en}: ${f}.${k}`);
    assert.ok(LAYERS.includes(l.type) || systems[l.type], `${l.en}: ${l.type}`);
    assert.doesNotMatch(l.zh + (l.services?.zh ?? ''), /[\u3040-\u30fa\u30fc-\u30ff]/, l.en);
  }
});
test('English names are the ones passengers see, without long-vowel marks, and each is used once', () => {
  assert.deepEqual(lines.map(l => l.en).filter((n, i, all) => all.indexOf(n) !== i), []);
  for (const { en } of lines) {
    assert.doesNotMatch(en, /^(Line|No\.?) ?\d+ .*Line$/);
    assert.match(en, /^[\x20-\x7e]+$/);
  }
});
test('only the Yamanote Line draws track of other lines', () => assert.deepEqual(lines.filter(l => l.overlap).map(l => l.en), ['Yamanote Line']));
test('every system has lines, three names, a colour of its own and a place', () => {
  for (const [key, s] of Object.entries(systems)) {
    assert.ok(lines.some(l => l.type === key), key);
    for (const k of ['en', 'ja', 'zh']) assert.ok(s.city[k] && s.name[k], `${key}: ${k}`);
    assert.match(s.color, /^#[0-9a-f]{6}$/);
    assert.ok(s.at[0] > 122 && s.at[0] < 146 && s.at[1] > 24 && s.at[1] < 46 && s.distance >= 40, key);
  }
  for (const f of [s => s.color, s => s.city.en, s => s.city.ja, s => s.city.zh, s => s.name.en]) assert.equal(new Set(Object.values(systems).map(f)).size, Object.keys(systems).length);
});

const rows = fs.readFileSync(new URL('../tools/japan/official.tsv', import.meta.url), 'utf8').trim().split('\n').map(r => r.split('\t'));
test('every official line is on the map or left out for a reason, and every station of a line that is not split', () => {
  assert.deepEqual(assign({ stations: rows.map(([operator, line, group, name]) => ({ operator, line, group, name })) }, lines, leftOut).problems, []);
  for (const x of leftOut) assert.ok(x.why && /^https:\/\//.test(x.source), `${x.operator} ${x.line}`);
});
// official.tsv doesn't show which part of a split line has a station. line-stations.tsv, made from the full data, does.
const counts = fs.readFileSync(COUNTS, 'utf8').trimEnd().split('\n');
test('no line is dropped or shortened without a new count of its stations', () => {
  assert.deepEqual(lines.flatMap(takeRows), counts.map(r => r.slice(0, r.lastIndexOf('\t'))), 'run node tools/japan/counts.mjs');
  const sum = new Map();
  for (const r of counts) { const [en, operator, line, , n] = r.split('\t'), pair = operator + ' ' + line; assert.ok(n > 0, en); sum.set(pair, (sum.get(pair) ?? 0) + Number(n)); }
  for (const pair of new Set(rows.map(r => r[0] + ' ' + r[1]))) {
    const out = leftOut.filter(x => x.operator + ' ' + x.line === pair), closed = out.flatMap(x => x.stations ?? []);
    for (const l of lines) if (l.passes && l.take.some(t => !t.from && t.operator + ' ' + t.line === pair)) closed.push(...l.passes);      // assign checks that another line has them
    if (out.some(x => !x.stations)) continue;
    const all = new Set(rows.filter(r => r[0] + ' ' + r[1] === pair && !closed.includes(r[3])).map(r => r[2])).size;
    assert.ok((sum.get(pair) ?? 0) >= all, `${pair}: ${sum.get(pair) ?? 0} of ${all} stations are on a line`);
  }
});
const downloads = new URL('../downloads/japan/', import.meta.url);
test('every official section is on the map once, and the counts of stations are right', { skip: !fs.existsSync(new URL(FOLDER, downloads)) && 'needs the downloads' }, () => {
  const { lines: assigned, problems } = assign(readOfficial(fileURLToPath(downloads)), lines, leftOut);
  assert.deepEqual(problems, []);
  assert.deepEqual(countRows(assigned), counts);
});

test('changes name lines of the map, with a date and a source', () => {
  for (const c of changes) {
    for (const n of c.lines) assert.ok(lines.some(l => l.en === n), n);
    assert.ok(['suspended', 'resumed', 'opened', 'renamed', 'transferred', 'changed', 'planned'].includes(c.kind), c.kind);
    assert.match(c.date, c.kind === 'planned' ? /^(\d{4}(-\d\d){0,2})?$/ : /^\d{4}-\d\d(-\d\d)?$/);
    assert.ok(c.kind === 'planned' || c.date <= '2026-12-19', c.text);
    assert.match(c.text, /^[A-Z].*\.$/); assert.match(c.source, /^https:\/\//);
  }
});
test('what opened in 2026 fits the lines it belongs to', () => {
  const has = (line, name) => lines.find(l => l.en === line)?.take.some(t => rows.some(r => r[0] === t.operator && r[1] === t.line && r[3] === name));
  for (const o of openings) assert.ok(!o.extends || lines.some(l => l.en === o.extends), o.en);
  for (const s of newStations) {
    for (const n of s.between) assert.ok(has(s.line, n), `${s.line}: ${n}`);
    assert.ok(!has(s.line, s.ja), s.ja);
  }
  for (const s of renamedStations) assert.ok(has(s.line, s.was) && !has(s.line, s.ja), `${s.line}: ${s.was}`);
  for (const s of [...newStations, ...renamedStations]) { assert.ok(s.ja && s.en && s.zh); assert.match(s.opened ?? s.renamed, /^2026-\d\d-\d\d$/); assert.match(s.source, /^https:\/\//); }
});
