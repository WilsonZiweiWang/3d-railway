import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { metres } from '../tools/routes/geo.mjs';
import { mapSource } from '../tools/routes/files.mjs';
import { DOWNLOADS } from '../tools/us/fetch.mjs';
import { FILES, readOfficial } from '../tools/us/official.mjs';
import { cleanName, linesWithPieces, placesFor, sameNameKey } from '../tools/us/stations.mjs';
import * as realTables from '../tools/us/tables/stations.mjs';

// Made-up lines on a flat sheet near 40 degrees north: at(x, y) is x metres east and y metres north of one spot.
const at = (x, y = 0) => [-75 + x / (111195 * Math.cos(40 * Math.PI / 180)), 40 + y / 111195];
const draw = list => list.map(([x, y]) => at(x, y));
const straight = draw([[0, 0], [2500, 0], [5000, 0], [7500, 0], [10000, 0]]);
const stop = (id, name, x, y = 0, more = {}) => ({ id, agency: 'City', ntd: '1', name, parent: null, at: at(x, y), ...more });
const tram = (en, pieces = [straight], more = {}) => ({ en, type: 'testtram', osm: [], services: [{ agency: 'City', route: en, short: en, long: '', mode: 'tram' }], pieces, ...more });
const rail = (en, pieces = [straight], more = {}) => ({ en, type: 'icr', osm: [], services: [{ agency: 'Commuter', route: en, short: '', long: en, mode: 'rail' }], pieces, ...more });
const train = (en, pieces = [straight], more = {}) => ({ en, type: 'cr', osm: [], services: [{ agency: 'Amtrak', route: en, short: '', long: en, mode: 'amtrak' }], pieces, ...more });
const amtrak = (code, city, x, y = 0, more = {}) => ({ code, name: '', city, state: 'NY', at: at(x, y), ...more });
let relationId = 0;
// stops: [name, x, y]. The id of a stop is that of its node.
const relation = (ref, name, stops, more = {}) => ({ id: ++relationId, route: 'tram', ref, name, operator: 'City', network: '',
  stops: stops.map(([n, x, y = 0]) => ({ id: 1000 + x + y, name: n, at: at(x, y) })), ...more });
const official = (stops, amtrakStations = [], services = ['City', 'Commuter', 'Amtrak']) => ({ services: services.map(agency => ({ agency, route: 'x' })), stops, amtrakStations, network: [] });
const none = { rank0: [], rank1: [], names: [], stops: [], apart: [], same: [], notStops: [], extra: [], breaks: [] };
const place = (lines, data, relations = [], tables = {}) => placesFor(lines, data, relations, { ...none, ...tables });
const keysOf = stops => stops.map(s => Array.isArray(s) ? s[0] : s);
const namesOf = (r, i) => keysOf(r.stops[i]).map(k => r.places[k].en);
const problem = (r, ...words) => assert.ok(r.problems.some(p => words.every(w => p.includes(w))), `no problem naming ${words.join(', ')} in ${JSON.stringify(r.problems)}`);

test('names', () => {
  for (const [a, b] of [['PENN STATION', 'Penn Station'], ['Times Sq-42 St', 'Times Sq-42 St'], ["O'Hare", "O'Hare"],
    ['Washington/Wells', 'Washington/Wells'], ['125 St (Track 2)', '125 St'], ['Coffee Plant / 2Nd Ward', 'Coffee Plant / 2nd Ward'], ['MSG Joe E. Ramirez 67Th St', 'MSG Joe E. Ramirez 67th St'], ['Union Station Platform 3', 'Union Station']]) assert.equal(cleanName(a), b);
});
test('odd names that are not wrong stay as they are', () => {
  for (const name of ['</script>', 'Montaño', '34 St-Penn Station', "L'Enfant Plaza", 'I-485', 'Clark/Lake', 'S1', 'SODO', 'HSC', 'Trackside', 'Platform', 'Northbound', 'Southbound Plaza']) assert.equal(cleanName(name), name);
});
test('all-capitals names get capitals where English has them', () => {
  for (const [a, b] of [["O'HARE", "O'Hare"], ["LACLEDE'S LANDING", "Laclede's Landing"], ['30TH ST. PHL.', '30th St. Phl.'], ['NORTH CARROLLTON/FRANKFORD', 'North Carrollton/Frankford'],
    ['HAMILTON & CHURCH (METRO)', 'Hamilton & Church (Metro)'], ['MCNEILLY', 'McNeilly'], ['UMSL SOUTH', 'UMSL South'], ['AVE OF THE ARTS', 'Ave of the Arts'], ["HO'OPILI", "Ho'opili"], ['T&P STATION', 'T&P Station']]) assert.equal(cleanName(a), b);
});
test('the platform and the direction of travel are no part of a name', () => {
  for (const [a, b] of [['Peoria Station Track 1', 'Peoria Station'], ['Clarendon St (Tracks 1 and 3)', 'Clarendon St'], ['Adelaide St - Northbound', 'Adelaide St'], ['Congress St- Southbound', 'Congress St'],
    ['Falls Road (Southbound)', 'Falls Road'], ['Tiber Station (WB)', 'Tiber Station'], ['Canal at Lopez (In)', 'Canal at Lopez'], ['UPTON STATION (METRO) sb', 'Upton Station (Metro)'],
    ['Metro Montgomery Station/Outbound', 'Metro Montgomery Station'], ['  Two   spaces ', 'Two spaces'],
    ['GOVERNMENT CTR.STAT.RAIL', 'Government Ctr.'], ['PALMETTO STATION RAIL', 'Palmetto'], ['Bell Stn SB', 'Bell Stn'], ['Laurel MARC', 'Laurel'], ['WAYNE/ROUTE 23 TRANSIT CENTER [RR]', 'Wayne/Route 23 Transit Center'], ['Girard Av & 34th St - MBFS', 'Girard Av & 34th St'], ['Metro Powell Station/Downtown', 'Metro Powell Station']]) assert.equal(cleanName(a), b);
});
test('the same name in two spellings', () => {
  assert.equal(sameNameKey('34 St-Penn Station'), sameNameKey('34th Street–Penn Station'));
  assert.equal(sameNameKey('LYTLE'), sameNameKey('Lytle Station'));
  assert.notEqual(sameNameKey('23 St'), sameNameKey('28 St'));
  assert.notEqual(sameNameKey('Station'), '');
});

test('platforms with one parent become one place, also where the feed lacks the parent itself', () => {
  const platforms = [stop('f/AN', 'Alpha (Northbound)', 2000, 5, { parent: 'f/A' }), stop('f/AS', 'Alpha (Southbound)', 2600, -5, { parent: 'f/A' })];
  for (const parents of [[], [stop('f/A', 'Alpha', 2300)]]) {
    const r = place([tram('One')], official([...platforms, ...parents]));
    assert.deepEqual(Object.keys(r.places), ['sf/A']);
    assert.equal(r.places['sf/A'].en, 'Alpha');
    assert.deepEqual(keysOf(r.stops[0]), ['sf/A']);
  }
});
test('stops named alike 200 m apart become one place, 400 m apart stay two', () => {
  const near = place([tram('One')], official([stop('f/2', 'Main St', 5200), stop('f/1', 'Main St', 5000)]));
  assert.deepEqual(Object.keys(near.places), ['sf/1']); assert.deepEqual(keysOf(near.stops[0]), ['sf/1']);
  const far = place([tram('One')], official([stop('f/1', 'Main St', 5000), stop('f/2', 'Main St', 5400)]));
  assert.deepEqual(keysOf(far.stops[0]), ['sf/1', 'sf/2']);
});
test('a row of stops named alike does not become one place over more than 300 m', () => {
  const r = place([tram('One')], official([stop('f/1', 'Main St', 5000), stop('f/2', 'Main St', 5200), stop('f/3', 'Main St', 5450)]));
  assert.equal(Object.keys(r.places).length, 2);
});
test('of three stations named alike, one 300 m from the middle of the others belongs to them, though it is farther from one', () => {
  const r = place([tram('One')], official([stop('f/631', 'Grand Central-42 St', 5000), stop('f/723', 'Grand Central-42 St', 4920), stop('f/901', 'Grand Central-42 St', 5225)]));
  assert.deepEqual(Object.keys(r.places), ['sf/631']);
});
test('a place lies on the track of its largest line: long lines before city lines, then the one with more stops', () => {
  const cross = draw([[5040, -3000], [5040, 3000]]), parts = [stop('f/s', 'Cross', 5020, 20), stop('c/s', 'Cross', 5020, 20, { agency: 'Commuter' }), ...five.slice(0, 2)];
  assert.ok(metres(place([tram('One'), rail('Two', [cross])], official(parts)).places['sc/s'].at, at(5040, 20)) < 2);
  assert.ok(metres(place([tram('Two', [cross]), tram('One')], official(parts)).places['sf/s'].at, at(5020)) < 2);
});
test('stations with several parents and one name become one place', () => {
  const r = place([tram('One'), tram('Two', [draw([[5150, -3000], [5150, 3000]])])], official([stop('f/127', 'Times Sq-42 St', 5000), stop('f/127N', 'Times Sq-42 St', 5000, 5, { parent: 'f/127' }),
    stop('f/R16', 'Times Sq-42 St', 5150, 200), stop('f/R16N', 'Times Sq-42 St', 5150, 210, { parent: 'f/R16' })]));
  assert.deepEqual(Object.keys(r.places), ['sf/127']);
  assert.deepEqual(r.places['sf/127'].lines, [0, 1]);
});

const row = [['First', 0], ['Second', 2500], ['Third', 5000], ['Fourth', 7500], ['Fifth', 10000]], five = row.map(([n, x], i) => stop('f/' + i, n, x));
test('an express passes the local stations, which keep one place', () => {
  const r = place([tram('Local'), tram('Express')], official(five), [relation('Express', 'Express: First => Fifth', [row[0], row[2], row[4]])]);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(namesOf(r, 0), ['First', 'Second', 'Third', 'Fourth', 'Fifth']);
  assert.deepEqual(namesOf(r, 1), ['First', 'Third', 'Fifth']);
  assert.equal(Object.keys(r.places).length, 5);
  assert.deepEqual(r.places['sf/1'].lines, [0]);
  assert.deepEqual(r.matched, [[], [relationId]]);
});
test('the relations of both directions and all branches count together, in the order of the route', () => {
  const r = place([tram('B'), tram('Local')], official(five), [relation('B', 'B', [row[4], row[2]]), relation('b', 'B', [row[0], row[2]])]);
  assert.deepEqual(namesOf(r, 0), ['First', 'Third', 'Fifth']);
});
test('stops come in the order of the route, piece by piece', () => {
  const branch = draw([[5000, 0], [5000, 3000]]), more = [...five, stop('f/9', 'Branch End', 5000, 3000)];
  assert.deepEqual(namesOf(place([tram('One', [straight, branch])], official(more.toReversed())), 0), ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Branch End']);
});
test('a relation with the same ref that runs elsewhere is not the line\'s', () => {
  const elsewhere = relation('One', 'One', [['Else', 0, 9000], ['Where', 5000, 9000]]);
  const r = place([tram('One')], official(five), [elsewhere]);
  assert.equal(r.stops[0].length, 5); assert.deepEqual(r.matched, [[]]);
});
test('of relations with one ref over the same track, the one of the line\'s agency counts', () => {
  const lines = [tram('A', [straight], { services: [{ agency: 'Springfield Transit Authority', route: 'A', short: 'A', long: '', mode: 'tram' }] })];
  lines.push({ ...lines[0], en: 'Local', services: [{ ...lines[0].services[0], route: 'Local', short: 'Local' }] });
  const data = official(five.map(s => ({ ...s, agency: 'Springfield Transit Authority' })));
  const r = place(lines, data, [relation('A', 'A', [row[0], row[1], row[4]], { operator: 'Shelbyville Transit' }), relation('A', 'A', [row[0], row[2], row[4]], { operator: 'Springfield Transit' })]);
  assert.deepEqual(namesOf(r, 0), ['First', 'Third', 'Fifth']);
});
test('a relation without a fitting ref is found by the name of the line', () => {
  const r = place([rail('Hudson Line'), rail('Local')], official(five.map(s => ({ ...s, agency: 'Commuter' }))), [relation('', 'Commuter Hudson Line: North => South', [row[0], row[4]], { route: 'train' }),
    relation('', 'Harlem Line', [row[0], row[1], row[4]], { route: 'train' })]);
  assert.deepEqual(namesOf(r, 0), ['First', 'Fifth']);
});
test('a line whose name is only part of another word or line is not taken for it', () => {
  const r = place([tram('B train')], official(five), [relation('D', 'D train via Broadway', [row[0], row[4]])]);
  assert.equal(r.stops[0].length, 5);
});
// A line of two folded services: B1 along the straight track, B3 along its first half and then up a spur. The fourth station is on B1 only.
const spur = draw([[5000, 0], [5000, 2000], [5000, 4000]]), spurStops = [stop('f/7', 'Spur Middle', 5000, 2000), stop('f/8', 'Spur End', 5000, 4000)];
const service = (route, shape, more = {}) => ({ agency: 'City', route, short: route, long: '', mode: 'tram', shape, ...more });
const folded = (...services) => tram('B', [straight, spur], { services });
const b1 = service('B1', [straight]), b3 = service('B3', [[...draw([[0, 0], [2500, 0]]), ...spur]]), whole = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Spur Middle', 'Spur End'];
test('a folded service without a relation takes the stops along its own part of the route', () => {
  const b1Only = relation('B1', 'Line B1', [row[0], row[2], row[4]]), r = place([folded(b1, b3), tram('Local')], official([...five, ...spurStops]), [b1Only]);
  assert.deepEqual(namesOf(r, 0), ['First', 'Second', 'Third', 'Fifth', 'Spur Middle', 'Spur End'], 'Second is beside B3, Fourth only beside B1, which passes it');
  assert.deepEqual(r.problems, []); assert.deepEqual(r.matched, [[b1Only.id], []]); assert.deepEqual(r.byDistance, [['B3'], ['Local']]);
});
test('the relations of all folded services count, each found on its own', () => {
  const relations = [relation('B1', 'Line B1', [row[0], row[1], row[2], row[3], row[4]]), relation('', 'Spur Line', [row[2], ['Spur Middle', 5000, 2000], ['Spur End', 5000, 4000]])];
  const r = place([folded(b1, { ...b3, long: 'Spur Line' })], official([...five, ...spurStops]), relations);
  assert.deepEqual(namesOf(r, 0), whole); assert.deepEqual(r.matched, [relations.map(x => x.id)]); assert.deepEqual(r.byDistance, [[]]);
});
test('a relation with the name of the line counts only for the folded services that it runs along', () => {
  const r = place([folded(b1, b3)], official([...five, ...spurStops]), [relation('B', 'Line B', row)]);
  assert.deepEqual(namesOf(r, 0), whole); assert.deepEqual(r.byDistance, [['B3']]);
});
test('a folded service for which no stops are found is a problem', () => {
  const r = place([folded(b1, service('B9', [draw([[0, 9000], [5000, 9000]])]))], official([...five, ...spurStops]), [relation('B1', 'Line B1', row)]);
  problem(r, 'B (testtram)', 'B9');
});
test('a station that no line would serve belongs to the lines whose relations pass it; a commuter line then stops at every station', () => {
  const some = more => relation('One', 'One', [row[0], row[2], row[4]], more), lines = make => [make('One'), make('Two')];
  const two = relation('Two', 'Two', [row[0], row[1], row[4]]), city = place(lines(tram), official(five), [some(), two]);
  assert.deepEqual(namesOf(city, 0), ['First', 'Third', 'Fourth', 'Fifth']); assert.deepEqual(namesOf(city, 1), ['First', 'Second', 'Fourth', 'Fifth']);
  const commuter = five.map(s => ({ ...s, agency: 'Commuter' })), r = place(lines(rail), official(commuter), [some(), two]);
  assert.deepEqual(namesOf(r, 0), row.map(([n]) => n)); assert.deepEqual(namesOf(r, 1), row.map(([n]) => n));
});
test('a line stops at the station where its track ends, up to 1000 m from it, a city line up to 300 m', () => {
  const at = (x, make, agency) => place([make('One')], official([...five.slice(0, 4), stop('f/z', 'Terminal', x)].map(s => ({ ...s, agency }))));
  assert.ok(namesOf(at(10900, rail, 'Commuter'), 0).includes('Terminal')); assert.ok(!namesOf(at(11100, rail, 'Commuter'), 0).includes('Terminal'));
  assert.ok(namesOf(at(10250, tram, 'City'), 0).includes('Terminal')); assert.ok(!namesOf(at(10400, tram, 'City'), 0).includes('Terminal'));
});
test('a known break in the track is not an end of the line', () => {
  const lines = [rail('One', [draw([[0, 0], [5000, 0]]), draw([[5100, 0], [10000, 0]])])], data = official([stop('f/a', 'First', 0), stop('f/z', 'Last', 10000), stop('f/m', 'Passed', 5000, 200)].map(s => ({ ...s, agency: 'Commuter' })));
  assert.deepEqual(namesOf(place(lines, data), 0), ['First', 'Passed', 'Last']);
  const r = place(lines, data, [], { breaks: [{ entry: 'One (icr)', at: at(5050), why: 'w' }] });
  assert.deepEqual(namesOf(r, 0), ['First', 'Last']); assert.deepEqual(r.problems, []);
  problem(place(lines, data, [], { breaks: [{ entry: 'One (icr)', at: at(3000), why: 'w' }] }), 'breaks', 'One');
});
test('a line stops only at stations of its own kind', () => {
  const kinds = [stop('f/a', 'Metro', 1000, 5, { modes: ['subway'] }), stop('f/b', 'Tram', 3000, 5, { modes: ['tram'] }), stop('f/c', 'Both', 5000, 5, { modes: ['subway', 'tram'] }), stop('f/d', 'Unknown', 9900, 5, { modes: [] })];
  assert.deepEqual(namesOf(place([tram('One')], official(kinds)), 0), ['Tram', 'Both', 'Unknown']);
});
test('a stop is the station it lies in, not a namesake a few streets away, and never one that the official list lacks near by', () => {
  const r = place([tram('One')], official([stop('f/a', '23 St-College', 3000), stop('f/b', '23 St', 3250), stop('f/c', 'Pulaski (Blue)', 6000)]), [relation('One', 'One', [['23 St', 3010], ['Pulaski', 6200]])]);
  assert.deepEqual(keysOf(r.stops[0]), ['sf/a', 'sf/b', 'sf/c']); assert.deepEqual(r.unlisted, []);
});
test('a stop for staff only is left out', () => {
  const r = place([tram('One')], official(five), [{ ...relation('One', 'One', row), stops: [...relation('One', 'One', row).stops, { id: 9, name: '', at: at(4000), closed: true }] }]);
  assert.deepEqual(r.problems, []); assert.equal(r.stops[0].length, 5);
});
test('stations kept apart, joined, taken out and added by hand', () => {
  const near = [stop('f/a', 'Wall St', 2000), stop('f/b', 'Wall St', 2200), stop('f/c', 'Upper', 5000), stop('f/d', 'Lower', 5010), stop('f/e', 'Yard', 8000)];
  assert.equal(place([tram('One')], official(near)).stops[0].length, 4);
  const r = place([tram('One'), tram('Two', [draw([[0, 5000], [900, 5000]])])], official(near), [], { apart: [{ keys: ['sf/a', 'sf/b'], why: 'w' }], same: [{ keys: ['sf/d', 'sf/c'], why: 'w' }], notStops: [{ key: 'sf/e', why: 'w' }],
    extra: [{ key: 'xtwo', name: 'Top', entry: 'Two (testtram)', at: at(900, 5000), why: 'w' }] });
  assert.deepEqual(keysOf(r.stops[0]), ['sf/a', 'sf/b', 'sf/d']); assert.deepEqual(namesOf(r, 1), ['Top']); assert.deepEqual(r.unserved, []);
  const bad = place([tram('One')], official(near), [], { apart: [{ keys: ['sNO', 'sf/b'], why: 'w' }], same: [{ keys: ['sf/d', 'sNIX'], why: 'w' }], notStops: [{ key: 'sNIL' }], extra: [{ key: 'xoff', name: 'Off', entry: 'One (testtram)', at: at(0, 900), why: 'w' }] });
  for (const word of ['sNO', 'sNIX', 'sNIL', 'xoff']) problem(bad, word);
});
test('an Amtrak station has the name of its city, with its own name where the city has several', () => {
  const r = place([train('One')], official([], [amtrak('A', 'Rochester', 0, 0, { name: 'Slaughter Station' }), amtrak('B', 'Boston', 4000, 0, { name: 'South Station' }), amtrak('C', 'Boston', 8000, 0, { name: 'Back Bay Station' }),
    amtrak('D', 'Chicago', 10000, 0, { name: 'Union Station' })]));
  assert.deepEqual(namesOf(r, 0), ['Rochester', 'Boston South Station', 'Boston Back Bay Station', 'Chicago Union Station']);
});
test('a track end far from the last stop is a problem', () => {
  const r = place([tram('One')], official(five.slice(0, 3)), [relation('One', 'One: short turn', [row[0], row[2]])]);
  problem(r, 'One (testtram)', 'ends');
});

test('without a relation, a line takes the stops of its agency within 50 m', () => {
  const r = place([tram('One')], official([stop('f/a', 'Beside', 1000, 45), stop('f/b', 'Away', 3000, 60), stop('f/c', 'Other Agency', 5000, 0, { agency: 'Commuter' })]));
  assert.deepEqual(namesOf(r, 0), ['Beside']);
  assert.ok(metres(r.places['sf/a'].at, at(1000)) < 2, 'the place lies on the line');
});
test('an entrance beside a line does not make it stop there', () => {
  const r = place([tram('One')], official([stop('f/s', 'Deep', 3000, 200), stop('f/p', 'Deep', 3000, 200, { parent: 'f/s' }), stop('f/e', 'Deep Entrance', 3000, 10, { parent: 'f/s', entrance: true })]));
  assert.deepEqual(r.stops[0], []);
});
test('a stop more than 50 m from the place has its own position', () => {
  const second = draw([[5100, -3000], [5100, 3000]]), third = draw([[5040, -3000], [5040, 3000]]);
  const r = place([tram('One'), tram('Two', [second]), tram('Three', [third])], official([stop('f/s', 'Cross', 5000), ...[[1, 5000, 0], [2, 5100, 80], [3, 5040, 80]].map(([n, x, y]) => stop('f/' + n, 'Cross', x, y, { parent: 'f/s' }))]));
  assert.ok(metres(r.places['sf/s'].at, at(5000)) < 2);
  assert.deepEqual(r.stops[0], ['sf/s']); assert.deepEqual(r.stops[2], ['sf/s'], '40 m away');
  const [[key, ...own]] = r.stops[1];
  assert.equal(key, 'sf/s'); assert.ok(metres(own, at(5100, 80)) < 2);
});

test('an Amtrak station and the commuter stations of the place within 300 m are one, under the Amtrak code', () => {
  const lines = [train('Express'), rail('Local'), tram('Tram', [draw([[0, 150], [10000, 150]])])];
  const data = official([stop('c/1', 'NEWARK PENN', 5100, 10, { agency: 'Commuter' }), stop('c/2', 'Far', 5600, 10, { agency: 'Commuter' }), stop('f/1', 'Market St', 5000, 150)],
    [amtrak('NWK', 'Newark', 4900, 60, { name: 'Penn Station' })]);
  const r = place(lines, data);
  assert.deepEqual(Object.keys(r.places).sort(), ['sNWK', 'sc/2', 'sf/1']);
  assert.equal(r.places.sNWK.en, 'Newark Penn Station');
  assert.deepEqual(r.places.sNWK.lines, [0, 1]);
  assert.deepEqual(keysOf(r.stops[1]), ['sNWK', 'sc/2']);
});
test('a metro station with the name of the Amtrak station is the same place', () => {
  const r = place([train('Express'), tram('Metro', [draw([[0, 100], [10000, 100]])])], official([stop('f/1', 'Union Station', 5000, 100)], [amtrak('WAS', 'Washington', 5000, 0, { name: 'Union Station' })]));
  assert.deepEqual(Object.keys(r.places), ['sWAS']);
  assert.ok(Array.isArray(r.stops[1][0]), 'its platforms are 100 m away');
});
test('Amtrak stations take their city\'s name where they have none, and Canadian ones are left out', () => {
  const r = place([train('Express')], official([], [amtrak('AAA', 'Emeryville', 0), amtrak('BBB', 'Tacoma', 5000, 0, { name: 'Amtrak Station' }), amtrak('CCC', 'Niagara Falls', 9900, 0, { state: 'ON' }), amtrak('DDD', 'Portland', 10000, 600)]));
  assert.deepEqual(namesOf(r, 0), ['Emeryville', 'Tacoma', 'Portland']);
});

const osmLine = (en, take, pieces = [straight]) => ({ en, type: 'cr', osm: [take], pieces });
test('a line from OpenStreetMap has the stops of its relation, with the official station where there is one', () => {
  const lines = [osmLine('Bright', { name: 'Bright' })], data = official([stop('m/1', 'SECOND STATION', 2550, 30, { agency: 'Listed Without Services' })]);
  const r = place(lines, data, [relation('', 'Bright: First => Third', row.slice(0, 5).filter((_, i) => i !== 3))]);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(keysOf(r.stops[0]), ['sosm/1000', 'sm/1', 'sosm/6000', 'sosm/11000']);
  assert.deepEqual(namesOf(r, 0), ['First', 'Second Station', 'Third', 'Fifth']);
  assert.deepEqual(r.unlisted, [], 'only for lines that the official data has');
});
test('a stop that only OpenStreetMap has is on the line and is listed', () => {
  const r = place([tram('One')], official(five.slice(0, 4)), [relation('One', 'One', row)]);
  assert.deepEqual(namesOf(r, 0), ['First', 'Second', 'Third', 'Fourth', 'Fifth']);
  assert.deepEqual(r.unlisted.map(s => [s.key, s.name]), [['sosm/11000', 'Fifth']]);
});
test('a stop of OpenStreetMap that becomes one place with an official station is not listed as unknown', () => {
  const r = place([tram('One')], official([...five.slice(0, 4), stop('c/1', 'Fifth', 9900, 100, { agency: 'Commuter' })]), [relation('One', 'One', row)]);
  assert.deepEqual(r.unlisted.map(s => s.key), ['sosm/11000'], 'no line stops at the other one');
  const both = place([tram('One'), rail('Two', [draw([[0, 100], [9900, 100]])])], official([...five.slice(0, 4), stop('c/1', 'Fifth', 9900, 100, { agency: 'Commuter' })]), [relation('One', 'One', row)]);
  assert.deepEqual(both.unlisted, []); assert.deepEqual(both.places['sc/1'].lines, [0, 1]);
});
test('a stop without a name anywhere is a problem', () => {
  const r = place([osmLine('Bright', { name: 'Bright' })], official([]), [relation('', 'Bright', [row[0], ['', 5000], row[4]])]);
  problem(r, 'Bright (cr)', 'name'); assert.equal(r.stops[0].length, 2);
});
test('stops of a relation beyond the end of the line are left out', () => {
  const r = place([train('North', [draw([[0, 0], [5000, 0]])], { end: 'Border' })], official([], [amtrak('AAA', 'South', 0), amtrak('BBB', 'Border', 5000)]),
    [relation('', 'North', [['South', 0], ['Border', 5000], ['Montreal', 10000]])]);
  assert.deepEqual(namesOf(r, 0), ['South', 'Border']); assert.deepEqual(r.problems, []);
});
test('official stations of the lines\' agencies that no line serves are listed', () => {
  const r = place([tram('One')], official([...five, stop('f/x', 'Lost', 5000, 900), stop('f/y', 'Third', 5000, 60)]));
  assert.deepEqual(r.unserved.map(s => s.key), ['sf/x']);
});

test('ranks, and the order of the places', () => {
  const lines = [train('Express'), ...['One', 'Two', 'Three', 'Four'].map(en => tram(en, [draw([[0, 500], [7500, 500]])])), tram('Five', [draw([[0, 1000], [7500, 1000]])]), tram('Six', [draw([[2500, 1000], [7500, 1000]])])];
  const data = official([stop('f/big', 'Big', 2500, 500), stop('f/two', 'Two Lines', 5000, 1000), stop('f/one', 'One Line', 100, 1000)], [amtrak('MAI', 'Main', 0), amtrak('CAP', 'Capital', 5000), amtrak('SMA', 'Small', 10000)]);
  const r = place(lines, data, [], { rank0: [{ key: 'sMAI', city: 'Main' }], rank1: [{ key: 'sCAP', city: 'Capital' }] });
  assert.deepEqual(Object.entries(r.places).map(([k, p]) => [k, p.rank]), [['sMAI', 0], ['sCAP', 1], ['sf/big', 2], ['sSMA', 2], ['sf/two', 3], ['sf/one', 3]]);
});
test('a ranked station that is not on the map, or is ranked twice, is a problem', () => {
  const r = place([tram('One')], official(five), [], { rank0: [{ key: 'sf/0', city: 'First' }], rank1: [{ key: 'sNO', city: 'Nowhere' }, { key: 'sf/0', city: 'First' }] });
  problem(r, 'sNO', 'Nowhere'); problem(r, 'sf/0', 'twice');
  assert.equal(r.places['sf/0'].rank, 0);
});

test('corrections change names and stop lists', () => {
  const r = place([tram('One'), tram('Two')], official([...five, stop('f/x', 'Close By', 4000, 80)]), [], {
    names: [{ key: 'sf/0', name: 'The First', why: 'w' }], stops: [{ entry: 'One (testtram)', add: ['sf/x'], drop: ['sf/1'], why: 'w' }] });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(namesOf(r, 0), ['The First', 'Close By', 'Third', 'Fourth', 'Fifth']);
  assert.deepEqual(namesOf(r, 1), ['The First', 'Second', 'Third', 'Fourth', 'Fifth']);
});
test('an added Amtrak station may be as far from the line as other Amtrak stations, another station only 300 m', () => {
  const data = official([...five, stop('f/x', 'Too Far', 4000, 600)], [amtrak('POR', 'Portland', 6000, 600), amtrak('OFF', 'Offside', 6000, 1100)]);
  const r = place([tram('One')], data, [], { stops: [{ entry: 'One (testtram)', add: ['sPOR', 'sOFF', 'sf/x'], why: 'w' }] });
  assert.ok(namesOf(r, 0).includes('Portland')); assert.equal(r.stops[0].length, 6);
  problem(r, 'sOFF', '1000 m'); problem(r, 'sf/x', '300 m'); assert.equal(r.problems.length, 2);
});
test('a station that every line drops is no place', () => {
  const r = place([tram('One')], official(five), [], { stops: [{ entry: 'One (testtram)', drop: ['sf/1'], why: 'w' }] });
  assert.equal(r.places['sf/1'], undefined);
});
test('corrections that fit nothing, or give no reason, are problems', () => {
  const r = place([tram('One')], official([...five, stop('f/far', 'Far Away', 5000, 5000)]), [], { names: [{ key: 'sNO', name: 'X', why: 'w' }, { key: 'sf/0', name: 'Y' }],
    stops: [{ entry: 'None (x)', drop: ['sf/0'], why: 'w' }, { entry: 'One (testtram)', add: ['sNEW', 'sf/far'], drop: ['sOLD'], why: 'w' }, { entry: 'One (testtram)', drop: ['sf/4'] }] });
  for (const word of ['sNO', 'None (x)', 'sNEW', 'sf/far', 'sOLD']) problem(r, word);
  assert.equal(r.problems.filter(p => p.includes('no reason')).length, 2);
});

test('odd names reach the page intact', () => {
  const names = ['Times Sq-42 St', "O'Hare", 'Washington/Wells', '</script>', 'PENN STATION'];
  const r = place([tram('One')], official(names.map((n, i) => stop('f/' + i, n, i * 2500))));
  const source = mapSource('', { places: r.places });
  assert.ok(!source.includes('</script'));
  let given; new Function('RailMaps', source)({ add: map => { given = map; } });
  assert.deepEqual(names.map((_, i) => given.places['sf/' + i].en), [...names.slice(0, 4), 'Penn Station']);
});

test('a line without a route has no stops', () => {
  const r = place([tram('One', [])], official(five));
  assert.deepEqual(r.stops, [[]]); assert.deepEqual(r.places, {});
});
test('linesWithPieces joins the stretches of a line in their order, whichever way each is drawn', () => {
  const [a, b, c, d] = [[[0, 0], [1000, 0]], [[2000, 0], [1000, 0]], [[2000, 0], [3000, 0]], [[1000, 500], [1000, 900]]].map(draw);
  const stretches = [a, b, c, d].map((points, id) => ({ id, points }));
  const [line] = linesWithPieces([{ en: 'One' }], { stretches, pieces: new Map([[0, [[2, 1, 0], [3]]]]) });
  assert.equal(line.en, 'One');
  assert.deepEqual(line.pieces, [draw([[3000, 0], [2000, 0], [1000, 0], [0, 0]]), d]);
  const [broken] = linesWithPieces([{ en: 'Two' }], { stretches, pieces: new Map([[0, [[0, 3]]]]) });
  assert.deepEqual(broken.pieces, [a, d], 'stretches that do not meet are not joined');
});

test('the tables name every station once and give a reason for each correction', () => {
  const keys = [...realTables.rank0, ...realTables.rank1].map(r => r.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(realTables.rank0.length >= 10 && realTables.rank0.length <= 14);
  for (const x of [...realTables.names, ...realTables.stops, ...realTables.apart, ...realTables.same, ...realTables.notStops, ...realTables.extra, ...realTables.breaks]) assert.ok(x.why);
});
test('the ranked and renamed stations are in the official data, in the city the table says', { skip: !fs.existsSync(path.join(DOWNLOADS, FILES.ntmStops)) }, () => {
  const data = readOfficial(DOWNLOADS), known = new Map([...data.stops.map(s => ['s' + s.id, null]), ...data.amtrakStations.map(s => ['s' + s.code, s.city])]);
  for (const { key } of realTables.names) assert.ok(known.has(key), key);
  for (const { key, city, listed } of [...realTables.rank0, ...realTables.rank1]) { assert.ok(known.has(key), key); if (known.get(key)) assert.equal(known.get(key), listed ?? city, key); }
});
