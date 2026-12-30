import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { match } from '../passenger/routes.mjs';
import { lengthOf, metres } from '../routes/geo.mjs';

const brisbane = 'Roma Street';
const adelaide = 'Adelaide Parklands Terminal';
const coast = [brisbane, 'Caboolture', 'Landsborough', 'Nambour', 'Cooroy', 'Gympie North', 'Maryborough West', 'Howard',
  'Bundaberg', 'Miriam Vale', 'Gladstone', 'Mount Larcom', 'Rockhampton'];
const journeys = [
  ['Spirit of Queensland', 'Queensland Rail', 'narrow', [...coast, 'St Lawrence', 'Carmila', 'Sarina', 'Mackay', 'Proserpine',
    'Bowen', 'Home Hill', 'Ayr', 'Giru', 'Townsville', 'Ingham', 'Cardwell', 'Tully', 'Innisfail', 'Babinda', 'Gordonvale', 'Cairns']],
  ['Tilt Train', 'Queensland Rail', 'narrow', coast],
  ['Spirit of the Outback', 'Queensland Rail', 'narrow', [...coast.filter(name => !['Landsborough', 'Howard'].includes(name)),
    'Duaringa', 'Bluff', 'Blackwater', 'Emerald', 'Anakie', 'Alpha', 'Jericho', 'Barcaldine', 'Ilfracombe', 'Longreach']],
  ['Westlander', 'Queensland Rail', 'narrow', [brisbane, 'Corinda', 'Ipswich', 'Rosewood', 'Laidley', 'Gatton',
    'Helidon', 'Toowoomba', 'Oakey', 'Dalby', 'Chinchilla', 'Miles', 'Yuleba', 'Roma', 'Mitchell', 'Morven', 'Charleville']],
  ['Inlander', 'Queensland Rail', 'narrow', ['Townsville', 'Charters Towers', 'Pentland', 'Torrens Creek', 'Hughenden',
    'Richmond', 'Julia Creek', 'Cloncurry', 'Duchess', 'Mount Isa']],
  ['The Ghan', 'Journey Beyond', 'standard', [adelaide, 'Alice Springs', 'Katherine', 'Darwin']],
  ['Indian Pacific', 'Journey Beyond', 'standard', ['East Perth', 'Kalgoorlie', 'Cook', adelaide, '@Gladstone SA', '@Peterborough', 'Broken Hill',
    '@Parkes', '@Lithgow', 'Sydney Central']],
  ['Great Southern', 'Journey Beyond', 'standard', [adelaide, '@Stawell', 'Broadmeadows', '@Albury', '@Junee',
    '@Goulburn', '@Campbelltown', '@Singleton', 'Coffs Harbour', 'Acacia Ridge']],
  ['Australind', 'Transwa', 'narrow', ['Perth', 'Armadale', 'Serpentine', 'North Dandalup', 'Pinjarra', 'Waroona', 'Yarloop',
    'Cookernup', 'Harvey', 'Brunswick Junction', 'Bunbury Terminal']]
];

const stationsById = {
  'Adelaide Parklands Terminal': 3320, 'Roma Street': 1673, Darwin: 2594, 'Bunbury Terminal': 2719, 'East Perth': 2910,
  Pinjarra: 3172, Broadmeadows: 2071, 'Acacia Ridge': 1427, 'Southern Cross': 2932, 'Gladstone SA': 3308
};
const aliases = { 'Sydney Central': 'CENTRAL' };
const normalize = name => name.toUpperCase().replace(/\b(?:RAILWAY |RAIL |TRAIN )?STATION\b/g, '').replace(/[^A-Z0-9]/g, '');
const align = point => point.map(n => Math.round(n * 1e4) / 1e4);

function lookup(stations, name, operator) {
  const key = normalize(aliases[name] ?? name);
  const state = operator === 'Queensland Rail' ? 'QLD' : operator === 'Transwa' ? 'WA' : null;
  return stations.find(row => row.properties.objectid === stationsById[name]) ?? stations.find(row =>
    row.properties.name && (!state || row.properties.state === state) && normalize(row.properties.name) === key
    && /operational/i.test(row.properties.operationalstatus));
}

const boxes = points => points.reduce(([w, s, e, n], [x, y]) => [Math.min(w, x), Math.min(s, y), Math.max(e, x), Math.max(n, y)],
  [Infinity, Infinity, -Infinity, -Infinity]);

function matchesGauge(track, gauge) {
  return new RegExp(gauge, 'i').test(track.gauge ?? '') || !track.gauge || track.gauge === 'Unknown';
}

function traceLeg(tracks, a, b, gauge, id) {
  const gap = metres(a.point, b.point);
  const pad = Math.max(0.13, Math.min(1.9, gap / 165000));
  const [west, south, east, north] = boxes([a.point, b.point]);
  const ways = tracks.filter(track => {
    const [w, s, e, n] = track.bounds;
    const perthToKalgoorlie = id === 'Indian Pacific' && a.name === 'East Perth' && track.name === 'PERTH KALGOORLIE RAILWAY';
    return w <= east + pad && e >= west - pad && s <= north + pad && n >= south - pad
      && (matchesGauge(track, gauge) || perthToKalgoorlie);
  }).map(track => ({ ...track, serviceIds: [id] }));
  const traced = match({ id, stops: [a, b] }, ways, { stopToleranceMetres: 145 });
  return traced.parts.length && traced.parts.reduce((sum, points) => sum + lengthOf(points), 0) < gap * 3.5
    ? traced.parts : [];
}

export function longDistance(features, stations) {
  const tracks = features.flatMap(({ properties, geometry }) => {
    if (!geometry?.coordinates || properties.featuresubtype === 90017) return [];
    const pieces = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
    return pieces.map((line, i) => ({ id: `${properties.objectid}/${i}`, points: line.map(align), bounds: boxes(line),
      gauge: properties.track_gauge, name: properties.name }));
  });
  const diagnostics = [];
  const services = journeys.map(([name, operator, gauge, itinerary]) => {
    const stops = itinerary.map(title => {
      const name = title.replace(/^@/, '');
      const feature = lookup(stations, name, operator);
      if (!feature) diagnostics.push(`${operator} ${name}: station missing from the national dataset`);
      return feature && { id: String(feature.properties.objectid), name, point: feature.geometry.coordinates, waypoint: title.startsWith('@') };
    }).filter(Boolean);
    const trips = [];
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = stops.slice(i - 1, i + 1);
      const pieces = traceLeg(tracks, a, b, gauge, name);
      if (!pieces.length) {
        diagnostics.push(`${name}: no verified track from ${a.name} to ${b.name}`);
        continue;
      }
      for (const shape of pieces) trips.push({ shape, stops: [a, b].filter(stop => !stop.waypoint) });
    }
    return { id: name, source: 'long-distance', operator, name, type: 2, trips };
  });
  return { services, diagnostics };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = path.resolve(process.argv[2] ?? 'downloads/australia');
  const files = fs.readdirSync(folder);
  const readLayers = prefix => files.filter(file => file.startsWith(prefix) && file.endsWith('.geojson'))
    .flatMap(file => JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8')).features ?? []);
  const { services, diagnostics } = longDistance(readLayers('track-'), readLayers('stations-'));
  for (const issue of diagnostics) console.log(issue);
  fs.writeFileSync(path.join(folder, 'long-distance-services.json'), JSON.stringify(services));
  fs.writeFileSync(path.join(folder, 'long-distance-issues.json'), JSON.stringify(diagnostics, null, 2));
}
