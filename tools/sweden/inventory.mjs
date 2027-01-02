// What the map must have before it may be published. A row names stops that one drawn pattern of the category must call at,
// in this order or the reverse; | separates spellings and > marks a stop abroad.
const row = category => (...stops) => ({ category, stops });
const far = row('intercity'), local = row('regional');

export const corridors = [
  far('Stockholm C', 'Skövde', 'Göteborg C'), far('Stockholm C', 'Västerås C', 'Örebro C', 'Göteborg C'), far('Stockholm C', 'Norrköping C', 'Linköping C', 'Hässleholm C', 'Malmö C'), far('Stockholm C', 'Lund C', '>Köpenhamn H'), far('Göteborg C', 'Halmstad C', 'Helsingborg C', 'Malmö C'),
  far('Stockholm C', 'Karlstad C', 'Arvika', '>Oslo S'), far('Göteborg C', 'Trollhättan C', '>Oslo S'), far('Stockholm C', 'Gävle C', 'Sundsvall C', 'Umeå C'), far('Stockholm C', 'Östersund C', 'Åre', 'Duved'), far('Stockholm C', 'Uppsala C', 'Borlänge C', 'Falun C'), far('Stockholm C', 'Borlänge C', 'Mora'),
  far('Stockholm C', 'Boden C', 'Luleå C'), far('Stockholm C', 'Boden C', 'Kiruna', '>Narvik'), far('Göteborg C', 'Växjö', 'Kalmar C'), far('Jönköping C', 'Linköping C', 'Uppsala C', 'Gävle C'), far('Malmö C', 'Storlien'),
  local('Göteborg C', 'Halmstad C', 'Lund C', 'Malmö C', '>Köpenhamn Österport'), local('Kalmar C', 'Växjö', 'Malmö C'), local('Karlskrona C', 'Karlshamn', 'Kristianstad C', 'Malmö C'), local('Helsingborg C', 'Malmö C', 'Ystad', 'Simrishamn'), local('Malmö C', 'Trelleborg C'), local('Hässleholm C', 'Markaryd'),
  local('Hässleholm C', 'Växjö'), local('Halmstad C', 'Värnamo', 'Nässjö C'), local('Jönköping C', 'Växjö'), local('Nässjö C', 'Vetlanda'), local('Nässjö C', 'Eksjö'), local('Linköping C', 'Hultsfred', 'Kalmar C'), local('Linköping C', 'Västervik'), local('Emmaboda', 'Karlskrona C'),
  local('Göteborg C', 'Borås C'), local('Göteborg C', 'Ytterby', 'Stenungsund', 'Uddevalla C', 'Strömstad'), local('Uddevalla C', 'Herrljunga', 'Borås C', 'Varberg'), local('Herrljunga', 'Lidköping', 'Mariestad', 'Örebro C'), local('Nässjö C', 'Jönköping C', 'Skövde C'), local('Göteborg C', 'Vänersborg C'), local('Göteborg C', 'Åmål', 'Säffle'),
  local('Karlstad C', 'Torsby'), local('Charlottenberg', 'Karlstad C', 'Kristinehamn'), local('Gävle C', 'Falun C', 'Borlänge C', 'Örebro C', 'Mjölby'), local('Ludvika', 'Fagersta C', 'Västerås C'), local('Mora', 'Borlänge C', 'Sala'), local('Uppsala C', 'Gävle C'), local('Uppsala C', 'Sala', 'Västerås C', 'Eskilstuna C', 'Norrköping C'),
  local('Stockholm C', 'Nyköping C', 'Norrköping C'), local('Stockholm C', 'Katrineholm C', 'Hallsberg'), local('Uppsala C', 'Eskilstuna C', 'Örebro C'), local('Motala', 'Linköping C', 'Norrköping C'), local('Gävle C', 'Ljusdal'), local('Gävle C', 'Hudiksvall', 'Sundsvall'),
  local('Sundsvall C', 'Ånge', 'Östersund C', 'Storlien'), local('Storlien', '>Trondheim'), local('Sundsvall C', 'Örnsköldsvik C', 'Umeå C'), local('Umeå', 'Vännäs', 'Boden C', 'Luleå C'), local('Luleå C', 'Gällivare C', 'Kiruna'), local('Luleå C', 'Boden C', 'Haparanda'),
];

const city = (type, ...names) => names.map(name => ({ type, name: String(name) }));
export const cityLines = [
  ...city('metro-stockholm', 10, 11, 13, 14, 17, 18, 19), ...city('suburban-stockholm', 25, 26, 27, 28, 29, 40, 41, 43, 48, 'Arlanda Express'), ...city('tram-stockholm', 7, 12, 21, 30, 31),
  ...city('suburban-gothenburg', 'Göteborg – Alingsås', 'Göteborg – Kungsbacka', 'Göteborg – Älvängen'), ...city('tram-gothenburg', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13), ...city('tram-lund', 1), ...city('tram-norrkoping', 2, 3),
];
