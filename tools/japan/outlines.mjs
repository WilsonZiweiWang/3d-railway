// Makes the land from the ministry's prefecture borders: each prefecture with its rings, and every coast and border once. Also finds stations in the sea.
// Points are [lon, lat] in degrees; lengths are in metres.
import { boxOf, insideOf, landOf, offLand, within } from '../routes/land.mjs';
import { offLand as accepted } from './tables/known.mjs';
import { areas, leftOut } from './tables/outlines.mjs';

export { offLand };

const STEPS = 10000;                    // points are whole steps of 1/10000 degree
const TOLERANCE = { coast: 250, inland: 500 };      // for simplifying. Borders between two prefectures are in the data three times and lie beside no shore, so they get fewer points

// geojson: the prefectures, with the name in N03_001. stations: [{at}].
// areas: [{name: {en, ja, zh}, box, rings, labelAt?}], the largest ring first, every ring closed. The box holds only rings with stations.
// borders: lines that together have every edge of the rings once.
export function outlinesFor(geojson, stations, tables = {}) {
  const { areas: names, leftOut: gone, tolerance } = { areas, leftOut, tolerance: TOLERANCE, ...tables };
  const rings = geojson.features.flatMap(({ properties: { N03_001: ja }, geometry: { type, coordinates } }) => (type === 'Polygon' ? [coordinates] : coordinates).map(([source, ...holes]) => {
    if (!Object.hasOwn(names, ja)) throw new Error(`${ja} is not in tables/outlines.mjs`);
    if (holes.length) throw new Error(`${ja} has a hole, which is not handled`);
    const holds = insideOf(source);
    return { area: ja, source, served: stations.some(s => holds(s.at)) };
  })).filter(({ source }) => { const [w, s, e, n] = boxOf(source); return !gone.some(({ box }) => within([w, s], box) && within([e, n], box)); });

  const { areas: found, borders } = landOf(rings, { tolerance, steps: STEPS });
  return {
    areas: found.map(({ area: ja, box, rings }) => { const { en, zh, labelAt } = names[ja]; return { name: { en, ja, zh }, box, rings, ...(labelAt && { labelAt }) }; }),
    borders,
  };
}

// What is wrong with the stations off the land: one that tables/known.mjs doesn't have, or an entry that is not needed. stations: [{key, ja, at}].
export function landProblems(rings, stations, known = accepted) {
  const off = offLand(rings, stations), names = new Map(stations.map(s => [s.key, s.ja]));
  return [
    ...off.filter(s => !known.some(k => k.station === s.key)).map(s => `${s.key} ${s.ja} is ${Math.round(s.away)} m from land`),
    ...known.filter(k => names.get(k.station) !== k.ja).map(k => `known.mjs: ${k.station} is ${names.get(k.station) ?? 'no station'}, not ${k.ja}`),
    ...known.filter(k => names.get(k.station) === k.ja && !off.some(s => s.key === k.station)).map(k => `known.mjs: ${k.station} ${k.ja} is on land, so its entry is not needed`),
  ];
}
