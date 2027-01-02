// Says what a train in a Polish timetable is: its category, the line it belongs to and the track it may use.
// A train with `byEnds` belongs to a brand without lines of its own; tools/timetable/lines.mjs names its line after its ends.

const CITIES = { warsaw: 'ZTM Warszawa', krakow: 'ZTP Kraków', gzm: 'Tramwaje Śląskie (ZTM GZM)', lodz: 'MPK Łódź', gdansk: 'ZTM Gdańsk', poznan: 'MPK Poznań', szczecin: 'ZDiTM Szczecin',
  torun: 'MZK Toruń', bydgoszcz: 'ZDMiKP Bydgoszcz', gorzow: 'MZK Gorzów Wielkopolski', elblag: 'ZKM Elbląg', wroclaw: 'MPK Wrocław' };
// Regional operators' short names, which tell apart lines with the same number.
const SHORT = { 'Koleje Mazowieckie': 'KM', 'Koleje Dolnośląskie': 'KD', 'Koleje Małopolskie': 'KMŁ', 'Koleje Śląskie': 'KŚ', 'Koleje Wielkopolskie': 'KW', PolRegio: 'PR', 'PKP SKM Trójmiasto': 'SKM',
  'Łódzka Kolej Aglomeracyjna': 'ŁKA', 'Arriva RP': 'Arriva' };
const LONG = { EIP: 'EIP', EIC: 'EIC', IC: 'IC', TLK: 'TLK', MP: 'MP', LEO: 'Leo Express', RJ: 'RegioJet' };
// Suburban networks: [operator, line numbers, system].
const SUBURBAN = [['SKM Warszawa', /./, 'warsaw'], ['PKP SKM Trójmiasto', /^S1$/, 'tricity'], ['PolRegio', /^S2$/, 'tricity'], ['Koleje Małopolskie', /^SKA/, 'krakow'], ['PolRegio', /^SKA/, 'krakow'],
  ['Koleje Wielkopolskie', /^PKM/, 'poznan'], ['PolRegio', /^PKM/, 'poznan']];
// Brands whose routes are not lines: the name to show for each.
const BRANDS = { REG: 'PR', 'REG P': 'PR Przyspieszony', IR: 'PR interREGIO', PKA: 'PR PKA', KW: 'KW', 'KW P': 'KW Pospieszny', 'KŚ': 'KŚ', AR: 'Arriva', 'KD Sprinter': 'KD Sprinter', 'Ł': 'ŁKA', 'ŁP': 'ŁKA Przyspieszony', 'ŁS': 'ŁKA Sprinter' };

// Timetables whose shapes show the way that was planned for each train, even round a closed line. tools/timetable/guide.mjs follows them.
export const shapes = new Set(['trains']);

// 'Wrocław — Kłodzko - Kudowa-Zdrój' becomes 'Wrocław – Kłodzko – Kudowa-Zdrój'. Ends that few trains reach stand in brackets.
export const tidyName = text => text.replace(/\s*\(Przyspieszony\)/, '').replace(/\s*(?:—|→| - )\s*/g, ' – ').replace(/\( – /g, '(– ').replace(/ – \)/g, ')').replace(/\s+/g, ' ').trim();

export function classify(source, route, headsign, calls) {
  const code = route.route_short_name, operator = route.agency;
  if (source.id === 'trains') {
    if (LONG[code]) {
      const domestic = ['LEO', 'RJ'].includes(code) ? operator : 'PKP Intercity';
      return { category: 'intercity', key: code, label: LONG[code], name: LONG[code], byEnds: true, operator: domestic, profile: 'mainline' };
    }
    const suburban = SUBURBAN.find(([own, test]) => own === operator && test.test(code));
    if (suburban) return { category: 'suburban', system: suburban[2], key: code, label: code, name: code, operator, profile: 'mainline' };
    if (BRANDS[code]) return { category: 'regional', key: BRANDS[code], label: BRANDS[code], name: BRANDS[code], byEnds: true, operator, profile: 'mainline' };
    const short = SHORT[operator];
    if (!short) throw new Error(`No rule for ${operator} ${code}`);
    return { category: 'regional', key: short + ' ' + code, label: code, name: `${short} ${code} ${tidyName(route.route_long_name)}`, operator, profile: 'mainline' };
  }
  if (source.id === 'wkd') return { category: 'suburban', system: 'warsaw', key: 'WKD', label: 'WKD', name: 'WKD', operator: 'Warszawska Kolej Dojazdowa', profile: 'mainline' };
  if (!CITIES[source.id]) throw new Error('No rule for timetable ' + source.id);
  if (route.route_type === '2') return { excluded: 'Also in the national timetable' };
  if (route.route_type === '1') return { category: 'metro', system: source.id, key: code, label: code, name: code, operator: 'Metro Warszawskie', profile: 'metro' };
  if (!['0', '900'].includes(route.route_type)) return { excluded: 'Not rail: route type ' + route.route_type };
  return { category: 'tram', system: source.id, key: code, label: code, name: code, operator: CITIES[source.id], profile: 'tram' };
}

// City timetables list each pole by itself. The poles of one stop share its name; Gdańsk adds a number, and some mark stops on request.
export function stationOf(source, stop) {
  if (source.id === 'trains' || source.id === 'wkd') return { id: stop.stop_id, name: stop.stop_name };
  const name = (source.id === 'gdansk' ? stop.stop_name.replace(/\s+\d{2}$/, '') : stop.stop_name).replace(/\s*\(?\b(?:n\/ż|nż)\)?$/i, '').replace(/\s+/g, ' ').trim();
  return { id: name, name };
}
