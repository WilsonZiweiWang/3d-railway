import { buildings } from './building.mjs';
import { lines } from './lines.mjs';
import { isBuilding, metresFor, notes, railwaySource } from './notes.mjs';
import { systems } from './systems.mjs';

export const title = { en: 'Rail network of Japan', ja: '日本の鉄道網', zh: '日本铁路网' };
export const subtitle = {
  en: 'Use the layers to explore the Shinkansen, other JR lines, private railways, metros, trams and lines under construction.',
  ja: '新幹線、JR在来線、私鉄などの鉄道、地下鉄・路面電車、建設中の路線を層ごとに表示できます。',
  zh: '分层查看新干线、JR常规铁路、私铁等其他铁路、地铁与有轨电车，以及在建线路。',
};
export const asOf = { en: 'Network as of 19 December 2026.', ja: '2026年12月19日現在。', zh: '截至2026年12月19日。' };

// The camera covers the region. Its figures count the listed subway systems, not the entire lengths
// of intercity lines that happen to run through the view.
export const regions = [
  { id: 'tokyo', name: { en: 'Greater Tokyo', ja: '首都圏', zh: '东京都市圈' }, at: [139.71, 35.59], distance: 205, tilt: 0.72, systems: ['tokyometro', 'toei', 'yokohama'] },
  { id: 'nagoya', name: { en: 'Nagoya', ja: '名古屋', zh: '名古屋' }, at: [136.94, 35.16], distance: 95, tilt: 0.72, systems: ['nagoya'] },
  { id: 'kansai', name: { en: 'Osaka–Kyoto–Kobe', ja: '京阪神', zh: '京阪神' }, at: [135.42, 34.81], distance: 240, tilt: 0.72, systems: ['osaka', 'kyoto', 'kobe'] },
];

export const figureLabels = {
  length: { en: 'Route length on this map', ja: 'この地図上の路線延長', zh: '本图所示线路总长' },
  lines: { en: 'Lines on this map', ja: 'この地図上の路線数', zh: '本图所示线路数' },
  stations: { en: 'Stations on this map', ja: 'この地図上の駅・停留場数', zh: '本图所示车站数' },
  stops: { en: 'Stops counted by line on this map', ja: 'この地図上の路線別の駅・停留場数の合計', zh: '本图按线路分别统计的车站总数' },
  metroLength: { en: 'Subway route length on this map', ja: 'この地図上の地下鉄の路線延長', zh: '本图所示地铁线路总长' },
  metroLines: { en: 'Subway lines on this map', ja: 'この地図上の地下鉄の路線数', zh: '本图所示地铁线路数' },
  metroStations: { en: 'Subway stations on this map', ja: 'この地図上の地下鉄の駅数', zh: '本图所示地铁车站数' },
};

const number = n => n.toLocaleString('en-US');
const km = metres => (metres / 1000).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km';

// Input as for noteFor, with final stop keys from placesFor. Each output row is
// [value, colour, {en, ja, zh}]; the page uses the English label as the translation key.
export function figures(entries) {
  const railways = entries.filter(l => !isBuilding(l));
  const rows = (list, system, region = false) => {
    const places = new Set();
    let length = 0, stops = 0;
    for (const line of list) {
      const metres = metresFor(line);
      if (!Number.isFinite(metres) || !Array.isArray(line.stops)) throw new Error(`${line.en}: figures need a route length and stops`);
      length += metres;
      stops += line.stops.length;
      for (const stop of line.stops) places.add(Array.isArray(stop) ? stop[0] : stop);
    }
    const result = [
      [km(length), system ?? 'pink', region ? figureLabels.metroLength : figureLabels.length],
      [number(list.length), system ?? 'sky', region ? figureLabels.metroLines : figureLabels.lines],
      [number(places.size), system ?? 'sky', region ? figureLabels.metroStations : figureLabels.stations],
    ];
    if (!system && !region) result.push([number(stops), 'sky', figureLabels.stops]);
    return result;
  };
  const result = { all: rows(railways) };
  for (const region of regions) result[region.id] = rows(railways.filter(l => region.systems.includes(l.type)), null, true);
  for (const key of Object.keys(systems)) result['c-' + key] = rows(railways.filter(l => l.type === key), key);
  return result;
}

export const about = {
  en: `<h3>Reading the map</h3>
<p>The layers separate the Shinkansen, other JR lines, private and other railways, metros and trams, and construction projects. Monorails, automated lines and funiculars are included. Each metro or tram system has its own colour. The moving trains are illustrations, not a timetable or live service information.</p>
<p>Names follow passenger usage. A line can include several branches or parts of different official lines. Shared tracks are drawn once, with the other services named in the notes. The Yamanote Line is shown as a complete loop, and short approaches to junction stations can overlap. The Akita and Yamagata Shinkansen appear in the notes of the conventional JR lines they use.</p>
<h3>How routes were chosen</h3>
<p>We compared the land ministry’s railway data with OpenStreetMap in both directions. City lines generally follow OpenStreetMap. Longer lines generally follow the ministry unless the routes differ by more than 30 m for a continuous stretch longer than 500 m. We also checked for missing track, changes in length, missed stations and disconnected pieces. The ministry data fills some gaps, and individual routes were corrected where necessary.</p>
<p>The comparison shows where the two sources disagree. It cannot prove which source is right, especially in tunnels. Routes and prefecture outlines are simplified. Station dots sit on the mapped route; separate platforms can have separate dots but share one station name.</p>
<h3>What is included</h3>
<p>Lines suspended but not formally closed remain on the map. Dashed lines show selected construction projects with a mapped route, not every proposal. The Haneda Airport Access Line has a gap where the OpenStreetMap data lacks the former Oshio freight route. Opening targets can change.</p>
<p>Freight-only lines, closed and proposed lines, the Alpine Route trolley bus and aerial ropeways are excluded. Some small islands are omitted. The disputed islands of the southern Kurils / Northern Territories, Takeshima / Dokdo and Senkaku / Diaoyu have no railways in these data and are not drawn.</p>
<h3>Figures and names</h3>
<p>Lengths measure the routes drawn on this map, not official operating distances. Figures include suspended lines but exclude construction. A station counts once even if several lines stop there; the stop total counts it once per line. Regional figures cover subway systems only: Tokyo Metro, Toei and Yokohama; Nagoya; and Osaka, Kyoto and Kobe. City figures cover the selected system.</p>
<p>No native speaker has checked the Japanese or Chinese text.</p>`,
  ja: `<h3>地図の見方</h3>
<p>新幹線、JR在来線、私鉄などの鉄道、地下鉄・路面電車、建設中の路線を別々の層で表示しています。モノレール、新交通システム、ケーブルカーも含みます。地下鉄と路面電車は事業者ごとに色を分けています。列車の動きはイメージで、時刻表や実際の運行状況を示すものではありません。</p>
<p>路線名は旅客案内に合わせ、支線や正式な路線の一部をまとめた場合があります。共用区間は一度だけ描き、同じ線路を走る列車は路線の説明に記載しています。ただし、山手線は一周する環状線として描き、分岐駅の手前では短い区間が重なることがあります。秋田新幹線と山形新幹線は、走行するJR在来線の説明に記載しています。</p>
<h3>経路の選び方</h3>
<p>国土交通省の鉄道データとOpenStreetMapの経路を双方向に比較しました。都市部の地下鉄や路面電車などは原則としてOpenStreetMapを使い、長距離の路線は両者のずれが30 mを超える区間が500 mを超えて続く場合を除き、原則として国土交通省のデータを使いました。線路の欠落、延長の差、駅の位置、区間のつながりも確認し、一部の欠落は国土交通省のデータで補い、個別に経路を修正しました。</p>
<p>比較で分かるのは違いがある場所で、どちらが正しいかは判断できません。特にトンネル内では注意が必要です。経路と都道府県の輪郭は簡略化しています。駅の点は路線上に置き、ホームが離れている場合は駅名が一つでも複数の点で示すことがあります。</p>
<h3>掲載範囲</h3>
<p>運休中でも正式に廃止されていない路線は残しています。破線は建設中で経路が分かる路線の一部です。羽田空港アクセス線はOpenStreetMapのデータに旧大汐線の経路がないため、その区間を空けています。開業予定は変わることがあります。</p>
<p>貨物専用線、廃止路線、計画段階の路線、立山黒部アルペンルートのトロリーバス、ロープウェイは対象外です。小さな島の一部も省略しました。領有権を巡る争いのある北方領土（南クリル諸島）、竹島（独島）、尖閣諸島（釣魚島）は、使用したデータに鉄道がないため描いていません。</p>
<h3>数字と表記</h3>
<p>延長は営業キロではなく、この地図に描いた経路を測ったものです。運休中の路線を含み、建設中の路線は含みません。複数の路線が乗り入れる駅も駅数では1駅、路線別の合計では各路線で1駅と数えます。地域の数字は地下鉄のみで、首都圏は東京メトロ・都営・横浜、名古屋は市営地下鉄、京阪神は大阪・京都・神戸が対象です。都市別の数字は選択した事業者の路線が対象です。</p>
<p>日本語と中国語の文章は、いずれも母語話者による確認を受けていません。</p>`,
  zh: `<h3>如何读图</h3>
<p>本图分层显示新干线、JR常规铁路、私铁等其他铁路、地铁与有轨电车，以及在建线路。单轨电车、自动导向交通和地面缆车也在图中。地铁和有轨电车按系统分色。列车动画仅供示意，不代表时刻表或实时运行情况。</p>
<p>线路采用乘客熟悉的名称，一条线路可能包含多条支线或多条正式线路的部分区间。共用轨道只绘制一次，其他使用该段轨道的列车见线路说明。山手线按完整环线绘制，分岔站附近的短距离进站线路也可能重叠。秋田新干线和山形新干线列在其所经的JR常规线路说明中。</p>
<h3>如何选择线路走向</h3>
<p>我们双向比对了日本国土交通省的铁路数据与OpenStreetMap。地铁、有轨电车等城市线路通常采用OpenStreetMap。长距离线路通常采用国土交通省的数据，但两者相距超过30米且连续超过500米时，优先考虑OpenStreetMap。我们还检查了轨道缺失、长度差异、车站位置和线路是否连通，用国土交通省的数据填补部分缺口，并对个别线路作了修正。</p>
<p>比对只能找出两种数据的差异，不能证明哪一种正确，尤其是在隧道内。线路和都道府县轮廓均已简化。车站标在图示线路上，站台相隔较远时，同一站名可能对应多个站点。</p>
<h3>收录范围</h3>
<p>停运但尚未正式废止的线路仍保留在图中。虚线表示已有走向数据的部分在建项目。由于OpenStreetMap数据中缺少原大汐货运线的走向，羽田机场接入线在该段留有缺口。计划开通时间可能调整。</p>
<p>本图不包括货运专线、已废止或仍在规划中的线路、立山黑部阿尔卑斯山脉路线的无轨电车和架空索道。部分小岛也已省略。存在主权争议的南千岛群岛（北方四岛）、独岛（竹岛）、钓鱼岛及其附属岛屿（尖阁诸岛）在所用数据中没有铁路，故未绘制。</p>
<h3>数据与名称</h3>
<p>长度按本图所示线路测量，并非官方营业里程。统计包括停运线路，不包括在建线路。多条线路共用的车站只算一站，按线路分别统计时则每条线路各算一站。区域数据仅统计地铁：东京都市圈包括东京地铁、都营地铁及横滨市营地铁；名古屋统计市营地铁；京阪神包括大阪、京都和神户的地铁。城市数据仅统计所选系统。</p>
<p>日文和中文文本均未经相应语言的母语人士校对。</p>`,
};

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = (href, label) => `<a href="${escape(href)}">${escape(label)}</a>`;
const osm = link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors');
const mlit = link(railwaySource, '国土交通省国土数値情報');
const outlines = link('https://github.com/smartnews-smri/japan-topography', 'smartnews-smri/japan-topography');
const odbl = link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL');
const cc = link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
export const footer = {
  en: `${osm} · ${mlit} (processed data)`,
  ja: `${osm} · ${mlit}を加工して作成`,
  zh: `${osm} · ${mlit}（数据经加工处理）`,
};

const baseSources = {
  en: `<h3>Map data and figures</h3><ul>
<li>${mlit} (Japan’s land ministry, ${cc}): processed railway data N02 as of 31 December 2025. Lines, operators, stations, Shinkansen route descriptions and the base routes for the comparison.</li>
<li>${osm}: tracks, construction routes and English station names, via Overpass. The Japan map database is available under the ${odbl}.</li>
<li>${outlines}: prefecture boundaries from the ministry’s N03 data, further simplified for this map.</li>
<li>Line lengths and counts are calculated from the mapped routes and station groups. The notices and reports below describe changes through 19 December 2026 and plans known at that date.</li></ul>`,
  ja: `<h3>地図データと集計</h3><ul>
<li>${mlit}（${cc}）：2025年12月31日時点の鉄道データN02を加工。路線、事業者、駅、新幹線の経路説明、比較の基準となる経路に使用しました。</li>
<li>${osm}：Overpass経由で取得した線路、建設中の経路、駅の英語名。日本地図のデータベースには${odbl}が適用されます。</li>
<li>${outlines}：国土交通省の行政区域データN03に基づく都道府県の輪郭をさらに簡略化しました。</li>
<li>延長や駅数などは地図上の経路と駅のまとまりから集計しました。以下は2026年12月19日までの変更と、その時点での計画に関する発表・報道です。</li></ul>`,
  zh: `<h3>地图数据与统计</h3><ul>
<li>${mlit}（日本国土交通省，${cc}）：加工使用截至2025年12月31日的铁路数据N02，包括线路、运营单位、车站、新干线走向说明以及用于比对的基础线路。</li>
<li>${osm}：通过Overpass获取轨道、在建线路走向及车站英文名。日本地图数据库采用${odbl}许可。</li>
<li>${outlines}：都道府县轮廓源自国土交通省的行政区划数据N03，本图作了进一步简化。</li>
<li>线路长度和车站数量等根据图示线路及车站分组计算。下列公告和报道涉及截至2026年12月19日的变化及当时已知的计划。</li></ul>`,
};
const sections = [
  { kinds: ['suspended'], en: 'Suspended sections', ja: '運休区間', zh: '停运区间' },
  { kinds: ['resumed'], en: 'Service resumptions', ja: '運転再開', zh: '恢复运营' },
  { kinds: ['opened', 'renamed', 'transferred', 'changed', 'planned'], en: 'Openings and other changes', ja: '開業・変更と今後の予定', zh: '开通、其他变化及计划' },
  { kinds: ['building'], en: 'Under construction', ja: '建設中の路線', zh: '在建线路' },
];
function sourcesFor(lang) {
  const names = list => new Map(list.map(l => [l.en, l[lang]]));
  const railway = names(lines), construction = names(buildings);
  return baseSources[lang] + sections.map(section => {
    const items = notes.filter(n => section.kinds.includes(n.kind)).map(n => {
      const table = n.kind === 'building' ? construction : railway;
      const subject = n.lines.map(line => table.get(line)).join(lang === 'en' ? ', ' : '、');
      return `<li>${link(n.source, subject)}${lang === 'en' ? ': ' : '：'}${escape(n[lang])}</li>`;
    });
    return `<h3>${section[lang]}</h3><ul>${items.join('\n')}</ul>`;
  }).join('\n');
}
export const sources = { en: sourcesFor('en'), ja: sourcesFor('ja'), zh: sourcesFor('zh') };
