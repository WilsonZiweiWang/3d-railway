// Finds a station by the name that a timetable or a feed gives it.
import { metres } from '../routes/geo.mjs';

const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const words = text => plain(text).replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
export const same = (a, b) => words(a).join('') === words(b).join('');

// "S. Benedetto d. T." stands for "San Benedetto del Tronto": each word starts the next word of the full name.
const shortens = (short, full) => short.length === full.length && short.every((word, i) => full[i].startsWith(word));

// Open stations that OpenStreetMap has only as a stop on the track: Anguillara, Borgochiesanuova, Palidano, Villanova di Reggiolo.
const alone = new Set(['n610179746', 'n1055628546', 'n2459587331', 'n2459597243']);
const stops = ({ id, kind, tags }) => (['station', 'halt'].includes(kind) || alone.has(id)) && tags.name && tags.disused !== 'yes';
const urban = /Ente Autonom|EAV|MCNE|ASTRAL|ATAC|COTRAL/;
const mainline = ({ tags }) => !['subway', 'light_rail', 'funicular', 'monorail', 'miniature', 'abandoned'].includes(tags.station)
  && !urban.test(tags.operator);

/** stations: rows of rail.json. aliases: {name in a timetable: name in OSM}. operator: use only its stations. */
export function stationIndex(stations, aliases = {}, operator = null) {
  const pool = stations.filter(stops).filter(station => operator ? operator.test(station.tags.operator) || operator.test(station.tags.network) : mainline(station)).map(({ id, point, tags }) =>
    ({ id, point, name: (tags['name:it'] ?? tags.name).replace(/^Stazione di /, ''), names: [...new Set(['name', 'name:it', 'alt_name', 'official_name', 'short_name', 'old_name'].flatMap(key => tags[key]?.split(';') ?? []))] }));
  const exact = new Map();
  for (const station of pool) for (const name of station.names) {
    const key = words(name).join('');
    if (!exact.has(key)) exact.set(key, []);
    if (!exact.get(key).includes(station)) exact.get(key).push(station);
  }
  const alias = new Map(Object.entries(aliases).map(([from, to]) => [words(from).join(''), to]));
  const known = new Map();
  function find(name) {
    if (known.has(name)) return known.get(name);
    const target = alias.get(words(name).join('')) ?? name;
    let found = exact.get(words(target).join('')) ?? [];
    if (!found.length) {
      const short = words(target);
      found = pool.filter(station => station.names.some(full => shortens(short, words(full))));
      if (new Set(found.map(({ name }) => words(name).join(''))).size > 1) found = [];
    }
    known.set(name, found);
    return found;
  }
  // For the audit only. A printed name can carry a kilometre, a platform, a German name or a cut-off end.
  const printed = new Map();
  function guess(name) {
    if (printed.has(name)) return printed.get(name);
    const bare = name.replace(/^[\d\s.,;:&#%$*'"()!+-]+/, '').replace(/(\s+[a-zA-Z])+$/, '');
    let found = find(bare);
    if (!found.length) {
      const short = words(bare).filter(word => word.length > 1), long = short.filter(word => word.length > 3);
      const within = (few, many) => { let at = 0; for (const word of many) if (at < few.length && word.startsWith(few[at])) at++; return at === few.length; };
      const fits = long.length && short.length < 6 ? pool.filter(({ names }) => names.some(full => {
        const list = words(full).filter(word => word.length > 1);
        return list[0]?.startsWith(short[0]) && within(short, list) || list[0]?.length > 3 && within(list, short) && short[0].startsWith(list[0].slice(0, 4));
      })) : [];
      if (new Set(fits.map(station => words(station.name).join(''))).size === 1) found = fits;
    }
    // A note printed on the left can run into the name.
    const parts = bare.split(/\s+/);
    for (let i = 1; !found.length && i < parts.length && parts.length > 3; i++) {
      const tail = parts.slice(i).join(' ');
      if (words(tail).join('').length > 4 && /^[A-Z]/.test(tail)) found = find(tail);
    }
    printed.set(name, found);
    return found;
  }
  const near = (point, reach) => pool.map(station => ({ station, away: metres(point, station.point) }))
    .filter(({ away }) => away <= reach).sort((a, b) => a.away - b.away);
  return { pool, find, guess, near };
}
