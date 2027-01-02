import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compile } from '../tools/passenger/build.mjs';
import { indexBoundary, inPolygons, match } from '../tools/passenger/routes.mjs';
import { lengthOf, nearest } from '../tools/routes/geo.mjs';
import { read } from '../tools/kazakhstan/adapter.mjs';
import { inventory, patterns, expectedKm, trains } from '../tools/kazakhstan/services.mjs';
import sources from '../tools/kazakhstan/sources.json' with { type: 'json' };

const input = await read();
const { files, report } = compile(input);
const byId = new Map(input.services.map(s => [s.id, s]));
const waysOf = new Map(input.services.map(s => [s.id, []]));
for (const way of input.ways) for (const id of way.serviceIds) waysOf.get(id).push(way);
const traced = new Map(input.services.map(s => [s.id, match(s, waysOf.get(s.id), input.rules)]));
// The main line between Taraz and Shymkent passes through Kyrgyzstan near Maimak, and is left blank there.
const crossing = new Set(input.services.filter(s => traced.get(s.id).issues.some(i => i.code === 'BORDER_CLIPPED')).map(s => s.id));
const names = id => patterns.find(p => p.id === id).stops.map(([name]) => name);

test('lines have the reviewed number of stops', () => {
  const count = layer => patterns.filter(p => p.layer === layer).length;
  assert.deepEqual(['icr', 'cr', 'almaty', 'astana', 'pavlodar', 'oskemen', 'temirtau'].map(count), [56, 66, 1, 1, 12, 4, 1]);
  const stops = { 'almaty-metro': 12, 'astana-lrt': 18 };
  for (const [id, n] of Object.entries(stops)) assert.equal(names(id).length, n, id);
  assert.deepEqual([names('almaty-metro')[0], names('almaty-metro').at(-1)], ['Raiymbek Batyr', 'Qalqaman']);
  assert.deepEqual([names('astana-lrt')[0], names('astana-lrt').at(-1)], ['Nurly Zhol', 'Airport']);
  for (const p of patterns) {
    assert.ok(p.stops.length >= 2, p.id);
    // This train enters Pavlodar and leaves the same way, calling at Zholkuduk both times.
    const repeats = p.id === 'mangistau-semey' ? 1 : 0;
    assert.equal(new Set(p.stops.map(([, stop]) => stop)).size, p.stops.length - repeats, p.id + ' repeats a stop');
    for (const [name] of p.stops) assert.match(name, /^[\x20-\x7e]+$/, p.id);
  }
});

test('line names are unique', () => {
  for (const i of [0, 1, 2]) assert.equal(new Set(patterns.map(p => p.names[i])).size, patterns.length);
});

test('lines have dated evidence and exclusions have reasons', () => {
  const rows = new Map(inventory.map(row => [row.id, row]));
  for (const p of patterns) {
    const e = sources.evidence[p.evidenceId];
    assert.ok(e?.operating && e.date && e.url, p.id);
    for (const id of p.inventoryIds) assert.equal(rows.get(id)?.status, 'open', id);
  }
  for (const row of inventory) {
    assert.ok(sources.evidence[row.evidenceId], row.id);
    if (row.status !== 'open') assert.ok(row.reason, row.id);
  }
});

test('each line is one gap-free path of the expected length', () => {
  for (const s of input.services) {
    const { parts, source, issues } = crossing.has(s.id)
      ? match(s, waysOf.get(s.id), { ...input.rules, boundaryPolygons: undefined }) : traced.get(s.id);
    assert.equal(source, 'osm', s.id);
    assert.deepEqual(issues, [], s.id);
    assert.equal(parts.length, 1, s.id);
    const km = lengthOf(parts[0]) / 1000, expected = expectedKm[s.id];
    assert.ok(Math.abs(km - expected) < Math.max(.05 * expected, .5), s.id + ': ' + km.toFixed(1) + ' km, expected ' + expected);
    for (const stop of s.stops) assert.ok(nearest(stop.point, parts[0]).metres < 150, s.id + ' misses ' + stop.id);
  }
});

test('only trains through Maimak leave the country, for about 14 km', () => {
  assert.equal(crossing.size, 14);
  for (const id of crossing) {
    assert.ok(names(id).includes('Taraz') || names(id).includes('Lugovoy'), id);
    const whole = match(byId.get(id), waysOf.get(id), { ...input.rules, boundaryPolygons: undefined });
    const { parts, issues } = traced.get(id);
    assert.deepEqual(issues, [{ code: 'BORDER_CLIPPED', serviceId: id }]);
    const outside = lengthOf(whole.parts[0]) - parts.reduce((sum, part) => sum + lengthOf(part), 0);
    assert.ok(outside > 10000 && outside < 18000, id + ' ' + outside);
  }
});

test('stops are in order on lines that never reverse', () => {
  // Tram loop 5 passes its first stops again on the way back.
  const twice = new Set(['pavlodar-5', ...trains.filter(t => t.reverse).map(t => t.id)]);
  for (const s of input.services.filter(s => !twice.has(s.id) && !crossing.has(s.id))) {
    let along = -1;
    for (const stop of s.stops) {
      const spot = nearest(stop.point, traced.get(s.id).parts[0]);
      assert.ok(spot.along > along, s.id + ' out of order at ' + stop.id);
      along = spot.along;
    }
  }
});

test('trains that cross Russia are cut at the border and say so', () => {
  const split = trains.filter(t => t.split).map(t => t.id);
  assert.ok(split.length >= 6);
  for (const id of split) assert.match(byId.get(id).note, /crosses Russia/, id);
  const russia = indexBoundary(input.landOverlays.filter(o => o.name === 'Russia').map(o => [o.ring]));
  for (const { id, stops } of input.services) for (const { point } of stops) assert.ok(!inPolygons(point, russia), id);
});

test('track order does not change a route', () => {
  for (const s of input.services) assert.deepEqual(match(s, waysOf.get(s.id).toReversed(), input.rules), traced.get(s.id), s.id);
});

test('no yard, spur, freight or future track is selected', () => {
  for (const { id, tags } of input.ways) {
    assert.ok(['rail', 'subway', 'light_rail', 'tram'].includes(tags.railway), id + ' ' + tags.railway);
    assert.ok(!['yard', 'spur', 'siding'].includes(tags.service), id + ' ' + tags.service);
    assert.notEqual(tags.usage, 'freight');
  }
});

test('the map is complete against its inventory and matches the committed files', () => {
  assert.deepEqual(report.validation, []);
  assert.deepEqual(report.issues.filter(i => i.code !== 'BORDER_CLIPPED'), []);
  assert.deepEqual(report.audit.missing, []);
  assert.equal(report.eligible, true);
  for (const name of ['map.js', 'zh.js', 'ja.js']) {
    assert.equal(files[name], readFileSync(new URL('../data/kazakhstan/' + name, import.meta.url), 'utf8'), name);
  }
});

test('Baikonur is part of the land, and neighbours are labelled inside their own land', () => {
  const home = indexBoundary(input.land);
  assert.ok(inPolygons([63.3, 45.9], home));
  for (const { name, at, ring } of input.landOverlays) {
    assert.ok(inPolygons(at, indexBoundary([[ring]])), name);
    assert.ok(!inPolygons(at, home), name);
  }
  assert.equal(new Set(input.landOverlays.map(o => o.color)).size, 1);
  assert.deepEqual(input.borders ?? [], []);
});

test('names and notes are translated', () => {
  assert.equal(input.cityLabels.length, 6);
  for (const lang of ['zh', 'ja']) {
    for (const { name } of input.cityLabels) assert.notEqual(input.text[lang].places[name], name);
    for (const { name, note } of input.services) {
      assert.notEqual(input.text[lang].lines[name], name, name);
      if (note) assert.ok(input.text[lang].notes[note], note);
    }
  }
});
