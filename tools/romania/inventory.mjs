// What the map must have before it may be published. A row names stops that one drawn pattern of the category must call at,
// in this order or the reverse; | separates spellings and > marks a stop abroad.
const row = category => (...stops) => ({ category, stops });
const far = row('intercity'), local = row('regional');

export const corridors = [
  far('București Nord', 'Ploiești Vest', 'Brașov', 'Sighișoara', 'Cluj Napoca'), far('București Nord', 'Brașov', 'Sibiu'), far('București Nord', 'Craiova', 'Drobeta-Turnu Severin', 'Timișoara Nord'), far('București Nord', 'Buzău', 'Bacău', 'Suceava'), far('București Nord', 'Iași'),
  far('București Nord', 'Galați'), far('București Nord', 'Fetești', 'Constanța'), far('Constanța', 'Mangalia'), far('București Nord', 'Târgu Jiu'), far('Timișoara Nord', 'Cluj Napoca', 'Suceava', 'Iași'), far('Timișoara Nord', 'Arad', 'Oradea'), far('București Nord', 'Baia Mare', 'Satu Mare'),
  far('București Nord', 'Miercurea Ciuc', 'Deda'), far('Petroșani', 'Simeria'), far('Arad', '>Lokoshaza'),
  local('București Nord', 'Ploiești Vest', 'Brașov'), local('Cluj Napoca', 'Oradea'), local('Brașov', 'Făgăraș', 'Sibiu'), local('Sibiu', 'Râmnicu Vâlcea'), local('Bistrița Nord', 'Sărățel'), local('Salva', 'Sighetu Marmației'), local('Timișoara Nord', 'Jimbolia'), local('Oravița', 'Anina'), local('Caransebeș', 'Reșița Sud'),
  local('Medgidia', 'Tulcea Oraș'), local('Botoșani', 'Verești'), local('Golești', 'Câmpulung'), local('Pitești', 'Curtea de Argeș'), local('Roșiori Nord', 'Alexandria'), local('Brașov', 'Zărnești'), local('Iași', 'Vaslui'), local('Bacău', 'Piatra Neamț'), local('Adjud', 'Ghimeș'), local('Ploiești Sud', 'Slănic'),
];

const city = (type, ...names) => names.map(name => ({ type, name: String(name) }));
export const cityLines = [
  ...city('suburban-bucharest', 'București Nord – Aeroport'), ...city('metro-bucharest', 'M1', 'M2', 'M3', 'M4', 'M5'), ...city('tram-bucharest', 1, 4, 5, 7, 10, 11, 21, 23, 25, 27, 32, 41, 47, 53),
  ...city('tram-arad', 1, '1b', 3, 6, 7, '7A', 15, 16, '18A', '18b'), ...city('tram-braila', 21, 22), ...city('tram-cluj', 100, 101, 102), ...city('tram-craiova', 100, 101, 102), ...city('tram-galati', 7, 39, 44),
  ...city('tram-iasi', 1, 3, 5, 6, 7, 8, 9, 11, 13), ...city('tram-oradea', 2, 4, 5, 6, 7, 8, 9), ...city('tram-ploiesti', 101, 102), ...city('tram-resita', 1), ...city('tram-timisoara', 1, 2, 4, 5, 7, 8, 9),
];
