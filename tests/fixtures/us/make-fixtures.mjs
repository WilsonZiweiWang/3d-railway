// Writes the tiny made-up copies of each US source format that tests/us.test.mjs reads, into this folder: node tests/fixtures/us/make-fixtures.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const fc = features => JSON.stringify({ type: 'FeatureCollection', features: features.map(([properties, geometry]) => ({ type: 'Feature', id: properties.OBJECTID, geometry, properties })) }, null, 1) + '\n';
const line = coordinates => ({ type: 'LineString', coordinates });
const multi = coordinates => ({ type: 'MultiLineString', coordinates });
const pt = coordinates => ({ type: 'Point', coordinates });
let oid = 0;
const route = (ntd_id, feed_id, route_id, route_short_name, route_long_name, route_type, shape_id, geometry) =>
  [{ OBJECTID: ++oid, ntd_id, feed_id, shape_id, route_id, agency_id: '1', route_short_name, route_long_name, route_type }, geometry];
fs.writeFileSync(path.join(dir, 'ntm-routes.geojson'), fc([
  route('00008', '00008_1', '190', '', 'MAX Yellow Line', '0', 'a', line([[-122.68, 45.52], [-122.67, 45.53]])),
  route('00008', '00008_1', '190', '', 'MAX Yellow Line', '0', 'b', line([[-122.67, 45.53], [-122.68, 45.52]])),
  route('00008', '00008_1', '190', '', 'MAX Yellow Line', '0', 'c', line([[-122.67, 45.53], [-122.66, 45.54]])),
  route('20008', '20008_6', 'A', 'A', '8 Avenue Express', '1', 'A..N', line([[-73.99, 40.75], [-73.98, 40.76]])),
  route('20100', '20100_1', '1', '', 'Babylon Branch', '2', 'b1', line([[-73.6, 40.7], [-73.3, 40.7]])),
  route('20100', '20100_1', '2', '', 'Babylon Branch', '2', 'b2', line([[-73.6, 40.71], [-73.4, 40.71]])),
  route('90015', '90015_1', 'PH', 'PH', 'Powell-Hyde', '5', 'ph', line([[-122.41, 37.78], [-122.42, 37.80]])),
  route('30019;30020', '30019_1', 'INC', '', 'Monongahela Incline', '7', 'inc', line([[-80.01, 40.43], [-80.01, 40.44]])),
  route('90299', '90299_1', 'MONO', '', 'Las Vegas Monorail', '12', 'mono', line([[-115.17, 36.10], [-115.16, 36.13]])),
  route('00008', '00008_1', '4', '4', 'Division/Fessenden', '3', 'bus', line([[-122.6, 45.5], [-122.5, 45.5]])),
]));
oid = 0;
const stop = (ntd_id, feed_id, stop_id, stop_name, location_type, parent_station, stop_type, at) =>
  [{ OBJECTID: ++oid, ntd_id, feed_id, stop_id, stop_name, location_type, parent_station, stop_type }, pt(at)];
fs.writeFileSync(path.join(dir, 'ntm-stops.geojson'), fc([
  stop('20008', '20008_6', 'A27', '42 St-Port Authority Bus Terminal', '1', '', '', [-73.9897, 40.7573]),
  stop('20008', '20008_6', 'A27N', '42 St-Port Authority Bus Terminal', '0', 'A27', '1', [-73.9898, 40.7574]),
  stop('20008', '20008_6', 'A27S', '42 St-Port Authority Bus Terminal', '0', 'A27', '1', [-73.9896, 40.7572]),
  stop('00008', '00008_1', '7777', 'Pioneer Square South', '0', '', '0;3', [-122.6781, 45.5185]),
]));
oid = 0;
// Agencies: the National Transit Map names each NTD id; a route of agencies that share a feed has their ids joined by ";". 90299 is left out.
const agency = (NTAD_NTD_ID, NTD_ID, Agency_Name) => [{ OBJECTID: ++oid, NTD_ID, NTAD_NTD_ID, Agency_Name, Common_Name: Agency_Name, City: '', State: '' }, null];
fs.writeFileSync(path.join(dir, 'ntm-agencies.geojson'), fc([
  agency('00008', '00008', 'Tri-County Metropolitan Transportation District of Oregon'),
  agency('20008', '20008', 'MTA New York City Transit'),
  agency('20100', '20100', 'MTA Long Island Rail Road'),
  agency('90015', '90015', 'City and County of San Francisco'),
  agency('30019;30020', '30020', 'Second Incline Authority'),
  agency('30019;30020', '30019', 'Port Authority of Allegheny County'),
]));
oid = 0;
fs.writeFileSync(path.join(dir, 'amtrak-routes.geojson'), fc([
  [{ OBJECTID: ++oid, name: 'Empire Builder', ROUTE_URL: '' }, line([[-87.64, 41.88], [-122.33, 47.60]])],
  [{ OBJECTID: ++oid, name: 'Empire Builder', ROUTE_URL: '' }, line([[-117.40, 47.66], [-122.68, 45.53]])],
  [{ OBJECTID: ++oid, name: 'Acela', ROUTE_URL: '' }, multi([[[-77.01, 38.90], [-74.00, 40.75]], [[-74.00, 40.75], [-71.06, 42.35]]])],
]));
oid = 0;
fs.writeFileSync(path.join(dir, 'amtrak-stations.geojson'), fc([
  [{ OBJECTID: ++oid, StnType: 'TRAIN', Code: 'CHI', Name: 'Union Station', StationName: 'Chicago, IL', City: 'Chicago', State: 'IL' }, pt([-87.641015, 41.878992])],
  [{ OBJECTID: ++oid, StnType: 'BUS', Code: 'XYZ', Name: 'Bus Stop', StationName: 'Somewhere, IL', City: 'Somewhere', State: 'IL' }, pt([-88, 41])],
]));
oid = 0;
const arc = (FRAARCID, PASSNGR, NET, RROWNER1, coordinates) => [{ OBJECTID: ++oid, FRAARCID, RROWNER1, PASSNGR, NET }, line(coordinates)];
fs.writeFileSync(path.join(dir, 'narn-passenger.geojson'), fc([
  arc(11, 'A', 'M', 'BNSF', [[-100, 40], [-100.1, 40.1]]),
  arc(12, 'C', 'M', 'METX', [[-87.7, 41.8], [-87.8, 41.8]]),
  arc(13, null, 'M', 'UP', [[-100, 41], [-100.1, 41.1]]),
  arc(14, 'T', 'M', 'DSNG', [[-107.9, 37.3], [-107.8, 37.4]]),
  arc(15, 'C', 'X', 'SCAX', [[-118, 34], [-118.1, 34.1]]),
  arc(16, 'R', 'M', 'NYCT', [[-73.9, 40.8], [-73.95, 40.85]]),
  arc(17, 'V', 'M', 'VIA', [[-79.4, 43.6], [-79.5, 43.7]]),
]));
// Relations: one tile has the first relation with some of its stop nodes; the second has it again with the rest, and one more relation.
const osm = elements => JSON.stringify({ version: 0.6, elements }) + '\n';
const node = (id, lon, lat, tags) => ({ type: 'node', id, lat, lon, tags });
const metra = { type: 'relation', id: 100, tags: { type: 'route', route: 'train', ref: 'BNSF', name: 'Metra BNSF: Aurora => Chicago', operator: 'Metra', network: 'Metra' },
  members: [{ type: 'node', ref: 1, role: 'stop' }, { type: 'node', ref: 2, role: 'platform' }, { type: 'way', ref: 50, role: '' }, { type: 'node', ref: 3, role: 'stop_exit_only' }, { type: 'node', ref: 4, role: 'stop' }] };
const old = { type: 'relation', id: 101, tags: { type: 'route', route: 'light_rail', name: 'Old Line' },
  members: [{ type: 'way', ref: 60, role: '' }, { type: 'node', ref: 5, role: 'platform' }, { type: 'node', ref: 6, role: 'platform_entry_only' }] };
fs.writeFileSync(path.join(dir, 'relations', 'tile--90_40_-88_42.json'), osm([metra, node(1, -88.32, 41.76, { name: 'Aurora', railway: 'stop' }), node(2, -88.321, 41.761, { name: 'Aurora platform' }), node(3, -87.64, 41.88, { name: 'Chicago Union Station' })]));
fs.writeFileSync(path.join(dir, 'relations', 'tile--88_40_-86_42.json'), osm([metra, old, node(3, -87.64, 41.88, { name: 'Chicago Union Station' }), node(4, -87.63, 41.87, {}), node(5, -87.0, 41.0, { name: 'First' }), node(6, -87.1, 41.1, { name: 'Second' })]));

// States: a shapefile with two polygons, the second with two rings, and its dBASE table.
const rings = [[[[-100, 40], [-100, 41], [-99, 41], [-99, 40], [-100, 40]]], [[[-80, 30], [-80, 31], [-79, 31], [-80, 30]], [[-78, 30], [-78, 30.5], [-77.5, 30.5], [-78, 30]]]];
const records = rings.map((parts, i) => {
  const points = parts.flat(), n = 44 + 4 * parts.length + 16 * points.length, b = Buffer.alloc(8 + n);
  b.writeInt32BE(i + 1, 0); b.writeInt32BE(n / 2, 4); b.writeInt32LE(5, 8);
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach((v, k) => b.writeDoubleLE(v, 12 + 8 * k));
  b.writeInt32LE(parts.length, 44); b.writeInt32LE(points.length, 48);
  let at = 0; parts.forEach((p, k) => { b.writeInt32LE(at, 52 + 4 * k); at += p.length; });
  points.forEach(([x, y], k) => { b.writeDoubleLE(x, 52 + 4 * parts.length + 16 * k); b.writeDoubleLE(y, 60 + 4 * parts.length + 16 * k); });
  return b;
});
const head = Buffer.alloc(100); head.writeInt32BE(9994, 0); head.writeInt32BE((100 + records.reduce((s, r) => s + r.length, 0)) / 2, 24); head.writeInt32LE(1000, 28); head.writeInt32LE(5, 32);
fs.writeFileSync(path.join(dir, 'states.shp'), Buffer.concat([head, ...records]));
const fields = [['STATEFP', 2], ['STUSPS', 2], ['NAME', 20]], rows = [['91', 'TL', 'Testland'], ['92', 'IS', 'Isle São Tomé']];
const recordLength = 1 + fields.reduce((s, f) => s + f[1], 0), headLength = 32 + 32 * fields.length + 1;
const dbf = Buffer.alloc(headLength + recordLength * rows.length + 1, 0x20);
dbf.fill(0, 0, headLength); dbf[0] = 3; dbf.writeUInt32LE(rows.length, 4); dbf.writeUInt16LE(headLength, 8); dbf.writeUInt16LE(recordLength, 10);
fields.forEach(([name, length], k) => { dbf.write(name, 32 + 32 * k, 'latin1'); dbf[32 + 32 * k + 11] = 'C'.charCodeAt(0); dbf[32 + 32 * k + 16] = length; });
dbf[headLength - 1] = 0x0d;
rows.forEach((row, r) => { let at = headLength + r * recordLength + 1; row.forEach((v, k) => { Buffer.from(v, 'utf8').copy(dbf, at); at += fields[k][1]; }); });
dbf[dbf.length - 1] = 0x1a;
fs.writeFileSync(path.join(dir, 'states.dbf'), dbf);
