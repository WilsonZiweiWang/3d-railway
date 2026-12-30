// The words of the France map in English, Chinese and Japanese. Lists of three are in that order.
export const LANGUAGES = ['en', 'zh', 'ja'];
const pick = (list, lang) => list[LANGUAGES.indexOf(lang)];

export const title = ['Passenger rail network of France', '法国客运铁路网', 'フランスの旅客鉄道網'];
export const subtitle = ['Mainland France and Corsica: TGV and other long-distance trains, regional trains, RER, metros and trams.',
  '法国本土和科西嘉：TGV等长途列车、区域列车、RER、地铁和有轨电车。', 'フランス本土とコルシカ：TGVなどの長距離列車、地域列車、RER、メトロ、トラム。'];
export const asOf = ['Timetables of 29 December 2026.', '时刻表日期：2026年12月29日。', '2026年12月29日時点の時刻表。'];
export const areaWords = { label: ['Region…', '大区…', '地域圏…'], aria: ['Fly to a region', '飞往大区', '地域圏へ移動'] };
export const layers = {
  icr: { name: ['Intercity & night trains', '城际和夜间列车', '都市間・夜行列車'], kind: ['Intercity rail', '城际铁路', '都市間鉄道'] },
  cr: { name: ['Regional rail (TER)', '区域铁路（TER）', '地域鉄道（TER）'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
};
export const categories = {
  highSpeed: ['High-speed trains', '高速列车', '高速列車'], intercity: ['Intercity and night trains', '城际和夜间列车', '都市間・夜行列車'], regional: ['Regional trains', '区域列车', '地域列車'],
  suburban: ['RER, Transilien and Léman Express', 'RER、Transilien和莱芒湖快铁', 'RER・トランシリアン・レマン・エクスプレス'], metro: ['Metro', '地铁', 'メトロ'], tram: ['Tram and light rail', '有轨电车和轻轨', 'トラム・ライトレール'],
};
export const figures = {
  long: ['Long-distance route length', '长途列车线路长度', '長距離列車の路線延長'], regional: ['Regional route length', '区域列车线路长度', '地域列車の路線延長'],
  suburban: ['RER, Transilien and Léman Express route length', 'RER、Transilien和莱芒湖快铁线路长度', 'RER・トランシリアン・レマン・エクスプレスの路線延長'],
  urban: ['Metro and tram route length', '地铁和有轨电车线路长度', 'メトロ・トラムの路線延長'],
  length: ['Route length on this map', '本图线路长度', '地図上の路線延長'], lines: ['Lines on this map', '本图线路数', '地図上の路線数'], stations: ['Stations and stops on this map', '本图车站数', '地図上の駅・停留所数'],
};
export const operator = ['Operator: ', '运营方：', '運行事業者：'];

export const about = [
  '<p>This map shows the routes of scheduled public passenger trains, metros and trams in mainland France and Corsica. France’s overseas territories are not covered. It leaves out tracks used only by freight. International trains are drawn as far as the border, on both sides of Monaco.</p>',
  '<p>本图显示法国本土和科西嘉按时刻表运行的公共客运列车、地铁和有轨电车的线路，不包括法国海外领土，也不含仅供货运使用的轨道。国际列车只画到边境，经过摩纳哥的列车在其两侧断开。</p>',
  '<p>フランス本土とコルシカで時刻表に基づいて運行される旅客列車、メトロ、トラムの経路を示します。海外領土は対象外です。貨物専用の線路は含みません。国際列車は国境までを描き、モナコの区間は両側で途切れます。</p>',
];
export const footer = ['Timetables: SNCF Voyageurs and city operators (ODbL, Licence Ouverte) · Track: © OpenStreetMap contributors (ODbL 1.0) · Neighbours: Natural Earth',
  '时刻表：SNCF Voyageurs和各城市运营方（ODbL、Licence Ouverte）· 轨道：© OpenStreetMap贡献者（ODbL 1.0）· 邻国轮廓：Natural Earth',
  '時刻表：SNCF Voyageursと各都市の事業者（ODbL、Licence Ouverte）· 線路：© OpenStreetMap contributors（ODbL 1.0）· 隣国の輪郭：Natural Earth'];

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const percent = ({ eligible, represented }) => (Math.floor(represented / eligible * 1000) / 10).toFixed(1) + '%';
const link = (href, text) => `<a href="${href}">${text}</a>`;
const LICENCES = {
  'ODbL 1.0': 'https://opendatacommons.org/licenses/odbl/1-0/', 'Licence Ouverte 1.0': 'https://www.data.gouv.fr/fr/licences', 'Licence Ouverte 2.0': 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/',
};

// report: from the build. downloads: the pinned sources that the map is made from.
export function sourcesFor(lang, report, downloads) {
  const say = (...list) => pick(list, lang), stop = say('. ', '。', '。').trim();
  const rows = Object.entries(report.categories).filter(([, count]) => count.eligible)
    .map(([key, count]) => `<li>${pick(categories[key], lang)}${say(': ', '：', '：')}${percent(count)} (${count.represented} / ${count.eligible})</li>`).join('');
  const gaps = [...new Set(report.unmatched.map(({ name }) => name))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const osm = link('https://www.openstreetmap.org/copyright', 'OpenStreetMap');
  const credit = Object.keys(LICENCES).map(licence => `<li>${downloads.filter(source => source.use === 'timetable' && source.licence === licence).map(({ producer, page, updated }) => link(page, escape(producer)) + ` (${updated})`).join(say(', ', '、', '、'))} — ${link(LICENCES[licence], licence)}</li>`).join('');
  return [
    `<h3>${say('Coverage', '覆盖范围', '収録範囲')}</h3>`,
    `<p>${say('The map covers mainland France and Corsica only. France’s overseas territories are not covered.', '本图仅包括法国本土和科西嘉，不包括法国海外领土。', '対象はフランス本土とコルシカのみで、海外領土は含みません。')}</p>`,
    `<p>${say('Coverage is measured against operators’ timetables for 29 December 2026 to 24 January 2027. A pattern is one line with one sequence of stops; both directions count once. Share of patterns drawn in full inside France:',
      '覆盖率以各运营方2026年12月29日至2027年1月24日的时刻表为基准。同一线路、同一停站顺序算作一种运行模式，往返只计一次。法国境内完整绘出的运行模式比例：',
      '収録率は2026年12月29日から2027年1月24日までの各事業者の時刻表を基準とします。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。フランス国内の全区間を描けたパターンの割合：')}</p><ul>${rows}</ul>`,
    `<h3>${say('Known gaps', '已知缺漏', '既知の欠落')}</h3>`,
    `<p>${say('Left out: funiculars, cable cars, trolleybuses, bus rapid transit, coaches, trains that run only in winter or summer, tourist railways and lines not yet open. Services that do not run in those weeks are missing, and closures and diversions in the timetable show as they ran. Corsica follows its railway’s winter 2027 timetable.',
      '未收录：缆索铁路、缆车、无轨电车、快速公交、长途客车、仅在冬季或夏季运行的列车、观光铁路以及尚未开通的线路。在上述日期内不运行的列车未收录，时刻表中的停运和改道按实际运行显示。科西嘉采用当地铁路2027年冬季时刻表。',
      '対象外：ケーブルカー、ロープウェイ、トロリーバス、BRT、代行・連絡バス、冬季または夏季のみの列車、観光鉄道、未開業の路線。この期間に走らない列車は含まず、時刻表にある運休や迂回はそのまま反映しています。コルシカは現地鉄道の2027年冬の時刻表によります。')}</p>`,
    gaps.length ? `<p>${say('Some stopping patterns of these lines could not be placed on the track with certainty and are not drawn separately; their lines are shown by their other patterns: ',
      '以下线路的部分停站模式无法可靠地对应到轨道，未单独绘出，线路由其他模式表示：', '次の路線では、一部の停車パターンを線路に確実に対応させられず、個別には描いていません。路線は他のパターンで示しています：')}${escape(gaps.join(say(', ', '、', '、')))}${stop}</p>` : '',
    `<h3>${say('How routes are drawn', '线路绘制方式', '経路の描き方')}</h3>`,
    `<p>${say('Each route is the quickest one over mapped track between the timetable’s stops, checked for detours and against the scheduled time. Where a train could take more than one track, the drawn one is likely but not confirmed by the operator. Tracks side by side are drawn as one line and slightly simplified. Stops sit on the drawn line. Station names are those of the timetable.',
      '每条线路是时刻表各站之间沿已测绘轨道的最快路径，并检查了绕行和运行时间。列车可能经由多条轨道时，图中为最可能的一条，未经运营方确认。并行轨道合并为一条线并略作简化。车站标在绘出的线路上，站名按时刻表显示。',
      '各経路は、時刻表の停車駅の間を地図上の線路で結ぶ最速の経路で、遠回りと所要時間を確認しています。複数の線路を通りうる場合は可能性の高いものを描いており、事業者の確認は得ていません。並行する線路は1本にまとめ、少し簡略化しています。駅は描いた線の上に置き、駅名は時刻表どおりです。')}</p>`,
    `<p>${say('Paris Métro and trams, Lyon’s metro and trams, the cross-border trams at Basel and Annemasse, and Chemins de fer de Provence have no timetable with an open licence. Their stops and track come from OpenStreetMap. The stops were checked against operators’ or cities’ own information, except those of Chemins de fer de Provence, which are not confirmed.',
      '巴黎地铁和有轨电车、里昂地铁和有轨电车、巴塞尔和安纳马斯的跨境有轨电车以及普罗旺斯铁路没有采用开放许可的时刻表。其车站和轨道来自OpenStreetMap，停站已对照运营方或城市的信息核对，但普罗旺斯铁路的停站未经确认。',
      'パリのメトロとトラム、リヨンのメトロとトラム、バーゼルとアヌマスの越境トラム、プロヴァンス鉄道には、オープンライセンスの時刻表がありません。停留所と線路はOpenStreetMapによるもので、停車駅は事業者または都市の情報と照合しましたが、プロヴァンス鉄道の停車駅は未確認です。')}</p>`,
    `<h3>${say('Credits', '数据来源', '出典')}</h3>`,
    `<ul>${credit}<li>${say('Track, borders, regions and some stops: © ', '轨道、国界、大区和部分车站：© ', '線路・国境・地域圏・一部の停留所：© ')}${osm} contributors, ${link(LICENCES['ODbL 1.0'], 'ODbL 1.0')}</li>`
      + `<li>${say('Outlines of neighbouring countries: ', '邻国轮廓：', '隣国の輪郭：')}${link('https://www.naturalearthdata.com/', 'Natural Earth')}${say(', public domain', '，公有领域', '、パブリックドメイン')}</li></ul>`,
    `<p>${say('The timetables were filtered, regrouped and matched to track. The France map data is available under ', '时刻表经筛选、重新归类并与轨道匹配。法国地图数据按以下许可提供：', '時刻表は抽出・再分類し、線路に対応させました。フランスの地図データの利用条件：')}${link(LICENCES['ODbL 1.0'], 'ODbL 1.0')}${stop}</p>`,
  ].join('');
}
