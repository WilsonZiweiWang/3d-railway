// Says what a train in İzmir's two timetables is. Everything else on the map is in trains.mjs and city-lines.mjs.
const TRAMS = {
  'Konak Tramvayı': 'Konak', 'Karşıyaka Tramvayı': 'Karşıyaka', 'Çiğli Tramvayı İç Hat (Mavi)': 'Çiğli', 'Çiğli Tramvayı Dış Hat (Kırmızı)': 'Çiğli', 'Karşıyaka Tramvayı Ring Hat (Turuncu)': 'Ataşehir – Mavişehir',
};

export function classify(source, route) {
  const label = source.id === 'izmir' ? route.route_short_name : TRAMS[route.route_long_name];
  if (!label) throw new Error(`No rule for ${route.route_long_name}`);
  const metro = source.id === 'izmir';
  return { category: metro ? 'metro' : 'tram', system: 'izmir', key: label, label, name: label, operator: 'İzmir Metro', profile: metro ? 'metro' : 'tram' };
}

const NAMES = { 'Evka - 3': 'Evka 3', Kaymakamlık: 'Narlıdere Kaymakamlık', 'Çarşı Durağı': 'Çarşı', 'A.A.S.S.M.': 'Ahmed Adnan Saygun Sanat Merkezi' };
// The two platforms of a stop by the sea are (Kara), on the land side, and (Deniz), on the sea side.
export function stationOf(source, { stop_name: full }) {
  const plain = full.replace(/ \((Kara|Deniz)\)$/, ''), name = NAMES[plain] ?? plain;
  return { id: name, name };
}
