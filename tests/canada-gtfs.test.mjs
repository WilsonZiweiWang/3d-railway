import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCSV, railPatterns } from '../tools/canada/gtfs.mjs';

test('reads GTFS commas, escaped quotes and newlines inside fields', () => {
  assert.deepEqual(parseCSV('\ufeffid,name\r\n1,"Toronto, Union"\r\n2,"A ""quote""\nNext"\r\n'), [
    { id: '1', name: 'Toronto, Union' }, { id: '2', name: 'A "quote"\nNext' }
  ]);
});

test('rail patterns retain branches, sort sequences and omit bus and inactive trips', () => {
  const tables = Object.fromEntries(Object.entries({
    routes: 'route_id,route_long_name,route_type\nrail-main,Main,2\nrail-branch,Branch,2\nbus,Main,3',
    trips: 'route_id,service_id,trip_id,shape_id\nrail-main,d,trip-a,s\nrail-main,d,trip-b,s\nrail-branch,d,trip-c,\nbus,d,trip-d,s\nrail-branch,old,trip-e,s',
    calendar_dates: 'service_id,date,exception_type\nd,20261229,1\nold,20261215,1',
    stops: 'stop_id,stop_name,stop_lon,stop_lat\na,West,-79,43\nb,Central,-78,43\nc,East,-77,43',
    stop_times: 'trip_id,stop_id,stop_sequence\ntrip-a,b,10\ntrip-a,a,2\ntrip-b,b,2\ntrip-b,a,10\ntrip-c,a,2\ntrip-c,c,10\ntrip-d,a,2\ntrip-d,b,10\ntrip-e,b,2\ntrip-e,c,10',
    shapes: 'shape_id,shape_pt_lon,shape_pt_lat,shape_pt_sequence\ns,-78,43,10\ns,-79,43,2',
  }).map(([name, csv]) => [name, parseCSV(csv)]));
  const patterns = railPatterns(tables, { start: '20261228', end: '20270103', types: ['2'] });
  assert.deepEqual(patterns.map(pattern => pattern.routeId), ['rail-main', 'rail-branch']);
  assert.deepEqual(patterns[0].stopIds, ['a', 'b']);
  assert.deepEqual(patterns[0].shape, [[-79, 43], [-78, 43]]);
  assert.equal(patterns[1].shape, null);
});

test('a pattern carries the public route number, for feeds whose route IDs change with each edition', () => {
  const tables = Object.fromEntries(Object.entries({
    routes: 'route_id,route_short_name,route_long_name,route_type\n01250425-KI,KI,Kitchener,2', trips: 'route_id,service_id,trip_id,shape_id\n01250425-KI,d,t,',
    calendar_dates: 'service_id,date,exception_type\nd,20250113,1', stops: 'stop_id,stop_name,stop_lon,stop_lat\na,A,-79,43\nb,B,-78,43',
    stop_times: 'trip_id,stop_id,stop_sequence\nt,a,1\nt,b,2' }).map(([name, csv]) => [name, parseCSV(csv)]));
  assert.equal(railPatterns(tables, { start: '20250113', end: '20250119', types: ['2'] })[0].ref, 'KI');
});

test('a timing point where nobody can board or alight is not a stop', () => {
  const tables = Object.fromEntries(Object.entries({
    routes: 'route_id,route_short_name,route_long_name,route_type\nr,15,Mascouche,2', trips: 'route_id,service_id,trip_id,shape_id\nr,d,t,',
    calendar_dates: 'service_id,date,exception_type\nd,20250113,1', stops: 'stop_id,stop_name,stop_lon,stop_lat\na,A,-79,43\nx,Junction,-78.5,43\nb,B,-78,43',
    stop_times: 'trip_id,stop_id,stop_sequence,pickup_type,drop_off_type\nt,a,1,0,1\nt,x,2,1,1\nt,b,3,1,0' }).map(([name, csv]) => [name, parseCSV(csv)]));
  assert.deepEqual(railPatterns(tables, { start: '20250113', end: '20250119', types: ['2'] })[0].stopIds, ['a', 'b']);
});
