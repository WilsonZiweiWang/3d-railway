import { readFile } from 'node:fs/promises';
import { corridors } from './coverage.mjs';
import { same } from './stations.mjs';
import { asOf, cityOf, credits, kinds, language, layers, major, neighbours, regions, systems } from './text.mjs';

const json = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const evidenceUrl = ({ evidence, sameEvidence }, key) => evidence[sameEvidence[key] ?? key].url;

// The stops that a corridor must pass, as IDs of the service that runs it.
export function trace({ id, serviceId, stops }, services, places) {
  const service = services.find(one => one.id === serviceId);
  if (!service) throw Error('Corridor ' + id + ' needs the service ' + serviceId);
  const found = stops.map(name => service.stops.find(stop => places[stop.stationId] && same(places[stop.stationId].name, name))?.id);
  const lost = found.indexOf(undefined);
  if (lost >= 0) throw Error('Corridor ' + id + ' does not stop at ' + stops[lost]);
  const order = found.map(key => service.stops.findIndex(stop => stop.id === key));
  return { serviceId, stops: order[0] > order.at(-1) ? found.toReversed() : found };
}

// Outlines without their holes.
const outer = polygons => polygons.map(polygon => polygon[0]);

export async function read(folder) {
  const [data, sources] = await Promise.all([readFile(folder + '/selected.json', 'utf8').then(JSON.parse), json('./sources.json')]);
  if (data.report.problems.length) throw Error('Unresolved services:\n' + data.report.problems.join('\n'));
  const { ways, clip, enclaves } = data;

  const places = {};
  for (const [key, { name, point }] of Object.entries(data.places)) places[key] = { name: major[name] ?? name, point, rank: name in major ? 1 : 3 };
  const inCity = new Set(Object.keys(systems));
  const exceptions = {}, branches = new Map(), services = data.services.map(service => {
    const { id, lineId, name, operator, ref, layer, mode, sub, stops, reversals } = service;
    if (inCity.has(layer) !== (service.area === 'urban')) throw Error('Unknown layer ' + layer + ' on ' + id);
    for (const { stationId } of [stops[0], stops.at(-1)]) if (places[stationId]?.rank === 3 && !inCity.has(layer)) places[stationId].rank = 2;
    if (reversals.length) exceptions[id] = { evidence: 'The train turns back in this station', reverseAtStopIds: reversals };
    branches.set(lineId, name);
    return { id, lineId, name, operator, layer, mode, ...(sub && { sub }), stops, status: 'open', publicYearRound: true, officialRef: evidenceUrl(sources, ref),
      inventoryIds: [lineId, ...(inCity.has(layer) ? ['system-' + layer] : []), ...corridors.filter(row => row.serviceId === id).map(row => row.id)] };
  });

  const shapes = { ...data.neighbours, ...enclaves }, [mainland, corsica] = data.neighbours.FRA.toSorted((a, b) => b[0].length - a[0].length);
  Object.assign(shapes, { FRA: [mainland], FRA2: [corsica] });
  const overlays = Object.entries(neighbours).map(([key, [name, , , at]]) => {
    if (shapes[key].length !== 1) throw Error('Review the outline of ' + name);
    return { name, at, color: '#285574', ring: shapes[key][0][0] };
  });
  const links = Object.values(sources.evidence).map(({ name, url }) => [name, url]);
  return {
    id: 'italy', asOf: asOf[0], credits, services, ways, places, land: data.land, rules: { stopToleranceMetres: 5, exceptions, boundaryPolygons: clip },
    cityLabels: ['mim', 'vet', 'rmm', 'nam', 'pat', 'cat'].map(key =>
      ({ name: cityOf(key)[0], point: systems[key][2], rank: 0 })),
    layers: { icr: { name: layers.icr[0], kind: kinds.icr[0] }, cr: { name: layers.cr[0], kind: kinds.cr[0] } },
    systems: Object.fromEntries(Object.entries(systems).map(([key, [, [name, , , color], at, distance]]) => [key, { city: cityOf(key)[0], name: cityOf(key)[0] + name, at, distance, color }])),
    borders: Object.values(data.regions).flatMap(outer), landOverlays: overlays,
    expected: [...corridors.map(row => ({ id: row.id, kind: 'corridor', trace: trace(row, data.services, data.places) })),
      ...Object.keys(systems).map(key => ({ id: 'system-' + key, kind: 'system' })), ...[...branches.keys()].map(id => ({ id, kind: 'branch' }))],
    omissions: {},
    regions: regions.map(([id, code, name, , , at, distance]) => ({ id, name, at, distance, tilt: .5, polygons: data.regions[code] })),
    view: { origin: [12.5, 42], scale: [148.6, 200], grid: [0, 0], detail: .2, mobileSpan: 1900, mobileMinDistance: 3700, near: { r1: 2600, r2: 420, r3: 60, dots: 200 },
      whole: { at: [12.4, 41.1], distance: 3050, tilt: .45 }, start: { height: 2746, back: 1327 } },
    text: Object.fromEntries(['en', 'zh', 'ja'].map((lang, i) => [lang, language(i, new Set(branches.values()), links)])),
  };
}
