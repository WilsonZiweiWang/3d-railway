// Groups timetable patterns into the lines that the map lists.
import { cities, suburban } from './tables.mjs';

const away = ([x, y], [p, q]) => Math.hypot((x - p) * Math.cos(y * Math.PI / 180), y - q);
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function centreOf(patterns) {
  const points = patterns.flatMap(({ stops, parts }) => stops.length ? stops.map(({ point }) => point) : parts?.[0]?.slice(0, 1) ?? []);
  return points.reduce((sum, p) => [sum[0] + p[0] / points.length, sum[1] + p[1] / points.length], [0, 0]);
}

// Patterns with one label that share stations are one line. Different lines often have the same label in different regions,
// and may meet at a station, so patterns of different operators must share two.
function connected(patterns) {
  const sets = patterns.map(({ stops }) => new Set(stops.map(({ id }) => id))), parent = patterns.map((_, i) => i);
  const root = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let i = 0; i < patterns.length; i++) for (let j = 0; j < i; j++) {
    if (root(i) === root(j)) continue;
    let shared = 0;
    const [few, many] = sets[i].size < sets[j].size ? [sets[i], sets[j]] : [sets[j], sets[i]];
    for (const id of few) if (many.has(id) && ++shared > 1) break;
    if (shared > (patterns[i].agency === patterns[j].agency ? 0 : 1)) parent[Math.max(root(i), root(j))] = Math.min(root(i), root(j));
  }
  const groups = new Map();
  patterns.forEach((pattern, i) => { const r = root(i); if (groups.has(r)) groups.get(r).push(pattern); else groups.set(r, [pattern]); });
  return [...groups.values()];
}

function systemOf(category, patterns) {
  const at = centreOf(patterns);
  if (category !== 'sbahn') return Object.entries(cities).map(([key, [, spot]]) => [away(at, spot), key]).sort((a, b) => a[0] - b[0])[0][1];
  const own = Object.entries(suburban).find(([, [, , operator]]) => operator && patterns.some(({ agency }) => operator.test(agency)));
  if (own) return own[0];
  return Object.entries(suburban).filter(([, [, , operator]]) => !operator)
    .map(([key, [, spots]]) => [Math.min(...spots.map(spot => away(at, spot))), key]).sort((a, b) => a[0] - b[0])[0][1];
}

// patterns: [{id, label, category, highSpeed, agency, trips, stops: [{id, point}], parts}], nameOf(station id).
// Returns [{id, name, type, system, category, patterns}], sorted by type and name. type: hsr, icr, cr or a system key.
export function groupLines(patterns, nameOf) {
  const labels = new Map();
  for (const pattern of patterns.toSorted((a, b) => compare(a.id, b.id))) {
    const key = JSON.stringify([pattern.category, pattern.label]);
    if (labels.has(key)) labels.get(key).push(pattern); else labels.set(key, [pattern]);
  }
  const lines = new Map();
  for (const same of labels.values()) {
    const { category, label } = same[0];
    // A long-distance line is one line wherever its trains run.
    for (const group of category === 'longDistance' ? [same] : connected(same)) {
      const longest = group.toSorted((a, b) => b.stops.length - a.stops.length || b.trips - a.trips || compare(a.id, b.id))[0];
      const ends = [longest.stops[0], longest.stops.at(-1)].filter(Boolean).map(({ id }) => nameOf(id));
      const named = [label, [...new Set(ends)].join(' – ')].join(' ').trim();
      let type, system = null, name;
      if (category === 'longDistance') { type = group.some(({ highSpeed }) => highSpeed) ? 'hsr' : 'icr'; name = label; }
      else if (category === 'regional') { type = 'cr'; name = named; }
      else { system = systemOf(category, group); type = category + '-' + system; name = /\d/.test(label) ? label : named; }
      const key = type + '\n' + name;
      if (lines.has(key)) lines.get(key).patterns.push(...group);
      else lines.set(key, { name, type, system, category, patterns: group });
    }
  }
  const order = type => ['hsr', 'icr', 'cr'].indexOf(type) + 1 || 9;
  return [...lines.values()].sort((a, b) => order(a.type) - order(b.type) || compare(a.type, b.type) || a.name.localeCompare(b.name, 'en', { numeric: true }) || compare(a.name, b.name))
    .map((line, i) => ({ id: String(i), ...line }));
}
