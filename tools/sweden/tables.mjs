// Hand-kept tables: city networks, regions, neighbours and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { suburban: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

export const cities = {
  stockholm: ['Stockholm', '斯德哥尔摩', 'ストックホルム'],
  gothenburg: ['Gothenburg', '哥德堡', 'ヨーテボリ'],
  lund: ['Lund', '隆德', 'ルンド'],
  norrkoping: ['Norrköping', '北雪平', 'ノーショーピング'],
};

const KINDS = { suburban: [' commuter rail', '市郊铁路', '近郊鉄道'], metro: [' metro', '地铁', '地下鉄'], tram: [' trams', '有轨电车', 'トラム'] };
export const systemName = (kind, key) => KINDS[kind].map((word, i) => cities[key][i] + word);

export const areas = {
  stockholm: ['Stockholm', '斯德哥尔摩', 'ストックホルム'],
  'east-middle': ['East Middle Sweden', '东中瑞典', '東中部スウェーデン'],
  smaland: ['Småland and the islands', '斯莫兰与群岛', 'スモーランドと島々'],
  south: ['South Sweden', '南瑞典', '南スウェーデン'],
  west: ['West Sweden', '西瑞典', '西スウェーデン'],
  'north-middle': ['North Middle Sweden', '北中瑞典', '北中部スウェーデン'],
  'middle-norrland': ['Middle Norrland', '中诺尔兰', '中部ノールランド'],
  'upper-norrland': ['Upper Norrland', '上诺尔兰', '上部ノールランド'],
};

export const neighbours = {
  NOR: { name: ['Norway', '挪威', 'ノルウェー'], at: [9.5, 61.3] },
  FIN: { name: ['Finland', '芬兰', 'フィンランド'], at: [26, 63.5] },
  DNK: { name: ['Denmark', '丹麦', 'デンマーク'], at: [9.3, 56.2] },
};
export const NEIGHBOUR_COLOR = '#1c3a55';

export const views = [
  { id: 'stockholm', name: cities.stockholm, at: [18.03, 59.33], distance: 95, tilt: .72 },
  { id: 'gothenburg', name: cities.gothenburg, at: [11.97, 57.7], distance: 60, tilt: .72 },
  { id: 'skane', name: ['Malmö and Skåne', '马尔默与斯科讷', 'マルメとスコーネ'], at: [13.5, 55.8], distance: 200, tilt: .72 },
  { id: 'norrkoping', name: cities.norrkoping, at: [16.18, 58.59], distance: 30, tilt: .72 },
  { id: 'lapland', name: ['Kiruna and Lapland', '基律纳与拉普兰', 'キルナとラップランド'], at: [20, 67.7], distance: 360, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[18.0582, 59.3301], [11.9735, 57.7089], [13.0007, 55.6093], [17.1517, 60.6757], [17.3167, 62.3867], [20.2669, 63.8299], [22.1664, 65.5838], [20.1990, 67.8680], [13.4985, 59.3779], [14.6370, 63.1703], [16.3600, 56.6614], [14.5600, 61.0091], [14.1633, 57.7847], [16.1830, 58.5967]];
// Other towns to label before smaller stations that more trains pass. Each name is that of one station only.
export const labelled = ['Uppsala C', 'Västerås C', 'Linköping C', 'Helsingborg C', 'Falun C', 'Gällivare C', 'Haparanda', 'Storlien', 'Karlskrona C', 'Växjö', 'Strömstad', 'Nynäshamn', 'Örnsköldsvik C', 'Trelleborg C', 'Simrishamn', 'Västervik'];
export const below = [];

// Ways that trains take between two calls, by a place where they do not call: diverted trains, and a night train that turns back at Östersund.
export const turns = [
  { between: ['Uppsala C', 'Röjan'], name: 'Östersund C', point: [14.6378, 63.1709] },
  { between: ['Gamlestaden', 'Vara'], name: 'Vänersborg C', point: [12.3232, 58.3767] },
];
