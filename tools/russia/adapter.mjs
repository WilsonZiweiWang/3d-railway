import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { metres, nearest } from '../routes/geo.mjs';
import { indexBoundary, inPolygons } from '../passenger/routes.mjs';
import { corridors } from './corridors.mjs';
import { gaps, renderGaps, validateGaps } from './gaps.mjs';
import { expected, omissions, selection, stationTracks, manifest } from './tables.mjs';

const { skippedCalls } = JSON.parse(await readFile(new URL('./routes.json', import.meta.url)));
const areas = [
  ['NW', 'Northwest','西北部','北西部',[34,61],1520],
  ['C','Central','中部','中央部',[38,55],900],
  ['S','South and North Caucasus','南部和北高加索','南部・北カフカス',[43,46],1200],
  ['V','Volga','伏尔加河沿岸','沿ヴォルガ',[50,55],1150],
  ['U','Urals','乌拉尔','ウラル',[62,58],1500],
  ['SI','Siberia','西伯利亚','シベリア',[92,55],2450],
  ['E','Far East','远东','極東',[129,54],3900],
];
const cities = [
  ['mos','Moscow','莫斯科','モスクワ',[37.62,55.74],80],
  ['spb','Saint Petersburg','圣彼得堡','サンクトペテルブルク',[30.32,59.94],50],
  ['sam','Samara','萨马拉','サマーラ',[50.2,53.21],19],
  ['niz','Nizhny Novgorod','下诺夫哥罗德','ニジニ・ノヴゴロド',[43.93,56.3],25],
  ['kaz','Kazan','喀山','カザン',[49.15,55.79],24],
  ['yek','Yekaterinburg','叶卡捷琳堡','エカテリンブルク',[60.6,56.84],19],
  ['nsk','Novosibirsk','新西伯利亚','ノヴォシビルスク',[82.92,55.02],21],
  ['vol','Volgograd','伏尔加格勒','ヴォルゴグラード',[44.53,48.73],30],
  ['mtr','Moscow','莫斯科','モスクワ',[37.62,55.74],55],
  ['str','Saint Petersburg','圣彼得堡','サンクトペテルブルク',[30.4,59.8],15],
  ['ktr','Kaliningrad','加里宁格勒','カリーニングラード',[20.5,54.71],18],
  ['etr','Verkhnyaya Pyshma','上皮什马','ヴェルフニャヤ・ピシュマ',[60.59,56.95],22],
  ['kzt','Kazan','喀山','カザン',[49.14, 55.8],30],
  ['nst','Novosibirsk','新西伯利亚','ノヴォシビルスク',[82.98, 55.04],19],
  ['lit','Lipetsk','利佩茨克','リペツク',[39.56, 52.59],25],
  ['prt','Perm','彼尔姆','ペルミ',[56.25, 58.0],26],
  ['vot','Volgograd','伏尔加格勒','ヴォルゴグラード',[44.47, 48.61],57],
  ['vla','Vladivostok','符拉迪沃斯托克','ウラジオストク',[131.899,43.116],2],
  ['vlt','Vladivostok','符拉迪沃斯托克','ウラジオストク',[131.93,43.10],15],
  ['act','Achinsk','阿钦斯克','アチンスク',[90.51,56.27],24],
  ['kdt','Krasnodar','克拉斯诺达尔','クラスノダール',[39.00,45.05],40],
  ['uut','Ulan-Ude','乌兰乌德','ウラン・ウデ',[107.61,51.83],25],
  ['tmt','Tomsk','托木斯克','トムスク',[84.98,56.48],23],
  ['kst','Krasnoyarsk','克拉斯诺亚尔斯克','クラスノヤルスク',[92.94,56.01],23],
  ['tgt','Taganrog','塔甘罗格','タガンログ',[38.90,47.23],24],
  ['pyt','Pyatigorsk','皮亚季戈尔斯克','ピャチゴルスク',[43.06,44.04],19],
  ['uft','Ufa','乌法','ウファ',[56.03,54.77],40],
  ['nct','Novocherkassk','新切尔卡斯克','ノヴォチェルカッスク',[40.09,47.42],16],
  ['ikt','Irkutsk','伊尔库茨克','イルクーツク',[104.31,52.28],25],
  ['agt','Angarsk','安加尔斯克','アンガルスク',[103.88,52.53],24],
];
const modes = {
  subway: [' Metro','地铁','地下鉄','#c84e77'],
  light_rail: [' Metrotram','快速有轨电车','メトロトラム','#58aaf5'],
  tram: [' Tram','有轨电车','路面電車','#42b19b'],
  funicular: [' Funicular','地面缆车','ケーブルカー','#ec9354'],
};
const titles = ['Russia','俄罗斯','ロシア'];
const descriptions = [
  'Selected passenger routes',
  '部分客运线路','主な旅客路線',
];
const covered = [
  'This map covers 22 main intercity corridors. Other passenger rail coverage varies.',
  '本图收录 22 条主要城际铁路走廊，其他客运铁路的覆盖程度不一。',
  'この地図は主要な都市間路線22区間を収録しています。その他の旅客鉄道の掲載範囲は一様ではありません。',
];
const listed = {
  about: [' Known gaps are listed in Sources.','已知缺漏列于“资料来源”中。','既知の未掲載項目は「出典」に記載しています。'],
  sources: [' Known gaps are listed below.','已知缺漏列于下方。','既知の未掲載項目は以下のとおりです。'],
};
const scope = [
  ' It includes seven metro networks. Some international services are shown between their last mapped stops in Russia. Figures cover mapped operating tracks. Parallel tracks count separately.',
  '本图包含七个城市的地铁。部分国际列车仅显示俄罗斯境内已绘制的站点之间的区段。数据统计图示运营轨道，平行轨道分别计算。',
  '7都市の地下鉄を含みます。国際列車の一部はロシア国内の掲載駅間を表示します。集計は掲載した営業線が対象で、並行する線路は別々に数えます。',
];
const evidence = [
  'Coverage was checked on 29 December 2026. Timetables, operator maps and notices confirm corridors. Stops and tracks follow selected OpenStreetMap routes from 1 December 2026. Individual calls may vary. Crimea and disputed areas are excluded.',
  '收录范围核对日期为2026年12月29日。线路依据时刻表、运营方地图和公告，站点和轨道采用2026年12月1日的 OpenStreetMap 数据。各班次停站可能不同。不含克里米亚和争议地区。',
  '掲載範囲は2026年12月29日に確認しました。運行区間は時刻表、事業者の路線図と発表、駅と線路は2026年12月1日の OpenStreetMap に基づきます。停車駅は列車により異なります。クリミアと係争地は対象外です。',
];
const major = new Set(['Санкт-Петербург-Главный','Москва-Ярославская','Мурманск','Серов',
  'Калининград-Пассажирский','Ростов-Пригородный','Волгоград','Махачкала','Самара',
  'Екатеринбург-Пассажирский','Новосибирск-Главный','Красноярск','Иркутск-Пассажирский',
  'Чита II','Хабаровск I','Владивосток']);
const layers = {
  icr: { name: 'Intercity rail', kind: 'Intercity rail' },
  cr: { name: 'Regional & suburban rail', kind: 'Regional & suburban rail' },
};
const view = {
  origin: [105,61.5], scale: [48,100], grid: [0,0], detail: .1, mobileSpan: 9300,
  near: { r1: 9200, r2: 950, r3: 90, dots: 1250 },
  whole: { at: [78,61.5], distance: 8950, tilt: .46 },
  start: { height: 8050, back: 4000 },
};
const dates = ['29 December 2026','2026年12月29日','2026年12月29日'];
const credits = '© OpenStreetMap contributors (ODbL 1.0) · Geofabrik · Natural Earth';
function language(lang, i, systems, modesByCity) {
  const ui = {
    [dates[0]]: dates[i],
    [layers.icr.name]: ['Intercity rail','城际铁路','都市間鉄道'][i],
    [layers.cr.name]: ['Regional & suburban rail','区域及市郊铁路','地域・近郊鉄道'][i],
  }, places = {}, translated = {};
  for (const row of areas) ui[row[1]] = row[i + 1];
  for (const row of cities) {
    const key = row[0];
    if (!systems[key]) continue;
    places[row[1]] = row[i + 1];
    translated[systems[key].name] = row[i + 1] + modes[modesByCity[key]][i];
  }
  return { title: titles[i], subtitle: descriptions[i], ui, places, systems: translated,
    about: '<p>' + covered[i] + listed.about[i] + scope[i] + '</p>', footer: credits,
    sources: '<p>' + covered[i] + listed.sources[i] + scope[i] + '</p><p>' + evidence[i] + '</p>' + renderGaps(gaps, lang) +
      '<p><a href="https://www.openstreetmap.org/copyright">ODbL</a> · <a href="https://transport.mos.ru/metro/map">Московский транспорт</a> · <a href="https://remote.ppk-piter.ru/passenger/schema/">СЗППК</a> · <a href="https://t.me/s/telerzd">РЖД</a></p>' };
}

export async function read(root) {
  const gapErrors = validateGaps(gaps);
  if (gapErrors.length) throw Error(gapErrors.join('\n'));
  const { ways, nodes, routes, regions, boundary } = JSON.parse(await readFile(join(root,'selected.json')));
  // Natural Earth land masks can omit coastal tunnels and causeways.
  // Include only these domestic waters in matching, never in display land.
  const exceptionsToLand = [];
  for (const [region, west, south, east, north] of [
    ['NW',30.17,59.94,30.28,60.01], // Saint Petersburg metro Line 3
    ['NW',32.24,67.11,32.33,67.17], // Kandalaksha
    ['NW',34.77,64.54,34.79,64.57], // Belomorsk
    ['S',47.48,42.96,47.54,43.00], // Makhachkala waterfront
    ['S',47.85,42.57,47.88,42.61], // Caspian coast
    ['E',141.962,47.041,142.064,47.765], // Western Sakhalin, Kholmsk–Tomari
    ['S',38.933,47.203,38.939,47.210], // Taganrog tram track by the bay
    ['NW',30.022,59.989,30.171,60.012], // Lakhta and Olgino embankment
  ]) {
    const polygon = [[[west,south],[east,south],[east,north],[west,north],[west,south]]];
    regions[region].push(polygon);
    exceptionsToLand.push(polygon);
  }
  // Natural Earth's generalized boundary cuts through the approach to
  // Chernyshevskoye. Both the carrier and Rosgranstroy list the domestic
  // terminus. Cover its last track edges only, capped at the stop longitude.
  const terminal = nodes[routes['17229801'].stops.at(-1)].point;
  const approach = new Set([623801155,631349962,631349966,1235308775]);
  for (const way of ways.filter(w => approach.has(w.id))) {
    for (let i = 1; i < way.points.length; i++) {
      const [x,y] = way.points[i - 1], [u,v] = way.points[i];
      if (Math.max(x,u) < 22.70) continue;
      if (Math.max(x,u) > terminal[0]) throw Error('Checkpoint approach exceeds reviewed limit');
      const left = Math.min(x,u), right = Math.max(x,u);
      const a = x < u ? y : v, b = x < u ? v : y;
      const edge = [[[left,a-.0001],[right,b-.0001],[right,b+.0001],[left,a+.0001],[left,a-.0001]]];
      regions.NW.push(edge);
      exceptionsToLand.push(edge);
    }
  }
  const places = {}, modesByCity = {}, exceptions = {}, aliases = new Map();
  const domestic = indexBoundary(boundary);
  const platformRoutes = new Set((manifest.platformStops ?? []).map(String));
  const services = selection.map(({ id, ref, lineId, source, layer }) => {
    const { tags, stops: routeStops } = routes[id];
    if (tags.seasonal && tags.seasonal !== 'no' && manifest.seasonalTagOverrides?.[id] !== tags.seasonal)
      throw Error('Review seasonal tag for relation ' + id);
    // The national extract can lack foreign members of international routes.
    // Select only observed domestic stops for these explicitly reviewed patterns.
    const section = manifest.domesticSections?.[id];
    const ids = section
      ? routeStops.filter(key => nodes[key]?.point && inPolygons(nodes[key].point, domestic))
      : [...routeStops];
    if (section && (ids[0] !== section.first || ids.at(-1) !== section.last))
      throw Error('Review domestic endpoints for relation ' + id);
    // Leave out reviewed calls whose recorded stop is on track that trains may not use here.
    for (const { stop, name } of skippedCalls[id] ?? []) {
      const at = ids.indexOf(stop);
      if (at < 1 || at === ids.length - 1 || nodes[stop].name !== name) throw Error('Review skipped call ' + stop);
      ids.splice(at, 1);
    }
    const works = source === 'works';
    const mode = works ? 'high_speed' : tags.route;
    if (mode in modes) modesByCity[layer] = mode;
    const stops = [];
    // Kaliningrad 5 has two stops out of sequence. Follow the track from
    // Veterans Embankment via Dzerzhinskogo, then discharge at Dyunnaya.
    if (id === '13118859') ids.splice(18, 0, ids.splice(20, 1)[0]);
    // In Novosibirsk the first six stops follow the central section in
    // the relation member list. Restore the east-to-west boarding order.
    if (id === '161212') ids.unshift(...ids.splice(14,6));
    if (id === '4520665') {
      // Akvabur is on the loop between the LVRZ entrance and VTB.
      // Its source member was appended after the return to Shishkovka.
      const misplaced = ids.indexOf(11572409583);
      const before = ids.findIndex(key => nodes[key].name === 'Банк ВТБ');
      if (misplaced <= before || before < 0) throw Error('Review Ulan-Ude tram 1 stop order');
      ids.splice(before, 0, ...ids.splice(misplaced, 1));
      // This inbound platform also appears beside its outbound counterpart.
      // Keep the inbound call in its proper position on the return leg.
      const inbound = ids.indexOf(11572394120);
      if (ids[inbound - 1] !== 11572394119 || ids.lastIndexOf(11572394120) === inbound)
        throw Error('Review Ulan-Ude tram 1 Banʹya platforms');
      ids.splice(inbound, 1);
    }
    for (const key of ids) {
      const { name: raw, en, point } = nodes[key];
      if (id === '252540' && raw === 'Парк Победы') continue;
      const local = (key === 6967897651 ? 'Арсеньева' : raw).replace('Светлогорcк', 'Светлогорск');
      const name = en && local !== en ? local + ' / ' + en : local;
      const group = mode + '/' + local;
      if (!aliases.has(group)) aliases.set(group, []);
      const peers = aliases.get(group);
      const stationId = peers.find(k => metres(point, places[k].point) < (mode === 'train' ? 350 : 120)) ?? 'n' + key;
      if (!places[stationId]) {
        peers.push(stationId);
        places[stationId] = { name, point, rank: major.has(local) ? 1 :
          mode === 'train' && (key === ids[0] || key === ids.at(-1)) ? 2 : 3 };
      }
      let trackPoint = point;
      if (platformRoutes.has(id) ||
          (id === '161212' && [320717129,287665166,319899939,287665147,287665141].includes(key))) {
        const [spot] = ways.filter(w => w.serviceIds.includes(id) && w.tags.railway === 'tram')
          .map(w => nearest(point,w.points)).sort((a,b) => a.metres - b.metres);
        if (!spot || spot.metres > 15) throw Error('Review tram platform ' + key);
        trackPoint = spot.point;
      }
      stops.push({ id: String(key), stationId, point: trackPoint });
      if (id === '13118859' && raw.includes('Дюнная')) break;
    }
    if (works) {
      const way = ways.find(w => w.id === 1323883192);
      for (const i of [0,12]) stops.push({ id: String(way.nodeIds[i]), point: way.points[i] });
    }
    const endpoints = tags.from && tags.to ? tags.from + ' – ' + tags.to :
      [ids[0],ids.at(-1)].map(key => nodes[key]?.name).filter(Boolean).join(' – ');
    const name = layer === 'kdt' && ref === '12' ? '12 · Кольцевой маршрут' :
      mode in modes ? ref + ' · ' + endpoints : ref;
    return { id, name,
      lineId, mode, layer, stops, status: works ? 'construction' : 'open', publicYearRound: true,
      operator: tags.operator ?? tags.network ?? source, officialRef: manifest.evidence[source][0], inventoryIds: [lineId,
        ...corridors.filter(row => row.trace?.serviceId === id).map(row => 'corridor-' + row.id)] };
  });
  const byId = new Map(ways.map(way => [way.id, way]));
  for (const [id, allowWayIds] of Object.entries(stationTracks)) {
    for (const key of allowWayIds) {
      const way = byId.get(key);
      if (!way?.serviceIds.includes(id) || !['siding','spur','yard'].includes(way.tags.service))
        throw Error('Review station track ' + key + ' for relation ' + id);
    }
    exceptions[id] = { evidence: 'Explicit passenger relation ' + id, allowWayIds };
  }
  // Each of these passenger relations explicitly traverses its station
  // approach twice, once on arrival and once on departure.
  for (const [id, stop] of [
    ['19987648','3257814472'], ['3480534','3217018415'], ['19375737','2005933396'],
    ['17280645','5882470467'], ['17252710','11643263572'], ['3255502','9815064398'], ['15446392','579941911'], ['18588598','3267387638'],
    ['15457117','10604837678'], ['1758667','12141968176'], ['17639256','12092210077'],
    ['15445085','1839652576'], ['2323848','12901977109'], ['17633460','7294182672'], ['17338862','2022374245'], ['18539076','5222962294'], ['17560631','11513872433'], ['17560631','11513872448'], ['17557654','5882470467'], ['17675557','11460639962'], ['17676204','11717581557'],
  ]) {
    exceptions[id] ??= { evidence: 'Repeated approach ways in relation ' + id };
    (exceptions[id].reverseAtStopIds ??= []).push(stop);
  }
  const systems = Object.fromEntries(cities.filter(([key]) => modesByCity[key]).map(([key,city,,,at,distance]) => {
    const mode = modes[modesByCity[key]];
    return [key, { name: city + mode[0], city, at, distance, color: mode[3] }];
  }));
  return { id: 'russia', services, ways, places, systems, expected, omissions, land: boundary, credits, layers, view, asOf: dates[0],
    rules: { stopToleranceMetres: 1, exceptions, boundaryPolygons: [...boundary, ...exceptionsToLand] },
    regions: areas.map(([id,name,,,at,distance]) => ({ id, name, at, distance, tilt: .5, polygons: regions[id] })),
    text: Object.fromEntries(['en','zh','ja'].map((lang,i) => [lang,language(lang,i,systems,modesByCity)])) };
}
