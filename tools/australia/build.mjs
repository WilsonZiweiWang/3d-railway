import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mapSource, textSource } from '../routes/files.mjs';
import { encode, lengthOf, simplify } from '../routes/geo.mjs';
import { lineIndex } from '../routes/trace.mjs';

const regions = [
  ['sydney', 'Sydney', 151.205, -33.875, 115], ['melbourne', 'Melbourne', 144.964, -37.817, 140],
  ['brisbane', 'Brisbane', 153.024, -27.469, 130], ['perth', 'Perth', 115.861, -31.953, 140],
  ['adelaide', 'Adelaide', 138.599, -34.924, 105], ['canberra', 'Canberra', 149.13, -35.281, 65],
  ['newcastle', 'Newcastle', 151.77, -32.926, 50], ['gold-coast', 'Gold Coast', 153.411, -27.997, 75],
  ['darwin', 'Darwin', 130.894, -12.47, 95], ['hobart', 'Hobart', 147.327, -42.88, 70]
].map(([id, name, lon, lat, distance]) => ({ id, name, at: [lon, lat], distance, tilt: 0.5 }));

const systemList = {
  'sydney-metro': ['Sydney', 'Sydney Metro', '#16888a'],
  'sydney-light-rail': ['Sydney', 'Sydney Light Rail', '#e04e5b'],
  'newcastle-light-rail': ['Newcastle', 'Newcastle Light Rail', '#ee666b'],
  'melbourne-trams': ['Melbourne', 'Melbourne trams', '#6dba77'],
  'gold-coast-tram': ['Gold Coast', 'G:link', '#f3ac41'],
  'adelaide-trams': ['Adelaide', 'Adelaide trams', '#eba33e'],
  'canberra-light-rail': ['Canberra', 'Canberra Light Rail', '#da4c53']
};

const onMap = ([lon, lat]) => Number.isFinite(lon) && Number.isFinite(lat) && lon >= 110 && lon <= 155 && lat >= -45 && lat <= -9;
const stopId = stop => stop.parent || stop.id;
const sourceNotes = 'Australia was selected using total railway kilometres, including freight. This map covers scheduled public passenger services, including bookable intercity trains. Freight-only track, closed lines, construction, replacement buses and heritage or sightseeing excursions are excluded.';
const credits = '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> data from Transport for NSW, Transport Victoria, Queensland Department of Transport and Main Roads and Translink, Adelaide Metro – Department for Infrastructure and Transport, South Australia, Transport Canberra, WA Public Transport Authority, and © Commonwealth of Australia (Geoscience Australia). Coastline from Natural Earth, public domain.';

const trainLink = [
  ['Armidale Xplorer', ['223', '224']], ['Moree Xplorer', ['243', '244']], ['Brisbane XPT', ['31', '32']],
  ['Casino XPT', ['33', '34']], ['Grafton XPT', ['35', '36']], ['Dubbo XPT', ['427', '428']],
  ['Broken Hill Xplorer', ['445', '446']], ['Melbourne XPT', ['621', '622', '623', '624']],
  ['Canberra Xplorer', ['631', '632', '633', '634', '635', '636']], ['Griffith Xplorer', ['641', '643', '644']]
];
const serviceNames = new Map(trainLink.flatMap(([name, codes]) => codes.map(code => [code, name])));

function groupedServices(routes) {
  const groups = new Map();
  for (const route of routes) {
    if (route.source === 'vic-3' && route.shortName === '35') continue;
    const label = route.source === 'nsw' && route.type === 106 ? serviceNames.get(route.shortName) : null;
    const display = label ?? (route.source === 'vic-3' ? `${route.shortName} ${route.name}` : route.name);
    const directionNeutral = route.source === 'qld' ? display.split(' - ').sort().join(' - ') : display;
    const key = JSON.stringify([route.source, route.type, directionNeutral]);
    if (groups.has(key)) groups.get(key).trips.push(...route.trips);
    else groups.set(key, { ...route, display, trips: [...route.trips] });
  }
  return [...groups.values()];
}

function metroType(route) {
  const tram = route.type === 0 || route.type >= 900;
  if (route.source === 'act') return 'canberra-light-rail';
  if (route.source === 'vic-3') return 'melbourne-trams';
  if (route.source === 'qld' && tram) return 'gold-coast-tram';
  if (route.source === 'sa' && tram) return 'adelaide-trams';
  if (route.source === 'nsw' && tram) return /newcastle/i.test(route.operator + route.name) || /^NLR/.test(route.shortName) ? 'newcastle-light-rail' : 'sydney-light-rail';
  if (route.source === 'nsw' && /metro/i.test(route.operator) && !/metro bus/i.test(route.operator)) return 'sydney-metro';
  return null;
}

function classify(route) {
  return metroType(route) ?? (route.regional || ['vic-1', 'vic-10', 'long-distance'].includes(route.source)
    || /NSW TrainLink|Intercity/i.test(route.operator) || /^(BMT|CCN|HUN|SCO|SHL)$/.test(route.shortName) ? 'icr' : 'cr');
}

function covered(points, indexes) {
  return indexes.length && points.every(point => indexes.some(index => index(point, true)?.metres <= 35));
}

function shapeFor(trip) {
  if (!trip.shape?.every(onMap) || trip.shape.length < 2) return null;
  const points = simplify(trip.shape, 9);
  const index = lineIndex(points, 150);
  const matches = trip.stops.map(stop => onMap(stop.point) ? index(stop.point, true) : null);
  if (matches.some(match => !match || match.metres > 150)) return null;
  return { points, matches, length: lengthOf(points) };
}

function servesStops(index, stops) {
  const matches = stops.map(stop => index(stop.point, true));
  if (matches.some(match => !match || match.metres > 45)) return false;
  return [1, -1].some(direction => matches.every((match, i) => !i || direction * (match.along - matches[i - 1].along) >= -15));
}

export function buildAustralia({ services, land = [] }) {
  const map = {
    id: 'australia', title: 'Australian Passenger Railways', subtitle: 'Scheduled public passenger services',
    asOf: '29 December 2026',
    view: { origin: [134, -27], scale: [89, 111], grid: [0, 0], detail: 0.27, mobileSpan: 4100,
      whole: { at: [131.5, -28.1], distance: 4650, tilt: 0.3 }, start: { height: 4442, back: 1374 },
      near: { r1: 1800, r2: 420, r3: 100, dots: 480 } },
    regions, places: Object.fromEntries(regions.map(({ id, name, at }) => [id, [...at, name, 0]])),
    outlineUnit: 1000, land: land.map(ring => encode(simplify(ring, 350, 30000), 1000)),
    layers: { icr: { name: 'Intercity & regional rail', kind: 'Intercity or regional train' },
      cr: { name: 'Suburban rail', kind: 'Suburban train' } },
    systems: {}, lines: [],
    sources: `<p>${sourceNotes}</p><p>${credits}</p>`
  };
  const issues = [], counts = {}, names = new Set();
  for (const route of groupedServices(services)) {
    const type = classify(route), display = route.display || route.name;
    const label = `${route.source}/${route.id} ${display}`;
    const eligible = route.trips.map(trip => ({ trip, shape: shapeFor(trip) }))
      .sort((a, b) => (b.shape?.length ?? 0) - (a.shape?.length ?? 0));
    const routePaths = [], indexes = [], lineStops = new Map();
    let unmatched = 0;
    for (const { trip, shape } of eligible) {
      if (!shape) {
        if (!indexes.some(index => servesStops(index, trip.stops))) unmatched++;
        continue;
      }
      if (!covered(shape.points, indexes)) {
        routePaths.push(encode(shape.points));
        indexes.push(lineIndex(shape.points, 60));
      }
      for (const [i, stop] of trip.stops.entries()) {
        const key = `${route.source}/${stopId(stop)}`;
        if (lineStops.has(key)) continue;
        const match = shape.matches[i];
        const onPath = indexes.some(index => index(stop.point, true)?.metres <= 45);
        const nearestPath = onPath ? stop.point : indexes.map(index => index(match.point, true))
          .filter(Boolean).sort((a, b) => a.metres - b.metres)[0]?.point;
        if (!nearestPath) continue;
        const name = stop.name.replace(/,?\s+platform\s+\d+[a-z]?$/i, '');
        map.places[key] ??= [...stop.point, name, 2];
        lineStops.set(key, [key, ...nearestPath]);
      }
    }
    if (!routePaths.length) {
      issues.push(`${label}: no verified path`);
      continue;
    }
    if (unmatched) issues.push(`${label}: ${unmatched} patterns lacked a verified path`);
    let name = display;
    if (names.has(`${type}/${name}`)) name = `${display} (${route.shortName || route.id})`;
    if (names.has(`${type}/${name}`)) name += ` ${route.id}`;
    names.add(`${type}/${name}`);
    const color = /^[0-9a-f]{6}$/i.test(route.color ?? '') ? '#' + route.color : type === 'icr' ? '#81ccff' : '#e8ba69';
    if (systemList[type]) {
      const [city, system, systemColor] = systemList[type];
      map.systems[type] ??= { city, name: system, color: systemColor, at: regions.find(region => region.name === city).at, distance: 65 };
    }
    map.lines.push({ type, name, color, path: routePaths.length === 1 ? routePaths[0] : routePaths, stops: [...lineStops.values()] });
    counts[route.source] ??= { lines: 0, stations: new Set() };
    counts[route.source].lines++;
    for (const key of lineStops.keys()) counts[route.source].stations.add(key);
  }
  return { map, issues, counts: Object.fromEntries(Object.entries(counts).map(([id, row]) => [id, { lines: row.lines, stations: row.stations.size }])) };
}

const text = {
  ja: {
    sources: `<p>対象国の選定には貨物線を含む総鉄道延長を使用しました。この地図は予約制の都市間列車を含む定期旅客鉄道を表示します。貨物専用線、廃線、建設中の路線、代行バス、保存鉄道や観光専用列車は対象外です。</p><p lang="en">${credits}</p>`,
    ui: { 'Australian Passenger Railways': 'オーストラリアの旅客鉄道', 'Scheduled public passenger services': '定期旅客列車', '29 December 2026': '2026年12月29日', 'Intercity & regional rail': '都市間・地域鉄道', 'Suburban rail': '郊外鉄道', 'Intercity or regional train': '都市間・地域列車', 'Suburban train': '郊外列車' },
    places: { Sydney: 'シドニー', Melbourne: 'メルボルン', Brisbane: 'ブリスベン', Perth: 'パース', Adelaide: 'アデレード', Canberra: 'キャンベラ', Newcastle: 'ニューカッスル', 'Gold Coast': 'ゴールドコースト', Darwin: 'ダーウィン', Hobart: 'ホバート' },
    systems: { 'Sydney Metro': 'シドニー・メトロ', 'Sydney Light Rail': 'シドニーのライトレール', 'Newcastle Light Rail': 'ニューカッスルのライトレール', 'Melbourne trams': 'メルボルンのトラム', 'G:link': 'G:link', 'Adelaide trams': 'アデレードのトラム', 'Canberra Light Rail': 'キャンベラのライトレール' }
  },
  zh: {
    sources: `<p>入选国家按铁路总里程排名，其中包括货运线路。本地图展示定期公共客运铁路，包括需预约的城际列车。货运专线、废线、在建线路、替代巴士、遗产铁路和观光专列均未列入。</p><p lang="en">${credits}</p>`,
    ui: { 'Australian Passenger Railways': '澳大利亚客运铁路', 'Scheduled public passenger services': '定期客运列车', '29 December 2026': '2026年12月29日', 'Intercity & regional rail': '城际及区域铁路', 'Suburban rail': '市郊铁路', 'Intercity or regional train': '城际或区域列车', 'Suburban train': '市郊列车' },
    places: { Sydney: '悉尼', Melbourne: '墨尔本', Brisbane: '布里斯班', Perth: '珀斯', Adelaide: '阿德莱德', Canberra: '堪培拉', Newcastle: '纽卡斯尔', 'Gold Coast': '黄金海岸', Darwin: '达尔文', Hobart: '霍巴特' },
    systems: { 'Sydney Metro': '悉尼地铁', 'Sydney Light Rail': '悉尼轻轨', 'Newcastle Light Rail': '纽卡斯尔轻轨', 'Melbourne trams': '墨尔本有轨电车', 'G:link': 'G:link', 'Adelaide trams': '阿德莱德有轨电车', 'Canberra Light Rail': '堪培拉轻轨' }
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = path.resolve(process.argv[2] ?? 'downloads/australia');
  const read = name => JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'));
  const coast = read('land.geojson').features.find(feature => feature.properties.ADM0_A3 === 'AUS');
  const services = read('services.json');
  for (const file of ['spatial-services.json', 'long-distance-services.json']) {
    if (fs.existsSync(path.join(folder, file))) services.push(...read(file));
  }
  const { map, issues, counts } = buildAustralia({ services, land: coast.geometry.coordinates.map(polygon => polygon[0]) });
  const destination = fileURLToPath(new URL('../../data/australia/', import.meta.url));
  fs.mkdirSync(destination, { recursive: true });
  const header = '// Generated by tools/australia/build.mjs. See tools/australia/README.md for data credits.\n';
  fs.writeFileSync(path.join(destination, 'map.js'), mapSource(header, map));
  for (const [language, tables] of Object.entries(text)) fs.writeFileSync(path.join(destination, `${language}.js`), textSource(header, 'australia', language, tables));
  fs.writeFileSync(path.join(folder, 'report.json'), JSON.stringify({ counts, issues }, null, 2) + '\n');
  console.log(`${map.lines.length} lines, ${issues.length} coverage issues. See ${path.join(folder, 'report.json')}.`);
}
