import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { metres } from '../tools/routes/geo.mjs';
import { placesFor, textTables } from '../tools/japan/stations.mjs';
import { newStations } from '../tools/japan/tables/openings.mjs';
import { ranks } from '../tools/japan/tables/stations.mjs';

// A small made-up country. 0.01 degrees of latitude are 1112 m; of longitude, at 35 north, 911 m.
const M = 1 / 111195, north = n => 35 + n * M, east = n => 139 + n * M / Math.cos(35 * Math.PI / 180);
const at = (x, y = 0) => [east(x), north(y)];
const stop = (name, x, y = 0, more) => ({ operator: 'JR', line: 'L', name, group: name.padStart(6, '0'), at: at(x, y), ...more });
const line = (en, type, pieces, stations, more) => ({ en, type, take: [], pieces: pieces.map(p => p.map(([x, y]) => at(x, y))), stations, ...more });
const word = (name, x, y, en, more) => ({ lon: east(x), lat: north(y), tags: { name, ...(en && { 'name:en': en }), ...more } });
const NONE = { newStations: [], renamedStations: [], ranks: {}, english: {}, chinese: {} };
const place = (lines, tables) => placesFor(lines, [], { ...NONE, ...tables });
const key = name => 's' + name.padStart(6, '0');
const order = (l, others = []) => place([l, ...others]).stops[0].map(s => (Array.isArray(s) ? s[0] : s).replace(/^s0*/, ''));

test('a place sits on its busiest line, and a stop far from it has its own position', () => {
  const main = line('Main', 'cr', [[[0, 0], [5000, 0]]], [stop('A', 0, 12), stop('B', 2500), stop('C', 5000)]);
  const metro = line('Metro', 'tokyometro', [[[0, 430], [5000, 430]]], [stop('A', 10, 412)]);
  const tram = line('Tram', 'hakodate', [[[5000, 30], [5000, 900]]], [stop('C', 5000, 30)]);
  const { places, stops } = place([tram, metro, main]);
  assert.ok(metres(places[key('A')].at, at(0)) < 2, 'on the main line, not 12 m beside it');
  assert.deepEqual(stops[2], [key('A'), key('B'), key('C')]);
  assert.deepEqual(stops[0], [key('C')], '30 m away: a plain key');
  const [[k, lon, lat]] = stops[1];
  assert.equal(k, key('A')); assert.ok(metres([lon, lat], at(10, 430)) < 2, 'on its own line, not at its platform');
  assert.deepEqual(places[key('A')].lines, ['Metro', 'Main']);
});
test('the busiest line is the one of the highest level, then the one with the most stations', () => {
  const s = y => stop('A', 0, y), metro = line('Metro', 'osaka', [[[0, 0], [9000, 0]]], [s(0), stop('B', 3000), stop('C', 6000), stop('D', 9000)]);
  const short = line('Short', 'icr', [[[0, 100], [900, 100]]], [s(100)]), long = line('Long', 'icr', [[[0, 200], [3000, 200]]], [s(200), stop('E', 3000, 200)]);
  const fast = line('Fast', 'hsr', [[[0, 300], [900, 300]]], [s(300)]);
  const y = lines => Math.round((place(lines).places[key('A')].at[1] - 35) / M);
  assert.equal(y([metro, short, long]), 200); assert.equal(y([metro, short, long, fast]), 300); assert.equal(y([metro, short]), 100);
});
test('a station on track that another line draws is measured on that line', () => {
  const main = line('Main', 'cr', [[[0, 0], [4000, 0]]], [stop('A', 0), stop('B', 2000), stop('C', 4000)]);
  const branch = line('Branch', 'cr', [[[2000, 0], [2000, 3000]]], [stop('A', 0, 0, { on: 'Main' }), stop('B', 2000, 0, { on: 'Main' }), stop('X', 2000, 3000)]);
  assert.deepEqual(place([branch, main]).stops[0], [key('A'), key('B'), key('X')]);
});
test('stops follow the track: the main line first, then its branches from where they leave', () => {
  const stations = [stop('E', 4000), stop('Y', 2000, 2000), stop('A', 0), stop('D', 3000), stop('X', 2000, 1000), stop('B', 1000)];
  const tee = [[[0, 0], [2000, 0], [4000, 0]], [[2000, 2000], [2000, 0]]];
  assert.equal(order(line('L', 'cr', tee, stations)).join(''), 'ABDEXY');
  assert.equal(order(line('L', 'cr', tee, stations, { take: [{ operator: 'JR', line: 'L', from: 'E', to: 'A' }] })).join(''), 'EDBAXY');
});
test('a station where trains turn round comes where the line passes it', () => {
  // The line comes from A, ends at S, and goes back to B.
  const pieces = [[[0, 0], [2000, 0], [2300, 0]], [[2000, 0], [1000, 500], [0, 900]]];
  assert.equal(order(line('L', 'cr', pieces, [stop('A', 0), stop('S', 2300), stop('B', 0, 900), stop('M', 1000)])).join(''), 'AMSB');
});
test('a closed line has each station once', () => {
  const ring = [[[0, 0], [2000, 0], [2000, 2000], [0, 2000], [0, 0]]];
  assert.equal(order(line('L', 'cr', ring, [stop('A', 0), stop('C', 2000, 2000), stop('B', 2000), stop('D', 0, 2000), stop('A', 3)])).join(''), 'ABCD');
});
test('ranks: by hand, else Shinkansen stations and those with four lines, else the rest', () => {
  const s = [stop('A', 0), stop('B', 1000), stop('C', 2000), stop('D', 3000)], track = [[[0, 0], [3000, 0]]];
  const lines = [line('1', 'hsr', track, [s[0], s[1]]), line('2', 'cr', track, s), line('3', 'cr', track, s.slice(2)), line('4', 'cr', track, s.slice(2)), line('5', 'osaka', track, s.slice(3))];
  const { places } = place(lines, { ranks: { [key('A')]: ['A', 0] } });
  assert.deepEqual(Object.entries(places).map(([k, p]) => k.at(-1) + p.rank), ['A0', 'D2', 'B2', 'C3']);
});
test('stations that are new, renamed or moved', () => {
  const tables = { newStations: [{ line: 'Main', between: ['A', 'C'], group: '900001', ja: '新', en: 'New', zh: '新', at: at(1500, 8) }],
    renamedStations: [{ line: 'Main', was: 'C', ja: '丙', en: 'Hei', zh: '丙', at: at(2600) }] };
  const { places, stops } = place([line('Main', 'cr', [[[0, 0], [3000, 0]]], [stop('A', 0), stop('C', 3000)])], tables);
  assert.deepEqual(stops[0], [key('A'), 's900001', key('C')]);
  assert.deepEqual([places.s900001.en, places[key('C')].en, places[key('C')].ja], ['New', 'Hei', '丙']);
  assert.ok(metres(places[key('C')].at, at(2600)) < 2);
});

test('stations with one English name keep their own names', () => {
  const twoHonmachi = { a: { en: 'Honmachi', ja: '本町', zh: '本町' }, b: { en: 'Honmachi', ja: '本街', zh: '本街' }, c: { en: 'Honmachi', ja: '本町', zh: '本町' } };
  const t = textTables(twoHonmachi, 'ja');
  assert.equal(t.places.Honmachi, '本町'); assert.deepEqual(t.placeKeys, { b: '本街' });
});

// The tables themselves.
const rows = fs.readFileSync(new URL('../tools/japan/official.tsv', import.meta.url), 'utf8').trimEnd().split('\n').map(r => r.split('\t'));
const official = new Map(rows.map(([, , group, name]) => ['s' + group, name]));
test('ranks name stations of the official list, and new stations have keys that it does not use', () => {
  for (const [k, [ja, rank]] of Object.entries(ranks)) { assert.equal(official.get(k), ja, k); assert.ok(rank === 0 || rank === 1); }
  assert.equal(Object.values(ranks).filter(r => r[1] === 0).length, 13);
  const groups = newStations.map(s => s.group);
  assert.equal(new Set(groups).size, groups.length);
  for (const g of groups) assert.ok(/^9\d{5}$/.test(g) && !official.has('s' + g), g);
  assert.ok([...official.keys()].every(k => /^s[0-8]\d{5}$/.test(k)));
});
