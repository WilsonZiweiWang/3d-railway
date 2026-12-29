const railwayTypes = new Set([0, 1, 2, 5, 6, 7, 11, 12, 400, 401, 402, 403, 404, 405]);

export function isRailRoute(routeType) {
  if (routeType === '' || routeType == null) return false;
  const type = Number(routeType);
  return railwayTypes.has(type) || (type >= 100 && type <= 117) || (type >= 900 && type <= 906);
}

function splitCsv(line) {
  if (!line.includes('"')) return line.split(',');
  return (line + ',').matchAll(/(?:"((?:[^"]|"")*)"|([^,]*)),/g)
    .map(([, quoted, bare]) => quoted === undefined ? bare : quoted.replaceAll('""', '"')).toArray();
}

async function* records(input, key, wanted) {
  if (!input) return;
  const lines = typeof input === 'string' ? input.split(/\r?\n/) : typeof input === 'function' ? input() : input;
  let fields, keyIndex;
  for await (const line of lines) {
    if (!line) continue;
    const values = splitCsv(line);
    if (!fields) {
      fields = values.map(field => field.replace(/^\uFEFF/, ''));
      keyIndex = fields.indexOf(key);
      continue;
    }
    if (wanted && !wanted.has(values[keyIndex])) continue;
    yield Object.fromEntries(fields.map((field, index) => [field, values[index] ?? '']));
  }
}

const replacementText = /\b(?:rail replacement|replacement (?:bus|coach)|(?:bus|coach) replacement|replacement service)\b/i;

export async function readGtfs(files, source) {
  const agencies = new Map(), routes = new Map(), trips = new Map(), shapes = new Map(), stations = new Map();
  for await (const row of records(files['agency.txt'])) agencies.set(row.agency_id, row.agency_name);
  for await (const route of records(files['routes.txt'])) {
    const name = route.route_long_name || route.route_short_name;
    if (isRailRoute(route.route_type) && !replacementText.test([name, route.route_short_name, route.route_desc].join(' '))
      && (source.route?.(route) ?? true)) {
      routes.set(route.route_id, {
        id: route.route_id, source: source.id, name, shortName: route.route_short_name,
        operator: agencies.get(route.agency_id) ?? agencies.values().next().value,
        color: route.route_color, type: Number(route.route_type), trips: []
      });
    }
  }
  for await (const trip of records(files['trips.txt'], 'route_id', routes)) {
    if (!routes.has(trip.route_id) || replacementText.test(trip.trip_headsign) || source.replacement?.(trip)) continue;
    trips.set(trip.trip_id, { route: routes.get(trip.route_id), shapeId: trip.shape_id, stops: [] });
    if (trip.shape_id && !shapes.has(trip.shape_id)) shapes.set(trip.shape_id, []);
  }
  for await (const stop of records(files['stops.txt'])) {
    stations.set(stop.stop_id, {
      id: stop.stop_id, parent: stop.parent_station, name: stop.stop_name,
      point: [+stop.stop_lon, +stop.stop_lat], platform: stop.platform_code
    });
  }
  for await (const row of records(files['stop_times.txt'], 'trip_id', trips)) {
    if (row.pickup_type === '1' && row.drop_off_type === '1') continue;
    const trip = trips.get(row.trip_id), stop = stations.get(row.stop_id);
    if (trip && stop) trip.stops.push([+row.stop_sequence, stop]);
  }
  for await (const row of records(files['shapes.txt'], 'shape_id', shapes)) {
    shapes.get(row.shape_id)?.push([+row.shape_pt_sequence, [+row.shape_pt_lon, +row.shape_pt_lat]]);
  }
  for (const [id, points] of shapes) shapes.set(id, points.sort(([a], [b]) => a - b).map(([, point]) => point));
  const patterns = new Map([...routes.keys()].map(id => [id, new Set()]));
  for (const { route, shapeId, stops } of trips.values()) {
    if (stops.length < 2 || stops.some(([, stop]) => source.replacementStop?.(stop))) continue;
    const ordered = stops.sort(([a], [b]) => a - b).map(([, stop]) => stop);
    const key = JSON.stringify([shapeId, ordered.map(stop => stop.id)]);
    if (patterns.get(route.id).has(key)) continue;
    patterns.get(route.id).add(key);
    route.trips.push({ shape: shapes.get(shapeId), stops: ordered });
  }
  return [...routes.values()].filter(route => route.trips.length);
}
