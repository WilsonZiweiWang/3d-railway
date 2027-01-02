// Says what a train in Sweden's national timetable is: its category, the line it belongs to and the track it may use.
// The timetable files most trains by train number. Those have `byEnds`: tools/timetable/lines.mjs names their lines after their ends.

const brand = (category, name, operator = name) => ({ category, key: name, label: name, name, byEnds: true, operator, profile: 'mainline' });
const city = (category, system, label, operator, profile) => ({ category, system, key: label, label, name: label, operator, profile });

const BRANDS = {
  'Arlanda Express': () => city('suburban', 'stockholm', 'Arlanda Express', 'Arlanda Express', 'mainline'),
  SJ: ({ route_type: type }) => type === '101' ? brand('intercity', 'SJ Snabbtåg', 'SJ') : brand('intercity', 'SJ'),
  'SJ Nord': () => brand('regional', 'SJ Nord'),
  'VR Snabbtåg': () => brand('intercity', 'VR Snabbtåg', 'VR'),
  'Vy Norge': () => brand('intercity', 'Vy'),
  'Vy Tåg': () => brand('intercity', 'Vy'),
  Snälltåget: () => brand('intercity', 'Snälltåget'),
  'Tågåkeriet i Bergslagen': () => brand('intercity', 'Tågab'),
  Inlandsbanan: () => brand('intercity', 'Inlandsbanan'),
  Krösatåg: () => brand('regional', 'Krösatågen'),
  'Krösatågen Syd': () => brand('regional', 'Krösatågen'),
  'Krösatågen Öst': () => brand('regional', 'Krösatågen'),
  'Jönköpings Länstrafik': () => brand('regional', 'Krösatågen'),
  Mälartåg: () => brand('regional', 'Mälartåg'),
  Norrtåg: () => brand('regional', 'Norrtåg'),
  'Tåg i Bergslagen': () => brand('regional', 'Tåg i Bergslagen'),
  Öresundståg: () => brand('regional', 'Öresundståg'),
  Skånetrafiken: () => brand('regional', 'Pågatågen', 'Skånetrafiken'),
  Värmlandstrafik: () => brand('regional', 'Värmlandstrafik'),
  'X-trafik': () => brand('regional', 'X-trafik'),
  Östgötatrafiken: () => brand('regional', 'Östgötapendeln', 'Östgötatrafiken'),
};
const HERITAGE = ['Lennakatten', 'TJF'];
// Gothenburg's commuter trains have no numbers and are filed with Västtrafik's other trains. They call at these stations only, after those nearer the city.
const COMMUTER = {
  Alingsås: ['Göteborg C', 'Sävenäs', 'Partille', 'Jonsered', 'Aspen', 'Aspedalen', 'Lerum', 'Stenkullen', 'Floda', 'Norsesund', 'Västra Bodarne', 'Alingsås'],
  Kungsbacka: ['Göteborg C', 'Liseberg', 'Mölndal', 'Kållered', 'Lindome', 'Anneberg', 'Hede', 'Kungsbacka'],
  Älvängen: ['Göteborg C', 'Gamlestaden', 'Surte', 'Bohus', 'Nödinge', 'Nol', 'Älvängen'],
};
const STOCKHOLM = { 25: 'Saltsjöbanan', 26: 'Saltsjöbanan', 27: 'Roslagsbanan', 28: 'Roslagsbanan', 29: 'Roslagsbanan' };

export function classify(source, route, headsign, calls) {
  const { route_type: type, agency, route_short_name: code } = route;
  if (!['101', '102', '106', '401', '900'].includes(type)) return { excluded: 'Not rail: route type ' + type };
  if (HERITAGE.includes(agency)) return { excluded: 'Heritage railway' };
  if (type === '401') return city('metro', 'stockholm', code, 'SL', 'metro');
  if (type === '900') {
    const system = { 'Storstockholms Lokaltrafik': 'stockholm', Västtrafik: 'gothenburg', Östgötatrafiken: 'norrkoping', Skånetrafiken: 'lund' }[agency];
    if (!system) throw new Error(`No rule for the trams of ${agency}`);
    if (code === 'X') return { excluded: 'Trams to and from the depot' };
    return city('tram', system, code, agency === 'Storstockholms Lokaltrafik' ? 'SL' : agency, 'tram');
  }
  if (agency === 'Storstockholms Lokaltrafik') {
    const line = code.replace(/S$/, '');              // 27S and 28S are fast trains of 27 and 28
    return city('suburban', 'stockholm', line, 'SL', STOCKHOLM[line] ? 'local' : 'mainline');
  }
  if (agency === 'Västtrafik') {
    const own = Object.entries(COMMUTER).find(([, stations]) => calls.every(({ name }) => stations.includes(name)));
    return own ? city('suburban', 'gothenburg', `Göteborg – ${own[0]}`, 'Västtrafik', 'mainline') : brand('regional', 'Västtågen', 'Västtrafik');
  }
  if (!BRANDS[agency]) throw new Error(`No rule for ${agency} ${code}`);
  return BRANDS[agency](route);
}

const SPELLED = { 'Arlanda Norra/ Arlanda Express': 'Arlanda Norra', 'Arlanda Södra/ Arlanda Express': 'Arlanda Södra', 'Västeraspby stn/Höga Kust flp': 'Västeraspby', 'Göteborg Hjalmar Brantingspl': 'Hjalmar Brantingsplatsen', 'Göteborg Sahlgrenska huvudentr': 'Sahlgrenska Huvudentré', 'Bergsjön Rymdtorget Spårvagn': 'Bergsjön Rymdtorget', 'Stockholm Liljevalc Gröna Lund': 'Liljevalchs/Gröna Lund' };
/** 'Göteborg Centralstation' is Göteborg C, as on its signs. Kinds of stop, and the city before the name of a tram stop, are left out. */
export function plainStop(name) {
  if (SPELLED[name]) return SPELLED[name];
  const short = name.replace(/ (?:station|järnvägsstation|T-bana|Spårv|jvstn|stasjon)$/i, '').replace(/ C\/Resecentrum$| Centralstation$/, ' C').replace(/ Resecentrum(?:\/Station)?$/, '');
  return short === name ? name.replace(/^(?:Göteborg|Norrköping|Stockholm|Lund) /, '') : short;
}

// The timetable has these stations in the wrong place, by 0.2 to 0.7 km. The points are OpenStreetMap's.
const PLACES = { 740024372: [18.05121, 59.42581], 740001167: [17.95214, 59.32069], 740020876: [18.27544, 59.28992], 740000960: [13.10464, 55.65510], 740000962: [14.91063, 57.52103], 740021649: [18.09888, 59.34588], 740021642: [17.99810, 59.35957], 740021714: [18.01277, 59.26255], 740000151: [18.82860, 68.34900], 740001013: [15.83995, 57.67282] };

export const stationOf = (source, stop) => ({ id: stop.stop_id, name: plainStop(stop.stop_name), at: PLACES[stop.stop_id] });
