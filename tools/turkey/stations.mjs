// Finds the places of stops that are given by name, such as "Ankara > Sincan > Polatlı", among the stations and stops of OpenStreetMap.
import { metres } from '../routes/geo.mjs';
import { plainName } from '../timetable/compile.mjs';

const plain = name => plainName(name.replaceAll('ı', 'i').replaceAll('İ', 'i'));
const callAt = (node, { point, tags }) => ({ id: 'osm:' + node, name: tags.name, point, platform: node, seconds: null, departs: null });
const isStation = ({ railway }) => railway === 'station' || railway === 'halt';

/**
 * stops: from stops.json. fits(stop): whether it may be used. together: metres within which two entries of one name are one station.
 * Returns place(names): the stops of a train. Of several places with one name it takes those that make the whole way shortest.
 * "Opera@12621082484" names the node itself, for a platform on another track.
 */
export function finder(stops, { fits, together, names = {} }) {
  const found = new Map();
  for (const [node, { point, tags }] of Object.entries(stops).filter(([, stop]) => stop.tags.name && fits(stop)).sort(([a, x], [b, y]) => isStation(y.tags) - isStation(x.tags) || a - b)) {
    const key = plain(tags.name), own = found.get(key) ?? [];
    if (!own.some(other => metres(other.point, point) < together)) own.push(callAt(node, { point, tags }));
    found.set(key, own);
  }
  return list => {
    const calls = list.map(text => { const [, node] = text.split('@'); if (node) return [callAt(node, stops[node])]; const name = names[text] ?? text, own = found.get(plain(name)); if (!own) throw new Error(`No station called ${name}`); return own; });
    let best = calls[0].map(stop => ({ total: 0, stops: [stop] }));
    for (const own of calls.slice(1)) best = own.map(stop => best.map(way => ({ total: way.total + metres(way.stops.at(-1).point, stop.point), stops: [...way.stops, stop] })).reduce((a, b) => b.total < a.total ? b : a));
    return best.reduce((a, b) => b.total < a.total ? b : a).stops;
  };
}

export const split = text => text.split(' > ');

/** One pattern for each list of stops; a list and its reverse are one. */
export function patternsFrom(own, lists) {
  const seen = new Map();
  for (const stops of lists) {
    const ids = stops.map(({ id }) => id), key = [ids.join('|'), ids.toReversed().join('|')].sort()[0];
    if (!seen.has(key)) seen.set(key, { ...own, id: JSON.stringify(['hand', own.category, own.system ?? '', own.key, key]), feed: 'osm', trips: 1, stops });
  }
  return [...seen.values()];
}
