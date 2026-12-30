// Says what a train in a timetable is: its category, the line it belongs to and the track it may use.
// Lines of long-distance trains have hand-kept names; the others take the operator's own.

// City networks by feed: the system they belong to and its category. `line` gives the line's name where the feed's own is not enough.
const last = calls => calls.at(-1).name, ends = calls => calls[0].name + ' ' + last(calls);
export const CITY_FEEDS = {
  '39589': { system: 'marseille' }, '39598': { system: 'aubagne' }, '43286': { system: 'brest' },
  '64973': { system: 'rouen', category: 'tram' }, '79220': { system: 'strasbourg' }, '80036': { system: 'angers' }, '80492': { system: 'mulhouse', line: { TT: 'Tram-train' } },
  '80590': { system: 'besancon' }, '80594': { system: 'reims', line: calls => /TGV/i.test(ends(calls)) ? 'T2' : 'T1' },
  '80694': { system: 'tours' }, '80742': { system: 'dijon' }, '81023': { system: 'saintetienne' }, '81678': { system: 'toulouse' },
  '81942': { system: 'caen', agency: /^Twisto/ }, '81995': { system: 'lille', line: calls => ({ T: 'Tourcoing' }[/Tourcoing|Pont Hydraulique|Faidherbe/i.test(calls.map(c => c.name).join()) ? 'T' : 'R']) ?? 'Roubaix' },
  '83024': { system: 'bordeaux' }, '83178': { system: 'nice' }, '83281': { system: 'rennes' }, '83459': { system: 'grenoble' }, '83465': { system: 'clermont' },
  '83751': { system: 'orleans' }, '84037': { system: 'lehavre' }, '84101': { system: 'nantes' }, '84115': { system: 'avignon' }, '84121': { system: 'valenciennes' },
  '84170': { system: 'lemans' }, '84199': { system: 'montpellier' },
};

// SNCF's codes for its long-distance routes.
const TGV = {
  '001A': 'Lille – Lyon – Montpellier', '001B': 'Lille – Marseille / Perpignan', '003A': 'Lille – Bordeaux', '003B': 'Lille – Nantes', '003C': 'Lille – Rennes', '005D': 'Strasbourg – Lille – Bruxelles',
  '041F': 'Lyon – Marseille – Nice', '041G': 'Lyon – Montpellier – Toulouse', '061A': 'Strasbourg – Nantes', '061B': 'Strasbourg – Rennes – Quimper', '061C': 'Strasbourg – Bordeaux',
  '071A': 'Luxembourg / Nancy – Strasbourg – Marseille / Nice', '071B': 'Luxembourg / Nancy – Strasbourg – Montpellier', '081A': 'Rennes – Lyon – Marseille / Montpellier', '081B': 'Nantes – Lyon – Marseille / Montpellier', '081C': 'Le Havre – Lyon – Marseille',
  '251A': 'Paris – Lille', '261A': 'Paris – Arras – Valenciennes', '261B': 'Paris – Lille – Tourcoing / Dunkerque', '261C': 'Paris – Lens – Hazebrouck – Dunkerque', '261E': 'Paris – Calais – Boulogne – Rang-du-Fliers',
  '401A': 'Paris – Rennes – Brest', '401C': 'Paris – Rennes – Quimper', '401D': 'Paris – Rennes – Saint-Malo', '411A': 'Paris – Nantes – Le Croisic', '411B': "Paris – Nantes – Les Sables-d'Olonne", '411C': 'Paris – Angers – Nantes',
  '421A': 'Paris – Bordeaux – Hendaye', '421B': 'Paris – Bordeaux – Pau – Tarbes', '421C': 'Paris – Bordeaux – Toulouse', '421E': 'Paris – Bordeaux', '421F': 'Paris – Tours', '421H': 'Paris – Bordeaux', '421I': 'Paris – Poitiers – La Rochelle',
  '601A': 'Paris – Lyon', '601B': 'Paris – Saint-Étienne', '611A': 'Paris – Dijon – Besançon', '611B': 'Paris – Besançon – Mulhouse', '621A': 'Paris – Grenoble', '621B': 'Paris – Chambéry – Annecy', '621H': 'Paris – Annemasse – Évian',
  '631A': 'Paris – Marseille – Nice', '631B': 'Paris – Marseille – Toulon', '631C': 'Paris – Montpellier – Perpignan', '631D': 'Paris – Valence – Avignon – Miramas', '641A': 'Paris – Modane – Milano',
  '801A': 'Paris – Reims – Charleville-Mézières – Sedan', '801B': 'Paris – Châlons-en-Champagne – Bar-le-Duc', '802A': 'Paris – Perpignan – Barcelona', '803A': 'Paris – Metz', '803B': 'Paris – Metz – Luxembourg',
  '805A': 'Paris – Nancy', '805B': 'Paris – Nancy – Épinal – Remiremont / Saint-Dié', '807A': 'Paris – Strasbourg', '807B': 'Paris – Strasbourg – Colmar',
  '333A': 'Paris – Nancy – Strasbourg', '333B': 'Strasbourg – Lyon – Marseille', '433A': 'Paris – Nantes', '433B': 'Paris – Bordeaux', '433D': 'Paris – Rennes', '433E': 'Paris – Bordeaux – Toulouse', '433F': 'Paris – Rennes – Brest', '433G': 'Paris – Rennes – Quimper', '433H': 'Paris – La Rochelle', '433I': 'Paris – Bordeaux – Hendaye',
  '533A': 'Lille – Marseille / Montpellier', '533B': 'Tourcoing – Bordeaux', '633A': 'Paris – Marseille', '633B': 'Paris – Nice', '633C': 'Paris – Montpellier', '633D': 'Paris – Lyon', '633E': 'Lyon – Marseille',
  '651A': 'Paris – Strasbourg – Frankfurt / Berlin', '651B': 'Paris – Saarbrücken – Frankfurt', '661A': 'Paris – Strasbourg – Stuttgart – München', '671A': 'Frankfurt – Strasbourg – Marseille',
  '612B': 'Paris – Mulhouse – Zürich', '612E': 'Paris – Dijon – Lausanne', '622E': 'Paris – Genève',
};
const CLASSIC = {
  '121A': 'Nantes – Tours – Lyon', '180A': 'Bordeaux – Toulouse – Marseille', '190A': 'Nancy – Dijon – Lyon', '552A': 'Toulouse – Hendaye', '555B': 'Paris – Limoges – Toulouse', '560A': 'Paris – Limoges – Toulouse', '560B': 'Paris – Limoges – Toulouse', '560D': 'Paris – Limoges – Toulouse',
  '591A': 'Nantes – Bordeaux', '722A': 'Paris – Clermont-Ferrand', '723A': 'Clermont-Ferrand – Béziers', '361A': 'Paris – Bruxelles', '434A': 'Paris – Nantes', '534A': 'Paris – Bordeaux', '734A': 'Paris – Rennes',
};
// Night trains are filed under several codes, or none, so their line comes from where they go.
const NIGHT = [['Briançon', 'Paris – Gap – Briançon'], ['Nice-Ville', 'Paris – Marseille – Nice'], ['Aurillac', 'Paris – Brive – Aurillac'], ['Latour-de-Carol - Enveitg', 'Paris – Toulouse – Latour-de-Carol'],
  ['Cerbère', 'Paris – Perpignan – Cerbère'], ['Tarbes', 'Paris – Bayonne – Tarbes'], ['Rodez', 'Paris – Figeac – Rodez – Albi'], ['Toulouse Matabiau', 'Paris – Toulouse']];
// Direct trains to the ski resorts run only in winter. So do those to the Maurienne (621G). The resorts keep their year-round regional trains.
const SKI = /^(Bourg-Saint-Maurice|Bourg-St-Maurice|Landry|Aime|Moûtiers|Saint-Gervais-les-Bains)/;

const FOREIGN = { ICE: 'DB–SNCF', Lyria: 'TGV Lyria' };
const SMALL = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'en', 'sur', 'sous', 'et', 'via', 'à', 'aux', "d'"]);

// 'LISIEUX - DEAUVILLE' and '51. Bordeaux - Dax' become 'Lisieux – Deauville' and 'Bordeaux – Dax'.
export function tidyName(text) {
  let name = text.replace(/^\d+\+?\s*[.-]\s*/, '').replace(/\s*\((?:interrégional|omnibus|périurbain|Semi-Direct|Vers [^)]*)\)/gi, '').replace(/\s*(?:<+>+|\s-\s|\s-|-\s)\s*/g, ' – ').replace(/\s+/g, ' ').trim();
  const letters = name.replace(/[^\p{L}]/gu, '');
  if (letters && letters === letters.toUpperCase()) {
    name = name.toLowerCase().replace(/[\p{L}']+/gu, (word, i) => i && SMALL.has(word) ? word : word[0].toUpperCase() + word.slice(1));
  }
  return name;
}

const longDistance = (category, brand, line, operator, profile) => ({ category, key: brand + ' ' + line, label: brand, name: brand + ' ' + line, operator, profile });

function sncf(route, calls) {
  const kind = /^StopPoint:OCE(.*)-[^-]*$/.exec(calls[0].platform)?.[1] ?? '', code = route.route_short_name;
  if (kind.startsWith('Car')) return { excluded: 'Coach' };
  if (['TGV INOUI', 'OUIGO', 'ICE', 'Lyria'].includes(kind)) {
    if (calls.some(({ name }) => SKI.test(name)) || code === '621G') return { excluded: 'Winter ski train' };
    if (!TGV[code]) return { excluded: 'Unnamed long-distance route ' + code };
    return longDistance('highSpeed', { ICE: 'ICE / TGV', Lyria: 'TGV Lyria' }[kind] ?? kind, TGV[code], FOREIGN[kind] ?? 'SNCF Voyageurs', 'highSpeed');
  }
  if (kind === 'INTERCITES de nuit') {
    const line = NIGHT.find(([stop]) => calls.some(({ name }) => name === stop));
    return line ? longDistance('intercity', 'Intercités de nuit', line[1], 'SNCF Voyageurs', 'train') : { excluded: 'Unnamed night train' };
  }
  if (kind === 'INTERCITES' || kind === 'Train') {
    if (!CLASSIC[code]) return { excluded: 'Unnamed long-distance route ' + code };
    return longDistance('intercity', kind === 'Train' ? 'OUIGO Train Classique' : 'Intercités', CLASSIC[code], 'SNCF Voyageurs', 'train');
  }
  if (kind === 'TramTrain' && /^T(3|14)$/.test(code)) return { excluded: "Also in the city's own timetable" };
  if (kind === 'TramTrain' && code === 'T34') return { category: 'tram', system: 'saarbahn', key: 'S1', label: 'S1', name: 'S1', operator: 'Saarbahn', profile: 'tramTrain' };
  const line = tidyName(route.route_long_name);
  if (/^L[1-7]$/.test(code) && !/^\d/.test(route.route_long_name)) {
    return { category: 'suburban', system: 'leman', key: code, label: code, name: code, operator: 'Léman Express', profile: 'train' };
  }
  const known = code !== 'INCONNU' && line;
  return { category: 'regional', key: known ? code + ' ' + line : 'TER', label: known ? code : 'TER', name: known ? code.replace(/\+$/, '+') + ' ' + line : 'TER', operator: 'SNCF Voyageurs',
    // The regional expresses of Hauts-de-France, and trains between Nantes and Rennes by way of Sablé, use high-speed lines.
    profile: kind === 'TramTrain' ? 'tramTrain' : /^K9\d/.test(code) || /TER ?GV|Sablé/i.test(line) ? 'highSpeed' : 'train' };
}

function eurostar(calls) {
  const names = calls.map(({ name }) => name), has = text => names.some(name => name.includes(text));
  if (calls.some(({ name }) => SKI.test(name))) return { excluded: 'Winter ski train' };
  const line = has('London') || has('St-Pancras') ? has('Paris') ? 'Paris – London' : 'London – Lille – Bruxelles – Amsterdam'
    : has('Marne') ? 'Marne-la-Vallée – Bruxelles – Amsterdam' : has('Paris') ? has('Köln') || has('Aachen') ? 'Paris – Bruxelles – Köln – Dortmund' : 'Paris – Bruxelles – Amsterdam' : null;
  return line ? longDistance('highSpeed', 'Eurostar', line, 'Eurostar', 'highSpeed') : { excluded: 'Eurostar outside France' };
}

// {category, key, label, name, operator, profile, system?} for a train in scope, or {excluded: why}. `key` tells lines of one feed apart.
export function classify(source, route, headsign, calls) {
  const code = route.route_short_name, type = route.route_type;
  if (source.id === '83582') return sncf(route, calls);
  if (source.id === '82199') return eurostar(calls);
  if (source.id === '82386') {
    const french = calls.map(({ name }) => name).join();
    if (/Marseille/.test(french)) return longDistance('highSpeed', 'AVE', 'Marseille – Barcelona – Madrid', 'Renfe', 'highSpeed');
    return /Lyon/.test(french) ? longDistance('highSpeed', 'AVE', 'Lyon – Barcelona', 'Renfe', 'highSpeed') : { excluded: 'Train within Spain' };
  }
  if (source.id === '81653') {
    const names = calls.map(({ name }) => name).join();
    return longDistance('highSpeed', 'Frecciarossa', /Marseille/.test(names) ? 'Paris – Marseille' : /Modane|Milano|Maurienne/.test(names) ? 'Paris – Modane – Milano' : 'Paris – Lyon', 'Trenitalia', 'highSpeed');
  }
  if (source.id === '83448') return { category: 'regional', key: 'Transdev', label: 'ZOU !', name: 'ZOU ! Marseille – Nice', operator: 'Transdev Rail Sud Inter-Métropoles', profile: 'train' };
  if (source.id === '83882') {
    if (code === 'EXP') return { excluded: 'Empty working' };
    return { category: 'regional', key: code, label: 'CFC', name: 'CFC ' + { 1: 'Bastia – Corte – Ajaccio', 2: 'Bastia – Casamozza', 3: 'Ajaccio – Mezzana', 4: "Calvi – L'Île-Rousse", 5: 'Ponte-Leccia – Calvi' }[code], operator: 'Chemins de fer de la Corse', profile: 'train' };
  }
  if (source.id === '67595') {
    if (code === 'TER' || route.agency === 'TER') return { excluded: "Also in SNCF's national timetable" };
    return { category: 'suburban', system: 'paris', key: code, label: code, name: (/^[A-E]$/.test(code) ? 'RER ' : 'Transilien ') + code, operator: /^[AB]$/.test(code) ? 'RATP · SNCF Voyageurs' : 'SNCF Voyageurs', profile: 'train' };
  }
  const city = CITY_FEEDS[source.id];
  if (!city) throw new Error('No rule for timetable ' + source.id);
  if (city.agency && !city.agency.test(route.agency)) return { excluded: 'In another timetable' };
  if (!['0', '1'].includes(type)) return { excluded: 'Not rail: route type ' + type };
  const category = city.category ?? (type === '1' ? 'metro' : 'tram');
  const label = type === '1' && category === 'tram' ? 'Métro' : typeof city.line === 'function' && type === '0' ? city.line(calls) : city.line?.[code] ?? code;
  return { category, system: city.system, key: label, label, name: label, operator: source.producer, profile: label === 'Tram-train' ? 'tramTrain' : category };
}
