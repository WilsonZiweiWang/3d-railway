// Hand-kept tables: city networks, regions, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  warsaw: ['Warsaw', '华沙', 'ワルシャワ'],
  krakow: ['Kraków', '克拉科夫', 'クラクフ'],
  tricity: ['Tricity', '三联市', '三連都市'],
  gdansk: ['Gdańsk', '格但斯克', 'グダニスク'],
  poznan: ['Poznań', '波兹南', 'ポズナン'],
  gzm: ['Upper Silesia', '上西里西亚', '上シレジア'],
  lodz: ['Łódź', '罗兹', 'ウッチ'],
  wroclaw: ['Wrocław', '弗罗茨瓦夫', 'ヴロツワフ'],
  szczecin: ['Szczecin', '什切青', 'シュチェチン'],
  bydgoszcz: ['Bydgoszcz', '比得哥什', 'ブィドゴシュチュ'],
  torun: ['Toruń', '托伦', 'トルン'],
  czestochowa: ['Częstochowa', '琴斯托霍瓦', 'チェンストホヴァ'],
  olsztyn: ['Olsztyn', '奥尔什丁', 'オルシュティン'],
  elblag: ['Elbląg', '埃尔布隆格', 'エルブロンク'],
  gorzow: ['Gorzów Wielkopolski', '大波兰地区戈茹夫', 'ゴジュフ・ヴィエルコポルスキ'],
  grudziadz: ['Grudziądz', '格鲁琼兹', 'グルジョンツ'],
};

const OWN = {
  'suburban-warsaw': ['Warsaw SKM and WKD', '华沙SKM和WKD市郊铁路', 'ワルシャワ SKM・WKD'],
  'suburban-tricity': ['Tricity SKM and PKM', '三联市SKM和PKM市郊铁路', '三連都市 SKM・PKM'],
  'suburban-krakow': ['Kraków SKA', '克拉科夫SKA市郊铁路', 'クラクフ SKA'],
  'suburban-poznan': ['Poznań Metropolitan Railway (PKM)', '波兹南都市铁路（PKM）', 'ポズナン都市圏鉄道（PKM）'],
};
export function systemName(kind, key) {
  const [en, zh, ja] = cities[key];
  return OWN[kind + '-' + key] ?? (kind === 'metro' ? [en + ' Metro', zh + '地铁', ja + ' 地下鉄'] : [en + ' tram', zh + '有轨电车', ja + ' トラム']);
}

// Voivodeships by ISO 3166-2 code.
export const areas = {
  'PL-02': ['Lower Silesian', '下西里西亚省', 'ドルヌィ・シロンスク県'],
  'PL-04': ['Kuyavian-Pomeranian', '库亚维-波美拉尼亚省', 'クヤヴィ＝ポモージェ県'],
  'PL-06': ['Lublin', '卢布林省', 'ルブリン県'],
  'PL-08': ['Lubusz', '卢布斯卡省', 'ルブシュ県'],
  'PL-10': ['Łódź', '罗兹省', 'ウッチ県'],
  'PL-12': ['Lesser Poland', '小波兰省', 'マウォポルスカ県'],
  'PL-14': ['Masovian', '马佐夫舍省', 'マゾフシェ県'],
  'PL-16': ['Opole', '奥波莱省', 'オポーレ県'],
  'PL-18': ['Subcarpathian', '喀尔巴阡山省', 'ポトカルパチェ県'],
  'PL-20': ['Podlaskie', '波德拉谢省', 'ポドラシェ県'],
  'PL-22': ['Pomeranian', '滨海省', 'ポモージェ県'],
  'PL-24': ['Silesian', '西里西亚省', 'シロンスク県'],
  'PL-26': ['Holy Cross', '圣十字省', 'シフィェンティクシシュ県'],
  'PL-28': ['Warmian-Masurian', '瓦尔米亚-马祖里省', 'ヴァルミア＝マズールィ県'],
  'PL-30': ['Greater Poland', '大波兰省', 'ヴィエルコポルスカ県'],
  'PL-32': ['West Pomeranian', '西滨海省', '西ポモージェ県'],
};

// Countries beside Poland, labelled and shaded apart from it. `at` is where the label goes.
export const neighbours = {
  DEU: { name: ['Germany', '德国', 'ドイツ'], at: [13.3, 52.2] },
  CZE: { name: ['Czechia', '捷克', 'チェコ'], at: [16.0, 49.7] },
  SVK: { name: ['Slovakia', '斯洛伐克', 'スロバキア'], at: [19.8, 48.85] },
  UKR: { name: ['Ukraine', '乌克兰', 'ウクライナ'], at: [24.9, 50.4] },
  BLR: { name: ['Belarus', '白俄罗斯', 'ベラルーシ'], at: [24.8, 52.9] },
  LTU: { name: ['Lithuania', '立陶宛', 'リトアニア'], at: [23.9, 54.8] },
  RUS: { name: ['Russia (Kaliningrad)', '俄罗斯（加里宁格勒）', 'ロシア（カリーニングラード）'], at: [21.3, 54.68] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'warsaw', name: cities.warsaw, at: [21.0, 52.23], distance: 120, tilt: .72 },
  { id: 'krakow', name: cities.krakow, at: [19.95, 50.06], distance: 110, tilt: .72 },
  { id: 'silesia', name: cities.gzm, at: [18.95, 50.3], distance: 130, tilt: .72 },
  { id: 'wroclaw', name: cities.wroclaw, at: [17.03, 51.11], distance: 110, tilt: .72 },
  { id: 'poznan', name: cities.poznan, at: [16.92, 52.41], distance: 110, tilt: .72 },
  { id: 'tricity', name: ['Gdańsk, Sopot and Gdynia', '格但斯克、索波特和格丁尼亚', 'グダニスク・ソポト・グディニャ'], at: [18.58, 54.43], distance: 120, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[21.003, 52.229], [19.948, 50.067], [17.037, 51.098], [16.912, 52.402], [18.644, 54.356], [19.017, 50.257], [14.551, 53.419], [22.569, 51.232], [23.135, 53.134], [22.005, 50.043], [17.992, 53.135], [20.498, 53.785], [20.617, 50.874], [19.4696, 51.7696]];

export const labelled = [];
// Labels under their dot, clear of a neighbour's when the whole map shows.
export const below = ['Warszawa Centralna', 'Kraków Główny', 'Kielce Główne', 'Lublin Główny'];

// The city that an end of a line stands for. Names abroad come in their own language.
const ABROAD = [[/^Київ/, 'Kyiv'], [/^Дніпро/, 'Dnipro'], [/^Харків/, 'Kharkiv'], [/^Одеса/, 'Odesa'], [/^Рава-Руська/, 'Rava-Ruska'], [/^Львів/, 'Lviv'], [/^Berlin/, 'Berlin'], [/^Wien/, 'Wien'], [/^Budapest/, 'Budapest'], [/^Praha/, 'Praha'], [/^Warszawa/, 'Warszawa']];
export const cityOf = name => ABROAD.find(([test]) => test.test(name))?.[1] ?? name.replace(/ (Główny|Główna|Główne|Hauptbahnhof|Hbf|hlavní nádraží|hl\.n\.)$/, '');

// Tram networks without a usable timetable. Their stops and stop order come from OpenStreetMap's route relations.
const tram = (system, operator, page) => (label, ...relations) => ({ category: 'tram', system, label, relations, operator, page });
const wroclaw = tram('wroclaw', 'MPK Wrocław', 'https://mpk.wroc.pl/'), czestochowa = tram('czestochowa', 'MPK Częstochowa', 'https://mpk.czest.pl/'), olsztyn = tram('olsztyn', 'MPK Olsztyn', 'https://zdzit.olsztyn.eu/'), grudziadz = tram('grudziadz', 'MZK Grudziądz', 'https://mzk.grudziadz.pl/');
export const osmLines = [
  wroclaw('0', 63476), wroclaw('1', 63478, 2394183), wroclaw('2', 63479, 2394114), wroclaw('3', 63480, 2394233), wroclaw('4', 63481, 2393941), wroclaw('5', 63482, 2394129), wroclaw('6', 63483, 2394091), wroclaw('7', 63484, 2394122),
  wroclaw('8', 63485, 2394367), wroclaw('9', 63486, 2394355), wroclaw('10', 63487, 2394148), wroclaw('11', 63488, 2394104), wroclaw('12', 2394235, 2395229), wroclaw('13', 16298557, 17273704), wroclaw('14', 63490, 2768579), wroclaw('15', 63491, 2394231),
  wroclaw('16', 9704848, 9704892), wroclaw('17', 63493, 2394086), wroclaw('18', 2394024, 2395224), wroclaw('19', 15865361, 15881493), wroclaw('20', 63494, 2394159), wroclaw('21', 2394025, 2395228), wroclaw('22', 17271883, 17271884), wroclaw('23', 63497, 2394386), wroclaw('24', 9526906, 9526962),
  czestochowa('1', 178133, 4543903), czestochowa('2', 309866, 4543904), czestochowa('3', 2425616, 4543905),
  olsztyn('1', 5659014, 17803777), olsztyn('2', 5659015, 15203533), olsztyn('3', 5659016), olsztyn('4', 16942220, 16942295), olsztyn('5', 16942219, 16942296),
  grudziadz('T2', 10806553),            // T3 runs only when T2 can't
];
// Relations that list their stops out of order: the right order, set by hand from where the stops are along the track, and the relations that have them.
export const ordered = {
  5659016: { from: [17803778, 5659015, 5659016], names: ['Dworzec Główny', 'Kętrzyńskiego', 'Filharmonia', 'Skwer Wakara', 'Szpital Wojewódzki', 'Pstrowskiego - Sikorskiego', 'Dywizjonu 303', 'Galeria Warmińska', 'Pozorty', 'Uniwersytet-Pływalnia', 'Uniwersytet-Prawocheńskiego'] },
  10806553: { from: [10806553, 10806554], names: ['Pętla Tarpno', 'Legionów/Poliklinika', 'Legionów / Biblioteka', 'Legionów / Szkoła', 'Rynek Główny', 'Aleja 23 Stycznia', 'Chełmińska/Włodka', 'Chełmińska/Piaskowa', 'Chełmińska/Bydgoska', 'Chełmińska/Tytoniowa', 'Chełmińska/Jackowskiego', 'Chełmińska/Kraszewskiego', 'Chełmińska/Zachodnia', 'Chełmińska/Południowa', 'Południowa', 'Konstytucji 3 Maja', 'Pętla Rządz'] },
};
