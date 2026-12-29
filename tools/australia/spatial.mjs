import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { joinSections, lineIndex } from '../routes/trace.mjs';
import { lengthOf } from '../routes/geo.mjs';

const partsOf = geometry => geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
const numberKey = point => point.map(n => Math.round(n * 1e6) / 1e6);

function tracksWithStops(paths, stations) {
  const shapes = joinSections(paths.map(points => points.map(numberKey)));
  const indexes = shapes.map(shape => lineIndex(shape, 90));
  const stops = shapes.map(() => []);
  for (const station of stations) {
    const choices = indexes.map((index, i) => ({ at: index(station.point, true), i }))
      .filter(item => item.at).sort((a, b) => a.at.metres - b.at.metres);
    if (choices[0]) stops[choices[0].i].push([choices[0].at.along, station]);
  }
  return shapes.map((shape, i) => ({ shape, stops: stops[i].sort(([a], [b]) => a - b).map(([, station]) => station) }));
}

export function spatialServices(waRoutes, waStops, actRoutes, actStops) {
  const rawStops = waStops.features.filter(row => row.properties.status === 'Active');
  const routes = Map.groupBy(waRoutes.features.filter(row => {
    const { routetype, routename, servicenam } = row.properties;
    return routetype === 'Train' && /^90[1-9][FT]$/.test(servicenam)
      || ({ Prospector: /^PA0[12]$/, AvonLink: /^AV0[12]$/, MerredinLink: /^M0[14]$/ })[routename]?.test(servicenam);
  }), row => row.properties.routename);
  const wa = [...routes].map(([name, rows]) => {
    const regional = rows[0].properties.routetype === 'Transwa';
    const stops = rawStops.filter(row => row.properties.stoptype === (regional ? 'Transwa' : 'Rail'))
      .map(row => {
        const name = row.properties.stopname.replace(/ Stn(?: Transwa .*)?(?: Platform \d+)?$/i, '')
          .replace(/ Stn Platform \d+(?: Stand \d+)?$/i, '').trim();
        return { id: String(row.properties.objectid), parent: name.toLowerCase(), name, point: row.geometry.coordinates };
      });
    const shapes = rows.flatMap(row => partsOf(row.geometry));
    return { id: name, name, operator: regional ? 'Transwa' : 'Transperth', type: 2, source: 'wa', regional,
      trips: tracksWithStops(shapes, stops) };
  });
  const act = actRoutes.features.filter(row => row.properties.ROUTE_ID === '1');
  const shape = [...act].sort((a, b) => lengthOf(b.geometry.coordinates) - lengthOf(a.geometry.coordinates))[0].geometry.coordinates;
  const stops = [...Map.groupBy(actStops.features, row => row.properties.STOP_NAME.replace(/ Platform \d+$/, ''))]
    .map(([name, rows]) => ({ id: name, name, point: rows[0].geometry.coordinates }));
  return [...wa, { id: '1', name: 'Alinga Street – Gungahlin Place', operator: 'Transport Canberra', source: 'act', type: 0,
    trips: tracksWithStops([shape], stops) }];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = path.resolve(process.argv[2] ?? 'downloads/australia');
  const read = file => JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
  const routes = spatialServices(...['wa-routes', 'wa-stops', 'act-routes', 'act-rail-stops'].map(name => read(`${name}.geojson`)));
  fs.writeFileSync(path.join(folder, 'spatial-services.json'), JSON.stringify(routes));
  for (const route of routes) console.log(route.name, route.trips.length, new Set(route.trips.flatMap(trip => trip.stops.map(stop => stop.parent ?? stop.id))).size);
}
