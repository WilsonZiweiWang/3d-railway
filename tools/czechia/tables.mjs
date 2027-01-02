// Hand-kept tables: city networks, regions, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  prague: ['Prague', '布拉格', 'プラハ'],
  brno: ['Brno', '布尔诺', 'ブルノ'],
  ostrava: ['Ostrava', '俄斯特拉发', 'オストラヴァ'],
  plzen: ['Plzeň', '比尔森', 'プルゼニ'],
  olomouc: ['Olomouc', '奥洛穆茨', 'オロモウツ'],
  liberec: ['Liberec', '利贝雷茨', 'リベレツ'],
  most: ['Most and Litvínov', '莫斯特与利特维诺夫', 'モストとリトヴィーノフ'],
};

const KINDS = { suburban: [' S lines', 'S线市郊铁路', ' S系統（近郊鉄道）'], metro: [' metro', '地铁', '地下鉄'], tram: [' trams', '有轨电车', 'トラム'] };
export const systemName = (kind, key) => KINDS[kind].map((word, i) => cities[key][i] + word);

// Regions by ISO 3166-2 code.
export const areas = {
  'CZ-10': ['Prague', '布拉格', 'プラハ'],
  'CZ-20': ['Central Bohemia', '中捷克州', '中央ボヘミア州'],
  'CZ-31': ['South Bohemia', '南捷克州', '南ボヘミア州'],
  'CZ-32': ['Plzeň Region', '比尔森州', 'プルゼニ州'],
  'CZ-41': ['Karlovy Vary Region', '卡罗维发利州', 'カルロヴィ・ヴァリ州'],
  'CZ-42': ['Ústí nad Labem Region', '乌斯季州', 'ウースチー州'],
  'CZ-51': ['Liberec Region', '利贝雷茨州', 'リベレツ州'],
  'CZ-52': ['Hradec Králové Region', '赫拉德茨-克拉洛韦州', 'フラデツ・クラーロヴェー州'],
  'CZ-53': ['Pardubice Region', '帕尔杜比采州', 'パルドゥビツェ州'],
  'CZ-63': ['Vysočina', '维索基纳州', 'ヴィソチナ州'],
  'CZ-64': ['South Moravia', '南摩拉维亚州', '南モラヴィア州'],
  'CZ-71': ['Olomouc Region', '奥洛穆茨州', 'オロモウツ州'],
  'CZ-72': ['Zlín Region', '兹林州', 'ズリーン州'],
  'CZ-80': ['Moravia-Silesia', '摩拉维亚-西里西亚州', 'モラヴィア・スレスコ州'],
};

export const neighbours = {
  DEU: { name: ['Germany', '德国', 'ドイツ'], at: [11.9, 50.9] },
  POL: { name: ['Poland', '波兰', 'ポーランド'], at: [17.6, 50.9] },
  SVK: { name: ['Slovakia', '斯洛伐克', 'スロバキア'], at: [19, 48.7] },
  AUT: { name: ['Austria', '奥地利', 'オーストリア'], at: [15.2, 48.3] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'prague', name: cities.prague, at: [14.44, 50.07], distance: 95, tilt: .72 },
  { id: 'brno', name: cities.brno, at: [16.61, 49.19], distance: 75, tilt: .72 },
  { id: 'ostrava', name: cities.ostrava, at: [18.24, 49.82], distance: 85, tilt: .72 },
  { id: 'plzen', name: cities.plzen, at: [13.38, 49.74], distance: 50, tilt: .72 },
  { id: 'olomouc', name: cities.olomouc, at: [17.26, 49.59], distance: 45, tilt: .72 },
  { id: 'north', name: ['Liberec and the Jizera Mountains', '利贝雷茨与伊泽拉山', 'リベレツとイゼラ山地'], at: [15.15, 50.76], distance: 110, tilt: .72 },
  { id: 'most', name: ['Most, Ústí and the Ore Mountains', '莫斯特、乌斯季与厄尔士山', 'モスト・ウースチーとエルツ山地'], at: [13.75, 50.57], distance: 120, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[14.4360, 50.0830], [16.6128, 49.1907], [18.2683, 49.8507], [13.3880, 49.7434], [17.2776, 49.5928], [15.0464, 50.7615], [14.4876, 48.9743], [14.0448, 50.6596], [12.3770, 50.0745], [14.6765, 49.4146]];
// Other towns to label before smaller stations that more trains pass. Each name is that of one station only.
export const labelled = ['Hradec Králové hlavní nádraží', 'Pardubice hlavní nádraží', 'Jihlava', 'Znojmo', 'Karlovy Vary', 'Jeseník', 'Břeclav', 'Zlín střed', 'Trutnov hlavní nádraží', 'Klatovy', 'Rumburk'];
export const below = [];

// Places where a train turns back between two calls without the timetable saying so.
export const turns = [
  { between: [['Libeč', 'Křenov', 'Královec'], ['Trutnov střed', 'Trutnov hlavní nádraží']], name: 'Trutnov-Poříčí', point: [15.95491, 50.57993] },
  { between: [['Děčín hlavní nádraží'], ['Děčín zastávka']], name: 'Děčín hlavní nádraží', point: [14.19589, 50.76786] },
  { between: [['Ústí nad Labem-Střekov'], ['Ústí nad Labem hlavní nádraží']], name: 'Ústí nad Labem západ', point: [14.03430, 50.65768] },
  { between: [['Mírová'], ['Chodov']], name: 'Chodov', point: [12.74774, 50.23232] },
];

// Trains between Vojtanov and Plesná run through a corner of Germany.
export const corner = { between: ['Vojtanov', 'Plesná'], stop: { id: 'corner', name: 'Bad Brambach', point: [12.3190, 50.2240] } };

// City stops where the timetable file has the trams of some lines at the wrong platform: the point to use when a tram comes from one of these stops and goes on to the other.
export const spots = [
  { system: 'prague', name: 'Národní divadlo', between: ['Národní třída', 'Karlovy lázně'], point: [14.41401, 50.08144] },
  { system: 'prague', name: 'Lazarská', between: ['Vodičkova', 'Myslíkova'], point: [14.42030, 50.07917] },
  { system: 'ostrava', name: 'Náměstí Republiky', between: ['Karolina', 'Krajský úřad'], point: [18.27969, 49.83157] },
];
