// What the map must have before it may be published. A row names stops that one drawn pattern of the category must call at,
// in this order or the reverse; | separates spellings and > marks a stop abroad.
const row = category => (...stops) => ({ category, stops });
const fast = row('highSpeed'), far = row('intercity'), local = row('regional');

export const corridors = [
  fast('Madrid', 'Zaragoza', 'Barcelona'), fast('Madrid', 'Barcelona', 'Figueres-Vilafant'), fast('Barcelona', '>Paris'), fast('Barcelona', '>Lyon'), fast('Madrid', '>Marseille'), fast('Madrid', 'Huesca'), fast('Madrid', 'Córdoba', 'Sevilla'), fast('Madrid', 'Córdoba', 'Málaga'), fast('Madrid', 'Granada'), fast('Madrid', 'Toledo'),
  fast('Madrid', 'Cuenca', 'València'), fast('Madrid', 'Castelló'), fast('Madrid', 'Albacete', 'Alicante'), fast('Madrid', 'Murcia'), fast('Madrid', 'Valladolid', 'León', 'Oviedo', 'Gijón'), fast('Madrid', 'Valladolid', 'Burgos'), fast('Madrid', 'Zamora', 'Ourense', 'Santiago de Compostela', 'A Coruña'), fast('Madrid', 'Ourense', 'Vigo'),
  fast('Barcelona', 'València', 'Alicante'), fast('Sevilla', 'Granada'), fast('Barcelona', 'Sevilla'), fast('Alicante', 'Murcia'), fast('Madrid', 'Puertollano'), fast('Madrid', 'Segovia'),
  far('Madrid', 'Bilbao'), far('Madrid', 'San Sebastián', 'Irun'), far('Madrid', 'Santander'), far('Madrid', 'Pamplona'), far('Madrid', 'Logroño'), far('Madrid', 'Salamanca'), far('Madrid', 'Lugo'), far('Madrid', 'Badajoz'), far('Madrid', 'Cádiz'), far('Madrid', 'Huelva'), far('Madrid', 'Huercal-Viator'), far('Madrid', 'Avilés'),
  far('Barcelona', 'Bilbao'), far('Barcelona', 'Vigo'), far('Barcelona', 'Irun'), far('Cartagena', 'València'), far('Vigo', '>Porto'), far('Barcelona', 'Córdoba'),
  local('Zaragoza', 'Canfranc'), local('Zaragoza', 'Teruel', 'València'), local('Zaragoza', 'Logroño'), local('Zaragoza', 'Huesca'), local('Zaragoza', 'Lleida'), local('Zaragoza', 'Miranda de Ebro'), local('Madrid', 'Soria'), local('Madrid', 'Ávila', 'Salamanca'), local('Madrid', 'Segovia'), local('Madrid', 'Cáceres'), local('Madrid', 'Talavera'),
  local('Cáceres', 'Valencia de Alcántara'), local('Badajoz', 'Cáceres'), local('Mérida', 'Zafra'), local('Huelva', 'Zafra'), local('Sevilla', 'Huelva'), local('Sevilla', 'Málaga'), local('Cádiz', 'Sevilla', 'Jaén'), local('Madrid', 'Jaén'), local('Granada', 'Huercal-Viator'), local('Alcázar de San Juan', 'Ciudad Real', 'Badajoz'), local('Albacete', 'València'),
  local('Cartagena', 'Murcia'), local('València', 'Tortosa'), local('Barcelona', 'Lleida'), local('Barcelona', 'Portbou'), local('Barcelona', 'Tortosa'), local('Lleida', 'Manresa'), local('Lleida', 'La Pobla de Segur'), local('Monistrol', 'Montserrat'), local('Portbou', '>Cerbère'),
  local('Valladolid', 'Burgos', 'Miranda de Ebro'), local('Valladolid', 'Palencia', 'Santander'), local('Valladolid', 'León', 'Gijón'), local('Valladolid', 'Puebla de Sanabria'), local('León', 'Ponferrada', 'Vigo'), local('Irun', 'Miranda de Ebro'), local('A Coruña', 'Santiago de Compostela', 'Vigo'), local('A Coruña', 'Ferrol'), local('A Coruña', 'Lugo', 'Monforte de Lemos'), local('Ourense', 'Vigo'),
  local('Ferrol', 'Ribadeo', 'Oviedo'), local('Oviedo', 'Llanes', 'Santander'), local('Santander', 'Bilbao'), local('Bilbao', 'La Asunción|Feve-León'), local('Bilbao', 'Durango', 'Eibar', 'Pasaia'),
];

const city = (type, names) => names.split(' ').map(name => ({ type, name }));
export const cityLines = [
  ...city('suburban-madrid', 'C1 C2 C3 C4a C4b C5 C7 C8a C8b C10'), ...city('suburban-barcelona', 'R1 R2 R3 R4 R7 R8 S1 S2 S3 S4 S8 S9 R5 R6'), ...city('suburban-valencia', 'C1 C2 C3 C5 C6'), ...city('suburban-sevilla', 'C1 C2 C3 C4 C5'), ...city('suburban-cadiz', 'C1 C1a T1'), ...city('suburban-malaga', 'C1 C2'),
  ...city('suburban-asturias', 'C1 C2 C3 C4 C5 C6 C7 C8'), ...city('suburban-murcia', 'C1 C3'), ...city('suburban-cartagena', 'C1'), ...city('suburban-ferrol', 'C1'), ...city('suburban-leon', 'C1'), ...city('suburban-bilbao', 'C1 C2 C3 C4 C5 E3 E3a E4'), ...city('suburban-sansebastian', 'C1 T0 T1'), ...city('suburban-santander', 'C1 C2 C3'),
  ...city('suburban-zaragoza', 'C1'), ...city('suburban-palma', 'T1 T2 T3'),
  ...city('metro-madrid', 'L1 L2 L3 L4 L5 L6 L7 L8 L9 L10 L11 L12 R'), ...city('metro-barcelona', 'L1 L2 L3 L4 L5 L6 L7 L8 L9N L9S L10N L10S L11 L12'), ...city('metro-valencia', 'L1 L2 L3 L5 L7 L9'), ...city('metro-bilbao', 'L1 L2 L3'), ...city('metro-sevilla', 'L1'), ...city('metro-malaga', 'L1 L2'), ...city('metro-granada', 'L1'), ...city('metro-palma', 'M1'),
  ...city('tram-barcelona', 'T1 T2 T3 T4 T5 T6'), ...city('tram-madrid', 'ML1 ML2 ML3'), ...city('tram-parla', 'ML4'), ...city('tram-valencia', 'L4 L6 L8 L10'), ...city('tram-alicante', 'L1 L2 L3 L4 L5 L9'), ...city('tram-murcia', 'L1 L1B'), ...city('tram-zaragoza', 'L1'), ...city('tram-sevilla', 'T1'), ...city('tram-bilbao', 'TR'),
  ...city('tram-vitoria', 'TG1 TG2 41'), ...city('tram-jaen', 'L1'),
];
