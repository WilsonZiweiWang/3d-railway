import { readFile } from 'node:fs/promises';
import { metres } from '../routes/geo.mjs';
import { approximate, inventory, lines, patterns, stationTracks, systems } from './services.mjs';

const json = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const sources = await json('./sources.json');
const languages = ['en', 'zh', 'ja'];

// Fly to areas. Each takes whole states, so every mapped kilometre counts in exactly one.
const areas = [
  ['sao-paulo', ['SP'], ['São Paulo state', '圣保罗州', 'サンパウロ州'], [-46.55, -23.62], 125],
  ['rio', ['RJ'], ['Rio de Janeiro state', '里约热内卢州', 'リオデジャネイロ州'], [-43.4, -22.75], 105],
  ['vitoria-minas', ['MG', 'ES'], ['Minas Gerais and Espírito Santo', '米纳斯吉拉斯州和圣埃斯皮里图州', 'ミナスジェライス州とエスピリトサント州'], [-42.1, -19.65], 480],
  ['brasilia', ['DF'], ['Federal District', '联邦区', '連邦直轄区'], [-47.98, -15.83], 45],
  ['bahia', ['BA'], ['Bahia', '巴伊亚州', 'バイーア州'], [-38.42, -12.92], 36],
  ['carajas', ['MA', 'PA'], ['Maranhão and Pará', '马拉尼昂州和帕拉州', 'マラニョン州とパラー州'], [-47.1, -4.35], 780],
  ['ceara', ['CE'], ['Ceará', '塞阿拉州', 'セアラー州'], [-39.3, -5.4], 560],
  ['piaui', ['PI'], ['Piauí', '皮奥伊州', 'ピアウイ州'], [-42.77, -5.095], 20],
  ['northeast', ['RN', 'PB', 'PE', 'AL'], ['Rio Grande do Norte to Alagoas', '北里奥格兰德州至阿拉戈斯州', 'リオグランデ・ド・ノルテ州～アラゴアス州'], [-35.3, -7.9], 660],
  ['rio-grande-do-sul', ['RS'], ['Rio Grande do Sul', '南里奥格兰德州', 'リオグランデ・ド・スル州'], [-51.17, -29.88], 58],
];

// Natural Earth's coast is generalised and cuts off some bayside and causeway track. These boxes,
// all far from any land border, count as domestic when matching. The land drawn does not change.
const coast = [
  ['ES', -40.375, -20.326, -40.357, -20.230], // Vitória bay
  ['SP', -46.411, -23.963, -46.406, -23.959], // São Vicente
  ['RJ', -43.313, -23.009, -43.291, -23.001], // Barra da Tijuca
  ['BA', -38.494, -12.925, -38.480, -12.889], // Salvador suburban coast and São João bridge
  ['PB', -34.857, -7.057, -34.833, -6.972], // João Pessoa to Cabedelo
  ['PE', -34.900, -8.077, -34.883, -8.067], // Central Recife
  ['AL', -35.803, -9.624, -35.757, -9.583], // Mundaú lagoon
].map(([state, w, s, e, n]) => ({ state, polygon: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] }));

// The labels of Suriname and French Guiana sit off their coasts, because they are wider than the land.
const neighbours = {
  ARG: ['Argentina', '阿根廷', 'アルゼンチン', [-60.5, -29.5]],
  BOL: ['Bolivia', '玻利维亚', 'ボリビア', [-64.6, -16.8]],
  COL: ['Colombia', '哥伦比亚', 'コロンビア', [-72.3, 3.6]],
  GUF: ['French Guiana (France)', '法属圭亚那（法国）', 'フランス領ギアナ（フランス）', [-45.6, 5.4]],
  GUY: ['Guyana', '圭亚那', 'ガイアナ', [-59.0, 5.4]],
  PER: ['Peru', '秘鲁', 'ペルー', [-75.0, -9.6]],
  PRY: ['Paraguay', '巴拉圭', 'パラグアイ', [-58.4, -23.3]],
  SUR: ['Suriname', '苏里南', 'スリナム', [-54.6, 8.0]],
  URY: ['Uruguay', '乌拉圭', 'ウルグアイ', [-56.0, -32.9]],
  VEN: ['Venezuela', '委内瑞拉', 'ベネズエラ', [-65.9, 7.0]],
};

// City labels in the three languages. Stations keep their Portuguese names.
const cities = {
  'sp-metro': ['São Paulo', '圣保罗', 'サンパウロ'], gru: ['Guarulhos', '瓜鲁柳斯', 'グアルーリョス'],
  santos: ['Santos', '桑托斯', 'サントス'], metrorio: ['Rio de Janeiro', '里约热内卢', 'リオデジャネイロ'],
  'vlt-carioca': ['Rio de Janeiro', '里约热内卢', 'リオデジャネイロ'], 'santa-teresa': ['Rio de Janeiro', '里约热内卢', 'リオデジャネイロ'],
  bh: ['Belo Horizonte', '贝洛奥里藏特', 'ベロオリゾンテ'], brasilia: ['Brasília', '巴西利亚', 'ブラジリア'],
  'metro-bahia': ['Salvador', '萨尔瓦多', 'サルヴァドール'], 'salvador-vlt': ['Salvador', '萨尔瓦多', 'サルヴァドール'],
  fortaleza: ['Fortaleza', '福塔雷萨', 'フォルタレザ'], sobral: ['Sobral', '索布拉尔', 'ソブラウ'],
  cariri: ['Cariri', '卡里里', 'カリリ'], teresina: ['Teresina', '特雷西纳', 'テレジーナ'],
  natal: ['Natal', '纳塔尔', 'ナタール'], 'joao-pessoa': ['João Pessoa', '若昂佩索阿', 'ジョアン・ペソア'],
  recife: ['Recife', '累西腓', 'レシフェ'], maceio: ['Maceió', '马塞约', 'マセイオ'],
  'porto-alegre': ['Porto Alegre', '阿雷格里港', 'ポルトアレグレ'], vitoria: ['Vitória', '维多利亚', 'ヴィトーリア'],
  'sao-luis': ['São Luís', '圣路易斯', 'サンルイス'],
};

const cityPoints = {
  'sp-metro': [-46.63, -23.55], metrorio: [-43.21, -22.91], vitoria: [-40.34, -20.32], 'sao-luis': [-44.30, -2.53],
  brasilia: [-47.89, -15.79], 'metro-bahia': [-38.50, -12.97], 'porto-alegre': [-51.23, -30.03],
};
const major = new Set(['Pedro Nolasco', 'Belo Horizonte', 'Parauapebas', 'Marabá',
  'Luz', 'Central do Brasil', 'Recife', 'Natal', 'João Pessoa', 'Maceió']);
const dates = ['29 December 2026', '2026年12月29日', '2026年12月29日'];
const layers = {
  icr: { name: 'Vale passenger trains', kind: 'Long-distance rail' },
  cr: { name: 'São Paulo and Rio commuter trains', kind: 'Commuter rail' },
};
const layerNames = {
  'Vale passenger trains': ['淡水河谷客运列车', 'ヴァーレ旅客列車'],
  'Long-distance rail': ['长途铁路', '長距離鉄道'],
  'São Paulo and Rio commuter trains': ['圣保罗和里约通勤列车', 'サンパウロとリオの通勤列車'],
  'Commuter rail': ['通勤铁路', '通勤鉄道'],
};
const credits = '© OpenStreetMap contributors via Geofabrik (ODbL 1.0) · Natural Earth (public domain)';
const titles = ['Brazil', '巴西', 'ブラジル'];
const subtitles = ['Passenger railways', '客运铁路', '旅客鉄道'];
const about = [
  'Regular public passenger trains, metros, light rail and trams found running in late December 2026. Brazil has about 30,600 km of railway under concession, but most of it carries only freight. This map leaves out that track, tourist trains and unopened sections. Lengths cover the passenger track drawn here, and parallel tracks count separately. Borders are schematic.',
  '收录 2026 年 12 月下旬确认运营的定期公共客运列车、地铁、轻轨和有轨电车。巴西特许经营的铁路约 30,600 公里，但大部分只运货。本图不含这些货运线、观光列车和未开通区段。里程仅统计图中的客运轨道，平行轨道分别计算。国界仅为示意。',
  '2026年12月下旬に運行を確認した定期の旅客列車、地下鉄、LRT、路面電車を収録。ブラジルでコンセッション対象の鉄道は約30,600 kmありますが、大半は貨物専用です。貨物専用線、観光列車、未開業区間は含みません。距離は掲載した旅客線路が対象で、並行する線路は別々に数えます。国境線は概略です。',
];
const evidence = [
  'Lines and stops follow operator, city, state and federal pages, news reports and reference sites, checked on 29 December 2026. Track and station positions are OpenStreetMap data of the same date.',
  '线路和停站依据运营方、市、州及联邦政府网页、新闻报道和参考网站，于 2026 年 12 月 29 日核对。轨道与车站位置采用同日的 OpenStreetMap 数据。',
  '路線と停車駅は、事業者、市、州、連邦政府のページ、報道、参考サイトを2026年12月29日に確認したものです。線路と駅の位置は同日の OpenStreetMap データです。',
];
const gaps = [
  ['Known gaps', '已知缺漏', '既知の制約'],
  ['The seven stops marked ≈ remain on the map at approximate positions.',
    '标有 ≈ 的七个车站仍显示在地图上，位置为近似值。',
    '≈ 印の7駅は、おおよその位置で地図に表示しています。'],
  ['Seven stops have approximate positions, because no surveyed position was found: Arari, Auzilândia, Altamira, Presa de Porco, Nova Vida and Itainópolis on the Carajás line, and Ara Ketu in Salvador. Those on the Carajás line may be several kilometres out.',
    '七个车站未找到实测位置，图中位置为近似值：卡拉雅斯铁路的 Arari、Auzilândia、Altamira、Presa de Porco、Nova Vida 和 Itainópolis，以及萨尔瓦多的 Ara Ketu。卡拉雅斯铁路上的位置可能相差数公里。',
    '次の7駅は測量された位置が見つからず、おおよその位置で示しています：カラジャス鉄道の Arari、Auzilândia、Altamira、Presa de Porco、Nova Vida、Itainópolis、サルヴァドールの Ara Ketu。カラジャス鉄道の駅は数 km ずれている可能性があります。'],
  ['Closed when checked: the Porto Alegre airport people mover and the Mutange section in Maceió. The Santa Teresa stop at Francisco Muratori runs on request only and is not shown.',
    '核查时停运：阿雷格里港机场旅客捷运和马塞约的 Mutange 区段。圣特雷莎有轨电车的 Francisco Muratori 站仅按需停靠，未收录。',
    '確認時に運休：ポルトアレグレの空港連絡線、マセイオの Mutange 区間。サンタ・テレーザ路面電車の Francisco Muratori は要請時のみの運行のため掲載していません。'],
];
const notes = {
  efc: ['Six stop positions are approximate', '六个车站位置为近似值', '6駅の位置はおおよそです'],
  'ssa-vlt': ['Position of Ara Ketu is approximate', 'Ara Ketu 的位置为近似值', 'Ara Ketu の位置はおおよそです'],
};
const links = [['Vale EFVM', 'efvm'], ['Vale EFC', 'efc'], ['ANPTrilhos', 'sp-metro'], ['CPTM', 'sp-10'], ['TrensRJ', 'trensrj'],
  ['MetrôRio', 'metrorio'], ['VLT Carioca', 'vltrio'], ['Metrô-DF', 'metrodf'], ['Metrô Bahia', 'metrobahia'], ['CTB', 'ctb'],
  ['CBTU', 'recife'], ['Piauí', 'teresina']];

function language(i) {
  const lang = languages[i], city = systems.filter(s => s.layer === 'met');
  const ui = { [dates[0]]: dates[i] };
  for (const [name, other] of Object.entries(layerNames)) ui[name] = [name, ...other][i];
  for (const [, , names] of areas) ui[names[0]] = names[i];
  for (const names of Object.values(neighbours)) ui[names[0]] = names[i];
  const list = links.map(([name, key]) => '<a href="' + sources.evidence[key].url + '">' + name + '</a>').join(' · ');
  return { title: titles[i], subtitle: subtitles[i], footer: credits, about: '<p>' + about[i] + '</p>', ui,
    lines: Object.fromEntries(lines.map(({ name }) => [name.en, name[lang]])),
    systems: Object.fromEntries(city.map(({ name }) => [name.en, name[lang]])),
    places: Object.fromEntries(Object.values(cities).map(names => [names[0], names[i]])),
    notes: Object.fromEntries(Object.values(notes).map(names => [names[0], names[i]])),
    sources: '<p>' + evidence[i] + '</p><p>' + list + '</p><p><b>' + gaps[0][i] + '</b><br>' + gaps[1][i] + ' ' + gaps[2][i] + '</p><p>' + gaps[3][i] +
      '</p><p><a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a></p>' };
}

// The reviewed snapshot is committed, so this needs nothing from the downloads folder.
export async function read() {
  const { stops: positions, ways, boundary, states, neighbours: outlines } = await json('./selected.json');
  const places = {}, peers = new Map();
  const services = patterns.map(({ stops: calls, evidenceId, system, ...pattern }) => {
    const stops = calls.map(([id, name], i) => {
      const point = positions[id];
      if (!peers.has(name)) peers.set(name, []);
      const near = peers.get(name);
      // One interchange is one station, whoever runs the trains.
      const stationId = near.find(key => metres(point, places[key].point) < 500) ?? (/^\d/.test(id) ? 'n' : '') + id;
      if (!places[stationId]) {
        near.push(stationId);
        places[stationId] = { name: Object.hasOwn(approximate, id) ? name + ' (≈)' : name, point, rank: 3 };
      }
      const end = i === 0 || i === calls.length - 1;
      places[stationId].rank = Math.min(places[stationId].rank, major.has(name) ? 1 : end || system === 'vale' ? 2 : 3);
      return { id: String(id), stationId, point };
    });
    return { ...pattern, stops, status: 'open', publicYearRound: true, officialRef: sources.evidence[evidenceId].url,
      ...(notes[pattern.lineId] ? { note: notes[pattern.lineId][0] } : {}) };
  });
  const needed = inventory.filter(row => row.status === 'open');
  const outside = Object.entries(neighbours).map(([code, [name, , , at]]) => ({ name, at, color: '#22384f', ring: outlines[code] }));
  return {
    id: 'brazil', asOf: dates[0], credits, layers, services, ways, places, land: boundary,
    cityLabels: Object.entries(cityPoints).map(([key, point]) => ({
      name: cities[key][0], point, rank: 0, ...(key === 'metrorio' && { below: true }),
    })),
    borders: outside.map(({ ring }) => ring), landOverlays: outside,
    systems: Object.fromEntries(systems.filter(s => s.layer === 'met').map(({ id, name, at, distance, color }) =>
      [id, { name: name.en, city: cities[id][0], at, distance, color }])),
    expected: needed.map(({ id, kind }) => ({ id, kind })), omissions: {},
    rules: { stopToleranceMetres: 50, boundaryPolygons: [...boundary, ...coast.map(({ polygon }) => polygon)], exceptions: Object.fromEntries(Object.entries(stationTracks)
      .map(([id, allowWayIds]) => [id, { evidence: 'Station and connecting tracks reviewed in services.mjs', allowWayIds }])) },
    regions: areas.map(([id, codes, names, at, distance]) => ({ id, name: names[0], at, distance, tilt: .6,
      polygons: [...codes.flatMap(code => states['BR-' + code]),
        ...coast.filter(({ state }) => codes.includes(state)).map(({ polygon }) => polygon)] })),
    view: { origin: [-52, -14], scale: [97, 100], grid: [0, 0], detail: .1, stationDotScale: 1,
      near: { r1: 9200, r2: 900, r3: 90, dots: 330 },
      whole: { at: [-51.5, -13.5], distance: 6200, tilt: .5 }, mobileSpan: 4300, mobileMinDistance: 6200, start: { height: 5400, back: 2900 } },
    text: Object.fromEntries(languages.map((lang, i) => [lang, language(i)])),
  };
}
