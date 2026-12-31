// Names lines for brands that a timetable files under one route, such as InterCity: each line is called after its ends.
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function within(list, whole) {
  let i = 0;
  for (const id of whole) if (id === list[i]) i++;
  return i === list.length;
}

// Patterns with `byEnds` get a name such as "IC Gdynia – Kraków". A pattern whose stops all lie, in order, on a longer one of its brand
// belongs to that line. cityOf(station name) gives the name to use for an end.
export function nameLines(patterns, cityOf) {
  const brands = new Map(), names = new Map();
  for (const pattern of patterns) if (pattern.byEnds) { if (!brands.has(pattern.name)) brands.set(pattern.name, []); brands.get(pattern.name).push(pattern); }
  for (const [brand, own] of brands) {
    const lines = new Map();
    for (const pattern of own.toSorted((a, b) => b.stops.length - a.stops.length || compare(a.id, b.id))) {
      const ids = pattern.stops.map(({ id }) => id), back = ids.toReversed();
      const ends = [ids[0], ids.at(-1)].map((_, i) => cityOf(pattern.stops.at(i ? -1 : 0).name)).sort((a, b) => a.localeCompare(b, 'pl')).join(' – ');
      const home = lines.has(ends) ? ends : [...lines].find(([, list]) => list.some(whole => within(ids, whole) || within(back, whole)))?.[0] ?? ends;
      if (!lines.has(home)) lines.set(home, []);
      lines.get(home).push(ids);
      names.set(pattern.id, brand + ' ' + home);
    }
  }
  return patterns.map(pattern => names.has(pattern.id) ? { ...pattern, name: names.get(pattern.id) } : pattern);
}

// Route relations with the stops of some set in order by hand. ordered: {relation: {from: [relations that have the stops], names}}.
export function inOrder(routes, stops, ordered) {
  const byId = new Map(routes.map(route => [route.id, route]));
  return routes.map(route => {
    const own = ordered[route.id];
    if (!own) return route;
    const nodes = own.from.flatMap(id => byId.get(id).members).filter(([kind]) => kind === 'n').map(([, ref]) => ref);
    return { ...route, members: own.names.map(name => {
      const ref = nodes.find(node => stops[node]?.tags.name === name);
      if (!ref) throw new Error(`Relation ${route.id}: no stop ${name}`);
      return ['n', ref, 'stop'];
    }) };
  });
}
