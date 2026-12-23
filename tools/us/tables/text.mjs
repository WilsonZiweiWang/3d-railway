// The words of the map in English, Chinese and Japanese, and its key figures.
import { lengthOf, nearest } from '../../routes/geo.mjs';
import { boxOf, insideOf, within } from '../../routes/land.mjs';
import { isCity } from '../routes.mjs';
import { buildings } from './building.mjs';
import { lines } from './lines.mjs';
import { nameOf } from './names.mjs';
import { kilometres, sentences, TRANSIT_MAP } from './notes.mjs';
import { systems } from './systems.mjs';

export const title = { en: 'Rail network of the United States', zh: '美国铁路网', ja: 'アメリカの鉄道網' };
export const subtitle = {
  en: 'Use the layers to explore the Acela, Amtrak and other intercity trains, commuter rail, metros, trams and lines under construction.',
  zh: '分层查看Acela高速列车、美铁等城际列车、通勤铁路、地铁与有轨电车，以及在建线路。',
  ja: '高速列車Acela、アムトラックなどの都市間列車、通勤鉄道、地下鉄・路面電車、建設中の路線を層ごとに表示できます。',
};
export const asOf = { en: 'Network as of 22 December 2026.', zh: '截至2026年12月22日。', ja: '2026年12月22日現在。' };

export const layers = {
  hsr: { en: 'High-speed rail', zh: '高速铁路', ja: '高速鉄道' },
  cr: { en: 'Amtrak & other intercity rail', zh: '美铁及其他城际铁路', ja: 'アムトラック・その他の都市間鉄道' },
  icr: { en: 'Commuter & regional rail', zh: '通勤与区域铁路', ja: '通勤・地域鉄道' },
  met: { en: 'Metro & tram', zh: '地铁与有轨电车', ja: '地下鉄・路面電車' },
  uc: { en: 'Under construction', zh: '在建线路', ja: '建設中' },
};
// The kinds of building.mjs.
export const buildingKinds = {
  'High-speed rail': layers.hsr,
  'Intercity rail': { en: 'Intercity rail', zh: '城际铁路', ja: '都市間鉄道' },
  'Commuter rail': { en: 'Commuter rail', zh: '通勤铁路', ja: '通勤鉄道' },
  Subway: { en: 'Subway', zh: '地铁', ja: '地下鉄' },
  Metro: { en: 'Metro', zh: '地铁', ja: '都市鉄道' },
  'Light rail': { en: 'Light rail', zh: '轻轨', ja: 'ライトレール' },
  Streetcar: { en: 'Streetcar', zh: '有轨电车', ja: '路面電車' },
  'People mover': { en: 'People mover', zh: '旅客捷运', ja: '旅客輸送システム' },
};

// The names are Wikidata's labels, Q678233, Q1297, Q213205 and Q844837. at, distance and tilt: the camera. area: a closed ring round
// what the figures of the region count; Washington to Boston it follows the corridor.
const box = (w, s, e, n) => [[w, s], [w, n], [e, n], [e, s], [w, s]];
export const regions = [
  {
    id: 'northeast', name: { en: 'Northeast Corridor', zh: '东北走廊', ja: '北東回廊' }, at: [-74.2, 40.6], distance: 650, tilt: 0.72,
    area: [
      [-77.3, 38.7], [-77.3, 39.2], [-76.7, 39.55], [-75.6, 40.2], [-74.4, 41], [-73.2, 41.5], [-71.6, 42.6], [-70.8, 42.6], [-70.8, 42.1], [-71.2, 41.4],
      [-72.9, 41.05], [-73.6, 40.5], [-74.6, 39.9], [-75.4, 39.5], [-76.3, 39.1], [-76.7, 38.7], [-77.3, 38.7],
    ],
  },
  { id: 'chicago', name: { en: 'Chicago', zh: '芝加哥', ja: 'シカゴ' }, at: [-87.8, 41.85], distance: 190, tilt: 0.72, area: box(-88.8, 41.3, -87.2, 42.65) },
  { id: 'bayarea', name: { en: 'San Francisco Bay Area', zh: '旧金山湾区', ja: 'サンフランシスコ・ベイエリア' }, at: [-122.2, 37.8], distance: 230, tilt: 0.72, area: box(-123.2, 36.9, -121.5, 38.9) },
  { id: 'socal', name: { en: 'Southern California', zh: '南加利福尼亚州', ja: '南カリフォルニア' }, at: [-117.8, 33.7], distance: 330, tilt: 0.72, area: box(-120.7, 32.5, -116, 34.95) },
];

const labels = {
  length: { en: 'Route length on this map, shared track counted once per layer', zh: '本图所示线路总长（共用轨道每层只计一次）', ja: 'この地図上の路線延長（共用区間は層ごとに一度だけ計算）' },
  lines: { en: 'Lines on this map', zh: '本图所示线路数', ja: 'この地図上の路線数' },
  stations: { en: 'Stations on this map', zh: '本图所示车站数', ja: 'この地図上の駅・停留場数' },
  none: { en: 'No passenger rail in service on this map', zh: '本图未显示运营中的客运铁路', ja: 'この地図上に営業中の旅客鉄道はありません' },
};

const CHUNK = 500;           // metres: track is shared out among the states in pieces no longer than this
function chunksOf(points) {
  return points.slice(1).flatMap((b, i) => {
    const a = points[i], metres = lengthOf([a, b]), parts = Math.max(1, Math.ceil(metres / CHUNK));
    return Array.from({ length: parts }, (_, k) => {
      const t = (k + 0.5) / parts;
      return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], metres: metres / parts };
    });
  });
}

// The key figures: {all, <region id>, 'p-' + state, 'c-' + system}, each a list of rows [value, colour, {en, zh, ja}]; the page finds the
// translation of a row by its English text. Lines being built don't count; suspended lines do.
// entries: as routesFor had them, by number. stretches: routesFor's. places: placesFor's. areas: [{name, rings}] with the states' outlines.
// Everything in its true place, that is before the insets are moved.
export function figures({ entries, stretches, places, areas, regions: list = regions }) {
  const open = i => entries[i].type !== 'uc' && !entries[i].becomes;
  const states = areas.map(({ name, rings }) => ({ name, parts: rings.map(ring => ({ box: boxOf(ring), holds: insideOf(ring), ring })) }));
  const stateAt = at => states.find(s => s.parts.some(p => within(at, p.box) && p.holds(at)))?.name;
  const nearestState = at => states.reduce((best, s) => {
    const metres = Math.min(...s.parts.map(p => nearest(at, p.ring).metres));
    return metres < best.metres ? { name: s.name, metres } : best;
  }, { metres: Infinity }).name;

  const track = stretches.map(({ services, points }) => ({ lines: services.filter(open), metres: lengthOf(points), chunks: chunksOf(points) })).filter(t => t.lines.length);
  for (const { chunks } of track) {
    // Track on a bridge or beside a simplified coast is in no outline: it goes with the state before it, or else after it.
    chunks.forEach((c, i) => { c.state = stateAt(c.at) ?? chunks[i - 1]?.state; });
    for (let i = chunks.length - 1; i >= 0; i--) chunks[i].state ??= chunks[i + 1]?.state ?? nearestState(chunks[i].at);
  }
  const stations = Object.values(places).map(p => ({ at: p.at, lines: p.lines.filter(open) })).filter(p => p.lines.length);
  for (const s of stations) s.state = stateAt(s.at) ?? nearestState(s.at);

  const whole = metres => Math.round(metres / 1000).toLocaleString('en-US');
  const rows = (length, lines, count, system) => [
    [`${length} km`, system ?? 'pink', labels.length], [lines.toLocaleString('en-US'), system ?? 'sky', labels.lines], [count.toLocaleString('en-US'), system ?? 'sky', labels.stations],
  ];
  // What lies in one place: `here` tells it of a chunk of track or a station.
  const inside = here => {
    const lines = new Set();
    let metres = 0;
    for (const t of track) for (const c of t.chunks) if (here(c)) { metres += c.metres; for (const i of t.lines) lines.add(i); }
    const count = stations.filter(here).length;
    return lines.size ? rows(whole(metres), lines.size, count) : [['0', 'sky', labels.none]];
  };

  const result = { all: rows(whole(track.reduce((sum, t) => sum + t.metres, 0)), entries.filter((_, i) => open(i)).length, stations.length) };
  for (const { id, area } of list) { const holds = insideOf(area); result[id] = inside(({ at }) => holds(at)); }
  for (const { name } of areas) result['p-' + name] = inside(({ state }) => state === name);
  for (const key of Object.keys(systems)) {
    const own = i => entries[i].type === key && open(i), lines = entries.filter((_, i) => own(i)).length;
    if (lines) result['c-' + key] = rows(kilometres(track.filter(t => t.lines.some(own)).reduce((sum, t) => sum + t.metres, 0)), lines, stations.filter(s => s.lines.some(own)).length, key);
  }
  return result;
}

export const about = {
  en: `<h3>Reading the map</h3>
<p>The layers separate the Acela, Amtrak and other intercity trains, commuter and regional rail, metros and trams, and lines under construction. Subways, light rail, streetcars, monorails, cable cars, inclines and city people movers are all under Metro &amp; tram, one system for each operator and mode in a city, each with its own colour. The moving trains are illustrations, not a timetable or live service information.</p>
<p>Track that several lines of one layer share is drawn once in that layer, and pointing at it names every line on it. Where lines of different layers share track, each layer has its own copy.</p>
<p>Alaska, Hawaii and Puerto Rico have been moved into frames beside the mainland. They are drawn at the mainland’s scale, so sizes can be compared; their lengths were measured before the move.</p>
<h3>How routes were chosen</h3>
<p>We compared federal data with OpenStreetMap: the National Transit Map, the Amtrak Routes and the North American Rail Network. Metro and tram lines generally follow OpenStreetMap. Other lines generally follow the federal rail network, unless it lacks the track, stays more than 30 m from OpenStreetMap for over 500 m, or is more than 100 m away somewhere; then they follow OpenStreetMap. Some lines are missing from the federal data and come from OpenStreetMap alone.</p>
<p>The comparison shows where the two sources disagree. It cannot show which source is right, especially in tunnels. Routes are simplified, and state outlines are simplified and approximate.</p>
<h3>What is included</h3>
<p>The map shows public passenger services that run all year. Lines suspended but not formally ended stay on the map, and their notes say so. Dashed lines are projects whose construction has started and whose route is in OpenStreetMap; opening dates can change.</p>
<p>Left out are freight lines, heritage, tourist and seasonal lines, trains that run only for events, people movers inside airports, and proposed lines. A people mover that links an airport with a public rail station outside it is included. Trains to Canada are drawn only as far as their last station in the United States; nothing is drawn in Canada or Mexico.</p>
<h3>Figures and names</h3>
<p>Lengths measure the routes drawn on this map, not official distances. In the figures, shared track counts once per layer, and a station counts once however many lines stop there. Suspended lines count; lines under construction do not. The figures of a region cover everything inside an area drawn around it, and those of a state everything inside its outline.</p>
<p>Station names stay in English in every language. Names of lines, systems and places in Chinese and Japanese come from Wikidata, with corrections; where it has none, the English name stays. No native speaker has checked the Chinese or Japanese text.</p>`,
  zh: `<h3>如何读图</h3>
<p>本图分层显示Acela、美铁及其他城际列车、通勤与区域铁路、地铁与有轨电车，以及在建线路。地铁、轻轨、有轨电车、单轨电车、缆车、斜坡缆车和城市旅客捷运都归入“地铁与有轨电车”，同一城市中每个运营单位的每种交通方式各为一个系统，并按系统分色。列车动画仅供示意，不代表时刻表或实时运行情况。</p>
<p>同一层中多条线路共用的轨道在该层只绘制一次，指向该段轨道即可看到所有使用它的线路。不同层的线路共用轨道时，每层各绘一份。</p>
<p>阿拉斯加、夏威夷和波多黎各已移到本土旁边的方框内，比例尺与本土相同，可以直接比较大小；其线路长度在移动前量取。</p>
<h3>如何选择线路走向</h3>
<p>我们将联邦数据（National Transit Map、Amtrak Routes和North American Rail Network）与OpenStreetMap作了比对。地铁和有轨电车通常采用OpenStreetMap。其他线路通常采用联邦铁路网数据；如果其中缺少该段轨道，或与OpenStreetMap相距超过30米且连续超过500米，或某处相距超过100米，则采用OpenStreetMap。部分线路不在联邦数据中，仅来自OpenStreetMap。</p>
<p>比对只能找出两种数据的差异，不能说明哪一种正确，尤其是在隧道内。线路经过简化，各州轮廓也经过简化，仅为近似。</p>
<h3>收录范围</h3>
<p>本图显示全年运行的公共客运服务。停运但尚未正式终止的线路仍保留在图中，并在说明中注明。虚线表示已经动工且OpenStreetMap中有走向的项目，开通时间可能调整。</p>
<p>本图不包括货运线路，历史保存、观光和季节性线路，仅在活动期间运行的列车，机场内部的旅客捷运，以及规划中的线路。连接机场与机场外公共铁路车站的旅客捷运则包括在内。开往加拿大的列车只绘制到美国境内的最后一站，加拿大和墨西哥境内不绘制任何线路。</p>
<h3>数据与名称</h3>
<p>长度按本图所示线路测量，并非官方里程。统计时，共用轨道每层只计一次，多条线路共用的车站只算一站。统计包括停运线路，不包括在建线路。区域数据统计该区域周围所划范围内的全部内容，各州数据统计州轮廓内的全部内容。</p>
<p>车站名称在各语言中均保留英文。线路、系统和地点的中文与日文名称来自Wikidata，并经修正；没有相应名称时保留英文。中文和日文文本均未经母语人士校对。</p>`,
  ja: `<h3>地図の見方</h3>
<p>Acela、アムトラックなどの都市間列車、通勤・地域鉄道、地下鉄・路面電車、建設中の路線を別々の層で表示しています。地下鉄、ライトレール、路面電車、モノレール、ケーブルカー、インクライン、市内の旅客輸送システムはすべて「地下鉄・路面電車」に含め、都市ごとに事業者と種別で一つのシステムとし、それぞれ色を分けています。列車の動きはイメージで、時刻表や実際の運行状況を示すものではありません。</p>
<p>同じ層の複数の路線が共用する線路は、その層で一度だけ描いています。線路を指すと、そこを走るすべての路線名が出ます。異なる層の路線が線路を共用する場合は、層ごとに描いています。</p>
<p>アラスカ、ハワイ、プエルトリコは本土の横の枠に移しました。縮尺は本土と同じなので大きさを比べられます。延長は移す前に測りました。</p>
<h3>経路の選び方</h3>
<p>連邦政府のデータ（National Transit Map、Amtrak Routes、North American Rail Network）とOpenStreetMapを比較しました。地下鉄や路面電車は原則としてOpenStreetMapを使いました。その他の路線は原則として連邦の鉄道網データを使い、そこに線路がない場合、OpenStreetMapとのずれが30 mを超える区間が500 mを超えて続く場合、またはどこかで100 mを超えて離れる場合はOpenStreetMapを使いました。連邦のデータになく、OpenStreetMapだけによる路線もあります。</p>
<p>比較で分かるのは違いがある場所で、どちらが正しいかは分かりません。特にトンネル内では注意が必要です。経路は簡略化しています。州の輪郭も簡略化したおおよそのものです。</p>
<h3>掲載範囲</h3>
<p>一年を通して運行する公共の旅客列車を載せています。運休中でも正式に廃止されていない路線は残し、説明に記しました。破線は、すでに着工し、OpenStreetMapに経路がある路線です。開業予定は変わることがあります。</p>
<p>貨物線、保存鉄道・観光路線・季節運行の路線、催しのときだけ走る列車、空港内の旅客輸送システム、計画段階の路線は対象外です。空港と空港外の公共の鉄道駅を結ぶものは含みます。カナダへ向かう列車は米国内の最後の駅までを描き、カナダとメキシコの国内は何も描いていません。</p>
<h3>数字と表記</h3>
<p>延長はこの地図に描いた経路を測ったもので、公式の距離ではありません。集計では、共用区間は層ごとに一度だけ、複数の路線が停まる駅も1駅と数えます。運休中の路線を含み、建設中の路線は含みません。地域の数字はその周囲に定めた範囲の中、州の数字は州の輪郭の中にあるものすべてが対象です。</p>
<p>駅名はどの言語でも英語のままです。路線、システム、地名の中国語名と日本語名はWikidataによるもので、一部を修正しました。名称がない場合は英語のままです。中国語と日本語の文章は、いずれも母語話者による確認を受けていません。</p>`,
};

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = (href, label) => `<a href="${escape(href)}">${escape(label)}</a>`;
const osm = link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors');
const amtrak = link('https://catalog.data.gov/dataset/amtrak-routes', 'Amtrak');
const amtrakStations = link('https://catalog.data.gov/dataset/amtrak-stations', 'Amtrak Stations');
const bts = link(TRANSIT_MAP, 'Bureau of Transportation Statistics');
const fra = link('https://catalog.data.gov/dataset/north-american-rail-network-lines', 'Federal Railroad Administration');
const census = link('https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_state_500k.zip', 'U.S. Census Bureau');
const wikidata = link('https://www.wikidata.org/wiki/Wikidata:Licensing', 'Wikidata');
const odbl = link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL'), cc = link('https://creativecommons.org/licenses/by/3.0/us/', 'CC BY 3.0 US');
const credits = [osm, amtrak, bts, fra, census].join(' · ');
export const footer = { en: `${credits} (processed data)`, zh: `${credits}（数据经加工处理）`, ja: `${credits}（データを加工して作成）` };

const baseSources = {
  en: `<h3>Map data and figures</h3><ul>
<li>${osm}: tracks, routes of lines and of construction projects, and stops, via Overpass. The database of the United States map is available under the ${odbl}.</li>
<li>${bts}, U.S. Department of Transportation: National Transit Map (${cc}), compiled on 23 September 2026. Metro, tram and commuter services, their stops and operators.</li>
<li>${amtrak}, with the Federal Railroad Administration and the Bureau of Transportation Statistics: Amtrak Routes, updated on 12 May 2026, and ${amtrakStations} as of 8 October 2026.</li>
<li>${fra}, with the Bureau of Transportation Statistics: North American Rail Network, updated on 19 October 2026. Passenger track for the comparison.</li>
<li>${census}: state outlines of 2024 for maps at 1:500,000, further simplified for this map.</li>
<li>${wikidata}: Chinese and Japanese names.</li>
<li>Lengths and counts are calculated from the routes and stations on this map. The pages below describe changes through 22 December 2026 and plans known at that date.</li></ul>`,
  zh: `<h3>地图数据与统计</h3><ul>
<li>${osm}：通过Overpass获取轨道、线路和在建项目的走向以及车站。美国地图数据库采用${odbl}许可。</li>
<li>${bts}（美国交通部运输统计局）：National Transit Map（${cc}），2026年9月23日汇编。用于地铁、有轨电车和通勤铁路的服务、车站及运营单位。</li>
<li>${amtrak}，以及Federal Railroad Administration和Bureau of Transportation Statistics：Amtrak Routes（2026年5月12日更新）和${amtrakStations}（截至2026年10月8日）。</li>
<li>${fra}（联邦铁路管理局），以及Bureau of Transportation Statistics：North American Rail Network（2026年10月19日更新），用于比对的客运轨道。</li>
<li>${census}（美国人口普查局）：2024年各州轮廓（1:500,000），本图作了进一步简化。</li>
<li>${wikidata}：中文和日文名称。</li>
<li>长度和数量根据图示线路及车站计算。下列网页涉及截至2026年12月22日的变化及当时已知的计划。</li></ul>`,
  ja: `<h3>地図データと集計</h3><ul>
<li>${osm}：Overpass経由で取得した線路、路線と建設中の路線の経路、駅。アメリカ地図のデータベースには${odbl}が適用されます。</li>
<li>${bts}（米国運輸省運輸統計局）：National Transit Map（${cc}）、2026年9月23日編集。地下鉄、路面電車、通勤鉄道の路線、駅、事業者に使用しました。</li>
<li>${amtrak}、Federal Railroad Administration、Bureau of Transportation Statistics：Amtrak Routes（2026年5月12日更新）と${amtrakStations}（2026年10月8日時点）。</li>
<li>${fra}（連邦鉄道局）、Bureau of Transportation Statistics：North American Rail Network（2026年10月19日更新）。比較に使った旅客列車の線路です。</li>
<li>${census}（米国国勢調査局）：2024年の州の輪郭（1:500,000）をさらに簡略化しました。</li>
<li>${wikidata}：中国語名と日本語名。</li>
<li>延長と数は地図上の経路と駅から集計しました。以下のページは、2026年12月22日までの変更と、その時点での計画に関するものです。</li></ul>`,
};
const sections = [
  { kinds: ['suspended'], en: 'Suspended lines', zh: '停运线路', ja: '運休中の路線' },
  { kinds: ['opened', 'extended', 'changed'], en: 'Openings and other changes', zh: '开通与其他变化', ja: '開業・その他の変更' },
  { kinds: ['about', 'onward'], en: 'About single trains', zh: '个别列车说明', ja: '個別の列車について' },
];
const list = (heading, items) => `<h3>${heading}</h3><ul>${items.join('\n')}</ul>`;

// The Sources text in 'en', 'zh' or 'ja', with every page that a sentence of the notes was read on. name: as nameOf of names.mjs.
export function sourcesFor(language, name = nameOf) {
  const [colon, open, close] = language === 'en' ? [': ', ' (', ')'] : ['：', '（', '）'];
  const called = l => name(l.wikidata, language, l.en), lineOf = n => lines.find(l => l.en === n.en && l.type === n.type);
  const item = (subject, text, source) => `<li>${link(source, subject)}${colon}${escape(text)}</li>`;
  const subject = n => called(lineOf(n)) + (isCity(n.type) ? open + name(systems[n.type].wikidata, language, systems[n.type].name.en) + close : '');
  return [
    baseSources[language],
    ...sections.map(s => list(s[language], sentences.filter(n => s.kinds.includes(n.kind)).map(n => item(subject(n), n.what[language], n.source)))),
    list(layers.uc[language], buildings.map(b => item(called(b), b.note[language], b.source))),
  ].join('\n');
}
