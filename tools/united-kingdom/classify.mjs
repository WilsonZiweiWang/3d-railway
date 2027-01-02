// Says what a train, metro or tram in the Bus Open Data Service's or Translink's timetable is: its category, the line it belongs to and the track it may use.
// National Rail trains are not in either; see national.mjs.

const city = (category, system, label, operator, profile) => ({ category, system, key: label, label, name: label, operator, profile });
// Underground lines that share track with National Rail trains.
const SHARED = new Set(['Bakerloo', 'District', 'Metropolitan', 'Piccadilly', 'Jubilee']);
const AGENCIES = {
  'London Underground (TfL)': code => city('metro', 'london', code, 'London Underground', SHARED.has(code) ? 'local' : 'metro'),
  'London Docklands Light Railway - TfL': () => city('metro', 'london', 'DLR', 'Docklands Light Railway', 'metro'),
  'London Tramlink': () => city('tram', 'london', 'Tramlink', 'London Trams', 'tram'),
  Metrolink: code => city('tram', 'manchester', code.replace('Line', 'line'), 'Manchester Metrolink', 'tram'),
  'Tyne and Wear Metro': code => city('metro', 'newcastle', { GRN: 'Green line', YEL: 'Yellow line' }[code], 'Nexus', 'local'),
  'SPT Subway': () => city('metro', 'glasgow', 'Subway', 'Strathclyde Partnership for Transport', 'metro'),
  'West Midlands Metro': () => city('tram', 'birmingham', 'West Midlands Metro', 'West Midlands Metro', 'tram'),
  'South Yorkshire Future Tram': code => city('tram', 'sheffield', { BLUE: 'Blue route', YELL: 'Yellow route', TT: 'Tram Train' }[code], 'South Yorkshire Supertram', code === 'TT' ? 'tramTrain' : 'tram'),
  'Edinburgh Trams': () => city('tram', 'edinburgh', 'Edinburgh Trams', 'Edinburgh Trams', 'tram'),
  'Blackpool Transport': () => city('tram', 'blackpool', 'Blackpool Tramway', 'Blackpool Transport', 'tram'),
  'Air-Rail Link': () => ({ excluded: 'Airport people mover' }),
  'Gatwick Airport inter-terminal Shuttle': () => ({ excluded: 'Airport people mover' }),
  'Strathspey Steam Railway': () => ({ excluded: 'Heritage railway' }),
};

// A few trains keep the name of one of these lines on another line's track.
const BEYOND = { Circle: ['Barking', 'Aldgate East', "Earl's Court"], 'Hammersmith & City': ['Upminster'] };

export function classify(source, route, headsign, calls = []) {
  const code = route.route_short_name;
  if (source.id === 'translink') {
    if (/Enterprise/.test(code)) return { category: 'intercity', key: 'Enterprise', label: 'Enterprise', name: 'Enterprise Belfast – Dublin', operator: 'NI Railways · Iarnród Éireann', profile: 'train' };
    const name = code === '1' ? 'Portadown Line' : code;     // one train a day between Newry and Lanyon Place has a route of its own
    return { category: 'regional', key: name, label: name, name: 'NI Railways ' + name, operator: 'NI Railways', profile: 'train' };
  }
  if (route.agency === 'London Underground (TfL)' && calls.some(({ name }) => BEYOND[code]?.includes(name))) return { excluded: 'Beyond the usual route of the Circle or Hammersmith & City line' };
  const found = AGENCIES[route.agency]?.(code);
  if (!found || found.category && !found.label) throw new Error(`No rule for ${route.agency} ${code}`);
  return found;
}

const SUFFIX = /\s*\((Manchester Metrolink|Tyne (and|&) Wear Metro Station|South Yorkshire Supertram|S Yorks Supertram|Supertram|West Midlands Metro|Midlands Metro Stop|Edinburgh Trams|Blackpool Tramway)\)$|\s+(Underground Station|DLR Station|Tram Stop|SPT Subway Station|Train Station|Rail Station)$/;
const NAMES = { 'Grand Central Station': 'Belfast Grand Central', 'Lanyon Place Train Station': 'Belfast Lanyon Place', 'Connolly Rail Station': 'Dublin Connolly', 'Derry~Londonderry Train Station': 'Derry/Londonderry', 'Paddington (H&C Line)-Underground': 'Paddington' };
// The platforms of a stop have codes of their own, some without a common parent, so a stop goes by its full name.
export function stationOf(source, { stop_name: full }) {
  const name = NAMES[full] ?? full.replace(SUFFIX, '').replace(/\s*\((H&C Line|Dist&Picc Line|Circle Line|Bakerloo|Central|for [^)]*)\)$/, '').replace(/ (From|To) City$/, '');
  return { id: full.replace(' & ', ' and '), name };
}
