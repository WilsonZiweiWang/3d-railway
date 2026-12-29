// Track from OpenStreetMap for services that the feeds lack or draw as straight lines, and the stations opened since the feeds were made.
import fs from 'node:fs';
import path from 'node:path';

export const relations = {
  'on-polar-bear': 6578291,
  'on-northlander': 23123602,
  tshiuetin: 8244925,
  keewatin: 8242888,
  'amtrak-adirondack': 4073816,
  'amtrak-cascades': 10945392,
  'exo-15': 2710825,          // the feed still has the way to Gare Centrale by the detour given up in January 2026
  'ttc-5': 6549497,
  'ttc-6': 19932000,
  'edm-valley': 16653794,
  'rem-deux-montagnes': 19668643,
  'rem-anse-a-lorme': 19668926,
  'stm-1': 58433,
  'stm-2': 3228499,
  'stm-4': 270252,
  'stm-5': 270255,
};
// Where to begin: of the trains from the United States only the part near Canada is needed, and the border cuts the rest.
const firstStop = { 'amtrak-adirondack': 'Rouses Point', 'amtrak-cascades': 'Bellingham Fairhaven' };
// The Northlander relation lists stops but no track yet. Its track is the GO and Canadian route to Washago, and the railways north of there.
const NORTHLANDER = 'on-northlander', northlanderTrack = [365949, 1828833];
// Feeds have these stations' lines, but not yet the stations.
const added = {
  'go-kitchener': { relation: 7641341, names: ['Mount Dennis'] },
  'up-express': { relation: 7641341, names: ['Mount Dennis'] },
  'go-lakeshore-west': { relation: 19763278, names: ['Confederation GO'] },
};

// Boxes [south, west, north, east] where a relation misses a piece of its track, and the kind of railway to look for there.
const holes = { tshiuetin: ['rail', 53.27, -66.23, 53.34, -66.16], 'stm-1': ['subway', 45.455, -73.58, 45.475, -73.555] };

export const queries = {
  'gaps.json': `[out:json][timeout:300];relation(id:${[...new Set([...Object.values(relations), ...Object.values(added).map(a => a.relation)])].join(',')});out body;>;out body qt;`,
  'northlander.json': `[out:json][timeout:300];relation(id:${northlanderTrack.join(',')});way(r)(43.6,-79.8,44.9,-78.9)->.south;` +
    '(.south;way[railway=rail][!service](44.6,-79.7,46.45,-78.9);way[railway=rail][!service](46.25,-81.45,49.15,-79.3););out body;>;out skel qt;',
  'holes.json': `[out:json][timeout:60];(${Object.values(holes).map(([kind, ...box]) => `way[railway=${kind}](${box.join(',')});`).join('')});out body;>;out skel qt;`,
};

const sourceOf = id => `OpenStreetMap relation ${id}`;

export function readCorrections(folder) {
  const load = file => {
    const { elements, osm3s } = JSON.parse(fs.readFileSync(path.join(folder, 'osm', file), 'utf8')), by = type => new Map(elements.filter(e => e.type === type).map(e => [e.id, e]));
    return { nodes: by('node'), ways: by('way'), relations: by('relation'), date: osm3s.timestamp_osm_base };
  };
  const gaps = load('gaps.json'), north = load('northlander.json'), extra = load('holes.json');
  const wayOf = ({ nodes }, way) => ({ id: way.id, nodeIds: way.nodes, tags: way.tags ?? {}, points: way.nodes.map(n => [nodes.get(n).lon, nodes.get(n).lat]) });
  const stopsOf = id => gaps.relations.get(id).members.filter(m => m.type === 'node' && m.role.startsWith('stop')).map(m => gaps.nodes.get(m.ref))
    .filter(n => n.tags?.name).map(n => ({ id: String(n.id), name: n.tags.name.trim().replace(/^Finch West Station$/, 'Finch West'), point: [n.lon, n.lat] }));

  const out = {};
  for (const [service, id] of Object.entries(relations)) {
    if (!gaps.relations.has(id)) throw new Error(`${service}: relation ${id} is missing; run tools/canada/fetch.mjs`);
    let ways = gaps.relations.get(id).members.filter(m => m.type === 'way' && !m.role.startsWith('platform')).map(m => gaps.ways.get(m.ref))
      .filter(w => ['rail', 'light_rail', 'subway', 'tram'].includes(w.tags?.railway)).map(w => wayOf(gaps, w));
    let stops = stopsOf(id);
    if (service === 'exo-15') stops.unshift(stops.pop());     // the relation lists its first stop, Côte-de-Liesse, last
    if (firstStop[service]) {
      stops = stops.slice(stops.findIndex(s => s.name === firstStop[service]));
      ways = ways.filter(w => w.points.some(p => p[1] > stops[0].point[1] - 0.05));    // all of these run north
    }
    if (holes[service]) {
      const [kind, south, west, up, east] = holes[service];
      ways.push(...[...extra.ways.values()].filter(w => w.tags?.railway === kind).map(w => wayOf(extra, w)).filter(w => w.points.some(([x, y]) => x > west && x < east && y > south && y < up)));
    }
    out[service] = { source: sourceOf(id), allTracks: true, ways: [...new Map(ways.map(w => [w.id, w])).values()], stops };
  }
  // The feed has the official names of the métro stations; only its track is drawn as straight lines.
  for (const key of ['stm-1', 'stm-2', 'stm-4', 'stm-5']) delete out[key].stops;
  out[NORTHLANDER].ways = [...north.ways.values()].filter(w => w.tags?.railway === 'rail').map(w => wayOf(north, w));
  delete out[NORTHLANDER].allTracks;
  out[NORTHLANDER].source += ' (stops) and OpenStreetMap railway=rail ways between Toronto and Cochrane (track)';
  out[NORTHLANDER].reverseAt = ['Timmins (Porcupine)'];
  for (const [service, { relation, names }] of Object.entries(added)) {
    const found = stopsOf(relation).filter(s => names.includes(s.name)).map(s => ({ name: s.name.replace(/ GO$/, ''), point: s.point }));
    if (found.length !== names.length) throw new Error(`${service}: relation ${relation} lacks ${names.join(', ')}`);
    out[service] = { source: sourceOf(relation), addStops: found };
  }
  return { corrections: out, date: gaps.date };
}
