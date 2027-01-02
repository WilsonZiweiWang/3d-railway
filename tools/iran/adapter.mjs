import { readFile } from 'node:fs/promises';
import { metres } from '../routes/geo.mjs';
import { cityNames, inventory, patterns, rules } from './services.mjs';

const json = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const { evidence } = await json('./sources.json');

// Names are in English, Chinese and Japanese order throughout.
const dates = ['31 December 2026', '2026年12月31日', '2026年12月31日'];
const titles = ['Iran', '伊朗', 'イラン'];
const subtitles = ['Passenger railways', '客运铁路', '旅客鉄道'];
const credits = '© OpenStreetMap contributors via Geofabrik (ODbL 1.0) · Natural Earth (public domain)';

const box = (w, s, e, n) => [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]];
const areas = [
  ['tehran', ['Tehran area', '德黑兰地区', 'テヘラン周辺'], [51.2, 35.68], 150, box(50.4, 35.2, 52.2, 36.1)],
  ['north', ['Caspian coast', '里海沿岸', 'カスピ海沿岸'], [53.2, 36.4], 330, box(52, 35.6, 54.8, 37.1)],
  ['azerbaijan', ['Tabriz and the north-west', '大不里士与西北部', 'タブリーズと北西部'], [46.2, 37.9], 420, box(44, 36.8, 48.8, 39.3)],
  ['khuzestan', ['Khuzestan and Lorestan', '胡齐斯坦与洛雷斯坦', 'フーゼスターンとロレスターン'], [48.6, 31.9], 480, box(47.9, 30.2, 49.8, 33.7)],
  ['mashhad', ['Mashhad', '马什哈德', 'マシュハド'], [59.57, 36.3], 36, box(59.3, 36.1, 59.9, 36.5)],
  ['isfahan', ['Isfahan', '伊斯法罕', 'イスファハーン'], [51.67, 32.65], 36, box(51.4, 32.4, 51.95, 32.85)],
  ['shiraz', ['Shiraz', '设拉子', 'シーラーズ'], [52.51, 29.64], 34, box(52.3, 29.45, 52.75, 29.85)],
  ['southeast', ['South-east', '东南部', '南東部'], [59.6, 29.2], 620, box(56.8, 27.8, 61.8, 30.6)],
];
const systems = {
  tehran: [['Tehran Metro', '德黑兰地铁', 'テヘラン地下鉄'], '#fb923c', [51.35, 35.69], 60],
  mashhad: [['Mashhad Metro', '马什哈德地铁', 'マシュハド地下鉄'], '#4ade80', [59.57, 36.3], 28],
  karaj: [['Karaj Metro', '卡拉季地铁', 'キャラジ地下鉄'], '#f472b6', [50.98, 35.81], 20],
  isfahan: [['Isfahan Metro', '伊斯法罕地铁', 'イスファハーン地下鉄'], '#facc15', [51.67, 32.66], 26],
  tabriz: [['Tabriz Metro', '大不里士地铁', 'タブリーズ地下鉄'], '#c084fc', [46.3, 38.06], 22],
  shiraz: [['Shiraz Metro', '设拉子地铁', 'シーラーズ地下鉄'], '#f87171', [52.51, 29.64], 28],
};
const cityOf = key => cityNames.find(([name]) => name.toLowerCase() === key);
const layerNames = {
  icr: [['Intercity trains', '城际列车', '都市間列車'], ['Intercity train', '城际列车', '都市間列車']],
  cr: [['Commuter & local trains', '通勤与区域列车', '近郊・地域列車'], ['Commuter or local train', '通勤或区域列车', '近郊・地域列車']],
};
// One neutral colour for every neighbour, and no lines between them. Each row is a country, the part
// of it to draw, its name and where the name goes.
const neighbours = [
  ['IRQ', 0, ['Iraq', '伊拉克', 'イラク'], [44.2, 33]],
  ['TUR', 0, ['Turkey', '土耳其', 'トルコ'], [41.5, 38.8]],
  ['ARM', 0, ['Armenia', '亚美尼亚', 'アルメニア'], [44.9, 40.3]],
  ['AZE', 0, ['Azerbaijan', '阿塞拜疆', 'アゼルバイジャン'], [47.8, 40.4]],
  ['AZE', 1, ['Nakhchivan (Azerbaijan)', '纳希切万（阿塞拜疆）', 'ナヒチェヴァン（アゼルバイジャン）'], [45.45, 39.35]],
  ['TKM', 0, ['Turkmenistan', '土库曼斯坦', 'トルクメニスタン'], [58.5, 39.3]],
  ['AFG', 0, ['Afghanistan', '阿富汗', 'アフガニスタン'], [64, 33.6]],
  ['PAK', 0, ['Pakistan', '巴基斯坦', 'パキスタン'], [64.8, 28]],
  ['KWT', 0, ['Kuwait', '科威特', 'クウェート'], [47.6, 29.35]],
  ['SAU', 0, ['Saudi Arabia', '沙特阿拉伯', 'サウジアラビア'], [46.5, 26]],
  ['QAT', 0, ['Qatar', '卡塔尔', 'カタール'], [51.2, 25.3]],
  ['ARE', 0, ['United Arab Emirates', '阿拉伯联合酋长国', 'アラブ首長国連邦'], [54.5, 23.6]],
  ['OMN', 0, ['Oman', '阿曼', 'オマーン'], [56.9, 22.3]],
];
const major = new Set(['Isfahan', 'Shiraz', 'Qom', 'Ahvaz', 'Kermanshah', 'Urmia', 'Rasht', 'Zahedan', 'Hamadan',
  'Kerman', 'Yazd', 'Ardabil', 'Bandar Abbas', 'Arak', 'Zanjan', 'Sanandaj', 'Khorramshahr', 'Gorgan', 'Shahrud', 'Tabas']);
const labelled = [['Tehran', [51.3977, 35.6892]], ['Mashhad', [59.6062, 36.2972]], ['Tabriz', [46.2919, 38.08]],
  ['Karaj', [50.99, 35.83]], ['Isfahan', [51.668, 32.6546]], ['Shiraz', [52.53, 29.615]]];

const notes = {
  ends: ['Only the end stations are confirmed. The train may also call at stations in between.',
    '仅确认起点站和终点站，列车可能还会停靠中途车站。', '確認できたのは始発駅と終着駅のみです。途中駅にも停車する場合があります。'],
  usual: ['Stops come from ticket sites and OpenStreetMap, not the railway timetable. Some trains skip some of them.',
    '停站来自售票网站和 OpenStreetMap，而非铁路时刻表。部分列车会跳过其中一些车站。',
    '停車駅は鉄道の時刻表ではなく、乗車券サイトと OpenStreetMap によります。一部の駅を通過する列車もあります。'],
  van: ['Sundays and Wednesdays from Tehran. Continues to Van in Turkey. The map shows it as far as Razi, the border station.',
    '周日、周三从德黑兰发车，继续开往土耳其凡城。本图只绘至边境车站 Razi。',
    'テヘラン発は日曜と水曜。トルコのワンまで運行します。地図では国境駅 Razi までを示しています。'],
  ardabil: ['Once every seven days in the timetable checked.', '所查时刻表中每七天一班。', '確認した時刻表では7日に1本です。'],
  sanandaj: ['Once every eight days. The timetable lists the return train only as far as Hamadan.',
    '每八天一班。时刻表中返程列车只列到哈马丹。', '8日に1本。時刻表では復路はハマダーンまでとなっています。'],
  halts: ['Talaiyeh is not shown because its position is not mapped.', 'Talaiyeh 站位置未被测绘，未标出。',
    'Talaiyeh 駅は位置が地図にないため、表示していません。'],
  takestan: ['Most trains end at Hashtgerd or Qazvin. One a day continues to Takestan.',
    '多数列车只到 Hashtgerd 或加兹温，每天一班继续开往 Takestan。', '多くは Hashtgerd かガズヴィーン止まりで、1日1本が Takestan まで行きます。'],
  jamkaran: ['Tuesdays and Thursdays only. It does not call at Qom.', '仅周二、周四运行，不停库姆站。', '火曜と木曜のみ。ゴム駅には停車しません。'],
  sarakhs: ['Shurak Maleki is not shown because its position is not mapped.', 'Shurak Maleki 站位置未被测绘，未标出。',
    'Shurak Maleki 駅は位置が地図にないため、表示していません。'],
  khash: ['Mirabad and Dehpabid are not shown because their positions are not mapped.',
    'Mirabad 和 Dehpabid 站位置未被测绘，未标出。', 'Mirabad 駅と Dehpabid 駅は位置が地図にないため、表示していません。'],
  university: ['Only the end stations are confirmed.', '仅确认起点站和终点站。', '確認できたのは始発駅と終着駅のみです。'],
  mashhad3: ['Only these four stations are open.', '目前仅开放这四座车站。', '開業しているのはこの4駅のみです。'],
  karaj2: ['Four stations are confirmed as open. One report says five.', '已确认四座车站开放，另有报道称五座。',
    '開業を確認できたのは4駅です。5駅とする報道もあります。'],
};
const special = { 'tehran-van': notes.van, 'tehran-ardabil': notes.ardabil, 'sanandaj-mashhad': notes.sanandaj,
  emamzadeh: notes.halts, garmsar: notes.halts, firuzkuh: notes.halts, takestan: notes.takestan, jamkaran: notes.jamkaran,
  'mashhad-sarakhs': notes.sarakhs, 'zahedan-khash': notes.khash, 'tabriz-university': notes.university,
  'mashhad-3': notes.mashhad3, 'karaj-2': notes.karaj2 };
const noteOf = ({ id, layer, stops }) => special[id] ?? (layer !== 'icr' ? null : stops.length === 2 ? notes.ends : notes.usual);

const about = [
  'Public passenger trains found running in late December 2026: intercity trains, the commuter trains of Tehran, local trains, and the metros of Tehran, Mashhad, Karaj, Isfahan, Tabriz and Shiraz. Freight-only track, tourist trains and lines being built are left out. Trains that share a route with a longer one are not drawn twice. Lengths cover the track drawn here.',
  '收录 2026 年 12 月下旬确认运营的公共客运列车：城际列车、德黑兰通勤列车、区域列车，以及德黑兰、马什哈德、卡拉季、伊斯法罕、大不里士和设拉子的地铁。不含货运专线、观光列车和在建线路。与更长线路重合的列车不重复绘制。里程仅统计图中轨道。',
  '2026年12月下旬に運行を確認した旅客列車を収録。都市間列車、テヘラン近郊列車、地域列車と、テヘラン、マシュハド、キャラジ、イスファハーン、タブリーズ、シーラーズの地下鉄です。貨物専用線、観光列車、建設中の路線は含みません。より長い列車と区間が重なる列車は重ねて描いていません。距離は掲載した線路が対象です。',
];
const method = [
  'Trains were checked on 31 December 2026 against winter timetables reposted by a rail news site, ticket sites and news reports. Metro stations come from OpenStreetMap and Wikipedia. Track and station positions are OpenStreetMap data of 30 December 2026. The map shows mainland Iran only, without the islands of the Persian Gulf. Neighbouring countries are for orientation, and the map takes no position on disputed territory.',
  '列车于 2026 年 12 月 31 日对照铁路新闻网站转载的冬季时刻表、售票网站和新闻报道核实。地铁车站依据 OpenStreetMap 和维基百科。轨道与车站位置采用 2026 年 12 月 30 日的 OpenStreetMap 数据。本图只显示伊朗大陆部分，不含波斯湾岛屿。邻国仅供定位参考，本图对争议领土不持立场。',
  '列車は2026年12月31日に、鉄道ニュースサイトが転載した冬の時刻表、乗車券サイト、報道で確認しました。地下鉄の駅は OpenStreetMap とウィキペディアによります。線路と駅の位置は2026年12月30日の OpenStreetMap データです。地図はイラン本土のみで、ペルシア湾の島々は含みません。隣国は位置の目安で、係争中の領土について立場を示すものではありません。',
];
const gapTitle = ['Known gaps', '已知缺漏', '未掲載・未確認の内容'];
const gaps = [
  ['The intercity timetable names only the first and last station of each train. The stops shown come from ticket sites and OpenStreetMap, and the track between stops is the likely route, not a confirmed one.',
    '城际时刻表只列出每趟列车的起点站和终点站。图中停站来自售票网站和 OpenStreetMap，站间轨道为推测的可能路径，未经确认。',
    '都市間列車の時刻表には始発駅と終着駅しか載っていません。停車駅は乗車券サイトと OpenStreetMap によるもので、駅間の線路は推定した経路です。'],
  ['Tehran – Isfahan and Tehran – Rasht trains are sold on ticket sites but are not in the timetable that was checked, so they are not drawn.',
    '德黑兰至伊斯法罕、德黑兰至拉什特的列车在售票网站有售，但不在所查时刻表中，因此未绘出。',
    'テヘラン～イスファハーン、テヘラン～ラシュトの列車は乗車券サイトで販売されていますが、確認した時刻表にないため掲載していません。'],
  ['Mashhad – Herat was announced for January 2027 but had not been confirmed as running.',
    '马什哈德至赫拉特的列车宣布于 2027 年 1 月开行，核查时尚未确认运营。', 'マシュハド～ヘラートは2027年1月の運行開始が発表されましたが、運行は確認できていません。'],
  ['Six small stops have no mapped position and are missing: Talaiyeh, Shurak Maleki, Mirabad, Dehpabid, and Ahmadabad and Tezerj on the Bandar Abbas line. Azarshahr on the Tabriz line is also missing.',
    '六个小站因位置未被测绘而缺失：Talaiyeh、Shurak Maleki、Mirabad、Dehpabid，以及阿巴斯港线上的 Ahmadabad 和 Tezerj。大不里士线上的 Azarshahr 也未标出。',
    '位置が地図にない小駅6つは掲載していません：Talaiyeh、Shurak Maleki、Mirabad、Dehpabid と、バンダレ・アッバース方面の Ahmadabad、Tezerj。タブリーズ方面の Azarshahr も掲載していません。'],
  ['Sources disagree on which metro stations are open, mainly in Karaj and Mashhad.',
    '各来源对哪些地铁站已开放说法不一，主要涉及卡拉季和马什哈德。', '開業済みの地下鉄駅は資料により異なり、主にキャラジとマシュハドで食い違いがあります。'],
];
const licence = ['Map data licence', '地图数据许可', '地図データのライセンス'];
const links = [['Raja, winter 2026–27', 'intercity'], ['Bon Rail', 'bonrail'], ['MrBilit', 'mashhad-trains'],
  ['Tehran commuter trains', 'tehran-suburban'], ['Tehran Metro', 'metro-tehran'], ['Mashhad Metro', 'metro-mashhad']];

function language(i) {
  const pairs = rows => Object.fromEntries(rows.map(row => [row[0], row[i]]));
  const list = links.map(([name, key]) => '<a href="' + evidence[key].url + '">' + name + '</a>').join(' · ');
  return {
    title: titles[i], subtitle: subtitles[i], footer: credits, about: '<p>' + about[i] + '</p>',
    sources: '<p>' + method[i] + '</p><p>' + list + '</p><p><b>' + gapTitle[i] + '</b></p>'
      + gaps.map(gap => '<p>' + gap[i] + '</p>').join('')
      + '<p><a href="https://opendatacommons.org/licenses/odbl/1-0/">' + licence[i] + ' · ODbL 1.0</a></p>',
    ui: pairs([dates, ...areas.map(area => area[1]), ...neighbours.map(row => row[2]), ...Object.values(layerNames).flat()]),
    places: pairs(cityNames),
    systems: pairs(Object.values(systems).map(row => row[0])),
    lines: Object.fromEntries(patterns.map(({ names }) => [names[0], names[i]])),
    notes: pairs(Object.values(notes)),
  };
}

// The reviewed snapshot is committed, so this needs nothing from the downloads folder.
export async function read() {
  const { stops: points, ways, land } = await json('./selected.json');
  const places = {}, peers = new Map();
  const services = patterns.map(({ names, stops, evidenceId, ...pattern }) => {
    const note = noteOf({ ...pattern, stops });
    return {
      ...pattern, status: 'open', publicYearRound: true, officialRef: evidence[evidenceId].url,
      ...(note ? { note: note[0] } : {}),
      stops: stops.map(([name, stop], i) => {
        const id = String(stop), point = points[id], train = ['icr', 'cr'].includes(pattern.layer);
        const key = (train ? 'train' : pattern.layer) + '/' + name;
        if (!peers.has(key)) peers.set(key, []);
        const near = peers.get(key);
        let stationId = near.find(k => metres(point, places[k].point) < 600);
        if (!stationId) {
          stationId = 's' + id;
          near.push(stationId);
          places[stationId] = { name, point, rank: 3 };
        }
        const rank = train && major.has(name) ? 1 : i === 0 || i === stops.length - 1 ? 2 : 3;
        places[stationId].rank = Math.min(places[stationId].rank, rank);
        return { id, stationId, point };
      }),
    };
  });
  const needed = inventory.filter(row => row.status !== 'excluded');
  return {
    id: 'iran', asOf: dates[0], credits, services, ways, places, rules: { ...rules, boundaryPolygons: land.IRN },
    land: land.IRN,
    landOverlays: neighbours.map(([code, part, [name], at]) => ({ name, at, color: '#0e2f50', ring: land[code][part][0] })),
    cityLabels: labelled.map(([name, point]) => ({ name, point, rank: 0 })),
    layers: Object.fromEntries(Object.entries(layerNames).map(([key, [name, kind]]) => [key, { name: name[0], kind: kind[0] }])),
    systems: Object.fromEntries(Object.entries(systems).map(([key, [name, color, at, distance]]) =>
      [key, { name: name[0], city: cityOf(key)[0], color, at, distance }])),
    expected: needed.map(({ id, kind }) => ({ id, kind })),
    omissions: Object.fromEntries(needed.filter(row => row.reason).map(row => [row.id, row.reason])),
    regions: areas.map(([id, name, at, distance, polygons]) => ({ id, name: name[0], at, distance, tilt: .5, polygons })),
    view: { origin: [53.7, 32.5], scale: [84, 100], grid: [0, 0], detail: .2, mobileSpan: 1700, mobileMinDistance: 2800,
      near: { r1: 5000, r2: 420, r3: 70, dots: 330 },
      whole: { at: [53.7, 32], distance: 2250, tilt: .45 }, start: { height: 2030, back: 970 } },
    text: Object.fromEntries(['en', 'zh', 'ja'].map((lang, i) => [lang, language(i)])),
  };
}
