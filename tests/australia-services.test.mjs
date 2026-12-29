import assert from 'node:assert/strict';
import test from 'node:test';
import { isRailRoute, readGtfs } from '../tools/australia/services.mjs';

test('includes passenger rail and excludes road services', () => {
  for (const type of [0, 1, 2, 100, 109, 400, 900]) assert.equal(isRailRoute(type), true, String(type));
  for (const type of ['', 3, 700, 1501]) assert.equal(isRailRoute(type), false, String(type));
});

test('keeps rail branches and omits rail-replacement trips', async () => {
  const files = {
    'agency.txt': 'agency_id,agency_name\na,Example Railway\n',
    'routes.txt': 'route_id,agency_id,route_short_name,route_long_name,route_type\nr,a,R,"Main, Branch Railway",2\n',
    'trips.txt': 'route_id,service_id,trip_id,shape_id\nr,d,train-a,a\nr,d,train-b,b\nr,d,coach,c\n',
    'stops.txt': 'stop_id,stop_name,stop_lon,stop_lat\na,Alpha,151,-33\nb,Beta,151.01,-33\nc,Gamma,151.02,-33\nd,Coach,151.04,-33\n',
    'stop_times.txt': 'trip_id,stop_id,stop_sequence\ntrain-a,a,1\ntrain-a,b,2\ntrain-b,a,1\ntrain-b,c,2\ncoach,a,1\ncoach,d,2\n',
    'shapes.txt': 'shape_id,shape_pt_lon,shape_pt_lat,shape_pt_sequence\na,151.01,-33,2\na,151,-33,1\nb,151,-33,1\nb,151.02,-33,2\n'
  };
  const [route] = await readGtfs(files, { id: 'example', replacement: trip => trip.trip_id === 'coach' });
  assert.equal(route.name, 'Main, Branch Railway');
  assert.equal(route.operator, 'Example Railway');
  assert.deepEqual(route.trips.map(trip => trip.stops.map(stop => stop.id)), [['a', 'b'], ['a', 'c']]);
  assert.deepEqual(route.trips[0].shape, [[151, -33], [151.01, -33]]);
});
