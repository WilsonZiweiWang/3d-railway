// Says what a train in the Czech timetables is: its category, the line it belongs to and the track it may use.
// Numbered lines have `coded`: build.mjs adds their ends to the name. Trains without a line have `byEnds`: tools/timetable/lines.mjs names their lines after their ends.

// The state's number of a line tells apart lines with the same code: 1001 is S1 in Prague, 8001 is S1 in Ostrava.
const SUBURBAN = { 10: 'prague', 60: 'brno', 80: 'ostrava' };
const CITIES = {
  'Dopravní podnik hl.m. Prahy, a.s.': ['prague', 'DPP'], 'Pražská integrovaná doprava': ['prague', 'DPP'], 'Dopravní podnik města Brna, a.s.': ['brno', 'DPMB'], 'Dopravní podnik Ostrava a.s.': ['ostrava', 'DPO'],
  'Plzeňské městské dopravní podniky, a.s.': ['plzen', 'PMDP'], 'Dopravní podnik města Olomouce, a.s.': ['olomouc', 'DPMO'], 'Dopravní podnik měst Liberce a Jablonce nad Nisou, a.s.': ['liberec', 'DPMLJ'], 'DOPRAVNÍ PODNIK měst Mostu a Litvínova, a.s.': ['most', 'DPmML'],
};
const BRANDS = { RJ: 'RegioJet', LE: 'Leo Express', rj: 'Railjet', ES: 'European Sleeper', TL: 'Os', EC: 'EC', IC: 'IC', SC: 'SC', EN: 'EN', NJ: 'NJ', Ex: 'Ex', R: 'R', Os: 'Os', Sp: 'Sp' };
const LONG = ['102', '103', '105'];
const operatorOf = name => name.replace(/,? (?:a\. ?s\.|s\. ?r\. ?o\.|SE|o\. ?p\. ?s\.|S\.A\.|AG|Sp\. z o\.o\.|GmbH(?: & Co\. KG| DLB)?|B\.V\.)$/, '');

export function classify(source, route, headsign, calls) {
  const { route_type: type, route_short_name: code, route_id: id } = route;
  if (source.id === 'cities') {
    if (!['0', '900', '401'].includes(type)) return { excluded: 'Cog railway in the streets' };
    if (!CITIES[route.agency]) throw new Error(`No rule for the trams of ${route.agency}`);
    const [system, operator] = CITIES[route.agency], kind = type === '401' ? 'metro' : 'tram';
    return { category: kind, system, key: code, label: code, name: code, operator, profile: kind };
  }
  if (![...LONG, '106'].includes(type)) throw new Error('No rule for route type ' + type);
  const operator = operatorOf(route.agency), number = Number(/^czptt:route:line:(\d+):/.exec(id)?.[1]), own = { operator, profile: 'mainline' };
  if (number) {
    const system = /^S\d/.test(code) && SUBURBAN[Math.floor(number / 100)];
    if (system) return { category: 'suburban', system, key: code, label: code, name: code, ...own };
    return { category: number < 100 && number !== 33 ? 'intercity' : 'regional', key: String(number), label: code, name: code, coded: true, ...own };     // 33 is a local train into Germany
  }
  const brand = BRANDS[code.split(' ')[0]];
  if (!brand) throw new Error(`No rule for ${route.agency} ${code}`);
  return { category: LONG.includes(type) ? 'intercity' : 'regional', key: brand, label: brand, name: brand, byEnds: true, ...own };
}

// 'Ostrava,Zábřeh,Rodimcevova' is Rodimcevova. A last part that is no name by itself keeps the one before it: 'Liberec, nádraží'.
export function plainStop(name) {
  const parts = name.split(',').map(part => part.replace(/\.(?=\p{L})/gu, '. ').trim()), last = parts.at(-1);
  return parts.length > 1 && !/^\p{Lu}/u.test(last) ? parts.slice(-2).join(', ') : last;
}

const SPELLED = { 'Ostrava,hlavní nádraží': 'Ostrava hlavní nádraží', 'Mošnov,Ostrava Airport': 'Mošnov, Ostrava Airport', 'Třemešná ve Sl.úz.r.': 'Třemešná ve Slezsku úzkorozchodné nádraží', 'Čáslav m.n.': 'Čáslav místní nádraží' };
const PLACES = {};

export const stationOf = (source, stop) => source.id === 'cities'
  ? { id: stop.stop_name, name: SPELLED[stop.stop_name] ?? plainStop(stop.stop_name) }
  : { id: stop.stop_id, name: SPELLED[stop.stop_name] ?? stop.stop_name.replace(/ z$/, ''), at: PLACES[stop.stop_id] };
