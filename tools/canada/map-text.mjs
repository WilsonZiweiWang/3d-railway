// The words and views of the Canada map. Lists give English, Chinese and Japanese in that order.
export const layers = {
  icr: { name: 'Intercity & remote trains', kind: 'Intercity or remote train' },
  cr: { name: 'Commuter & airport rail', kind: 'Commuter or airport rail' },
};
const layerText = {
  'Intercity & remote trains': ['城际与偏远地区列车', '都市間・遠隔地列車'],
  'Intercity or remote train': ['城际或偏远地区列车', '都市間・遠隔地列車'],
  'Commuter & airport rail': ['通勤与机场铁路', '通勤・空港鉄道'],
  'Commuter or airport rail': ['通勤或机场铁路', '通勤・空港鉄道'],
};

export const cities = [
  ['Toronto', '多伦多', 'トロント'], ['Montréal', '蒙特利尔', 'モントリオール'], ['Vancouver', '温哥华', 'バンクーバー'], ['Calgary', '卡尔加里', 'カルガリー'],
  ['Edmonton', '埃德蒙顿', 'エドモントン'], ['Ottawa', '渥太华', 'オタワ'], ['Waterloo Region', '滑铁卢地区', 'ウォータールー地域'],
];

export const systems = {
  ttc: { city: 'Toronto', name: 'Toronto subway & LRT', color: '#ffc44d', at: [-79.4, 43.7], distance: 48 },
  tst: { city: 'Toronto', name: 'Toronto streetcars', color: '#ff6b5e', at: [-79.4, 43.655], distance: 26 },
  stm: { city: 'Montréal', name: 'Montréal Métro', color: '#58aaf5', at: [-73.62, 45.52], distance: 36 },
  rem: { city: 'Montréal', name: 'Montréal REM', color: '#9ad14b', at: [-73.68, 45.49], distance: 60 },
  van: { city: 'Vancouver', name: 'Vancouver SkyTrain', color: '#42b19b', at: [-122.98, 49.23], distance: 46 },
  cal: { city: 'Calgary', name: 'Calgary CTrain', color: '#e8688f', at: [-114.08, 51.04], distance: 44 },
  edm: { city: 'Edmonton', name: 'Edmonton LRT', color: '#c792ea', at: [-113.48, 53.53], distance: 34 },
  ott: { city: 'Ottawa', name: 'Ottawa O-Train', color: '#f2915a', at: [-75.68, 45.37], distance: 34 },
  ion: { city: 'Waterloo Region', name: 'Waterloo Region ION', color: '#5fd0e0', at: [-80.51, 43.46], distance: 22 },
};
const systemText = {
  'Toronto subway & LRT': ['多伦多地铁与轻轨', 'トロント地下鉄・LRT'], 'Toronto streetcars': ['多伦多有轨电车', 'トロント路面電車'],
  'Montréal Métro': ['蒙特利尔地铁', 'モントリオール地下鉄'], 'Montréal REM': ['蒙特利尔 REM 轻型地铁', 'モントリオールREM'],
  'Vancouver SkyTrain': ['温哥华架空列车', 'バンクーバー・スカイトレイン'], 'Calgary CTrain': ['卡尔加里轻轨 CTrain', 'カルガリーCトレイン'],
  'Edmonton LRT': ['埃德蒙顿轻轨', 'エドモントンLRT'], 'Ottawa O-Train': ['渥太华轻轨 O-Train', 'オタワ・Oトレイン'], 'Waterloo Region ION': ['滑铁卢地区 ION 轻轨', 'ウォータールー地域ION'],
};

export const regions = [
  { id: 'corridor', name: ['Québec City–Windsor Corridor', '魁北克城—温莎走廊', 'ケベックシティー・ウィンザー回廊'], at: [-77.4, 44.2], distance: 1050, tilt: 0.6 },
  { id: 'golden-horseshoe', name: ['Toronto & Golden Horseshoe', '多伦多与金马蹄地区', 'トロントとゴールデン・ホースシュー'], at: [-79.6, 43.6], distance: 230, tilt: 0.7 },
  { id: 'northern-ontario', name: ['Northern Ontario', '安大略省北部', 'オンタリオ州北部'], at: [-81.5, 48.6], distance: 1000, tilt: 0.6 },
  { id: 'eastern-quebec', name: ['Québec & Labrador', '魁北克与拉布拉多', 'ケベック州とラブラドール'], at: [-70, 50], distance: 1500, tilt: 0.55 },
  { id: 'atlantic', name: ['Atlantic Canada', '加拿大大西洋省份', '大西洋カナダ'], at: [-65.5, 46.3], distance: 750, tilt: 0.6 },
  { id: 'prairies', name: ['Prairies & Hudson Bay', '草原省份与哈德逊湾', '平原州とハドソン湾'], at: [-103, 53.5], distance: 2000, tilt: 0.55 },
  { id: 'pacific', name: ['Rockies & Pacific Coast', '落基山脉与太平洋沿岸', 'ロッキー山脈と太平洋岸'], at: [-122.5, 51.8], distance: 1300, tilt: 0.6 },
];

// By Statistics Canada's province codes.
export const areaNames = {
  10: ['Newfoundland and Labrador', '纽芬兰与拉布拉多省', 'ニューファンドランド・ラブラドール州'], 11: ['Prince Edward Island', '爱德华王子岛省', 'プリンスエドワードアイランド州'],
  12: ['Nova Scotia', '新斯科舍省', 'ノバスコシア州'], 13: ['New Brunswick', '新不伦瑞克省', 'ニューブランズウィック州'], 24: ['Québec', '魁北克省', 'ケベック州'],
  35: ['Ontario', '安大略省', 'オンタリオ州'], 46: ['Manitoba', '曼尼托巴省', 'マニトバ州'], 47: ['Saskatchewan', '萨斯喀彻温省', 'サスカチュワン州'],
  48: ['Alberta', '艾伯塔省', 'アルバータ州'], 59: ['British Columbia', '不列颠哥伦比亚省', 'ブリティッシュコロンビア州'], 60: ['Yukon', '育空地区', 'ユーコン準州'],
  61: ['Northwest Territories', '西北地区', 'ノースウエスト準州'], 62: ['Nunavut', '努纳武特地区', 'ヌナブト準州'],
};

export const figureText = {
  length: ['Railway with passenger service', '有客运服务的铁路', '旅客列車が走る鉄道'],
  stations: ['Stations and stops', '车站与站点', '駅・停留場'],
  lines: ['Passenger lines', '客运线路', '旅客路線'],
};

// The same station under the names of different operators.
export const stationAliases = {
  'via/Toronto': 'Toronto Union Station', 'go/Union Station': 'Toronto Union Station', 'up/Union Station': 'Toronto Union Station', 'osm/Toronto Union Station': 'Toronto Union Station',
  'via/Montréal': 'Montréal (Gare Centrale)', 'osm/Gare centrale de Montréal': 'Montréal (Gare Centrale)', 'osm/Gare Centrale': 'Montréal (Gare Centrale)',
  'exo/Gare Centrale': 'Montréal (Gare Centrale)',
  'via/Vancouver': 'Vancouver (Pacific Central)', 'osm/Vancouver Pacific Central': 'Vancouver (Pacific Central)',
  'via/Niagara Falls': 'Niagara Falls', 'up/Pearson Airport': 'Toronto Pearson Airport', 'osm/Saint-Lambert': 'Saint-Lambert',
};
// Stations of long-distance trains labelled from afar.
export const major = new Set(['Toronto Union Station', 'Montréal (Gare Centrale)', 'Vancouver (Pacific Central)', 'Ottawa', 'Québec', 'Halifax', 'Winnipeg', 'Edmonton', 'Jasper', 'Prince Rupert',
  'Churchill', 'Windsor', 'Moosonee', 'Schefferville', 'Sept-Îles', 'Moncton', 'Saskatoon', 'Senneterre', 'Jonquière', 'White River', 'Cochrane']);

export const view = {
  origin: [-97, 55], scale: [62, 100], grid: [0, 0], detail: 0.1, mobileSpan: 4700, near: { r1: 6000, r2: 700, r3: 90, dots: 300 },
  whole: { at: [-101, 50], distance: 4900, tilt: 0.5 }, start: { height: 4300, back: 2350 },
};

export const credits = '© OpenStreetMap contributors (ODbL 1.0) · Contains information licensed under the Open Government Licence – Canada: Statistics Canada, VIA Rail Canada';

const about = [
  '<p>This map shows the passenger trains that run in Canada: intercity and remote trains, the Canadian part of the three Amtrak routes, commuter and airport rail, and metro, light rail and streetcar lines. Lists that rank countries by railway length count freight railways too, and most of Canada’s railways carry only freight. Those are not drawn, so the length here is much shorter than in such lists.</p>' +
  '<p>Buses that replace trains, tourist and heritage trains, and lines not yet open are left out. In late December 2026 that includes the 503 and 508 streetcars, the Distillery branch of the 504, and the O-Train extension to Trim. Trains may be on diversion for track work. Railway that several services use counts once in the figures.</p>',
  '<p>本图展示在加拿大运行的客运列车：城际与偏远地区列车、三条 Amtrak 线路的加拿大段、通勤与机场铁路，以及地铁、轻轨和有轨电车。按铁路里程给各国排名时会计入货运铁路，而加拿大大部分铁路只跑货车。本图不画这些铁路，因此里程远小于排名中的数字。</p>' +
  '<p>不含替代列车的巴士、观光与保存铁路，以及尚未开通的线路。2026 年 12 月下旬，这包括 503、508 路有轨电车、504 路的 Distillery 支线，以及 O-Train 至 Trim 的延伸段。部分列车可能因施工改道。多条线路共用的铁路在统计中只计一次。</p>',
  '<p>カナダで運行する旅客列車の地図です。都市間・遠隔地列車、アムトラック3路線のカナダ国内区間、通勤・空港鉄道、地下鉄、ライトレール、路面電車を収録しています。鉄道延長の国別順位には貨物鉄道も含まれますが、カナダの鉄道の大半は貨物専用です。この地図には描いていないため、延長は順位の数字よりかなり短くなります。</p>' +
  '<p>列車代行バス、観光・保存鉄道、未開業の路線は含みません。2026年12月下旬の時点では、路面電車503・508系統、504系統のディスティラリー支線、Oトレインのトリム延伸が該当します。工事で迂回する列車もあります。複数の路線が使う鉄道は、集計では一度だけ数えます。</p>',
];
const link = (url, text) => `<a href="${url}">${text}</a>`;
const LINKS = {
  via: link('https://www.viarail.ca/en/developer-resources', 'VIA Rail Canada GTFS'), statcan: link('https://www150.statcan.gc.ca/n1/pub/23-26-0003/232600032025001-eng.htm', 'Statistics Canada, Canadian Public Transit Network Database'),
  ogl: link('https://open.canada.ca/en/open-government-licence-canada', 'Open Government Licence – Canada'), osm: link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors'),
  odbl: link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL 1.0'), border: link('https://geo.statcan.gc.ca/geo_wa/rest/services/2021', 'Statistics Canada, 2021 boundary files'),
};
const operators = [link('https://www.ontarionorthland.ca/en/travel/polar-bear-express-passenger-train', 'Ontario Northland'), link('https://www.tshiuetin.net/schedule/?lang=en', 'Tshiuetin'),
  link('https://www.amtrak.com/train-routes', 'Amtrak'), link('https://www.krcrail.ca/train-schedules', 'Keewatin Railway'), link('https://www.gotransit.com/en/service-updates', 'GO Transit'), link('https://www.ttc.ca/routes-and-schedules', 'TTC'),
  link('https://rem.info/en', 'REM')].join(' · ');
const sources = [
  `<ul><li>VIA Rail trains, stations and track: ${LINKS.via}, valid 2 November 2026 – 3 March 2027.</li><li>City and commuter lines: ${LINKS.statcan}, 2025 edition with timetables of January 2025.</li>` +
  `<li>Track and stops of other trains, of the Montréal Métro and of lines opened since January 2025: ${LINKS.osm}, 29 December 2026.</li><li>Outlines: ${LINKS.border}.</li><li>Services checked with operators: ${operators}.</li></ul>` +
  `<p>Statistics Canada and VIA Rail data: ${LINKS.ogl}. OpenStreetMap data and this map’s database: ${LINKS.odbl}. Station lists of city lines may miss small changes since January 2025. Drawn track is simplified to about 10 m.</p>`,
  `<ul><li>VIA Rail 列车、车站与线位：${LINKS.via}，有效期 2026 年 11 月 2 日至 2027 年 3 月 3 日。</li><li>城市与通勤线路：${LINKS.statcan}，2025 年版，采用 2025 年 1 月的时刻表。</li>` +
  `<li>其他列车、蒙特利尔地铁以及 2025 年 1 月后开通线路的线位与车站：${LINKS.osm}，2026 年 12 月 29 日。</li><li>轮廓：${LINKS.border}。</li><li>向运营方核对的服务：${operators}。</li></ul>` +
  `<p>加拿大统计局与 VIA Rail 数据：${LINKS.ogl}。OpenStreetMap 数据及本图数据库：${LINKS.odbl}。城市线路的车站可能未反映 2025 年 1 月后的小幅变动。线位简化误差约 10 米。</p>`,
  `<ul><li>VIA鉄道の列車・駅・線路：${LINKS.via}（2026年11月2日～2027年3月3日有効）。</li><li>都市・通勤路線：${LINKS.statcan}（2025年版、2025年1月の時刻表）。</li>` +
  `<li>その他の列車、モントリオール地下鉄、2025年1月以降に開業した路線の線路と駅：${LINKS.osm}（2026年12月29日）。</li><li>輪郭：${LINKS.border}。</li><li>運行を確認した事業者：${operators}。</li></ul>` +
  `<p>カナダ統計局とVIA鉄道のデータ：${LINKS.ogl}。OpenStreetMapのデータとこの地図のデータベース：${LINKS.odbl}。都市路線の駅には2025年1月以降の小さな変更が反映されていない場合があります。線路は約10mの精度に簡略化しています。</p>`,
];
const titles = ['Canada', '加拿大', 'カナダ'], subtitles = [
  'Use the layers to explore VIA Rail and other long-distance trains, commuter rail, and the metros, light rail and streetcars of seven urban areas.',
  '用图层查看 VIA Rail 等长途列车、通勤铁路，以及七个都市区的地铁、轻轨和有轨电车。',
  'レイヤーを切り替えて、VIA鉄道などの長距離列車、通勤鉄道、7都市圏の地下鉄・ライトレール・路面電車を見られます。',
];

export const textFor = (i, used) => ({
  title: titles[i], subtitle: subtitles[i], about: about[i], sources: sources[i], footer: credits,
  ui: i ? Object.fromEntries(Object.entries(layerText).map(([k, v]) => [k, v[i - 1]])) : {},
  places: i ? Object.fromEntries(cities.filter(c => Object.values(used).some(s => s.city === c[0])).map(c => [c[0], c[i]])) : {},
  systems: i ? Object.fromEntries(Object.values(used).map(s => [s.name, systemText[s.name][i - 1]])) : {},
});
