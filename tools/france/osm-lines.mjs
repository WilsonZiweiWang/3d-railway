// Lines whose timetables may not be republished, or that have none. Their stops and stop order come from OpenStreetMap's route relations.
// tools/france/evidence.mjs compares them with the operators' own information. It found wrong stop orders in two relations: T5 towards Garges,
// which is left out here (its other direction is right), and T10, where `swap` puts two stops in the operator's order, which is also the order on the ground.
import { metres } from '../routes/geo.mjs';
import { plain } from './inventory.mjs';

const PARIS = 'https://www.iledefrance-mobilites.fr/', LYON = 'https://www.tcl.fr/';
const metro = (label, ...relations) => ({ category: 'metro', system: 'paris', label, relations, operator: 'RATP', page: PARIS, evidence: '80921', evidenceName: label.replace(/^M/, '').replace('bis', 'B') });
const tram = (label, operator, ...relations) => ({ category: 'tram', system: 'paris', label, relations, operator, page: PARIS, evidence: '80921' });
const lyon = (category, label, ...relations) => ({ category, system: 'lyon', label, relations, operator: 'TCL (SYTRAL Mobilités)', page: LYON, evidence: 'lyon' });

export const osmLines = [
  metro('M1', 123784, 3328692), metro('M2', 123917, 4728208), metro('M3', 123789, 7731250), metro('M3bis', 123802, 5456573), metro('M4', 123767, 3326844),
  metro('M5', 123674, 4730854), metro('M6', 123912, 3328764), metro('M7', 123652, 3328804, 3328811, 3328812), metro('M7bis', 2554093, 20704033), metro('M8', 123564, 7731215),
  metro('M9', 123782, 3328716), metro('M10', 123768, 3328740), metro('M11', 123792, 5456634), metro('M12', 123775, 7731178), metro('M13', 123799, 7731233, 7731234, 7731235), metro('M14', 123737, 3328693),
  { ...metro('Orlyval', 274173, 9921604), operator: 'Orlyval (RATP)', evidenceName: 'ORLYVAL' },
  { ...metro('CDGVAL', 3324677, 6928932), operator: 'Groupe ADP', evidenceName: 'CDG VAL' },
  { ...tram('T1', 'RATP', 151601, 2572572),
    // Two stops that the operator serves are mapped, but not listed in the relation: after which stop each belongs, and its node.
    insert: [["L'Île-Saint-Denis", 'Théâtre Gérard Philipe', '5583199137'], ['Hôtel de Ville de Bobigny', 'Jean Rostand', '13370077704']] }, tram('T2', 'RATP', 151597, 1635138), tram('T3a', 'RATP', 151598, 6907401), tram('T3b', 'RATP', 2534992, 3517961),
  tram('T4', 'Transkeo (SNCF)', 152667, 6910343, 10409585, 10409589), tram('T5', 'RATP', 3951206), tram('T6', 'RATP', 5136037, 8382079), tram('T7', 'RATP', 3327947, 6910464),
  tram('T8', 'RATP', 4007732, 4007733, 4007766, 4007767), tram('T9', 'Keolis', 12564964, 12564966), { ...tram('T10', 'RATP', 14232360, 14232361), swap: ['Parc des Sports', 'Novéos'] },
  tram('T11', 'Transkeo (SNCF)', 6916041, 7142189), tram('T12', 'Transkeo (SNCF)', 14456253, 14456254), tram('T13', 'Transkeo (SNCF)', 14263357, 10041578), tram('T14', 'Transkeo (SNCF)', 13915647, 13915648),
  lyon('metro', 'A', 153123, 3687319), lyon('metro', 'B', 113907, 3687320), lyon('metro', 'C', 113906, 3687321), lyon('metro', 'D', 113903, 3687322),
  lyon('tram', 'T1', 1689215, 2519938), lyon('tram', 'T2', 2519560, 2519561), lyon('tram', 'T3', 5557270, 5557271, 114415, 2523792), lyon('tram', 'T4', 146066, 2524191, 21301292, 21301293),
  { ...lyon('tram', 'T5', 2578548, 2578549, 2643505, 2643506), insert: [['Eurexpo', 'Parc du Chêne', '12887114121']] }, lyon('tram', 'T6', 10218859, 10218860), lyon('tram', 'T7', 6794364, 6794366),
  { ...lyon('tram', 'Rhônexpress', 2523935, 2523936), operator: 'Rhônexpress', page: 'https://www.rhonexpress.fr/' },
  { category: 'tram', system: 'basel', label: '3', relations: [19706, 9118501], operator: 'Basler Verkehrs-Betriebe (BVB)', page: 'https://www.bvb.ch/' },
  { category: 'tram', system: 'basel', label: '10', relations: [33041, 9177453], operator: 'Baselland Transport (BLT)', page: 'https://www.blt.ch/' },
  { category: 'tram', system: 'geneva', label: '17', relations: [10460911, 10486181], operator: 'Transports publics genevois (TPG)', page: 'https://www.tpg.ch/' },
  // Beyond Saint-André-les-Alpes coaches run until the track reopens.
  { category: 'regional', label: 'CP', name: 'CP Nice – Saint-André-les-Alpes', relations: [10016548, 10036909], until: 'Saint-André-les-Alpes', drop: ['Digne-les-Bains'],
    operator: 'Chemins de fer de Provence', page: 'https://www.cpzou.fr/', profile: 'train' },
];

const PROFILE = { metro: 'metro', tram: 'tram' }, EXPRESS = new Set(['T4', 'T11', 'T12', 'T13', 'T14', 'Rhônexpress']);

/** routes: from routes.json, stops: from stops.json. Returns the same kind of patterns as a timetable, both directions together. */
export function osmPatterns(routes, stops, lines = osmLines) {
  const byId = new Map(routes.map(route => [route.id, route]));
  return lines.flatMap(line => {
    const found = new Map(), spelled = [], inserted = new Set();
    // Relations of one line can spell a stop in two ways.
    const nameOf = ({ point, tags: { name } }) => {
      const known = spelled.find(other => metres(other.point, point) < 250 && [plain(other.name), plain(name)].some((text, i, both) => both[1 - i].includes(text)));
      if (!known) spelled.push({ name, point });
      return known?.name ?? name;
    };
    for (const relation of line.relations) {
      const route = byId.get(relation);
      if (!route) throw new Error(`${line.label}: relation ${relation} is not in the extract`);
      let calls = [];
      for (const [kind, ref, role] of route.members) {
        if (kind !== 'n' || !/^stop/.test(role)) continue;
        const stop = stops[ref];
        // Stops abroad are not in the extract. One of them is kept as a mark that the line goes on.
        if (!stop?.tags.name) { if (stop) throw new Error(`${line.label}: stop ${ref} has no name`); if (!calls.at(-1)?.abroad) calls.push({ abroad: true, id: 'abroad', name: 'abroad' }); continue; }
        const name = nameOf(stop);
        if (calls.at(-1)?.name !== name) calls.push({ id: 'n' + ref, name, point: stop.point, platform: String(ref), seconds: null, departs: null });
      }
      if (line.until) {
        const end = calls.findIndex(({ name }) => name === line.until);
        if (end < 0) throw new Error(`${line.label}: no stop ${line.until}`);
        calls = line.drop.includes(calls[0].name) ? calls.slice(end) : calls.slice(0, end + 1);
      }
      if (line.swap) {
        const [a, b] = line.swap.map(name => calls.findIndex(stop => stop.name === name));
        if (Math.abs(a - b) !== 1) throw new Error(`${line.label}: ${line.swap.join(' and ')} are no longer neighbours`);
        [calls[a], calls[b]] = [calls[b], calls[a]];
      }
      for (const [a, b, node] of line.insert ?? []) {
        const i = calls.findIndex((stop, n) => n && [stop.name, calls[n - 1].name].sort().join() === [a, b].sort().join());
        // A short working can end at one of the two.
        if (i < 0 && [a, b].every(name => calls.some(stop => stop.name === name))) throw new Error(`${line.label}: ${a} and ${b} are no longer neighbours`);
        if (i < 0) continue;
        inserted.add(node);
        calls.splice(i, 0, { id: 'n' + node, name: stops[node].tags.name, point: stops[node].point, platform: node, seconds: null, departs: null });
      }
      calls.forEach((stop, i) => { if (stop.abroad) stop.point = (calls[i - 1] ?? calls[i + 1]).point; });
      const names = calls.map(({ name }) => name), key = [names.join('|'), names.toReversed().join('|')].sort()[0];
      if (!found.has(key)) found.set(key, calls);
    }
    for (const [a, b, node] of line.insert ?? []) if (!inserted.has(node)) throw new Error(`${line.label}: no run has both ${a} and ${b}`);
    const name = line.name ?? line.label, category = line.category, brand = category === 'tram' && EXPRESS.has(line.label) && line.system !== 'basel' ? 'tramTrain' : PROFILE[category];
    return [...found].sort(([a], [b]) => a < b ? -1 : 1).map(([key, calls]) => ({ id: JSON.stringify(['osm', category, line.system ?? '', line.label, key]), category, system: line.system, key: line.label, label: line.label, name,
      operator: line.operator, profile: line.profile ?? (line.system === 'lyon' && line.label === 'T4' ? 'tram' : brand), feed: 'osm', trips: 1, stops: calls }));
  });
}
