// Hand-kept tables: city networks, regions, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  istanbul: ['Istanbul', '伊斯坦布尔', 'イスタンブール'],
  ankara: ['Ankara', '安卡拉', 'アンカラ'],
  izmir: ['İzmir', '伊兹密尔', 'イズミル'],
  bursa: ['Bursa', '布尔萨', 'ブルサ'],
  adana: ['Adana', '阿达纳', 'アダナ'],
  antalya: ['Antalya', '安塔利亚', 'アンタルヤ'],
  aydin: ['Aydın', '艾登', 'アイドゥン'],
  bozuyuk: ['Bozüyük', '博聚于克', 'ボズユク'],
  eskisehir: ['Eskişehir', '埃斯基谢希尔', 'エスキシェヒル'],
  gaziantep: ['Gaziantep', '加济安泰普', 'ガズィアンテプ'],
  kayseri: ['Kayseri', '开塞利', 'カイセリ'],
  kocaeli: ['Kocaeli', '科贾埃利', 'コジャエリ'],
  konya: ['Konya', '科尼亚', 'コンヤ'],
  sakarya: ['Sakarya', '萨卡里亚', 'サカリヤ'],
  samsun: ['Samsun', '萨姆松', 'サムスン'],
};

const NAMES = {
  'suburban-istanbul': ['Marmaray and Istanbul suburban lines', '马尔马雷铁路与伊斯坦布尔市郊线', 'マルマライ・イスタンブール近郊線'],
  'suburban-ankara': ['Başkentray', '安卡拉市郊铁路（Başkentray）', 'バシュケントライ'],
  'suburban-izmir': ['İZBAN', '伊兹密尔市郊铁路（İZBAN）', 'イズバン'],
  'suburban-gaziantep': ['Gaziray', '加济安泰普市郊铁路（Gaziray）', 'ガズィライ'],
  'suburban-sakarya': ['Adaray', '萨卡里亚市郊铁路（Adaray）', 'アダライ'],
  'suburban-aydin': ['AYBAN', '艾登市郊铁路（AYBAN）', 'アイバン'],
  'metro-bursa': ['Bursaray', '布尔萨轻轨（Bursaray）', 'ブルサライ'],
  'tram-bozuyuk': ['Boztram', '博聚于克有轨电车（Boztram）', 'ボズトラム'],
};
const KINDS = { metro: [' Metro', '地铁', '地下鉄'], tram: [' trams', '有轨电车', 'トラム'] };
export const systemName = (kind, key) => NAMES[`${kind}-${key}`] ?? KINDS[kind].map((word, i) => cities[key][i] + word);

export const areas = {
  marmara: ['Marmara', '马尔马拉地区', 'マルマラ地方'],
  aegean: ['Aegean', '爱琴海地区', 'エーゲ海地方'],
  mediterranean: ['Mediterranean', '地中海地区', '地中海地方'],
  central: ['Central Anatolia', '中安纳托利亚地区', '中央アナトリア地方'],
  'black-sea': ['Black Sea', '黑海地区', '黒海地方'],
  eastern: ['Eastern Anatolia', '东安纳托利亚地区', '東アナトリア地方'],
  southeastern: ['Southeastern Anatolia', '东南安纳托利亚地区', '南東アナトリア地方'],
};

export const neighbours = {
  GRC: { name: ['Greece', '希腊', 'ギリシャ'], at: [22.4, 39.6] },
  BGR: { name: ['Bulgaria', '保加利亚', 'ブルガリア'], at: [25.4, 42.6] },
  GEO: { name: ['Georgia', '格鲁吉亚', 'ジョージア'], at: [43.6, 42.1] },
  ARM: { name: ['Armenia', '亚美尼亚', 'アルメニア'], at: [44.9, 40.4] },
  AZE: { name: ['Azerbaijan', '阿塞拜疆', 'アゼルバイジャン'], at: [47.2, 40.4] },
  IRN: { name: ['Iran', '伊朗', 'イラン'], at: [46.4, 37.4] },
  IRQ: { name: ['Iraq', '伊拉克', 'イラク'], at: [43.2, 35.6] },
  SYR: { name: ['Syria', '叙利亚', 'シリア'], at: [38.4, 35.3] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'istanbul', name: cities.istanbul, at: [28.95, 41.03], distance: 120, tilt: .72 },
  { id: 'ankara', name: cities.ankara, at: [32.75, 39.95], distance: 95, tilt: .72 },
  { id: 'izmir', name: cities.izmir, at: [27.13, 38.42], distance: 130, tilt: .72 },
  { id: 'eskisehir', name: cities.eskisehir, at: [30.52, 39.77], distance: 40, tilt: .72 },
  { id: 'konya', name: cities.konya, at: [32.5, 37.94], distance: 60, tilt: .72 },
  { id: 'antalya', name: cities.antalya, at: [30.72, 36.92], distance: 60, tilt: .72 },
  { id: 'kayseri', name: cities.kayseri, at: [35.47, 38.72], distance: 60, tilt: .72 },
  { id: 'gaziantep', name: cities.gaziantep, at: [37.37, 37.07], distance: 60, tilt: .72 },
  { id: 'east', name: ['Erzurum and Kars', '埃尔祖鲁姆和卡尔斯', 'エルズルムとカルス'], at: [42.2, 40.2], distance: 420, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[28.7665, 41.0184], [32.8434, 39.9360], [27.1439, 38.4224], [30.5050, 39.7796], [32.4759, 37.8653], [35.4777, 38.7307], [37.0070, 39.7392], [41.2685, 39.9156], [43.1068, 40.6049], [38.2832, 38.3525], [40.2157, 37.9136], [29.0910, 37.7870], [26.5805, 41.6552], [27.8885, 39.6469], [33.2151, 37.1937]];
// Other towns to label before small stations that more trains pass. Each name is that of one station only.
export const labelled = ['Tatvan', 'Kurtalan', 'Zonguldak', 'Samsun', 'Gaziantep', 'Isparta', 'Bandırma Şehir', 'Kapıkule', 'Elazığ', 'Erzincan', 'Batman', 'Muş', 'Uşak', 'Aydın', 'Manisa', 'Kütahya', 'Afyon Ali Çetinkaya', 'İzmit', 'Burdur', 'Kırıkkale', 'Yerköy', 'Çerkezköy', 'Divriği', 'Polatlı'];
export const below = [];
