import { readFile } from 'node:fs/promises';
import { metres } from '../routes/geo.mjs';
import { inventory, patterns, rules } from './services.mjs';

const json = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const { evidence } = await json('./sources.json');

// Names are in English, Chinese and Japanese order throughout.
const dates = ['31 December 2026', '2026年12月31日', '2026年12月31日'];
const titles = ['Argentina', '阿根廷', 'アルゼンチン'];
const subtitles = ['Passenger railways', '客运铁路', '旅客鉄道'];
const credits = '© OpenStreetMap contributors via Geofabrik (ODbL 1.0) · Natural Earth (public domain)';

const box = (w, s, e, n) => [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]];
const areas = [
  ['buenos-aires', ['Buenos Aires area', '布宜诺斯艾利斯地区', 'ブエノスアイレス周辺'], [-58.5, -34.68], 150, box(-59.6, -35.7, -57.5, -33.9)],
  ['cordoba', ['Córdoba', '科尔多瓦', 'コルドバ'], [-64.42, -31.13], 95, box(-65, -31.6, -64, -30.7)],
  ['chaco', ['Chaco', '查科', 'チャコ'], [-60.2, -27.4], 330, box(-61.6, -28.4, -58.8, -26.6)],
  ['salta', ['Salta', '萨尔塔', 'サルタ'], [-65.35, -24.8], 75, box(-65.8, -25.1, -64.9, -24.5)],
  ['mendoza', ['Mendoza', '门多萨', 'メンドーサ'], [-68.83, -32.91], 30, box(-69, -33.1, -68.6, -32.7)],
  ['santiago', ['Santiago del Estero', '圣地亚哥-德尔埃斯特罗', 'サンティアゴ・デル・エステロ'], [-64.255, -27.765], 16, box(-64.4, -27.9, -64.1, -27.6)],
  ['posadas', ['Posadas', '波萨达斯', 'ポサダス'], [-55.875, -27.375], 9, box(-56.1, -27.6, -55.6, -27.2)],
  ['patagonia', ['Northern Patagonia', '巴塔哥尼亚北部', 'パタゴニア北部'], [-68.1, -40.95], 1080, box(-72, -42, -62.5, -40)],
];
// The simplified coast cuts off some waterside track. These boxes, far from any land border,
// count as Argentina when matching. The land drawn does not change.
const coast = [
  ...box(-64.88, -40.735, -64.78, -40.70), // San Antonio bay
  ...box(-58.489, -34.479, -58.483, -34.474), // Tren de la Costa along the river
];
const systems = {
  subte: [['Buenos Aires Subte and Premetro', '布宜诺斯艾利斯地铁与 Premetro 轻轨', 'ブエノスアイレス地下鉄・プレメトロ'],
    ['Buenos Aires', '布宜诺斯艾利斯', 'ブエノスアイレス'], '#fb923c', [-58.42, -34.61], 24],
  mendoza: [['Mendoza Metrotranvía', '门多萨轻轨', 'メンドーサ・メトロトランビア'], ['Mendoza', '门多萨', 'メンドーサ'],
    '#4ade80', [-68.83, -32.91], 26],
};
const layerNames = {
  icr: [['Long-distance trains', '长途列车', '長距離列車'], ['Long-distance train', '长途列车', '長距離列車']],
  cr: [['Commuter & regional rail', '通勤与区域铁路', '通勤・地域鉄道'], ['Commuter or regional railway', '通勤或区域铁路', '通勤・地域鉄道']],
};
// One neutral colour for every neighbour, and no lines between them.
const neighbours = [
  ['CHL', ['Chile', '智利', 'チリ'], [-70.9, -30.2]],
  ['BOL', ['Bolivia', '玻利维亚', 'ボリビア'], [-64.9, -19.6]],
  ['PRY', ['Paraguay', '巴拉圭', 'パラグアイ'], [-58.4, -23.3]],
  ['BRA', ['Brazil', '巴西', 'ブラジル'], [-52.3, -28.3]],
  ['URY', ['Uruguay', '乌拉圭', 'ウルグアイ'], [-56, -32.9]],
];
const major = new Set(['Rosario Norte', 'Mar del Plata', 'Junín', 'Bragado', 'Viedma', 'San Carlos de Bariloche',
  'Córdoba', 'Salta', 'Resistencia', 'Posadas']);
const cityPoints = { subte: [-58.4173, -34.6118], mendoza: [-68.8458, -32.8895] };
// Established names of the main cities. Other stations keep their Spanish names.
const stationNames = [
  ['Rosario Norte', '罗萨里奥北站', 'ロサリオ北駅'], ['Mar del Plata', '马德普拉塔', 'マル・デル・プラタ'],
  ['La Plata', '拉普拉塔', 'ラ・プラタ'], ['Viedma', '别德马', 'ビエドマ'],
  ['San Carlos de Bariloche', '圣卡洛斯-德巴里洛切', 'サン・カルロス・デ・バリローチェ'], ['Córdoba', '科尔多瓦', 'コルドバ'],
  ['Salta', '萨尔塔', 'サルタ'], ['Resistencia', '雷西斯滕西亚', 'レシステンシア'], ['Posadas', '波萨达斯', 'ポサダス'],
];

const notes = {
  yrigoyen: ['Hipólito Yrigoyen station is closed for works and is not shown.',
    'Hipólito Yrigoyen 站因施工关闭，未标出。', 'Hipólito Yrigoyen 駅は工事のため閉鎖中で、表示していません。'],
  tigre: ['No trains between Maldonado and Tigre from 4 January to 9 February 2027, because of works.',
    '因施工，2027 年 1 月 4 日至 2 月 9 日 Maldonado 与 Tigre 之间停运。',
    '工事のため、2027年1月4日～2月9日は Maldonado～Tigre 間が運休します。'],
  cardales: ['Trains end at Los Cardales during works, so Capilla del Señor is not served.',
    '施工期间列车只到 Los Cardales，不到 Capilla del Señor。', '工事中は Los Cardales 止まりで、Capilla del Señor には行きません。'],
  heras: ['Trains end at General Las Heras while the track to Lobos is renewed.',
    '通往 Lobos 的轨道更新期间，列车只到 General Las Heras。', 'Lobos 方面の線路更新中は General Las Heras 止まりです。'],
  lozano: ['Villars has two trains a day. Lozano is served at weekends only.',
    'Villars 每天两班，Lozano 仅周末有车。', 'Villars は1日2本、Lozano は週末のみの運行です。'],
  marinos: ['Trains start from Tapiales during works.', '施工期间列车从 Tapiales 始发。', '工事中は Tapiales 始発です。'],
  bragado: ['Three trains a week each way. A separate premium coach also links Once, Haedo, Merlo and Moreno.',
    '每周每方向三班。另有优等车厢往来于 Once、Haedo、Merlo 和 Moreno。', '各方向週3本。別に Once、Haedo、Merlo、Moreno を結ぶ特別車両があります。'],
  patagonico: ['One train a week: Friday from Viedma, Sunday from Bariloche.',
    '每周一班：周五从别德马发车，周日从巴里洛切发车。', '週1往復。ビエドマ発は金曜、バリローチェ発は日曜です。'],
  expreso: ['Runs on Tuesdays and Thursdays.', '每周二、周四运行。', '火曜と木曜に運行します。'],
  tirol: ['Fray Rossi station, near Resistencia, is not shown because its position is not mapped.',
    '雷西斯滕西亚附近的 Fray Rossi 站位置未被测绘，未标出。', 'レシステンシア近くの Fray Rossi 駅は位置が地図にないため、表示していません。'],
  quijano: ['Stops and times follow the timetable that starts on 4 January 2027.',
    '停站依据 2027 年 1 月 4 日起实行的时刻表。', '停車駅は2027年1月4日からの時刻表によります。'],
  posadas: ['Continues to Encarnación in Paraguay. The map shows it as far as the border.',
    '继续开往巴拉圭的恩卡纳西翁，本图只绘至边境。', 'パラグアイのエンカルナシオンまで運行します。地図では国境までを示しています。'],
  subteC: ['Lavalle and Independencia are closed for works and are not shown.',
    'Lavalle 和 Independencia 站因施工关闭，未标出。', 'Lavalle 駅と Independencia 駅は工事のため閉鎖中で、表示していません。'],
  subteE: ['General Urquiza and Entre Ríos are closed for works and are not shown.',
    'General Urquiza 和 Entre Ríos 站因施工关闭，未标出。', 'General Urquiza 駅と Entre Ríos 駅は工事のため閉鎖中で、表示していません。'],
  benegas: ['Opened on 23 December 2026.', '2026 年 12 月 23 日开通。', '2026年12月23日に開業しました。'],
};
const noteOf = { 'roca-la-plata': notes.yrigoyen, 'roca-ezeiza': notes.yrigoyen, 'roca-korn': notes.yrigoyen,
  'roca-temperley': notes.yrigoyen, 'roca-quilmes': notes.yrigoyen, 'mitre-tigre': notes.tigre,
  'mitre-cardales': notes.cardales, 'sarmiento-las-heras': notes.heras, 'belgrano-sur-lozano': notes.lozano,
  'belgrano-sur-marinos': notes.marinos, bragado: notes.bragado, patagonico: notes.patagonico,
  'expreso-rionegrino': notes.expreso, 'chaco-metropolitano': notes.tirol, 'salta-guemes': notes.quijano,
  'salta-quijano': notes.quijano, posadas: notes.posadas, 'subte-c': notes.subteC, 'subte-e': notes.subteE,
  'mendoza-benegas': notes.benegas };

const about = [
  'Regular public passenger trains found running in late December 2026: the long-distance and regional trains, the Buenos Aires commuter lines, the Subte and Premetro, and the Mendoza light rail. Freight-only track, tourist trains, and lines that are suspended or being built are left out. Lengths cover the track drawn here. The national network is far longer and mostly freight.',
  '收录 2026 年 12 月下旬确认运营的定期公共客运列车：长途与区域列车、布宜诺斯艾利斯通勤线路、地铁与 Premetro 轻轨，以及门多萨轻轨。不含货运专线、观光列车，以及停运或在建的线路。里程仅统计图中轨道。全国路网长得多，且以货运为主。',
  '2026年12月下旬に運行を確認した定期旅客列車を収録。長距離・地域列車、ブエノスアイレスの通勤路線、地下鉄とプレメトロ、メンドーサのライトレールです。貨物専用線、観光列車、運休中・建設中の路線は含みません。距離は掲載した線路が対象です。全国の路線網ははるかに長く、大半が貨物用です。',
];
const method = [
  'Lines and stops were checked on 31 December 2026 against operator timetables, government pages and news reports. Track and station positions are OpenStreetMap data of 30 December 2026. The map shows the mainland and Tierra del Fuego. Neighbouring countries are for orientation only, and the map takes no position on disputed territory.',
  '线路和停站于 2026 年 12 月 31 日对照运营方时刻表、政府网页和新闻报道核实。轨道与车站位置采用 2026 年 12 月 30 日的 OpenStreetMap 数据。本图显示大陆部分和火地岛。邻国仅供定位参考，本图对争议领土不持立场。',
  '路線と停車駅は2026年12月31日に、運行会社の時刻表、政府のページ、報道で確認しました。線路と駅の位置は2026年12月30日の OpenStreetMap データです。地図は本土とティエラ・デル・フエゴを示しています。隣国は位置の目安で、係争中の領土について立場を示すものではありません。',
];
const gapTitle = ['Known gaps', '已知缺漏', '未掲載の区間'];
const gaps = [
  ['Suspended when checked, so not drawn: Retiro – Córdoba, Tucumán and Justo Daract; General Guido – Pinamar; Rosario – Cañada de Gómez; Villa María – Córdoba; the Paraná trains; Tomás Jofré – Mercedes; the Tren del Valle in Neuquén; and the tracks to Lobos and Capilla del Señor.',
    '核查时停运，因此未绘出：Retiro 至 Córdoba、Tucumán 和 Justo Daract；General Guido – Pinamar；Rosario – Cañada de Gómez；Villa María – Córdoba；Paraná 的列车；Tomás Jofré – Mercedes；Neuquén 的 Tren del Valle；以及通往 Lobos 和 Capilla del Señor 的区段。',
    '確認時に運休のため掲載していない区間：Retiro～Córdoba・Tucumán・Justo Daract、General Guido～Pinamar、Rosario～Cañada de Gómez、Villa María～Córdoba、Paraná の列車、Tomás Jofré～Mercedes、Neuquén の Tren del Valle、Lobos と Capilla del Señor への区間。'],
  ['Stations closed for works are left out: Hipólito Yrigoyen on the Roca Line, and Lavalle and Independencia (Line C) and General Urquiza and Entre Ríos (Line E) on the Subte. Fray Rossi in Chaco is missing because its position is not mapped.',
    '因施工关闭的车站未标出：罗卡线的 Hipólito Yrigoyen，以及地铁 C 线的 Lavalle 和 Independencia、E 线的 General Urquiza 和 Entre Ríos。查科的 Fray Rossi 站因位置未被测绘而缺失。',
    '工事で閉鎖中の駅は掲載していません：ロカ線の Hipólito Yrigoyen、地下鉄C線の Lavalle と Independencia、E線の General Urquiza と Entre Ríos。チャコの Fray Rossi は位置が地図にないため掲載していません。'],
  ['The Urquiza Line stations were confirmed on an unofficial timetable site, because no official timetable was found.',
    '乌尔基萨线的车站依据非官方时刻表网站核对，因为未找到官方时刻表。',
    'ウルキサ線は公式の時刻表が見つからず、駅は非公式の時刻表サイトで確認しました。'],
];
const licence = ['Map data licence', '地图数据许可', '地図データのライセンス'];
const links = [['Trenes Argentinos: long distance', 'long-distance'], ['Trenes Argentinos: regional', 'regional'],
  ['Tren Patagónico', 'patagonico'], ['Ferrovías', 'belgrano-norte'], ['Tren al Desarrollo', 'santiago'],
  ['Subte', 'subte'], ['Metrotranvía', 'mendoza']];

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
    lines: Object.fromEntries(patterns.map(({ names }) => [names[0], names[i]])),
    notes: pairs(Object.values(notes)),
  };
}

// The reviewed snapshot is committed, so this needs nothing from the downloads folder.
export async function read() {
  const { stops: points, ways, land } = await json('./selected.json');
  const places = {}, peers = new Map();
  const services = patterns.map(({ names, stops, evidenceId, ...pattern }) => ({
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
      const rank = ['icr', 'cr'].includes(pattern.layer) && major.has(name) ? 1 : i === 0 || i === stops.length - 1 ? 2 : 3;
      places[stationId].rank = Math.min(places[stationId].rank, rank);
      return { id, stationId, point };
    }),
  }));
  const open = inventory.filter(row => row.status === 'open');
  return {
    id: 'argentina', asOf: dates[0], credits, services, ways, places, rules: { ...rules, boundaryPolygons: [...land.ARG, ...coast] },
    land: land.ARG,
    landOverlays: neighbours.map(([code, [name], at]) => ({ name, at, color: '#0e2f50', ring: land[code][0][0] })),
    cityLabels: Object.entries(cityPoints).map(([key, point]) => ({ name: systems[key][1][0], point, rank: 0 })),
    layers: Object.fromEntries(Object.entries(layerNames).map(([key, [name, kind]]) => [key, { name: name[0], kind: kind[0] }])),
    systems: Object.fromEntries(Object.entries(systems).map(([key, [name, city, color, at, distance]]) =>
      [key, { name: name[0], city: city[0], color, at, distance }])),
    expected: open.map(({ id, kind }) => ({ id, kind })), omissions: {},
    regions: areas.map(([id, name, at, distance, polygons]) => ({ id, name: name[0], at, distance, tilt: .5, polygons })),
    view: { origin: [-63.5, -38], scale: [79, 100], grid: [0, 0], detail: .2, mobileSpan: 2200, mobileMinDistance: 4600,
      near: { r1: 7000, r2: 420, r3: 70, dots: 330 },
      whole: { at: [-65, -39], distance: 4700, tilt: .4 }, start: { height: 4330, back: 1830 } },
    text: Object.fromEntries(['en', 'zh', 'ja'].map((lang, i) => [lang, language(i)])),
  };
}
