// Hand-kept tables: city networks, regions, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  bucharest: ['Bucharest', '布加勒斯特', 'ブカレスト'],
  arad: ['Arad', '阿拉德', 'アラド'],
  braila: ['Brăila', '布勒伊拉', 'ブライラ'],
  cluj: ['Cluj-Napoca', '克卢日-纳波卡', 'クルジュ＝ナポカ'],
  craiova: ['Craiova', '克拉约瓦', 'クラヨーヴァ'],
  galati: ['Galați', '加拉茨', 'ガラツィ'],
  iasi: ['Iași', '雅西', 'ヤシ'],
  oradea: ['Oradea', '奥拉迪亚', 'オラデア'],
  ploiesti: ['Ploiești', '普洛耶什蒂', 'プロイェシュティ'],
  resita: ['Reșița', '雷希察', 'レシツァ'],
  timisoara: ['Timișoara', '蒂米什瓦拉', 'ティミショアラ'],
};

const KINDS = { suburban: [' airport trains', '机场列车', '空港列車'], metro: [' metro', '地铁', '地下鉄'], tram: [' trams', '有轨电车', 'トラム'] };
export const systemName = (kind, key) => KINDS[kind].map((word, i) => cities[key][i] + word);

export const areas = {
  'north-west': ['North-West', '西北地区', '北西地方'],
  centre: ['Centre', '中部地区', '中央地方'],
  'north-east': ['North-East', '东北地区', '北東地方'],
  'south-east': ['South-East', '东南地区', '南東地方'],
  south: ['South – Muntenia', '南部（蒙特尼亚）地区', '南部（ムンテニア）地方'],
  bucharest: ['Bucharest and Ilfov', '布加勒斯特与伊尔福夫', 'ブカレスト・イルフォヴ'],
  'south-west': ['South-West Oltenia', '西南奥尔特尼亚地区', '南西オルテニア地方'],
  west: ['West', '西部地区', '西部地方'],
};

export const neighbours = {
  HUN: { name: ['Hungary', '匈牙利', 'ハンガリー'], at: [20.2, 47.3] },
  SRB: { name: ['Serbia', '塞尔维亚', 'セルビア'], at: [21, 44.3] },
  BGR: { name: ['Bulgaria', '保加利亚', 'ブルガリア'], at: [25.2, 43] },
  UKR: { name: ['Ukraine', '乌克兰', 'ウクライナ'], at: [25.8, 48.9] },
  MDA: { name: ['Moldova', '摩尔多瓦', 'モルドバ'], at: [28.6, 47.2] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'bucharest', name: cities.bucharest, at: [26.09, 44.44], distance: 42, tilt: .72 },
  { id: 'prahova', name: ['Brașov and the Prahova valley', '布拉索夫与普拉霍瓦河谷', 'ブラショフとプラホヴァ渓谷'], at: [25.7, 45.4], distance: 150, tilt: .72 },
  { id: 'timisoara', name: ['Timișoara and Arad', '蒂米什瓦拉与阿拉德', 'ティミショアラとアラド'], at: [21.27, 45.96], distance: 110, tilt: .72 },
  { id: 'cluj', name: cities.cluj, at: [23.6, 46.78], distance: 40, tilt: .72 },
  { id: 'coast', name: ['Constanța and the coast', '康斯坦察与黑海沿岸', 'コンスタンツァと黒海沿岸'], at: [28.5, 44.05], distance: 130, tilt: .72 },
  { id: 'bucovina', name: ['Suceava and Bucovina', '苏恰瓦与布科维纳', 'スチャヴァとブコヴィナ'], at: [25.8, 47.55], distance: 150, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[26.0738, 44.4467], [23.5862, 46.7846], [21.2072, 45.7511], [27.5697, 47.1654], [28.6316, 44.1687], [23.8167, 44.3288], [25.6136, 45.6612], [28.0610, 45.4449], [21.3252, 46.1896], [26.2661, 47.6704], [26.8950, 46.5659], [23.0141, 45.8465], [26.8259, 45.1427], [24.1610, 45.8008], [28.5817, 43.8221]];
// Other towns to label before smaller stations that more trains pass. Each name is that of one station only.
export const labelled = ['Oradea', 'Târgu Mureș', 'Satu Mare', 'Baia Mare', 'Sighetu Marmației', 'Bistrița Nord', 'Tulcea Oraș', 'Botoșani', 'Târgu Jiu', 'Râmnicu Vâlcea', 'Pitești', 'Drobeta-Turnu Severin', 'Giurgiu Nord', 'Călărași Sud', 'Reșița Sud', 'Oravița', 'Vatra Dornei', 'Miercurea Ciuc', 'Petroșani', 'Jimbolia'];
export const below = [];
