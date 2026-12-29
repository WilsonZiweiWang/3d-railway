// The words of the Germany map in English, Chinese and Japanese. Lists of three are in that order.
export const LANGUAGES = ['en', 'zh', 'ja'];
const pick = (list, lang) => list[LANGUAGES.indexOf(lang)];

export const title = ['Passenger rail network of Germany', '德国客运铁路网', 'ドイツの旅客鉄道網'];
export const subtitle = ['Use the layers to explore ICE and other long-distance trains, regional trains, S-Bahn, U-Bahn and trams.',
  '使用图层浏览ICE等长途列车、区域列车、城市快铁、地铁和有轨电车。', 'レイヤーを切り替えて、ICEなどの長距離列車、地域列車、Sバーン、Uバーン、路面電車を見ることができます。'];
export const asOf = ['Timetable of 26 December 2026.', '时刻表日期：2026年12月26日。', '2026年12月26日時点の時刻表。'];
export const areaWords = { label: ['State…', '联邦州…', '州…'], aria: ['Fly to a state', '飞往联邦州', '州へ移動'] };
export const layers = {
  icr: { name: ['Intercity & night trains', '城际和夜间列车', '都市間・夜行列車'], kind: ['Intercity rail', '城际铁路', '都市間鉄道'] },
  cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
};
export const categories = {
  longDistance: ['Long-distance trains', '长途列车', '長距離列車'], regional: ['Regional trains', '区域列车', '地域列車'],
  sbahn: ['S-Bahn', '城市快铁', 'Sバーン'], metro: ['U-Bahn and Stadtbahn', '地铁和轻轨', 'Uバーン・シュタットバーン'],
  tram: ['Tram and light rail', '有轨电车', '路面電車・ライトレール'],
};
export const figures = {
  long: ['Long-distance route length', '长途列车线路长度', '長距離列車の路線延長'], regional: ['Regional route length', '区域列车线路长度', '地域列車の路線延長'],
  sbahn: ['S-Bahn route length', '城市快铁线路长度', 'Sバーンの路線延長'], urban: ['U-Bahn, Stadtbahn and tram route length', '地铁、轻轨和有轨电车线路长度', 'Uバーン・シュタットバーン・路面電車の路線延長'],
  length: ['Route length on this map', '本图线路长度', '地図上の路線延長'], lines: ['Lines on this map', '本图线路数', '地図上の路線数'], stations: ['Stations and stops on this map', '本图车站数', '地図上の駅・停留所数'],
};
export const operator = ['Operator: ', '运营方：', '運行事業者：'];

export const about = [
  '<p>This map shows the routes of scheduled public passenger trains, S-Bahn, U-Bahn and trams in Germany. It leaves out tracks used only by freight. International trains are drawn as far as the border.</p>',
  '<p>本图显示德国境内按时刻表运行的公共客运列车、城市快铁、地铁和有轨电车的线路，不含仅供货运使用的轨道。国际列车只画到边境。</p>',
  '<p>ドイツ国内で時刻表に基づいて運行される旅客列車、Sバーン、Uバーン、路面電車の経路を示します。貨物専用の線路は含みません。国際列車は国境までを描いています。</p>',
];
export const footer = ['Timetable: DELFI/GTFS.DE (CC BY 4.0) · Routes: © OpenStreetMap contributors via GTFS.DE (ODbL 1.0) · Outlines: Natural Earth',
  '时刻表：DELFI/GTFS.DE（CC BY 4.0）· 线路：© OpenStreetMap贡献者，经GTFS.DE（ODbL 1.0）· 轮廓：Natural Earth',
  '時刻表：DELFI/GTFS.DE（CC BY 4.0）· 経路：© OpenStreetMap contributors、GTFS.DE経由（ODbL 1.0）· 輪郭：Natural Earth'];

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const percent = ({ eligible, represented }) => (Math.floor(represented / eligible * 1000) / 10).toFixed(1) + '%';
const link = (href, text) => `<a href="${href}">${text}</a>`;

export function sourcesFor(lang, report) {
  const say = (...list) => pick(list, lang), stop = say('. ', '。', '。');
  const rows = Object.entries(report.categories).filter(([, count]) => count.eligible)
    .map(([key, count]) => `<li>${pick(categories[key], lang)}${say(': ', '：', '：')}${percent(count)} (${count.represented} / ${count.eligible})</li>`).join('');
  const gaps = [...new Set(report.unmatched.map(({ category, label, place }) => `${label}${place ? ` (${place})` : ''}`))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const ccby = link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), odbl = link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL 1.0');
  const osm = link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'), gtfs = link('https://www.gtfs.de/en/feeds/', 'GTFS.DE');
  return [
    `<h3>${say('Coverage', '覆盖范围', '収録範囲')}</h3>`,
    `<p>${say('Coverage is measured against the nationwide timetable of 26 December 2026, for services running from then until 25 January 2027. A pattern is one line with one sequence of stops; both directions count once. Share of patterns drawn in full inside Germany:',
      '覆盖率以2026年12月26日的全国时刻表为基准，统计当日至2027年1月25日运行的班次。同一线路、同一停站顺序算作一种运行模式，往返只计一次。德国境内完整绘出的运行模式比例：',
      '収録率は2026年12月26日の全国時刻表を基準とし、同日から2027年1月25日までの運行を対象とします。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。ドイツ国内の全区間を描けたパターンの割合：')}</p><ul>${rows}</ul>`,
    `<p>${say('Germany was chosen from a ranking of countries by total railway length, which counts freight lines. This map covers passenger services only, so its lengths are not comparable with that ranking.',
      '选择德国的依据是各国铁路总里程排名，该排名包含货运线路。本图只收录客运服务，因此图中的长度不能与该排名比较。',
      'ドイツは鉄道総延長の国別順位から選びました。その順位は貨物線を含みます。この地図は旅客列車だけを対象とするため、延長をその順位と比べることはできません。')}</p>`,
    `<h3>${say('Known gaps', '已知缺漏', '既知の欠落')}</h3>`,
    `<p>${say('Services that do not run in those weeks, such as seasonal trains, are missing. So are the Wuppertal suspension railway, funiculars, airport people movers, the Dortmund H-Bahn, the Stuttgart rack railway, car shuttle trains and excursion trains. The timetable has no trains for the Schöneiche (88) and Woltersdorf (87) trams near Berlin, or for Basel tram 8 to Weil am Rhein. Closures and diversions in the timetable show as they ran.',
      '在此期间不运行的服务（如季节性列车）未收录。伍珀塔尔悬挂铁路、缆索铁路、机场旅客捷运、多特蒙德H-Bahn悬挂列车、斯图加特齿轨铁路、汽车运输列车和观光列车也未收录。时刻表缺少柏林附近的舍内谢（88路）和沃尔特斯多夫（87路）有轨电车，以及通往莱茵河畔魏尔的巴塞尔8路有轨电车。时刻表中的停运和改道按实际运行显示。',
      'この期間に運行しない列車（季節列車など）は含みません。ヴッパータール空中鉄道、ケーブルカー、空港内の旅客輸送システム、ドルトムントのHバーン、シュトゥットガルトのラック式鉄道、カートレイン、観光列車も対象外です。ベルリン近郊のシェーンアイヒェ（88系統）とヴォルタースドルフ（87系統）の路面電車と、ヴァイル・アム・ラインへ向かうバーゼルの路面電車8系統は時刻表に収録されていません。時刻表にある運休や迂回はそのまま反映しています。')}</p>`,
    gaps.length ? `<p>${say('For these lines, some patterns have a gap in the source shape or stops out of order. Only the supported track is drawn, with no invented links: ',
      '以下线路的部分运行模式在来源线形中存在断点或停站顺序不符，仅绘出有依据的轨道，不补画连接：', '次の路線では、一部のパターンで元の線形に途切れがあるか、停車順が合いません。根拠のある線路だけを描き、つなぎ目は補っていません：')}${escape(gaps.join(say(', ', '、', '、')))}${stop.trim()}</p>` : '',
    `<p>${say('The timetable files many Nuremberg bus lines, and a few buses elsewhere, as trams or trains. These were left out. Light rail that uses tunnels is listed under U-Bahn and Stadtbahn where the timetable does so.',
      '时刻表把纽伦堡的许多公交线路以及其他地方的少数公交线路归为有轨电车或火车，这些已排除。时刻表归入地铁类的轻轨，本图也列入“地铁和轻轨”。',
      '時刻表ではニュルンベルクの多くのバス路線と他地域の一部のバスが路面電車や鉄道に分類されているため、除外しました。時刻表が地下鉄に分類するライトレールは「Uバーン・シュタットバーン」に入れています。')}</p>`,
    `<h3>${say('How routes are drawn', '线路绘制方式', '経路の描き方')}</h3>`,
    `<p>${say('Each route follows the shape that the source gives for that train. Tracks side by side are drawn as one line and slightly simplified. Stops sit on the drawn line, up to 300 m from the published station point. Near the border, track can pass the simplified country outline. Station names are as published, without notes about platforms.',
      '每条线路采用来源为该班次提供的线形。并行轨道合并为一条线并略作简化。车站标在绘出的线路上，与公布的站点位置最多相差300米。边境附近的轨道可能略微超出简化的国界轮廓。站名按原文显示，省略站台说明。',
      '各経路は、元データがその列車に与える線形に従います。並行する線路は1本にまとめ、少し簡略化しています。駅は描いた線の上に置き、公表された駅の位置から最大300 m離れます。国境付近では、簡略化した国の輪郭を線路が越えることがあります。駅名は公表どおりで、のりばの注記は省いています。')}</p>`,
    `<h3>${say('Credits', '数据来源', '出典')}</h3>`,
    `<ul><li>${say('Timetable: DELFI e.V. via ', '时刻表：DELFI e.V.，经', '時刻表：DELFI e.V.、')}${gtfs}, ${ccby}${say('; filtered and regrouped', '；经筛选和重新归类', '；抽出・再分類')}</li>`
      + `<li>${say('Route shapes and national border: © ', '线形和国界：© ', '線形と国境：© ')}${osm} contributors${say(', shapes via GTFS.DE', '，线形经GTFS.DE', '、線形はGTFS.DE経由')}, ${odbl}</li>`
      + `<li>${say('State outlines: ', '各州轮廓：', '州の輪郭：')}${link('https://www.naturalearthdata.com/', 'Natural Earth')}${say(', public domain', '，公有领域', '、パブリックドメイン')}</li></ul>`,
    `<p>${say('The Germany map data is available under ', '德国地图数据按以下许可提供：', 'ドイツの地図データの利用条件：')}${odbl}${stop.trim()}</p>`,
  ].join('');
}
