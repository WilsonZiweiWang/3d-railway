import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { mapSource, textSource } from '../tools/japan/build.mjs';
import { landProblems } from '../tools/japan/outlines.mjs';
import { cleanJapanese } from '../tools/japan/stations.mjs';
import { leftOut } from '../tools/japan/tables/left-out.mjs';
import { lines } from '../tools/japan/tables/lines.mjs';
import { newStations, renamedStations } from '../tools/japan/tables/openings.mjs';

test('generated JavaScript safely serializes text deterministically', () => {
  const special = "Shin'ei </script> \\path\u2028\u2029";
  const map = { id: 'japan', title: special };
  const text = { places: { [special]: special } };
  const mapScript = mapSource(map), textScript = textSource('ja', text);

  assert.equal(mapSource(map), mapScript);
  assert.equal(textSource('ja', text), textScript);
  for (const script of [mapScript, textScript]) {
    assert.ok(!script.includes('</script>'));
    assert.ok(!/[\u2028\u2029]/.test(script));
    assert.ok(script.includes('\\u003c/script>'));
    assert.ok(script.includes('\\\\path\\u2028\\u2029'));
  }

  let addedMap, addedText;
  vm.runInNewContext(mapScript, { RailMaps: { add: value => { addedMap = value; } } });
  vm.runInNewContext(textScript, { RailMaps: { addText: (...args) => { addedText = args; } } });
  assert.equal(JSON.stringify(addedMap), JSON.stringify(map));
  assert.equal(JSON.stringify(addedText), JSON.stringify(['japan', 'ja', text]));
});

const ctx = vm.createContext({ URLSearchParams });
for (const file of ['../js/maps.js', '../data/japan/map.js', '../data/japan/ja.js']) {
  vm.runInContext(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), ctx);
}
const { map, ja, rail } = vm.runInContext(`({
  map: RailMaps.get('japan'), ja: RailMaps.text('japan', 'ja'), rail: RailMaps
})`, ctx);
const rows = fs.readFileSync(new URL('../tools/japan/official.tsv', import.meta.url), 'utf8').trimEnd().split('\n').map(row => row.split('\t'));
const counts = Map.groupBy(fs.readFileSync(new URL('../tools/japan/line-stations.tsv', import.meta.url), 'utf8').trimEnd().split('\n').map(row => row.split('\t')), row => row[0]);
const expectedNames = new Map(rows.map(([, , group, name]) => ['s' + group, cleanJapanese(name)]));
for (const change of renamedStations) {
  const owner = lines.find(line => line.en === change.line);
  assert.ok(owner, `unknown renamed-station line: ${change.line}`);
  const matches = rows.filter(([operator, line, , name]) =>
    name === change.was && owner.take.some(take => take.operator === operator && take.line === line));
  assert.equal(new Set(matches.map(row => row[2])).size, 1, `ambiguous renamed station: ${change.line} ${change.was}`);
  const [, , group] = matches[0];
  expectedNames.set('s' + group, cleanJapanese(change.ja));
}

function lineProblems(country) {
  const errors = [];
  for (const [name, sources] of counts) {
    const line = country.lines.find(item => item.name === name);
    if (!line) { errors.push(`${name}: missing line`); continue; }
    const count = line.stops.length - newStations.filter(station => station.line === name).length;
    const numbers = sources.map(row => Number(row.at(-1)));
    if (count < Math.max(...numbers) || count > numbers.reduce((a, b) => a + b, 0)) errors.push(`${name}: unexpected stop count ${count}`);
  }
  return errors;
}

function nameProblems(country, text) {
  return Object.entries(country.places).flatMap(([key, place]) => {
    const expected = expectedNames.get(key);
    const actual = text.placeKeys?.[key] ?? text.places[place[2]];
    return expected && expected !== actual ? [`${key}: expected ${expected}, found ${actual}`] : [];
  });
}

function stationProblems(country) {
  const mapped = new Map(country.lines.map(line => [line.name, new Set(rail.stopsOf(line))]));
  return rows.flatMap(([operator, line, group, name]) => {
    const key = 's' + group;
    const excluded = leftOut.some(item => item.operator === operator && item.line === line && (!item.stations || item.stations.includes(name)));
    const owners = lines.filter(item => item.take.some(take => take.operator === operator && take.line === line));
    const served = owners.some(item => mapped.get(item.en)?.has(key));
    const passed = owners.some(item => item.passes?.includes(name)) && [...mapped.values()].some(stops => stops.has(key));
    return excluded || served || passed ? [] : [`${operator} ${line}: ${key} ${name} is missing`];
  });
}

test('generated lines retain the recorded station counts', () => {
  assert.deepEqual(lineProblems(map), []);
  const name = 'Yamanote Line';
  assert.ok(lineProblems({ ...map, lines: map.lines.filter(line => line.name !== name) }).some(error => error.includes(name)));
});

test('every official station is served on an eligible generated line or left out', () => {
  assert.deepEqual(stationProblems(map), []);
  const removed = { ...map, lines: map.lines.filter(line => line.name !== 'Yamanote Line') };
  assert.ok(stationProblems(removed).some(error => error.includes('山手線')));
});

test('generated places retain their official Japanese names, including renames', () => {
  assert.deepEqual(nameProblems(map, ja), []);
  const keys = Object.keys(map.places).filter(key => expectedNames.has(key));
  const [a, b] = [keys[0], keys.find(key => expectedNames.get(key) !== expectedNames.get(keys[0]))];
  const swapped = { ...ja, placeKeys: { ...ja.placeKeys, [a]: expectedNames.get(b), [b]: expectedNames.get(a) } };
  const errors = nameProblems(map, swapped);
  assert.ok(errors.some(error => error.includes(a)));
  assert.ok(errors.some(error => error.includes(b)));
});

test('generated stations lie on or near the generated land', () => {
  const rings = map.areas.list.flatMap(area => area.outlines.map(outline => rail.decodeBorder(outline, map.outlineUnit)));
  const stations = Object.entries(map.places).map(([key, place]) => ({
    key, ja: ja.placeKeys?.[key] ?? ja.places[place[2]], at: place.slice(0, 2),
  }));
  assert.deepEqual(landProblems(rings, stations), []);
  const moved = stations.map((station, i) => i === 0 ? { ...station, at: [0, 0] } : station);
  assert.ok(landProblems(rings, moved).some(error => error.includes(stations[0].key)));
});

test('generated Yamanote Line is a closed loop with 30 stops', () => {
  const line = map.lines.find(item => item.name === 'Yamanote Line');
  assert.ok(line?.loop);
  assert.equal(line.stops.length, 30);
  const pieces = rail.piecesOf(line);
  assert.equal(pieces.length, 1);
  assert.equal(pieces[0][0].join(','), pieces[0].at(-1).join(','));
});
