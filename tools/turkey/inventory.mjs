// What the map must have before it may be published. A row names stops that one drawn pattern of the category must call at,
// in this order or the reverse; | separates spellings and > marks a stop abroad.
import { handLines, osmLines } from './city-lines.mjs';

const row = category => (...stops) => ({ category, stops });
const fast = row('highSpeed'), far = row('intercity'), local = row('regional');

export const corridors = [
  fast('Ankara', 'Eskişehir', 'Söğütlüçeşme', 'Halkalı'), fast('Ankara', 'Konya', 'Karaman'), fast('Halkalı', 'Eskişehir', 'Konya', 'Karaman'), fast('Ankara', 'Yozgat', 'Sivas'), fast('Söğütlüçeşme', 'Ankara', 'Sivas'), fast('Çerkezköy', 'Edirne'),
  far('Ankara', 'Kayseri', 'Sivas', 'Erzurum', 'Kars'), far('Ankara', 'Malatya', 'Elazığ', 'Tatvan'), far('Ankara', 'Diyarbakır', 'Batman', 'Kurtalan'), far('Ankara', 'Sivas', 'Malatya'), far('Ankara', 'Eskişehir', 'Balıkesir', 'Basmane'), far('Konya', 'Afyon', 'Uşak', 'Basmane'),
  far('Eskişehir', 'Kütahya', 'Basmane'), far('Eskişehir', 'Afyon', 'Denizli'), far('Basmane', 'Balıkesir', 'Bandırma Şehir'), far('Ankara', 'Bilecik', 'Halkalı'), far('Basmane', 'Denizli', 'Isparta'), far('Basmane', 'Burdur', 'Isparta'), far('Halkalı', 'Edirne', 'Kapıkule', '>Sofia'),
  local('Uşak', 'Alaşehir', 'Manisa', 'Basmane'), local('Karabük', 'Çaycuma', 'Zonguldak'), local('Denizli', 'Aydın', 'Basmane'), local('Söke', 'Nazilli', 'Denizli'), local('Basmane', 'Ödemiş Şehir'), local('Basmane', 'Tire'), local('Elazığ', 'Muş', 'Tatvan'), local('Sivas', 'Amasya', 'Samsun'), local('Amasya', 'Samsun'),
  local('Divriği', 'Erzincan'), local('Sivas', 'Divriği'), local('Sivas', 'Malatya'), local('Balıkesir', 'Kütahya'), local('Batman', 'Diyarbakır'), local('Mithatpaşa', 'İzmit', 'Gebze'), local('Afyon', 'Kütahya', 'Eskişehir'), local('Ankara', 'Polatlı'), local('Akyaka', 'Kars'), local('Eskişehir', 'Tavşanlı'), local('Karaman', 'Konya'),
  local('Gaziantep', 'Nizip'), local('Halkalı', 'Çerkezköy', 'Uzunköprü'),
];

const city = (type, ...names) => names.map(name => ({ type, name }));
export const cityLines = [
  ...city('metro-izmir', 'M1'), ...city('tram-izmir', 'Konak', 'Karşıyaka', 'Çiğli', 'Ataşehir – Mavişehir'),
  ...[...osmLines, ...handLines].flatMap(({ category, system, label }) => city(`${category}-${system}`, label)),
];
