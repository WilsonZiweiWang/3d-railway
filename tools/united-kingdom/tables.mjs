// Hand-kept tables: city networks, nations, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  london: ['London', '伦敦', 'ロンドン'],
  manchester: ['Manchester', '曼彻斯特', 'マンチェスター'],
  birmingham: ['Birmingham', '伯明翰', 'バーミンガム'],
  liverpool: ['Liverpool', '利物浦', 'リヴァプール'],
  newcastle: ['Newcastle', '纽卡斯尔', 'ニューカッスル'],
  glasgow: ['Glasgow', '格拉斯哥', 'グラスゴー'],
  edinburgh: ['Edinburgh', '爱丁堡', 'エディンバラ'],
  sheffield: ['Sheffield', '谢菲尔德', 'シェフィールド'],
  nottingham: ['Nottingham', '诺丁汉', 'ノッティンガム'],
  blackpool: ['Blackpool', '布莱克浦', 'ブラックプール'],
};

const SYSTEMS = {
  'metro-london': ['London Underground and DLR', '伦敦地铁与码头区轻轨', 'ロンドン地下鉄・DLR'],
  'suburban-london': ['Elizabeth line and London Overground', '伊丽莎白线与伦敦地上铁', 'エリザベス線・ロンドン・オーバーグラウンド'],
  'tram-london': ['London Trams', '伦敦有轨电车', 'ロンドン・トラム'],
  'suburban-liverpool': ['Merseyrail', '默西铁路', 'マージーレール'],
  'tram-manchester': ['Manchester Metrolink', '曼彻斯特城市轻轨', 'マンチェスター・メトロリンク'],
  'metro-newcastle': ['Tyne and Wear Metro', '泰恩-威尔地铁', 'タイン・アンド・ウィア・メトロ'],
  'metro-glasgow': ['Glasgow Subway', '格拉斯哥地铁', 'グラスゴー地下鉄'],
  'tram-birmingham': ['West Midlands Metro', '西米德兰兹有轨电车', 'ウェスト・ミッドランズ・メトロ'],
  'tram-sheffield': ['South Yorkshire Supertram', '南约克郡有轨电车', 'サウス・ヨークシャー・スーパートラム'],
  'tram-edinburgh': ['Edinburgh Trams', '爱丁堡有轨电车', 'エディンバラ・トラム'],
  'tram-nottingham': ['Nottingham Express Transit', '诺丁汉有轨电车', 'ノッティンガム・エクスプレス・トランジット'],
  'tram-blackpool': ['Blackpool Tramway', '布莱克浦有轨电车', 'ブラックプール・トラム'],
};
export const systemName = (kind, key) => SYSTEMS[kind + '-' + key];

export const areas = {
  'GB-ENG': ['England', '英格兰', 'イングランド'],
  'GB-SCT': ['Scotland', '苏格兰', 'スコットランド'],
  'GB-WLS': ['Wales', '威尔士', 'ウェールズ'],
  'GB-NIR': ['Northern Ireland', '北爱尔兰', '北アイルランド'],
};

export const neighbours = {
  IRL: { name: ['Ireland', '爱尔兰', 'アイルランド'], at: [-8, 53.1] },
  FRA: { name: ['France', '法国', 'フランス'], at: [1.6, 49.4] },
  BEL: { name: ['Belgium', '比利时', 'ベルギー'], at: [4.3, 50.6] },
  NLD: { name: ['Netherlands', '荷兰', 'オランダ'], at: [5.3, 52.1] },
  IMN: { name: ['Isle of Man', '马恩岛', 'マン島'], at: [-4.53, 54.23] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'london', name: cities.london, at: [-0.12, 51.5], distance: 110, tilt: .72 },
  { id: 'birmingham', name: cities.birmingham, at: [-1.95, 52.5], distance: 110, tilt: .72 },
  { id: 'north-west', name: ['Manchester and Liverpool', '曼彻斯特和利物浦', 'マンチェスターとリヴァプール'], at: [-2.55, 53.47], distance: 150, tilt: .72 },
  { id: 'yorkshire', name: ['Leeds and Sheffield', '利兹和谢菲尔德', 'リーズとシェフィールド'], at: [-1.5, 53.6], distance: 150, tilt: .72 },
  { id: 'newcastle', name: cities.newcastle, at: [-1.55, 54.98], distance: 90, tilt: .72 },
  { id: 'scotland', name: ['Glasgow and Edinburgh', '格拉斯哥和爱丁堡', 'グラスゴーとエディンバラ'], at: [-3.8, 55.87], distance: 190, tilt: .72 },
  { id: 'cardiff', name: ['Cardiff and Bristol', '加的夫和布里斯托尔', 'カーディフとブリストル'], at: [-3.0, 51.55], distance: 150, tilt: .72 },
  { id: 'belfast', name: ['Belfast', '贝尔法斯特', 'ベルファスト'], at: [-6.05, 54.68], distance: 190, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[-0.1230, 51.5308], [-1.8989, 52.4778], [-2.2300, 53.4774], [-4.2576, 55.8592], [-3.1889, 55.9520], [-3.1793, 51.4759], [-5.9420, 54.5946], [-1.6173, 54.9683], [-1.5486, 53.7949], [-2.5806, 51.4491], [-2.9775, 53.4076], [-4.1433, 50.3779], [-4.2232, 57.4801], [-2.0985, 57.1437], [1.3067, 52.6271]];
export const labelled = ['Holyhead', 'Penzance', 'Derry/Londonderry', 'Kyle of Lochalsh', 'Wick', 'Mallaig', 'Aberystwyth', 'Dover Priory'];
export const below = [];

// Nottingham's trams are in no open timetable. Their stops and track come from OpenStreetMap's route relations.
const net = (label, ...relations) => ({ category: 'tram', system: 'nottingham', label, relations, operator: 'Nottingham Express Transit' });
export const osmLines = [net('Line 1', 170076, 1984324), net('Line 2', 1984325, 1984359)];
// Two stops in those relations have no name or place of their own; these are the nodes of the same stops. Names end in A or B at a stop with two pairs of platforms.
export const sameStop = { 9243041864: 502377212, 6711112153: 595804069 };

// Where a line's platforms are far from the middle of a large station, which is where the timetable puts them: {line: {stop: place}}.
export const platforms = {
  'Waterloo & City': { Waterloo: [-0.11326, 51.50282], Bank: [-0.0917, 51.51275] },
  Jubilee: { Stratford: [-0.00339, 51.54089] },
};
