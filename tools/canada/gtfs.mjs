// Reads the GTFS tables needed to select scheduled rail trip patterns.
export function parseCSV(csv) {
  const rows = [];
  let row = [], value = '', quoted = false;
  const source = csv.replace(/^\ufeff/, '');
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted && c === '"' && source[i + 1] === '"') {
      value += c;
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (!quoted && (c === ',' || c === '\r' || c === '\n')) {
      row.push(value);
      value = '';
      if (c !== ',') {
        if (c === '\r' && source[i + 1] === '\n') i++;
        rows.push(row);
        row = [];
      }
    } else {
      value += c;
    }
  }
  if (quoted) throw new Error('Unclosed quoted GTFS field');
  if (value || row.length) rows.push([...row, value]);
  const header = rows.shift();
  if (!header) return [];
  return rows.filter(fields => fields.some(Boolean)).map(fields =>
    Object.fromEntries(header.map((key, index) => [key, fields[index] ?? ''])));
}

function groupBy(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row[key])) groups.set(row[key], []);
    groups.get(row[key]).push(row);
  }
  return groups;
}

function dateOf(value) {
  return new Date(`${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T00:00:00Z`);
}

function activeServices({ calendar = [], calendar_dates = [] }, start, end) {
  const first = dateOf(start), last = dateOf(end);
  if (!Number.isFinite(+first) || !Number.isFinite(+last) || first > last) {
    throw new Error(`Invalid service window: ${start}–${end}`);
  }
  const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const byDate = groupBy(calendar_dates, 'date');
  const active = new Set();
  for (const day = first; day <= last; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10).replaceAll('-', '');
    const changes = new Map((byDate.get(date) ?? []).map(row => [row.service_id, row.exception_type]));
    for (const row of calendar) {
      if (row.start_date <= date && row.end_date >= date && row[weekdays[day.getUTCDay()]] === '1' &&
          changes.get(row.service_id) !== '2') active.add(row.service_id);
    }
    for (const [service, change] of changes) if (change === '1') active.add(service);
  }
  return active;
}

function pointOf(lon, lat) {
  const point = [Number(lon), Number(lat)];
  if (!lon || !lat || !point.every(Number.isFinite) || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90) {
    throw new Error(`Invalid GTFS coordinates: ${lon}, ${lat}`);
  }
  return point;
}

export function railPatterns(feed, { start, end, types, excludeTrips = [] }) {
  const routes = new Map(feed.routes.filter(route => types.includes(route.route_type))
    .map(route => [route.route_id, route]));
  const active = activeServices(feed, start, end);
  const excluded = new Set(excludeTrips);
  const trips = feed.trips.filter(trip => routes.has(trip.route_id) && active.has(trip.service_id) && !excluded.has(trip.trip_id));
  const tripIds = new Set(trips.map(trip => trip.trip_id));
  const shapeIds = new Set(trips.map(trip => trip.shape_id).filter(Boolean));
  const timetables = groupBy(feed.stop_times.filter(row => tripIds.has(row.trip_id) &&
    !(row.pickup_type === '1' && row.drop_off_type === '1')), 'trip_id');
  const points = groupBy((feed.shapes ?? []).filter(row => shapeIds.has(row.shape_id)), 'shape_id');
  const shapes = new Map([...points].map(([id, rows]) => [id, rows
    .sort((a, b) => a.shape_pt_sequence - b.shape_pt_sequence)
    .map(row => pointOf(row.shape_pt_lon, row.shape_pt_lat))]));
  const stopTable = new Map(feed.stops.map(row => [row.stop_id, row]));

  const distinct = new Map();
  for (const trip of trips) {
    const route = routes.get(trip.route_id);
    const times = timetables.get(trip.trip_id) ?? [];
    if (times.length < 2) continue;
    const stopIds = times.sort((a, b) => a.stop_sequence - b.stop_sequence).map(row => row.stop_id);
    const forward = stopIds.join('\n'), reverse = stopIds.toReversed().join('\n');
    const key = JSON.stringify([trip.route_id, forward < reverse ? forward : reverse]);
    const shape = shapes.get(trip.shape_id) ?? null;
    if (distinct.has(key) && (distinct.get(key).shape || !shape)) continue;
    const stops = stopIds.map(id => {
      const row = stopTable.get(id);
      if (!row) throw new Error(`Missing GTFS stop ${id} on ${trip.trip_id}`);
      return { id, name: row.stop_name, point: pointOf(row.stop_lon, row.stop_lat) };
    });
    distinct.set(key, { routeId: trip.route_id, tripId: trip.trip_id,
      ref: route.route_short_name, label: route.route_long_name || route.route_short_name, stopIds, stops, shape });
  }
  return [...distinct.values()];
}
