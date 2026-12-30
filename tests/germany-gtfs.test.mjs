import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { classify, readFeed } from '../tools/germany/gtfs.mjs';

const snapshot = { start: '20261228', end: '20261230' };

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'germany-gtfs-'));
  t.after(() => rm(dir, { recursive: true }));
  const tables = {
    agency: 'agency_id,agency_name\na,"Bahn, Süd"\n',
    routes: 'route_id,agency_id,route_short_name,route_long_name,route_type\nr,a,RE 1,,106\nb,a,SEV,,700\n',
    trips: 'route_id,service_id,trip_id,shape_id\nr,weekday,out,s1\nr,weekday,reverse,s2\nr,added,branch,\nr,removed,removed,s3\nb,weekday,bus,s4\n',
    calendar: 'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nweekday,1,0,0,0,0,0,0,20261228,20261230\nremoved,1,0,0,0,0,0,0,20261228,20261230\n',
    calendar_dates: 'service_id,date,exception_type\nadded,20261229,1\nremoved,20261228,2\n',
    stops: 'stop_id,stop_name,stop_lon,stop_lat,parent_station\ns,"Köln, \"\"Mitte\"\"\nHbf",6.95,50.94,\na1,Platform 1,6.95,50.94,s\na2,Platform 2,6.95,50.94,s\nb,Main,7.1,51,\nc,Branch,7.2,51,\nd,Removed,7.3,51,\n',
    stop_times: 'trip_id,stop_id,stop_sequence,pickup_type,drop_off_type\nout,b,20,,\nout,a1,10,,\nreverse,a2,20,,\nreverse,b,10,,\nbranch,a1,10,,\nbranch,c,20,,\nremoved,a1,10,,\nremoved,d,20,,\nbus,a1,10,,\nbus,d,20,,\n',
    shapes: 'shape_id,shape_pt_lon,shape_pt_lat,shape_pt_sequence\ns1,6.95,50.94,1\ns1,7.1,51,2\ns2,7.1,51,1\ns2,6.95,50.94,2\ns3,7.3,51,1\ns4,7.3,51,1\n',
  };
  await Promise.all(Object.entries(tables).map(([name, rows]) => writeFile(join(dir, name + '.txt'), rows)));
  return dir;
}

test('reads quoted UTF-8 fields and multiline German station names', async t => {
  const feed = await readFeed(await fixture(t), snapshot);
  assert.equal(feed.stops.get('s').name, 'Köln, "Mitte"\nHbf');
  assert.equal(feed.patterns[0].agency, 'Bahn, Süd');
});

test('uses calendar exceptions and leaves rail replacement buses out of the inventory', async t => {
  const feed = await readFeed(await fixture(t), snapshot);
  assert.equal(feed.patterns.length, 2);
  assert.ok(feed.patterns.every(pattern => pattern.category === 'regional'));
  assert.equal(feed.stops.has('d'), false);
  assert.deepEqual([...feed.shapes.keys()], ['s1', 's2']);
});

test('merges reversed duplicates across platforms and retains a branch with no shape', async t => {
  const { patterns } = await readFeed(await fixture(t), snapshot);
  const main = patterns.find(pattern => pattern.stopIds.includes('b'));
  const branch = patterns.find(pattern => pattern.stopIds.includes('c'));
  assert.deepEqual(main.stopIds, ['b', 's']);
  assert.deepEqual(main.shapeIds, ['s1', 's2']);
  assert.deepEqual(branch.stopIds, ['c', 's']);
  assert.deepEqual(branch.shapeIds, []);
});

test('keeps separate labels apart and merges the same line listed under two operators', async t => {
  const dir = await fixture(t);
  await writeFile(join(dir, 'routes.txt'), 'route_id,agency_id,route_short_name,route_long_name,route_type\nr,a,RE1,,2\nb,a,RE1,,2\n');
  await writeFile(join(dir, 'trips.txt'), 'route_id,service_id,trip_id,shape_id\nr,weekday,out,s1\nb,weekday,reverse,s2\n');
  const { patterns } = await readFeed(dir, snapshot);
  assert.equal(patterns.length, 1);
  assert.deepEqual(patterns[0].routeIds, ['b', 'r']);
  assert.equal(patterns[0].trips, 2);
});

test('puts shape points in sequence and shares equal points between shapes', async t => {
  const dir = await fixture(t);
  await writeFile(join(dir, 'shapes.txt'), 'shape_id,shape_pt_lon,shape_pt_lat,shape_pt_sequence\ns1,7.1,51,2\ns1,6.95,50.94,1\ns2,7.1,51,1\ns2,6.95,50.94,2\n');
  const { shapes } = await readFeed(dir, snapshot);
  assert.deepEqual(shapes.get('s1'), [[6.95, 50.94], [7.1, 51]]);
  assert.equal(shapes.get('s1')[0], shapes.get('s2')[1]);
});

test('counts what it leaves out by reason', async t => {
  const { excluded } = await readFeed(await fixture(t), snapshot);
  assert.deepEqual([...excluded], [['Not rail: route type 700', 1]]);
});

const of = (type, name, agency = 'x') => {
  const { category, label, highSpeed } = classify({ route_type: String(type), route_short_name: name, route_long_name: '' }, agency);
  return [category, label, highSpeed];
};

test('sorts basic rail routes by name into the five categories', () => {
  assert.deepEqual(of(2, 'ICE 11', 'DB Fernverkehr AG'), ['longDistance', 'ICE 11', true]);
  assert.deepEqual(of(2, 'EC ECM', 'SBB'), ['longDistance', 'EC', false]);
  assert.deepEqual(of(2, 'IC17', 'DB Fernverkehr (Codesharing)'), ['longDistance', 'IC 17', false]);
  assert.deepEqual(of(2, '82', 'SNCF'), ['longDistance', 'TGV 82', true]);
  assert.deepEqual(of(2, '90', 'DB Fernverkehr AG'), ['longDistance', 'RJX 90', false]);
  assert.deepEqual(of(2, 'THA', 'EUROSTAR'), ['longDistance', 'Eurostar', true]);
  assert.deepEqual(of(2, 'FLX20', 'Flixtrain'), ['longDistance', 'FLX 20', false]);
  assert.deepEqual(of(2, 'IC RE1', '800640 SÜWEX'), ['regional', 'RE 1', false]);
  assert.deepEqual(of(2, 'RB14a'), ['regional', 'RB 14a', false]);
  assert.deepEqual(of(2, '75', 'SBB'), ['regional', 'IR 75', false]);
  assert.deepEqual(of(2, 'HSB'), ['regional', 'HSB', false]);
  assert.deepEqual(of(2, 'S41'), ['sbahn', 'S41', false]);
  assert.deepEqual(of(2, 'S', 'DB Regio'), ['sbahn', 'S', false]);
  assert.deepEqual(of(2, 'SAB'), ['regional', 'SAB', false]);
  assert.deepEqual(of(1, 'U6'), ['metro', 'U6', false]);
  assert.deepEqual(of(0, 'M10'), ['tram', 'M10', false]);
  assert.deepEqual(of(0, 'U3', 'VerkehrsAG Nürnberg'), ['metro', 'U3', false]);
  assert.deepEqual(of(109, 'S 3'), ['sbahn', 'S3', false]);
});

test('leaves out excursions, car shuttles, replacement buses and buses filed as rail, with reasons', () => {
  const reason = (...route) => classify({ route_type: String(route[0]), route_short_name: route[1], route_long_name: '' }, route[2]).excluded;
  assert.match(reason(2, 'KJ1', 'Touristische Bahnen (diverse)'), /excursion/i);
  assert.match(reason(2, 'DRB', 'Pressnitztalbahn'), /excursion/i);
  assert.equal(reason(2, 'RB26', 'Pressnitztalbahn'), undefined);
  assert.match(reason(0, '23', 'Verkehrsverbund Stuttgart'), /excursion/i);
  assert.match(reason(2, 'Sylt', 'DB Fernverkehr AG'), /car shuttle/i);
  assert.match(reason(2, '830', 'Kurt Geis GmbH'), /bus/i);
  assert.match(reason(0, 'N7', 'VerkehrsAG Nürnberg'), /bus/i);
  assert.match(reason(0, '30', 'VerkehrsAG Nürnberg'), /bus/i);
  for (const tram of ['4', '8', '10', '11']) assert.equal(reason(0, tram, 'VerkehrsAG Nürnberg'), undefined);
  assert.match(reason(0, '98B', 'Verkehrsverbund Oberelbe'), /bus/i);
  assert.match(reason(0, 'RNV 77', 'Verkehrsverbund Rhein-Neckar'), /bus/i);
  assert.match(reason(2, 'SEV RE1', 'x'), /replacement/i);
  assert.match(reason(6, '60', 'WSW mobil GmbH'), /route type 6/);
  assert.match(reason(3, 'U7', 'x'), /route type 3/);
});
