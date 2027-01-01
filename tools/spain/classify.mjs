// Says what a train in a Spanish timetable is: its category, the line it belongs to and the track it may use.
// A train with `byEnds` belongs to a brand without lines of its own; tools/timetable/lines.mjs names its line after its ends.

import { metres } from '../routes/geo.mjs';

// Renfe files its suburban networks by number. Lines of a network that run on metre-gauge track are listed.
const NETWORKS = { 10: ['madrid'], 20: ['asturias', 'C4', 'C5', 'C5a', 'C6', 'C7', 'C8'], 30: ['sevilla'], 31: ['cadiz'], 32: ['malaga'], 40: ['valencia'], 41: ['murcia'], 45: ['cartagena', 'C1'], 46: ['ferrol', 'C1'], 47: ['leon', 'C1'],
  51: ['barcelona'], 60: ['bilbao', 'C4', 'C5'], 61: ['sansebastian'], 62: ['santander', 'C2', 'C3'], 70: ['zaragoza'] };
const FAST = { AVE: 'AVE', AVLO: 'Avlo', AVANT: 'Avant', 'AVANT EXP': 'Avant Exprés', 'AVE Euromed': 'Euromed' };

// Renfe's names for the stations that other operators call at, by Renfe's station code.
const STATIONS = { '03208': 'Cuenca-Fernando Zóbel', '03216': 'València-Joaquín Sorolla', '03410': 'Elche/Elx AV', '04040': 'Zaragoza Delicias', '04104': 'Camp de Tarragona', '04307': 'Figueres-Vilafant', '08004': 'Segovia-Guiomar', 10600: 'Valladolid-Campo Grande',
  17000: 'Madrid-Chamartín-Clara Campoamor', 37200: 'Ciudad Real', 37700: 'Puertollano', 50500: 'Córdoba-Julio Anguita', 51003: 'Sevilla-Santa Justa', 54413: 'Málaga María Zambrano', 60000: 'Madrid-Puerta de Atocha-Almudena Grandes', 60600: 'Albacete-Los Llanos',
  60911: 'Alicante/Alacant-Terminal', 61200: 'Murcia del Carmen', 71801: 'Barcelona-Sants', 79300: 'Girona', 79315: 'Portbou' };
const SNCF = { OCE71043075: '04307', OCE71718010: '71801', OCE71793000: '79300', OCE71793150: '79315' };

// Renfe's timetable has these stations in the wrong place, by 0.4 to 5 km. The points are OpenStreetMap's.
const PLACES = { '03412': [-0.87516, 38.13707], '05403': [-5.69056, 43.52721], '05722': [-3.26598, 43.15208], '05733': [-3.61967, 43.06057], '05736': [-3.75597, 43.01134], '05743': [-4.04268, 42.93210], '08240': [-4.92298, 41.29121], 14108: [-4.37452, 42.47895],
  16009: [-5.67944, 43.29173], 20106: [-6.29487, 42.60666], 20318: [-8.19133, 43.14525], 22004: [-7.71268, 42.45293], 23021: [-8.65684, 42.78112], 50413: [-4.67479, 37.93296], 50501: [-4.85048, 37.86707], 67206: [-0.77357, 40.11784], 67207: [-0.74098, 40.11063], 78605: [1.85479, 41.64054] };

// The light rail file writes names in capitals without accents.
const ACCENTS = { ALVAREZ: 'Álvarez', BELGICA: 'Bélgica', IBAÑEZ: 'Ibáñez', JARDIN: 'Jardín', ESTACION: 'Estación', JOSE: 'José', MARIA: 'María', MONTEPRINCIPE: 'Montepríncipe', CHAMARTIN: 'Chamartín', POLIGONO: 'Polígono', CATOLICOS: 'Católicos', ANGELES: 'Ángeles', XXI: 'XXI', II: 'II', I: 'I' };
const SMALL = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'EL']);
export const spelled = text => text.split(' ').map((word, i) => ACCENTS[word] ?? (i && SMALL.has(word) ? word.toLowerCase() : word[0] + word.slice(1).toLowerCase())).join(' ');

// Timetables whose shapes show the way that was planned for each train.
export const shapes = new Set(['cercanias']);

const codeOf = ({ id }) => id.slice(id.indexOf(':') + 1), metreGauge = calls => calls.filter(call => /^05[1-9]/.test(codeOf(call))).length > calls.length / 2;
// An Intercity train uses a high-speed line if it calls at a station on one or if it runs faster than any ordinary line allows.
const usesFastLine = calls => calls.some(({ name }) => / AV$|Guiomar|Camp de Tarragona/.test(name)) || calls.some((call, i) => i && metres(calls[i - 1].point, call.point) / (call.seconds - calls[i - 1].departs) * 3.6 > 120);
const city = (category, system, label, operator, profile = 'local') => ({ category, system, key: label, label, name: label, operator, profile });
const brand = (category, name, operator, profile) => ({ category, key: name, label: name, name, byEnds: true, operator, profile });
const line = (key, name, operator, profile) => ({ category: 'regional', key, label: key, name, operator, profile });
// Metro Bilbao files both lines as one. They part after San Ignazio.
const BILBAO_L2 = /^(Gurutzeta|Ansio|Barakaldo|Bagatza|Urbinaga|Sestao|Abatxolo|Portugalete|Peñota|Santurtzi|Kabiezes)/;

function cercanias(route, calls) {
  const code = route.route_short_name, [system, ...metre] = NETWORKS[route.route_id.slice(0, 2)] ?? [], profile = metre.includes(code) ? 'metre' : 'iberian';
  if (!system) throw new Error('No rule for the Renfe network ' + route.route_id);
  if (/^(R1\d|RG\d|RL\d|RT\d)$/.test(code)) return line(code, 'Rodalies ' + code, 'Renfe (Rodalies de Catalunya)', profile);
  if (system === 'bilbao' && calls.some(({ name }) => name === 'La Asunción Universidad')) return brand('regional', 'Regional', 'Renfe', 'metre');
  return city('suburban', system, code, system === 'barcelona' ? 'Renfe (Rodalies de Catalunya)' : 'Renfe Cercanías', code === 'T1' ? 'local' : profile);
}

const OTHER = {
  ouigo: () => brand('highSpeed', 'OUIGO', 'OUIGO España', 'highSpeed'),
  iryo: () => brand('highSpeed', 'iryo', 'iryo', 'highSpeed'),
  fgc(code) {
    const operator = 'FGC';
    if (code === 'FV') return { excluded: 'Funicular' };
    if (code === 'MM') return line('MM', 'Cremallera de Montserrat', operator, 'metre');
    if (code === 'RL1') return line(code, 'FGC RL1 Lleida – Balaguer', operator, 'iberian');
    if (code === 'RL2') return line(code, 'FGC RL2 Lleida – La Pobla de Segur', operator, 'iberian');
    const metre = /^(L8|S3|S4|S8|S9|R\d+)$/.test(code);
    return city(/^L/.test(code) ? 'metro' : 'suburban', 'barcelona', code, operator, metre ? 'metre' : 'local');
  },
  euskotren(code) {
    const operator = 'Euskotren';
    if (code === 'FE') return { excluded: 'Funicular' };
    if (code === 'FCC') return { excluded: 'Through trains that repeat other lines' };
    if (code === 'E1') return line('E1', 'Euskotren E1 Bilbao – Donostia', operator, 'metre');
    if (code === 'L3') return city('metro', 'bilbao', code, operator, 'metre');
    if (code === 'TR') return city('tram', 'bilbao', code, operator);
    if (/^(TG\d|41)$/.test(code)) return city('tram', 'vitoria', code, operator);
    if (/^E[34]/.test(code)) return city('suburban', 'bilbao', code, operator, 'metre');
    if (/^T\d$/.test(code)) return city('suburban', 'sansebastian', code, operator, 'metre');
  },
  bilbao: (code, calls) => city('metro', 'bilbao', calls.some(({ name }) => BILBAO_L2.test(name)) ? 'L2' : 'L1', 'Metro Bilbao', 'metre'),
  ligero: code => code === 'ML4' ? city('tram', 'parla', code, 'Tranvía de Parla', 'tram') : city('tram', 'madrid', code, code === 'ML1' ? 'Metros Ligeros de Madrid' : 'Metro Ligero Oeste', 'local'),
  valencia: code => city(['4', '6', '8', '10'].includes(code) ? 'tram' : 'metro', 'valencia', 'L' + code, 'Metrovalencia (FGV)', 'metre'),
  alicante: code => city('tram', 'alicante', 'L' + code, 'TRAM d’Alacant (FGV)', 'metre'),
  zaragoza: () => city('tram', 'zaragoza', 'L1', 'Tranvía de Zaragoza'),
  murcia: code => city('tram', 'murcia', code, 'Tranvía de Murcia'),
  sevilla: code => city('metro', 'sevilla', code, 'Metro de Sevilla'),
  granada: () => city('metro', 'granada', 'L1', 'Metro de Granada'),
  tussam: code => city('tram', 'sevilla', code, 'TUSSAM'),
  mallorca: code => city(code === 'M1' ? 'metro' : 'suburban', 'palma', code, 'Serveis Ferroviaris de Mallorca', 'metre'),
};

export function classify(source, route, headsign, calls) {
  const code = route.route_short_name;
  let found;
  if (source.id === 'renfe') {
    if (FAST[code]) return brand('highSpeed', FAST[code], 'Renfe', 'highSpeed');
    if (code === 'Intercity') return brand('intercity', code, 'Renfe', usesFastLine(calls) ? 'highSpeed' : 'iberian');
    if (code === 'Regional') return brand('regional', code, 'Renfe', metreGauge(calls) ? 'metre' : 'iberian');
    if (code === 'CHARTER') return { excluded: 'Charter train' };
  } else if (source.id === 'cercanias') found = cercanias(route, calls);
  else if (source.id === 'sncf') {
    if (!calls.some(call => STATIONS[codeOf(call)])) return { excluded: 'Not in Spain' };
    found = calls.some(call => ['04307', '71801'].includes(codeOf(call))) ? brand('highSpeed', 'TGV INOUI', 'SNCF Voyageurs', 'highSpeed') : brand('regional', 'TER', 'SNCF Voyageurs', 'mainline');
  } else found = OTHER[source.id]?.(code, calls);
  if (!found) throw new Error(`No rule for ${source.id} ${code}`);
  return found;
}

// One id and one name for each station. Ouigo, iryo and SNCF use Renfe's station codes in their own way.
export function stationOf(source, stop) {
  let id = stop.stop_id, name = stop.stop_name;
  if (source.id === 'ouigo') id = id.slice(-5);
  if (source.id === 'sncf') id = SNCF[id.replace('StopArea:', '')] ?? id;
  if (source.id === 'ligero') name = spelled(name);
  if (source.id === 'mallorca') name = name.replace(/\s*\(tren i metro\)/i, '').replace(/\s*Estació(?: \(\d+\))?$/, '').replace(/\s*\(\d+\)$/, '');
  if (['tussam', 'zaragoza'].includes(source.id)) { name = name.replace(/^La chimenea$/, 'La Chimenea'); id = name; }
  return { id, name: ['ouigo', 'iryo', 'sncf'].includes(source.id) ? STATIONS[id] ?? name : name, at: ['renfe', 'cercanias'].includes(source.id) ? PLACES[id] : undefined };
}
