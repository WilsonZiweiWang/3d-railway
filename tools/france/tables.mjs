// Hand-kept tables: city networks, regions, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  paris: ['Paris region', '巴黎大区', 'パリ地域圏'],
  leman: ['Geneva region', '日内瓦地区', 'ジュネーヴ地域'],
  angers: ['Angers', '昂热', 'アンジェ'],
  aubagne: ['Aubagne', '欧巴涅', 'オバーニュ'],
  avignon: ['Avignon', '阿维尼翁', 'アヴィニョン'],
  basel: ['Basel border', '巴塞尔边境', 'バーゼル国境'],
  besancon: ['Besançon', '贝桑松', 'ブザンソン'],
  bordeaux: ['Bordeaux', '波尔多', 'ボルドー'],
  brest: ['Brest', '布雷斯特', 'ブレスト'],
  caen: ['Caen', '卡昂', 'カーン'],
  clermont: ['Clermont-Ferrand', '克莱蒙费朗', 'クレルモン＝フェラン'],
  dijon: ['Dijon', '第戎', 'ディジョン'],
  geneva: ['Annemasse', '安纳马斯', 'アヌマス'],
  grenoble: ['Grenoble', '格勒诺布尔', 'グルノーブル'],
  lehavre: ['Le Havre', '勒阿弗尔', 'ル・アーヴル'],
  lemans: ['Le Mans', '勒芒', 'ル・マン'],
  lille: ['Lille', '里尔', 'リール'],
  lyon: ['Lyon', '里昂', 'リヨン'],
  marseille: ['Marseille', '马赛', 'マルセイユ'],
  montpellier: ['Montpellier', '蒙彼利埃', 'モンペリエ'],
  mulhouse: ['Mulhouse', '米卢斯', 'ミュルーズ'],
  nantes: ['Nantes', '南特', 'ナント'],
  nice: ['Nice', '尼斯', 'ニース'],
  orleans: ['Orléans', '奥尔良', 'オルレアン'],
  reims: ['Reims', '兰斯', 'ランス'],
  rennes: ['Rennes', '雷恩', 'レンヌ'],
  rouen: ['Rouen', '鲁昂', 'ルーアン'],
  saarbahn: ['Sarreguemines', '萨尔格米讷', 'サルグミーヌ'],
  saintetienne: ['Saint-Étienne', '圣艾蒂安', 'サン＝テティエンヌ'],
  strasbourg: ['Strasbourg', '斯特拉斯堡', 'ストラスブール'],
  toulouse: ['Toulouse', '图卢兹', 'トゥールーズ'],
  tours: ['Tours', '图尔', 'トゥール'],
  valenciennes: ['Valenciennes', '瓦朗谢讷', 'ヴァランシエンヌ'],
};

// The name of a system is that of its city and the kind of service, except for these.
const OWN = {
  'suburban-paris': ['Paris RER and Transilien', '巴黎RER和Transilien市郊铁路', 'パリ RER・トランシリアン'],
  'suburban-leman': ['Léman Express (French side)', '莱芒湖快铁（法国段）', 'レマン・エクスプレス（フランス側）'],
  'metro-paris': ['Paris Métro, Orlyval and CDGVAL', '巴黎地铁、Orlyval和CDGVAL', 'パリメトロ・オルリーヴァル・CDGVAL'],
  'tram-paris': ['Paris region tram', '巴黎大区有轨电车', 'パリ地域圏 トラム'],
  'tram-lyon': ['Lyon tram and Rhônexpress', '里昂有轨电车和Rhônexpress', 'リヨン トラム・ローヌエクスプレス'],
  'tram-basel': ['Basel tram (French side)', '巴塞尔有轨电车（法国段）', 'バーゼル トラム（フランス側）'],
  'tram-geneva': ['Geneva tram to Annemasse', '日内瓦有轨电车安纳马斯段', 'ジュネーヴ トラム（アヌマス区間）'],
  'tram-saarbahn': ['Saarbahn (French side)', '萨尔轻轨（法国段）', 'ザールバーン（フランス側）'],
  'tram-rouen': ['Rouen Métro (light rail)', '鲁昂轻轨（Métro）', 'ルーアン メトロ（ライトレール）'],
};
export function systemName(kind, key) {
  const own = OWN[kind + '-' + key], [en, zh, ja] = cities[key];
  return own ?? (kind === 'metro' ? [en + ' Métro', zh + '地铁', ja + ' メトロ'] : [en + ' tram', zh + '有轨电车', ja + ' トラム']);
}

// By ISO 3166-2 code, with the brand of the region's own trains.
export const areas = {
  'FR-ARA': { name: ['Auvergne-Rhône-Alpes', '奥弗涅-罗讷-阿尔卑斯', 'オーヴェルニュ＝ローヌ＝アルプ'], brand: 'TER Auvergne-Rhône-Alpes' },
  'FR-BFC': { name: ['Bourgogne-Franche-Comté', '勃艮第-弗朗什-孔泰', 'ブルゴーニュ＝フランシュ＝コンテ'], brand: 'Mobigo' },
  'FR-BRE': { name: ['Brittany', '布列塔尼', 'ブルターニュ'], brand: 'BreizhGo' },
  'FR-CVL': { name: ['Centre-Val de Loire', '中央-卢瓦尔河谷', 'サントル＝ヴァル・ド・ロワール'], brand: 'Rémi' },
  'FR-20R': { name: ['Corsica', '科西嘉', 'コルシカ'], brand: null },
  'FR-GES': { name: ['Grand Est', '大东部', 'グラン・テスト'], brand: 'Fluo' },
  'FR-HDF': { name: ['Hauts-de-France', '上法兰西', 'オー＝ド＝フランス'], brand: 'TER Hauts-de-France' },
  'FR-IDF': { name: ['Île-de-France', '法兰西岛', 'イル＝ド＝フランス'], brand: null },
  'FR-NOR': { name: ['Normandy', '诺曼底', 'ノルマンディー'], brand: 'Nomad' },
  'FR-NAQ': { name: ['Nouvelle-Aquitaine', '新阿基坦', 'ヌーヴェル＝アキテーヌ'], brand: 'TER Nouvelle-Aquitaine' },
  'FR-OCC': { name: ['Occitania', '奥克西塔尼', 'オクシタニー'], brand: 'liO' },
  'FR-PDL': { name: ['Pays de la Loire', '卢瓦尔河地区', 'ペイ・ド・ラ・ロワール'], brand: 'Aléop' },
  'FR-PAC': { name: ["Provence-Alpes-Côte d'Azur", '普罗旺斯-阿尔卑斯-蓝色海岸', 'プロヴァンス＝アルプ＝コート・ダジュール'], brand: 'ZOU !' },
};

// Countries beside France, labelled and shaded apart from it. `at` is where the label goes.
export const neighbours = {
  GBR: { name: ['United Kingdom', '英国', 'イギリス'], at: [0.35, 51.15] },
  BEL: { name: ['Belgium', '比利时', 'ベルギー'], at: [4.4, 50.65] },
  LUX: { name: ['Luxembourg', '卢森堡', 'ルクセンブルク'], at: [6.1, 49.75] },
  DEU: { name: ['Germany', '德国', 'ドイツ'], at: [8.35, 49.45] },
  CHE: { name: ['Switzerland', '瑞士', 'スイス'], at: [7.6, 46.8] },
  ITA: { name: ['Italy', '意大利', 'イタリア'], at: [8.1, 44.9] },
  MCO: { name: ['Monaco', '摩纳哥', 'モナコ'], at: [7.42, 43.738] },
  ESP: { name: ['Spain', '西班牙', 'スペイン'], at: [0.4, 42.2] },
  AND: { name: ['Andorra', '安道尔', 'アンドラ'], at: [1.56, 42.54] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'paris', name: ['Paris', '巴黎', 'パリ'], at: [2.35, 48.86], distance: 130, tilt: .72 },
  { id: 'lyon', name: cities.lyon, at: [4.85, 45.75], distance: 110, tilt: .72 },
  { id: 'marseille', name: cities.marseille, at: [5.4, 43.32], distance: 110, tilt: .72 },
  { id: 'lille', name: cities.lille, at: [3.1, 50.65], distance: 110, tilt: .72 },
  { id: 'riviera', name: ['Nice and Monaco', '尼斯和摩纳哥', 'ニース・モナコ'], at: [7.3, 43.72], distance: 100, tilt: .72 },
  { id: 'corsica', name: ['Corsica', '科西嘉', 'コルシカ'], at: [9.1, 42.12], distance: 470, tilt: .6 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[2.355, 48.88], [4.859, 45.761], [5.381, 43.303], [3.07, 50.637], [-0.556, 44.826], [1.454, 43.611], [7.262, 43.705], [-1.542, 47.217], [7.735, 48.585],
  [-1.672, 48.103], [3.881, 43.605], [5.027, 47.323], [6.174, 49.11], [3.1, 45.779], [0.193, 47.995], [-4.479, 48.388], [1.267, 45.836], [2.88, 42.696]];

// Outside the long-distance network, the stations of Corsica that get a label.
export const labelled = ['Ajaccio', 'Bastia', 'Calvi', 'Corte'];
