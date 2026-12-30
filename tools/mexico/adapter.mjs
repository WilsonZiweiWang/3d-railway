import { readFile } from 'node:fs/promises';
import { metres } from '../routes/geo.mjs';
import { inventory, patterns, rules } from './services.mjs';

const json = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const { evidence } = await json('./sources.json');

// Names are in English, Chinese and Japanese order throughout.
const dates = ['29 December 2026', '2026年12月29日', '2026年12月29日'];
const titles = ['Mexico', '墨西哥', 'メキシコ'];
const subtitles = ['Intercity, commuter, metro and light rail lines', '城际、通勤、地铁与轻轨线路',
  '都市間・通勤・地下鉄・ライトレールの路線'];
const credits = '© OpenStreetMap contributors via Geofabrik (ODbL 1.0) · Natural Earth (public domain)';

const box = (w, s, e, n) => [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]];
const areas = [
  ['maya', ['Yucatán Peninsula', '尤卡坦半岛', 'ユカタン半島'], [-89.3, 19.3], 640, box(-92.2, 17, -86.6, 21.7)],
  ['valley', ['Mexico City and Toluca', '墨西哥城与托卢卡', 'メキシコシティとトルーカ'], [-99.3, 19.42], 125,
    box(-99.9, 19, -98.7, 20)],
  ['guadalajara', ['Guadalajara', '瓜达拉哈拉', 'グアダラハラ'], [-103.36, 20.6], 55, box(-103.8, 20.3, -103, 21)],
  ['monterrey', ['Monterrey', '蒙特雷', 'モンテレイ'], [-100.29, 25.71], 45, box(-100.7, 25.4, -99.9, 26)],
  ['chepe', ['Chihuahua and Sinaloa', '奇瓦瓦与锡那罗亚', 'チワワとシナロア'], [-107.5, 27.2], 480,
    box(-109.5, 25.3, -105.5, 29)],
];
const systems = {
  metro: [['Mexico City Metro', '墨西哥城地铁', 'メキシコシティ地下鉄'], ['Mexico City', '墨西哥城', 'メキシコシティ'],
    '#fb923c', [-99.12, 19.42], 50],
  ajolote: [['Tren Ligero El Ajolote', '墨西哥城轻轨 El Ajolote', 'トレン・リヘロ El Ajolote'],
    ['Mexico City', '墨西哥城', 'メキシコシティ'], '#60a5fa', [-99.125, 19.3], 24],
  gdl: [['Mi Tren', 'Mi Tren 轻轨', 'Mi Tren（ライトレール）'], ['Guadalajara', '瓜达拉哈拉', 'グアダラハラ'],
    '#f87171', [-103.36, 20.6], 52],
  mty: [['Metrorrey', '蒙特雷地铁 Metrorrey', 'メトロレイ'], ['Monterrey', '蒙特雷', 'モンテレイ'],
    '#4ade80', [-100.29, 25.71], 38],
};
const layerNames = {
  icr: [['Intercity trains', '城际列车', '都市間列車'], ['Intercity train', '城际列车', '都市間列車']],
  cr: [['Commuter & interurban rail', '通勤与市际铁路', '通勤・近郊鉄道'], ['Commuter railway', '通勤铁路', '通勤鉄道']],
};
// One neutral colour for every neighbour, so no line shows between Guatemala and Belize, who dispute it.
const neighbours = [
  ['USA', ['United States', '美国', 'アメリカ合衆国'], [-100.6, 32.6]],
  ['GTM', ['Guatemala', '危地马拉', 'グアテマラ'], [-90.6, 14.6]],
  ['BLZ', ['Belize', '伯利兹', 'ベリーズ'], [-88.7, 16.35]],
];
const major = new Set(['Chihuahua', 'Los Mochis', 'Palenque', 'Mérida Teya', 'Cancún Aeropuerto']);
const cityPoints = { metro: [-99.1332, 19.4326], gdl: [-103.347, 20.6767], mty: [-100.3095, 25.6694] };
// Established names of the main cities and towns. Other stations keep their Spanish names.
const stationNames = [
  ['Chihuahua', '奇瓦瓦', 'チワワ'], ['Los Mochis', '洛斯莫奇斯', 'ロスモチス'], ['Palenque', '帕伦克', 'パレンケ'],
  ['San Francisco Campeche', '坎佩切', 'カンペチェ'], ['Mérida Teya', '梅里达 Teya', 'メリダ・テヤ'],
  ['Cancún Aeropuerto', '坎昆机场', 'カンクン空港'], ['Tulum', '图卢姆', 'トゥルム'],
  ['Tulum Aeropuerto', '图卢姆机场', 'トゥルム空港'], ['Chetumal Aeropuerto', '切图马尔机场', 'チェトゥマル空港'],
  ['Toluca Centro', '托卢卡中心', 'トルーカ中央'],
];

const notes = {
  maya: ['Not every train calls at every stop. Trains between Chetumal and Palenque use this line west of Escárcega.',
    '并非每班列车都停靠所有车站。往返切图马尔与帕伦克的列车在 Escárcega 以西使用本线。',
    'すべての列車が全駅に停車するわけではありません。チェトゥマル～パレンケ間の列車は Escárcega 以西でこの線を走ります。'],
  chepe: ['Two trains a week each way. The position of Sufragio is approximate.',
    '每周每方向两班。Sufragio 站位置为近似值。', '各方向週2往復。Sufragio 駅の位置はおおよそです。'],
};
const noteOf = { 'maya-palenque-cancun': notes.maya, chepe: notes.chepe };

const about = [
  'Regular public passenger trains running in late December 2026: the Tren Maya, Chepe Regional, El Insurgente, the Suburbano and Felipe Ángeles trains, and every metro and light rail line of Mexico City, Guadalajara and Monterrey. Freight-only track, tourist trains and lines that are planned, suspended or in testing are left out. Lengths cover the track drawn here. The national network is far longer and mostly freight.',
  '收录 2026 年 12 月下旬运营的定期公共客运列车：玛雅列车、Chepe Regional、El Insurgente、Suburbano 与 Felipe Ángeles 列车，以及墨西哥城、瓜达拉哈拉和蒙特雷的全部地铁与轻轨线路。不含货运专线、观光列车，以及规划、停运或试运行的线路。里程仅统计图中轨道。全国路网长得多，且以货运为主。',
  '2026年12月下旬に運行している定期旅客列車を収録。マヤ鉄道、Chepe Regional、El Insurgente、Suburbano、Felipe Ángeles の各列車と、メキシコシティ、グアダラハラ、モンテレイの地下鉄・ライトレール全線です。貨物専用線、観光列車、計画中・休止中・試運転中の路線は含みません。距離は掲載した線路が対象です。全国の路線網ははるかに長く、大半が貨物用です。',
];
const method = [
  'Lines and stops were checked against operator and government pages on 29 December 2026. Track and station positions are OpenStreetMap data of the same day. Neighbouring countries are shown for orientation only, and the map takes no position on disputed borders.',
  '线路和停站于 2026 年 12 月 29 日对照运营方和政府网页核实。轨道与车站位置采用同日的 OpenStreetMap 数据。邻国仅供定位参考，本图对争议边界不持立场。',
  '路線と停車駅は2026年12月29日に運行会社と政府のページで確認しました。線路と駅の位置は同日の OpenStreetMap データです。隣国は位置の目安として示したもので、係争中の国境について立場を示すものではありません。',
];
const gapTitle = ['Known gaps', '已知缺漏', '未掲載の区間'];
const gaps = [
  ['The Interoceanic railway (Coatzacoalcos – Salina Cruz, Coatzacoalcos – Palenque and Ixtepec – Tonalá) had no confirmed passenger service when checked, so it is not drawn.',
    '跨洋铁路（Coatzacoalcos – Salina Cruz、Coatzacoalcos – Palenque、Ixtepec – Tonalá）在核查时未确认恢复客运，因此未绘出。',
    '地峡横断鉄道（Coatzacoalcos – Salina Cruz、Coatzacoalcos – Palenque、Ixtepec – Tonalá）は確認時に旅客運行の再開を確認できず、掲載していません。'],
  ['The Tren Maya timetable gives only main stops, so this map shows all stations on each line. Some Chetumal – Escárcega trains may also call at Bacalar.',
    '玛雅列车时刻表只列主要车站，因此本图标出各线所有车站。部分 Chetumal – Escárcega 列车可能也停靠 Bacalar。',
    'マヤ鉄道の時刻表は主要駅のみのため、各線の全駅を示しています。Chetumal – Escárcega の一部列車は Bacalar にも停車する可能性があります。'],
  ['Sufragio is placed at the rail yard of that name, because its platform is not mapped.',
    'Sufragio 站的站台未被测绘，因此标在同名铁路站场处。', 'Sufragio 駅はホームの位置が地図にないため、同名の操車場に置いています。'],
];
const licence = ['Map data licence', '地图数据许可', '地図データのライセンス'];
const links = [['Tren Maya', 'maya'], ['Chepe Regional', 'chepe'], ['El Insurgente', 'insurgente'],
  ['Tren Suburbano', 'suburbano'], ['Tren Felipe Ángeles', 'felipe-angeles'], ['Metro CDMX', 'metro'],
  ['STE', 'ajolote'], ['SITEUR', 'gdl'], ['Metrorrey', 'mty'], ['Ferrocarril Interoceánico', 'fit']];

const lineName = (name, i) => i === 0 ? name
  : name.replace(/^Line (\w+)/, i === 1 ? '$1号线' : '$1号線').replace('Tren Maya', ['', '玛雅列车', 'マヤ鉄道'][i]);

function language(i) {
  const pairs = rows => Object.fromEntries(rows.map(row => [row[0], row[i]]));
  const list = links.map(([name, key]) => '<a href="' + evidence[key].url + '">' + name + '</a>').join(' · ');
  return {
    title: titles[i], subtitle: subtitles[i], footer: credits, about: '<p>' + about[i] + '</p>',
    sources: '<p>' + method[i] + '</p><p>' + list + '</p><p><b>' + gapTitle[i] + '</b></p>'
      + gaps.map(gap => '<p>' + gap[i] + '</p>').join('')
      + '<p><a href="https://opendatacommons.org/licenses/odbl/1-0/">' + licence[i] + ' · ODbL 1.0</a></p>',
    ui: pairs([dates, ...areas.map(area => area[1]), ...neighbours.map(row => row[1]), ...Object.values(layerNames).flat()]),
    places: pairs([...Object.values(systems).map(row => row[1]), ...stationNames]),
    systems: pairs(Object.values(systems).map(row => row[0])),
    lines: Object.fromEntries(patterns.map(({ name }) => [name, lineName(name, i)])),
    notes: pairs(Object.values(notes)),
  };
}

// The reviewed snapshot is committed, so this needs nothing from the downloads folder.
export async function read() {
  const { stops: points, ways, land } = await json('./selected.json');
  const places = {}, peers = new Map();
  const services = patterns.map(({ system, stops, evidenceId, ...pattern }) => ({
    ...pattern, status: 'open', publicYearRound: true, officialRef: evidence[evidenceId].url,
    ...(noteOf[pattern.id] ? { note: noteOf[pattern.id][0] } : {}),
    stops: stops.map(([name, stop], i) => {
      const id = String(stop), point = points[id], key = pattern.layer + '/' + name;
      if (!peers.has(key)) peers.set(key, []);
      const near = peers.get(key);
      let stationId = near.find(k => metres(point, places[k].point) < 600);
      if (!stationId) {
        stationId = 's' + id;
        near.push(stationId);
        places[stationId] = { name, point, rank: 3 };
      }
      const rank = pattern.layer === 'icr' && major.has(name) ? 1 : i === 0 || i === stops.length - 1 ? 2 : 3;
      places[stationId].rank = Math.min(places[stationId].rank, rank);
      return { id, stationId, point };
    }),
  }));
  const open = inventory.filter(row => row.status === 'open');
  return {
    id: 'mexico', asOf: dates[0], credits, services, ways, places, rules: { ...rules, boundaryPolygons: land.MEX },
    land: land.MEX,
    landOverlays: neighbours.map(([code, [name], at]) => ({ name, at, color: '#0e2f50', ring: land[code][0][0] })),
    cityLabels: Object.entries(cityPoints).map(([key, point]) => ({ name: systems[key][1][0], point })),
    layers: Object.fromEntries(Object.entries(layerNames).map(([key, [name, kind]]) => [key, { name: name[0], kind: kind[0] }])),
    systems: Object.fromEntries(Object.entries(systems).map(([key, [name, city, color, at, distance]]) =>
      [key, { name: name[0], city: city[0], color, at, distance }])),
    expected: open.map(({ id, kind }) => ({ id, kind })), omissions: {},
    regions: areas.map(([id, name, at, distance, polygons]) => ({ id, name: name[0], at, distance, tilt: .5, polygons })),
    view: { origin: [-101.2, 24], scale: [91, 100], grid: [0, 0], detail: .2, mobileSpan: 2900, mobileMinDistance: 4300,
      near: { r1: 7000, r2: 420, r3: 70, dots: 330 },
      whole: { at: [-101.6, 23.2], distance: 3300, tilt: .5 }, start: { height: 2950, back: 1480 } },
    text: Object.fromEntries(['en', 'zh', 'ja'].map((lang, i) => [lang, language(i)])),
  };
}
