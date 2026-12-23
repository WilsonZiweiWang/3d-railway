// Gives every official service to one line of the map (tables/lines.mjs) or to the list of what is left out (tables/left-out.mjs),
// and lists everything that doesn't fit, so that nothing disappears silently. Points are [lon, lat] in degrees.
import { nearest } from '../routes/geo.mjs';

const NEAR = 1000;            // metres: an Amtrak station this close to a service's route is one of its stations
// Amtrak stations in Canada carry a province instead of a state.
const CANADA = ['AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'ON', 'PE', 'QC', 'SK'];

const keyOf = x => x.agency + '\t' + x.route;
const named = x => x.route ? `${x.agency} ${x.route}` : x.agency;

// The US Amtrak stations within NEAR of a service's route, from the Amtrak Stations layer.
export function stationsOn(service, amtrakStations) {
  return amtrakStations.filter(s => !CANADA.includes(s.state) && service.shape.some(line => nearest(s.at, line).metres <= NEAR));
}

// The station that `end` names on a service: a US Amtrak station on its route whose city or name is `end`.
export function endStation(service, amtrakStations, end) {
  return stationsOn(service, amtrakStations).find(s => s.city === end || s.name === end);
}

// official: {services: [{agency, route, shape?}], amtrakStations?} from readOfficial, or services read from official.tsv. An `end` is
// checked where the services have their routes and the Amtrak stations are given.
// lines: entries of tables/lines.mjs, whose take lists {agency, route}. leftOut: {agency, route?, why, source, official?}; with no route,
// all the agency's services; official: false for a line that the official data doesn't have.
// The result has each entry of `lines` with its services, in the order of its take, and the problems found.
export function assign(official, lines, leftOut) {
  const problems = [], byKey = new Map(official.services.map(s => [keyOf(s), s])), owner = new Map();
  const own = (service, who) => {
    const key = keyOf(service);
    if (owner.has(key)) problems.push(`${named(service)} is in both ${owner.get(key)} and ${who}`);
    else owner.set(key, who);
  };
  const result = lines.map(entry => {
    const services = [];
    for (const t of entry.take) {
      const service = byKey.get(keyOf(t));
      if (!service) { problems.push(`${entry.en}: no official service ${named(t)}`); continue; }
      own(service, `${entry.en} (${entry.type})`);
      services.push(service);
    }
    if (entry.end && official.amtrakStations && services.every(s => s.shape)) {
      if (!services.some(s => endStation(s, official.amtrakStations, entry.end))) problems.push(`${entry.en}: its end ${entry.end} is not a US station on it`);
    }
    return { ...entry, services };
  });
  for (const x of leftOut) {
    if (!x.why || !x.source) problems.push(`${named(x)} is left out without a reason and a source`);
    const services = official.services.filter(s => s.agency === x.agency && (!x.route || s.route === x.route));
    if (!services.length && x.official !== false) problems.push(`left out, but no official service: ${named(x)}`);
    if (services.length && x.official === false) problems.push(`${named(x)} is marked as not in the official data, but is`);
    for (const s of services) own(s, 'the list of what is left out');
  }
  for (const s of official.services) if (!owner.has(keyOf(s))) problems.push(`${named(s)} is on no line and not left out`);
  return { lines: result, problems };
}
