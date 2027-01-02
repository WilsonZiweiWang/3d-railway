// Says what a train in Romania's national timetable is: its category, the line it belongs to and the track it may use.
// The timetable files trains by train number. Those have `byEnds`: tools/timetable/lines.mjs names their lines after their ends.

const brand = (category, name, operator = name) => ({ category, key: name, label: name, name, byEnds: true, operator, profile: 'mainline' });

// CFR Călători's trains go by their kind and those of the other operators by the operator's name.
const OPERATORS = { 'Regio Călători': 'Regio Călători', 'InterRegional Călători': 'Interregional Călători', 'Transferoviar Calatori': 'Transferoviar Călători', Softrans: 'Softrans', 'Astra Trans Carpatic': 'Astra Trans Carpatic', 'Ferotrafic-TFI': 'Ferotrafic' };
const KINDS = { IC: ['intercity', 'InterCity'], IR: ['intercity', 'InterRegio'], 'IR-N': ['intercity', 'InterRegio'], 'R-E': ['regional', 'Regio-Expres'], R: ['regional', 'Regio'], 'R-M': ['regional', 'Regio'] };
const AIRPORT = 'Aeroport Henri Coandă';

export function classify(source, { route_type: type, agency, route_short_name: code }, headsign, calls) {
  if (type === '3') return { excluded: 'Replacement buses' };
  const [category, name] = KINDS[code.split(' ')[0]] ?? [];
  if (!category || !['102', '103', '105', '106'].includes(type)) throw new Error(`No rule for ${agency} ${code}, route type ${type}`);
  if (agency !== 'CFR Călători' && !OPERATORS[agency]) throw new Error('No rule for the operator ' + agency);
  if (calls.some(call => call.name === AIRPORT)) return { category: 'suburban', system: 'bucharest', key: 'airport', label: 'București Nord – Aeroport', name: 'București Nord – Aeroport', operator: 'CFR Călători, Transferoviar Călători', profile: 'mainline' };
  return agency === 'CFR Călători' ? brand(category, name, agency) : brand(category, OPERATORS[agency]);
}

const NAMES = {
  'Aeroport H. Coanda T1': AIRPORT, 'Buc. Sud Gr. Călători': 'București Sud', 'București Nord Gr.A': 'București Nord', 'București Nord Gr.B': 'București Nord (Grupa B)', 'Depoul Buc.Triaj h. (IIIK)': 'Depoul București Triaj',
  'Drobeta Tr. Severin': 'Drobeta-Turnu Severin', 'Drobeta Tr.Sev Est Hm.': 'Drobeta-Turnu Severin Est', 'Câmpulung Moldov.': 'Câmpulung Moldovenesc', 'P.O Gura Vitioarei h.': 'Gura Vitioarei', 'P.mac. Văleni Nord': 'Văleni Nord', 'P. mac. Zalhanaua': 'Zalhanaua',
  'Ram. Botiz h.': 'Ramura Botiz', 'Ronaț Triaj Cab.1 h.': 'Ronaț Triaj Cabina 1', 'Petrosani Triaj h.': 'Petroșani Triaj', 'Pav. CFR Brașov Triaj h.': 'Pavilion CFR Brașov Triaj', 'Atelier Zona h. (Tj.)': 'Atelier Zona', 'Caransebeș hc.': 'Caransebeș (haltă)',
  'Pașcani  Gr. Triaj': 'Pașcani Triaj', 'Sibiu Gr. Şelimbăr Hm.': 'Șelimbăr', 'Ciudanovița Pam.': 'Ciudanovița',
};

// Where a halt and a station share a name, the halt keeps the word for its kind.
const HALTS = new Set(['Aghireș', 'Aleșd', 'Apahida', 'Baru Mare', 'Băcia', 'Bistrița Bârgăului', 'Borzești Bacău', 'Doicești', 'Gâlgău', 'Ișalnița', 'Leordina', 'Mintia', 'Neptun', 'Nimigea', 'Năsăud', 'Pârvu', 'Reteag', 'Râureni', 'Râșnov', 'Sibiu', 'Stânceni', 'Strehaia', 'Sântimbru', 'Sărmășag', 'Unirea', 'Vadu Crișului', 'Vărădia', 'Zlatna', 'Șeica Mare', 'Șercaia']);

// The timetable adds the kind of stop: h. halt, hm. halt with points, hc. staffed halt, P.O. stopping point, P.M. post; and it has old forms of ș and ț.
export function plainStop(raw) {
  const name = raw.replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț');
  if (NAMES[raw]) return NAMES[raw];
  const bare = name.replace(/\s*\((IIIK|\d+)\)/, '').replace(/\s+(h|hm|hc|hcv|P\. ?[OM]|PO|PM|P\.M\.Aj)[.,]*$/i, '').replace(/\s+/g, ' ').trim();
  return HALTS.has(bare) && / hc?\./.test(name) ? bare + ' (haltă)' : bare;
}

// Junctions, signal posts and yards where trains wait, but where no passenger gets on or off.
const POSTS = /^(Ram\. (Golenți|Golești|Jiu|M\.K\.P\.)|P\. M\. Ram\.|R\. Aeroport|Ploiesti Est Post|Ronaț Triaj Gr\. D|Ruse Triaj|Dep Petroșani)/;

// Pinned in the middle of the freight yard; trains stop on the main line beside it.
const PLACES = { 17479: [26.01729, 44.48285] };

export const stationOf = (source, stop) => POSTS.test(stop.stop_name) ? null : ({ id: stop.stop_id, name: plainStop(stop.stop_name), at: PLACES[stop.stop_id] });
