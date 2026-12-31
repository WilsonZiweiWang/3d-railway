import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readFeed } from '../tools/france/gtfs.mjs';
import { along, strayed } from '../tools/timetable/guide.mjs';
import { inOrder, nameLines } from '../tools/timetable/lines.mjs';
import { dated } from '../tools/timetable/text.mjs';
import * as poland from '../tools/poland/classify.mjs';

const pattern = (id, name, ...stops) => ({ id, name, byEnds: true, stops: stops.map(stop => ({ id: stop, name: stop })) });

test('a train without a line number is named after its ends, and a shorter one joins the line it lies on', () => {
  const named = nameLines([pattern('1', 'IC', 'Kraków Główny', 'Kielce', 'Warszawa Zachodnia', 'Gdynia Główna'), pattern('2', 'IC', 'Warszawa Zachodnia', 'Kielce'), pattern('3', 'IC', 'Kielce', 'Lublin'), pattern('4', 'TLK', 'Kielce', 'Warszawa Zachodnia'),
    { id: '5', name: 'S1', stops: [] }], name => name.replace(/ (Główn[ya]|Zachodnia)$/, ''));
  assert.deepEqual(named.map(({ name }) => name), ['IC Gdynia – Kraków', 'IC Gdynia – Kraków', 'IC Kielce – Lublin', 'TLK Kielce – Warszawa', 'S1']);
});

test('relations with stops out of order get the order set by hand', () => {
  const routes = [{ id: 1, members: [['n', 12, 'stop'], ['n', 11, 'stop'], ['w', 5, '']] }, { id: 2, members: [] }], stops = { 11: { tags: { name: 'A' } }, 12: { tags: { name: 'B' } } };
  assert.deepEqual(inOrder(routes, stops, { 1: { from: [1], names: ['A', 'B'] } })[0].members, [['n', 11, 'stop'], ['n', 12, 'stop']]);
  assert.throws(() => inOrder(routes, stops, { 1: { from: [1], names: ['C'] } }), /no stop C/);
});

test('a route that leaves the shape is told where to pass, and one beside it is not', () => {
  const line = (y, from = 0, to = 20) => Array.from({ length: to - from + 1 }, (_, i) => [20 + (from + i) / 100, y]);
  const shape = [...line(52, 0, 5), ...line(52.03, 6, 14), ...line(52, 15, 20)];
  assert.equal(strayed([line(52.001)], line(52), () => true).total, 0);
  const { total, points } = strayed([line(52)], shape, () => true);
  assert.ok(total > 5000 && points.length >= 1);
  for (const { point } of points) assert.ok(point[1] > 52.02);
  assert.equal(strayed([line(52)], shape, () => false).total, 0);
});

test('stops are found along a shape in order, even where it comes back past an earlier one', () => {
  const out = Array.from({ length: 11 }, (_, i) => [20 + i / 100, 52]), shape = [...out, ...out.toReversed()];
  assert.deepEqual(along([{ point: [20.05, 52] }, { point: [20.1, 52] }, { point: [20.05, 52] }], shape), [5, 10, 16]);
});

test('a timetable may have quotes inside a plain field, and poles of one name are one stop', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'timetable-')), tables = {
    agency: 'agency_id,agency_name\n1,ZTM', routes: 'route_id,agency_id,route_short_name,route_long_name,route_type\nr,1,2,,900',
    calendar_dates: 'service_id,date,exception_type\nd,20270102,1', trips: 'route_id,service_id,trip_id,trip_headsign\nr,d,out,Sopot "Leśnik"\nr,d,back,Oliwa',
    stops: 'stop_id,stop_name,stop_lon,stop_lat\na1,Oliwa 01,18.5,54.4\na2,Oliwa 02,18.5,54.4\nb1,Zajezdnia 01,18.6,54.4\nb2,Zajezdnia 02,18.6,54.4',
    stop_times: 'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nout,8:00:00,8:00:00,a1,1\nout,8:05:00,8:05:00,b1,2\nback,9:00:00,9:00:00,b2,1\nback,9:05:00,9:05:00,a2,2',
  };
  for (const [name, text] of Object.entries(tables)) fs.writeFileSync(path.join(folder, name + '.txt'), text);
  const { patterns } = readFeed(folder, { id: 'gdansk' }, { start: '20270101', end: '20270131' }, poland);
  assert.equal(patterns.length, 1);
  assert.deepEqual([patterns[0].category, patterns[0].system, patterns[0].name, patterns[0].trips, ...patterns[0].stops.map(({ name }) => name)], ['tram', 'gdansk', '2', 2, 'Oliwa', 'Zajezdnia']);
  fs.rmSync(folder, { recursive: true });
});

test('dates are written as readers of each language expect', () => assert.deepEqual(['en', 'zh', 'ja'].map(lang => dated('20270127', lang)), ['27 January 2027', '2027年1月27日', '2027年1月27日']));
