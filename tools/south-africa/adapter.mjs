import { readFile } from 'node:fs/promises';
import { metres } from '../routes/geo.mjs';
import { inventory, patterns, reversals, stationTracks } from './services.mjs';

const json = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const sources = await json('./sources.json');

const areas = [
  ['gauteng', 'Gauteng', '豪登省', 'ハウテン州', [28.05, -26.0], 330],
  ['western-cape', 'Cape Town', '开普敦', 'ケープタウン', [18.72, -33.9], 260],
  ['kwazulu-natal', 'Durban', '德班', 'ダーバン', [30.83, -29.87], 170],
  ['eastern-cape', 'East London', '东伦敦', 'イーストロンドン', [27.76, -32.95], 90],
  ['gqeberha', 'Gqeberha', '格贝哈', 'ゲベハ', [25.51, -33.86], 90],
];
// Both Eastern Cape lines share one province, so boxes around each line separate their figures.
const box = (w, s, e, n) => [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]];
const boxes = { 'eastern-cape': box(27, -33.5, 28.5, -32.5), gqeberha: box(25, -34.3, 26, -33.5) };

// OpenStreetMap spellings that differ from the timetables, or between platforms of one station.
const spelling = {
  Marloboro: 'Marlboro', Phefani: 'Phefeni', 'Pretoria-Noord': 'Pretoria Noord',
  'Pretoria-Wes': 'Pretoria Wes', 'Loftus Versfeldpark': 'Loftus Versfeld Park', kwaMashu: 'KwaMashu',
  kwaNdengezi: 'KwaNdengezi', kwaTandaza: 'KwaTandaza', 'Bridge City Station': 'Bridge City',
  'Johannesburg Park': 'Johannesburg', 'Park Station': 'Johannesburg Park',
  'O.R. Tambo International Airport': 'O. R. Tambo International Airport',
  'KuGompo City': 'KuGompo City (East London)', Ntabozuko: 'Berlin (Ntabozuko)', 'Mitchel Street': 'Mitchellstraat',
};
const unnamed = { 7046074683: 'Marlboro' };
const major = new Set(['Johannesburg', 'Pretoria', 'Cape Town', 'Durban', 'KuGompo City (East London)', 'Gqeberha']);
const lesotho = ['Lesotho', '莱索托', 'レソト'];

const dates = ['29 December 2026', '2026年12月29日', '2026年12月29日'];
const layers = {
  icr: { name: 'Gautrain', kind: 'Rapid rail' },
  cr: { name: 'Metrorail', kind: 'Commuter rail' },
};
const credits = '© OpenStreetMap contributors via Geofabrik (ODbL 1.0) · Natural Earth (public domain)';
const titles = ['South Africa', '南非', '南アフリカ'];
const subtitles = ['Gautrain and Metrorail commuter lines', 'Gautrain 与 Metrorail 通勤线路', 'Gautrain とメトロレールの通勤路線'];
const about = [
  'Regular public passenger trains found running in late December 2026. Freight-only track, tourist trains and closed sections are left out. The stops shown on Gqeberha – Kariega are all the stations on its track (stops unconfirmed). Lengths cover the track drawn here, and parallel tracks count separately. The national network is far longer and mostly freight.',
  '收录 2026 年 12 月下旬确认运营的定期公共客运列车。不含货运专线、观光列车和停运区段。Gqeberha – Kariega 标出了沿线所有车站（停站未确认）。里程仅统计图中轨道，平行轨道分别计算。全国路网长得多，且以货运为主。',
  '2026年12月下旬に運行を確認した定期旅客列車を収録。貨物専用線、観光列車、休止区間は含みません。Gqeberha – Kariega には沿線の全駅を示しています（停車駅は未確認）。距離は掲載した線路が対象で、並行する線路は別々に数えます。全国の路線網ははるかに長く、大半が貨物用です。',
];
const gaps = [
  ['Known gaps', '已知缺漏', '未掲載の区間'],
  ['Gqeberha – Kariega (stops unconfirmed): the transport minister reported three services a day in May 2026, but no list of stops was found. The map shows every station on the track, and trains may skip some.',
    'Gqeberha – Kariega（停站未确认）：交通部长 2026 年 5 月称每天有三班列车，但未找到停站表。地图标出沿线所有车站，列车可能不停靠其中一些。',
    'Gqeberha – Kariega（停車駅は未確認）：運輸相は2026年5月に1日3便と回答しましたが、停車駅一覧は見つかりません。地図には沿線の全駅を示しており、通過する駅があるかもしれません。'],
  ['Closed when checked: Reunion – Umlazi and Koedoespoort – Pienaarspoort. Long-distance Shosholoza Meyl trains were not running.',
    '核查时停运：Reunion – Umlazi、Koedoespoort – Pienaarspoort。Shosholoza Meyl 长途列车未运营。',
    '確認時に運休：Reunion – Umlazi、Koedoespoort – Pienaarspoort。長距離列車 Shosholoza Meyl は運行していません。'],
];
const evidence = [
  ['Lines and stops follow PRASA timetables and notices, mostly read through independent mirrors, and Gautrain and government pages. Track and station positions are OpenStreetMap data of 1 December 2026.',
    '线路和停站依据 PRASA 时刻表与公告（大多经独立镜像网站查阅）以及 Gautrain 和政府网页。轨道与车站位置采用 2026 年 12 月 1 日的 OpenStreetMap 数据。',
    '路線と停車駅は PRASA の時刻表と告知（大半は独立系の転載サイトで確認）、Gautrain と政府のページに基づきます。線路と駅の位置は2026年12月1日の OpenStreetMap データです。'],
  ['Map data licence', '地图数据许可', '地図データのライセンス'],
];
const links = [['Gautrain', 'gautrain'], ['Gauteng', 'gauteng'], ['Cape Town', 'western-cape'],
  ['Durban', 'kwazulu-natal'], ['Crossmoor', 'crossmoor'], ['Lenasia', 'lenasia'], ['East London', 'eastern-cape'],
  ['Kariega', 'kariega']];
const kariega = 'Gqeberha – Kariega';
const lineNames = [{}, { [kariega + ' (stops unconfirmed)']: kariega + '（停站未确认）' },
  { [kariega + ' (stops unconfirmed)']: kariega + '（停車駅は未確認）' }];

function language(i) {
  const list = links.map(([name, key]) => '<a href="' + sources.evidence[key].url + '">' + name + '</a>').join(' · ');
  const ui = { [dates[0]]: dates[i], [lesotho[0]]: lesotho[i],
    Gautrain: 'Gautrain', Metrorail: ['Metrorail', 'Metrorail 通勤铁路', 'メトロレール'][i],
    'Rapid rail': ['Rapid rail', '快速铁路', '高速通勤鉄道'][i],
    'Commuter rail': ['Commuter rail', '通勤铁路', '通勤鉄道'][i] };
  for (const area of areas) ui[area[1]] = area[i + 1];
  return { title: titles[i], subtitle: subtitles[i], ui, lines: lineNames[i], footer: credits, about: '<p>' + about[i] + '</p>',
    sources: '<p>' + evidence[0][i] + '</p><p>' + list + '</p><p><b>' + gaps[0][i] + '</b><br>' + gaps[1][i] +
      '</p><p>' + gaps[2][i] + '</p><p><a href="https://opendatacommons.org/licenses/odbl/1-0/">' +
      evidence[1][i] + ' · ODbL 1.0</a></p>' };
}

// The reviewed snapshot is committed, so this needs nothing from the downloads folder.
export async function read() {
  const { stops: nodes, ways, boundary, regions } = await json('./selected.json');
  // The reviewed Natural Earth boundary has one interior ring, around Lesotho.
  const borders = boundary.flatMap(polygon => polygon.slice(1));
  if (borders.length !== 1) throw Error('Review the Lesotho boundary in selected.json');
  const places = {}, peers = new Map();
  const services = patterns.map(({ stops: ids, evidenceId, ...pattern }) => {
    const stops = ids.map((id, i) => {
      const { name: raw, point } = nodes[id];
      const name = spelling[raw] ?? raw ?? unnamed[id];
      const key = pattern.operator + '/' + name;
      if (!peers.has(key)) peers.set(key, []);
      const near = peers.get(key);
      const stationId = near.find(k => metres(point, places[k].point) < 600) ?? 'n' + id;
      if (!places[stationId]) {
        near.push(stationId);
        places[stationId] = { name, point, rank: 3 };
      }
      const end = i === 0 || i === ids.length - 1;
      const rank = major.has(name) ? 1 : end ? 2 : 3;
      places[stationId].rank = Math.min(places[stationId].rank, rank);
      return { id: String(id), stationId, point };
    });
    return { ...pattern, stops, status: 'open', publicYearRound: true,
      officialRef: sources.evidence[evidenceId].url };
  });
  const byId = new Map(ways.map(way => [way.id, way]));
  const exceptions = {};
  for (const [id, allowWayIds] of Object.entries(stationTracks)) {
    for (const key of allowWayIds) {
      const way = byId.get(key);
      if (!way?.serviceIds.includes(id) || !['siding', 'yard'].includes(way.tags.service))
        throw Error('Review station track ' + key + ' on ' + id);
    }
    exceptions[id] = { evidence: 'Platform track reviewed in services.mjs', allowWayIds };
  }
  for (const [id, stops] of Object.entries(reversals)) {
    exceptions[id] = { ...exceptions[id], evidence: 'Terminal platforms reviewed in services.mjs', reverseAtStopIds: stops.map(String) };
  }
  const needed = inventory.filter(row => row.status !== 'excluded');
  return {
    id: 'south-africa', asOf: dates[0], credits, layers, services, ways, places, land: boundary,
    borders,
    landOverlays: [{ name: lesotho[0], at: [28.24, -29.54], color: '#285574', ring: borders[0] }],
    expected: needed.map(({ id, kind }) => ({ id, kind })),
    omissions: Object.fromEntries(needed.filter(row => row.reason).map(row => [row.id, row.reason])),
    rules: { stopToleranceMetres: 5, exceptions, boundaryPolygons: boundary },
    regions: areas.map(([id, name, , , at, distance]) => ({ id, name, at, distance, tilt: .6, polygons: boxes[id] ?? regions[id] })),
    view: { origin: [25, -29], scale: [175, 200], grid: [0, 0], detail: .4, stationDotScale: 1,
      near: { r1: 9200, r2: 600, r3: 90, dots: 330 },
      whole: { at: [24.2, -28.9], distance: 3700, tilt: .5 }, start: { height: 3247, back: 1774 } },
    text: Object.fromEntries(['en', 'zh', 'ja'].map((lang, i) => [lang, language(i)])),
  };
}
