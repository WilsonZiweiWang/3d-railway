// Hand-kept tables: city networks, regions, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  madrid: ['Madrid', '马德里', 'マドリード'],
  barcelona: ['Barcelona', '巴塞罗那', 'バルセロナ'],
  valencia: ['Valencia', '巴伦西亚', 'バレンシア'],
  sevilla: ['Seville', '塞维利亚', 'セビリア'],
  malaga: ['Málaga', '马拉加', 'マラガ'],
  bilbao: ['Bilbao', '毕尔巴鄂', 'ビルバオ'],
  asturias: ['Asturias', '阿斯图里亚斯', 'アストゥリアス'],
  zaragoza: ['Zaragoza', '萨拉戈萨', 'サラゴサ'],
  murcia: ['Murcia', '穆尔西亚', 'ムルシア'],
  alicante: ['Alicante', '阿利坎特', 'アリカンテ'],
  sansebastian: ['San Sebastián', '圣塞巴斯蒂安', 'サン・セバスティアン'],
  santander: ['Santander', '桑坦德', 'サンタンデール'],
  cadiz: ['Cádiz', '加的斯', 'カディス'],
  granada: ['Granada', '格拉纳达', 'グラナダ'],
  palma: ['Palma', '帕尔马', 'パルマ'],
  vitoria: ['Vitoria-Gasteiz', '维多利亚', 'ビトリア＝ガステイス'],
  parla: ['Parla', '帕拉', 'パルラ'],
  jaen: ['Jaén', '哈恩', 'ハエン'],
  leon: ['León', '莱昂', 'レオン'],
  ferrol: ['Ferrol', '费罗尔', 'フェロル'],
  cartagena: ['Cartagena', '卡塔赫纳', 'カルタヘナ'],
};

const OWN = {
  'suburban-barcelona': ['Barcelona Rodalies and FGC', '巴塞罗那Rodalies和FGC市郊铁路', 'バルセロナ Rodalies・FGC'],
  'suburban-bilbao': ['Bilbao Cercanías and Euskotren', '毕尔巴鄂Cercanías和Euskotren市郊铁路', 'ビルバオ Cercanías・Euskotren'],
  'suburban-sansebastian': ['San Sebastián Cercanías and Euskotren', '圣塞巴斯蒂安Cercanías和Euskotren市郊铁路', 'サン・セバスティアン Cercanías・Euskotren'],
  'suburban-murcia': ['Murcia and Alicante Cercanías', '穆尔西亚和阿利坎特Cercanías市郊铁路', 'ムルシア・アリカンテ Cercanías'],
  'suburban-palma': ['Mallorca railways', '马略卡铁路', 'マヨルカ島の鉄道'],
  'tram-madrid': ['Madrid light rail', '马德里轻轨', 'マドリード ライトレール'],
};
export function systemName(kind, key) {
  const [en, zh, ja] = cities[key];
  return OWN[kind + '-' + key] ?? { metro: [en + ' Metro', zh + '地铁', ja + ' 地下鉄'], tram: [en + ' tram', zh + '有轨电车', ja + ' トラム'], suburban: [en + ' Cercanías', zh + 'Cercanías市郊铁路', ja + ' Cercanías'] }[kind];
}

// Autonomous communities by ISO 3166-2 code. The Canary Islands, Ceuta and Melilla are not on the map.
export const areas = {
  'ES-AN': ['Andalusia', '安达卢西亚', 'アンダルシア州'],
  'ES-AR': ['Aragon', '阿拉贡', 'アラゴン州'],
  'ES-AS': ['Principality of Asturias', '阿斯图里亚斯公国', 'アストゥリアス公国'],
  'ES-CB': ['Cantabria', '坎塔布里亚', 'カンタブリア州'],
  'ES-CL': ['Castile and León', '卡斯蒂利亚-莱昂', 'カスティーリャ・イ・レオン州'],
  'ES-CM': ['Castilla–La Mancha', '卡斯蒂利亚-拉曼恰', 'カスティーリャ＝ラ・マンチャ州'],
  'ES-CT': ['Catalonia', '加泰罗尼亚', 'カタルーニャ州'],
  'ES-EX': ['Extremadura', '埃斯特雷马杜拉', 'エストレマドゥーラ州'],
  'ES-GA': ['Galicia', '加利西亚', 'ガリシア州'],
  'ES-IB': ['Balearic Islands', '巴利阿里群岛', 'バレアレス諸島'],
  'ES-MC': ['Region of Murcia', '穆尔西亚大区', 'ムルシア州'],
  'ES-MD': ['Community of Madrid', '马德里自治区', 'マドリード州'],
  'ES-NC': ['Navarre', '纳瓦拉', 'ナバーラ州'],
  'ES-PV': ['Basque Country', '巴斯克', 'バスク州'],
  'ES-RI': ['La Rioja', '拉里奥哈', 'ラ・リオハ州'],
  'ES-VC': ['Valencian Community', '巴伦西亚自治区', 'バレンシア州'],
};

// Countries beside Spain, labelled and shaded apart from it. `at` is where the label goes.
export const neighbours = {
  PRT: { name: ['Portugal', '葡萄牙', 'ポルトガル'], at: [-8.2, 39.7] },
  FRA: { name: ['France', '法国', 'フランス'], at: [1.0, 44.2] },
  AND: { name: ['Andorra', '安道尔', 'アンドラ'], at: [1.57, 42.54] },
  MAR: { name: ['Morocco', '摩洛哥', 'モロッコ'], at: [-5.0, 34.8] },
  DZA: { name: ['Algeria', '阿尔及利亚', 'アルジェリア'], at: [0.6, 35.1] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'madrid', name: cities.madrid, at: [-3.7, 40.42], distance: 110, tilt: .72 },
  { id: 'barcelona', name: cities.barcelona, at: [2.12, 41.42], distance: 100, tilt: .72 },
  { id: 'valencia', name: cities.valencia, at: [-0.4, 39.47], distance: 100, tilt: .72 },
  { id: 'seville', name: cities.sevilla, at: [-5.97, 37.38], distance: 100, tilt: .72 },
  { id: 'basque', name: ['Bilbao and San Sebastián', '毕尔巴鄂和圣塞巴斯蒂安', 'ビルバオとサン・セバスティアン'], at: [-2.62, 43.22], distance: 175, tilt: .72 },
  { id: 'asturias', name: cities.asturias, at: [-5.8, 43.4], distance: 110, tilt: .72 },
  { id: 'mallorca', name: ['Mallorca', '马略卡岛', 'マヨルカ島'], at: [2.84, 39.65], distance: 120, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[-3.6893, 40.4066], [2.1402, 41.3793], [-0.3828, 39.4594], [-5.9759, 37.3918], [-4.4322, 36.7114], [-0.9114, 41.6585], [-2.9253, 43.2600], [-4.7269, 41.6422], [-8.4098, 43.3529], [-5.6648, 43.5370], [-0.4948, 38.3445], [-1.1297, 37.9749], [-3.6089, 37.1840], [-6.9812, 38.8906]];

export const labelled = [];
export const below = [];

// The city that an end of a line stands for.
const CITY = [[/^Madrid/, 'Madrid'], [/^Barcelona/, 'Barcelona'], [/^València/, 'València'], [/^Sevilla/, 'Sevilla'], [/^Málaga/, 'Málaga'], [/^Zaragoza/, 'Zaragoza'], [/^Valladolid/, 'Valladolid'], [/^Bilbao/i, 'Bilbao'], [/^Alicante/, 'Alicante'], [/^Murcia/, 'Murcia'],
  [/^Córdoba/, 'Córdoba'], [/^Vigo/, 'Vigo'], [/^Salamanca/, 'Salamanca'], [/^Segovia/, 'Segovia'], [/^Santiago/, 'Santiago de Compostela'], [/^Gijón/, 'Gijón'], [/^(Feve-León|La Asunción)/, 'León'], [/^Albacete/, 'Albacete'], [/^Burgos/, 'Burgos'], [/^Lleida/, 'Lleida'],
  [/^San Sebastián-/, 'San Sebastián'], [/^Figueres/, 'Figueres'], [/^Lorca/, 'Lorca'], [/^Pamplona/, 'Pamplona'], [/^Porto Campanh/, 'Porto'], [/^Marseille/, 'Marseille'], [/^Lyon/, 'Lyon'], [/^Paris/, 'Paris'], [/^Avignon/, 'Avignon'], [/^Toulouse/, 'Toulouse'], [/^Nîmes/, 'Nîmes'], [/^El Chorro/, 'El Chorro'], [/^Jabugo/, 'Jabugo']];
export const cityOf = name => CITY.find(([test]) => test.test(name))?.[1] ?? name;

// Renfe's timetable lists replacement buses as trains. No train calls at these stations now, so patterns end before them.
// With `bus`, a train of that category that has such a stop is a bus all the way.
export const closed = [
  { stops: ['Alcoi', 'Cocentaina', 'Agres', 'Ontinyent', 'Agullent', 'Albaida', 'Bufalí', 'Montaberner', 'La Pobla del Duc', 'Benigànim', 'Genovés'] },     // works, 24 March 2025 to September 2027
  { stops: ['Algeciras', 'San Roque-La Línea', 'Los Barrios', 'Almoraima', 'Jimena de la Frontera', 'San Pablo', 'Gaucín', 'Cortes de la Frontera', 'Jimera de Líbar', 'Benaoján-Montejaque', 'Ronda', 'Arriate', 'Setenil', 'Almargen-Cañete la Real', 'Campillos'], bus: 'regional' },     // storm damage and works, to October 2027
  { stops: ['Almería'] },     // the city's new tunnel and station; trains end at Huércal-Viator
  { stops: ['Hellín', 'Cieza', 'Archena-Fortuna', 'Lorca-Sutullena', 'Águilas'], bus: 'intercity' },     // Albacete – Murcia since February 2022, Murcia – Águilas since October 2021
  { stops: ['Feve-León'] },     // trains end at La Asunción Universidad
  { stops: ['València-La Font de Sant Lluís', 'València-Estació del Nord'], line: 'C3' },     // works since 13 September 2026; trains end at Sant Isidre
];

// Places where trains turn back without a call. A row with `calls` holds only for trains that also call there.
export const turns = [
  { between: ['Tortosa', 'Ulldecona-Alcanar-La Sénia'], name: "L'Aldea-Amposta-Tortosa", point: [0.6095, 40.7465] },
  { between: ['Elche/Elx-Parc', 'Alicante/Alacant-Terminal'], name: 'Sant Gabriel', point: [-0.5085, 38.3292] },
  { between: ['Alcázar de San Juan', 'Campo de Criptana'], name: 'Alcázar de San Juan', point: [-3.2135, 39.4045], calls: 'Manzanares' },
  { between: ['Alcázar de San Juan', 'Socuéllamos'], name: 'Alcázar de San Juan', point: [-3.2135, 39.4045], calls: 'Manzanares' },
];

// Networks without a timetable file that may be used. Their stops and stop order come from OpenStreetMap's route relations.
const from = (category, system, operator) => (label, ...relations) => ({ category, system, label, relations, operator });
const tmb = from('metro', 'barcelona', 'TMB'), tram = from('tram', 'barcelona', 'TRAM'), madrid = from('metro', 'madrid', 'Metro de Madrid'), malaga = from('metro', 'malaga', 'Metro de Málaga');
export const osmLines = [
  tmb('L1', 195711, 4673507), tmb('L2', 195707, 4671268), tmb('L3', 195705, 4673508), tmb('L4', 195706, 4671320), tmb('L5', 195713, 4673509), tmb('L9N', 2063281, 4673513), tmb('L9S', 5972745, 5972746), tmb('L10N', 2063280, 4673505), tmb('L10S', 8663603, 8663604), tmb('L11', 197493, 4673506),
  tram('T1', 4666995, 4666996), tram('T2', 4666997, 4666998), tram('T3', 4666999, 4667000), tram('T4', 4665781, 4665782),
  // Works at Glòries: until spring 2027 no tram runs between Glòries and Can Jaumandreu.
  tram('T5', 21094976, 21094977), { ...tram('T5', 4665783), until: 'Can Jaumandreu', drop: ['Ciutadella | Vila Olímpica'] }, { ...tram('T6', 4665785), until: 'Can Jaumandreu', drop: [] },
  madrid('L1', 62146, 7831480), madrid('L2', 61833, 7838962), madrid('L3', 57356, 7838837), madrid('L4', 2588492, 7827779), madrid('L5', 61834, 7838613), madrid('L6', 56791, 7842093), madrid('L7', 62901, 7840622), madrid('L8', 62917, 7837168), madrid('L9', 85222, 6623406),
  madrid('L10', 58267, 3113079, 14614365, 14614366), madrid('L11', 56044, 7842126), madrid('L12', 2325279, 7841410), madrid('R', 61836, 7840746),
  malaga('L1', 4484360, 7781441), malaga('L2', 4484361, 6598364),
  from('tram', 'jaen', 'Tranvía de Jaén')('L1', 7981321, 7981322),       // opened on 23 December 2026
];
