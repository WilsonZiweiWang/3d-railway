import { readFile } from 'node:fs/promises';
import { metres } from '../routes/geo.mjs';
import { cityNames, inventory, patterns, rules, trains } from './services.mjs';

const json = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const { evidence } = await json('./sources.json');

// Names are in English, Chinese and Japanese order throughout.
const dates = ['31 December 2026', '2026年12月31日', '2026年12月31日'];
const titles = ['Kazakhstan', '哈萨克斯坦', 'カザフスタン'];
const subtitles = ['Passenger railways', '客运铁路', '旅客鉄道'];
const credits = '© OpenStreetMap contributors via Geofabrik (ODbL 1.0) · Natural Earth (public domain)';

const box = (w, s, e, n) => [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]];
const areas = [
  ['almaty', ['Almaty area', '阿拉木图地区', 'アルマトイ周辺'], [76.93, 43.3], 90, box(76.4, 43, 77.5, 44)],
  ['astana', ['Astana', '阿斯塔纳', 'アスタナ'], [71.47, 51.13], 46, box(71.1, 50.9, 71.8, 51.4)],
  ['karaganda', ['Karaganda and Temirtau', '卡拉干达与铁米尔套', 'カラガンダとテミルタウ'], [73.05, 49.93], 80, box(72.4, 49.4, 73.6, 50.4)],
  ['north', ['Northern Kazakhstan', '哈萨克斯坦北部', 'カザフスタン北部'], [67.5, 52.8], 1000, box(61, 50, 75.5, 55.5)],
  ['pavlodar', ['Pavlodar', '巴甫洛达尔', 'パヴロダル'], [76.96, 52.3], 34, box(76.7, 52.1, 77.3, 52.5)],
  ['oskemen', ['Oskemen', '厄斯克门', 'オスケメン'], [82.61, 49.97], 28, box(82.3, 49.8, 82.9, 50.15)],
  ['south', ['Southern Kazakhstan', '哈萨克斯坦南部', 'カザフスタン南部'], [69.2, 43], 760, box(64.5, 41, 74.5, 45.5)],
  ['east', ['Eastern Kazakhstan', '哈萨克斯坦东部', 'カザフスタン東部'], [80.6, 47.8], 900, box(77, 44.5, 86, 51.5)],
  ['west', ['Caspian region', '里海地区', 'カスピ海地域'], [53.2, 47], 1000, box(47, 42.5, 59, 51.8)],
];
const systems = {
  almaty: [['Almaty Metro', '阿拉木图地铁', 'アルマトイ地下鉄'], '#facc15', [76.89, 43.24], 24],
  astana: [['Astana LRT', '阿斯塔纳轻轨', 'アスタナLRT'], '#4ade80', [71.46, 51.07], 30],
  pavlodar: [['Pavlodar tram', '巴甫洛达尔有轨电车', 'パヴロダル市電'], '#fb923c', [76.96, 52.3], 26],
  oskemen: [['Oskemen tram', '厄斯克门有轨电车', 'オスケメン市電'], '#c084fc', [82.61, 49.97], 18],
  temirtau: [['Temirtau tram', '铁米尔套有轨电车', 'テミルタウ市電'], '#f472b6', [72.985, 50.055], 14],
};
const cityOf = key => cityNames.find(([name]) => name.toLowerCase() === key);
const layerNames = {
  icr: [['Long-distance trains', '长途列车', '長距離列車'], ['Long-distance train', '长途列车', '長距離列車']],
  cr: [['Regional & commuter trains', '区域与通勤列车', '地域・近郊列車'], ['Regional or commuter train', '区域或通勤列车', '地域・近郊列車']],
};
// One neutral colour for every neighbour, and no lines between them.
const neighbours = [
  ['RUS', 0, ['Russia', '俄罗斯', 'ロシア'], [62, 57]],
  ['CHN', 0, ['China', '中国', '中国'], [86, 43]],
  ['KGZ', 0, ['Kyrgyzstan', '吉尔吉斯斯坦', 'キルギス'], [75, 41.4]],
  ['UZB', 0, ['Uzbekistan', '乌兹别克斯坦', 'ウズベキスタン'], [63.5, 41.8]],
  ['TKM', 0, ['Turkmenistan', '土库曼斯坦', 'トルクメニスタン'], [58, 39.6]],
  ['TJK', 0, ['Tajikistan', '塔吉克斯坦', 'タジキスタン'], [71, 38.7]],
  ['MNG', 0, ['Mongolia', '蒙古', 'モンゴル'], [94, 47.5]],
  ['AZE', 0, ['Azerbaijan', '阿塞拜疆', 'アゼルバイジャン'], [47.8, 40.4]],
];
const major = new Set(['Uralsk', 'Kostanay', 'Kyzylorda', 'Pavlodar', 'Petropavlovsk', 'Semey', 'Oskemen-1', 'Taraz',
  'Turkistan', 'Kokshetau-1', 'Taldykorgan', 'Zhezkazgan', 'Mangistau', 'Dostyk', 'Beyneu', 'Aktogay', 'Shu']);
const labelled = [['Astana', [71.45, 51.15]], ['Almaty', [76.92, 43.28]], ['Shymkent', [69.62, 42.3]],
  ['Karaganda', [73.08, 49.79]], ['Aktobe', [57.21, 50.28]], ['Atyrau', [51.95, 47.12]]];

const notes = {
  split: ['This train crosses Russia between its western and eastern parts. The map shows only the parts in Kazakhstan.',
    '该列车在西段与东段之间穿越俄罗斯。本图只绘出哈萨克斯坦境内的部分。',
    'この列車は西側と東側の区間の間でロシアを通ります。地図ではカザフスタン国内の区間のみ示しています。'],
  abroad: ['International train. The map shows it only as far as its last mapped stop in Kazakhstan.',
    '国际列车。本图只绘至其在哈萨克斯坦境内最后一个已测绘的停靠站。',
    '国際列車です。地図では、位置が分かるカザフスタン国内の最後の停車駅までを示しています。'],
  few: ['Ran on fewer than ten days between 26 December and 31 January in the timetable checked.',
    '所查时刻表中，12 月 26 日至次年 1 月 31 日期间运行不足十天。',
    '確認した時刻表では、12月26日～1月31日の運行は10日未満です。'],
  short: ['The last stop is missing because its position is not mapped.', '终点站位置未被测绘，未标出。',
    '終点は位置が地図にないため、表示していません。'],
  loop: ['A loop. Trams return to the railway station and also run the other way round.',
    '环线。电车返回火车站，也有反方向运行的班次。', '環状系統です。電車は鉄道駅に戻り、逆回りもあります。'],
  temirtau: ['The last stop, 8th Microdistrict, is just beyond the end shown here.', '终点站第八小区在图示终点稍外侧。',
    '終点の第8地区は、図の端の少し先にあります。'],
  khimprom: ['A few trips a day, mornings and evenings.', '每天早晚各有少量班次。', '朝夕に数本のみ運行します。'],
};
// A note must not name the year, or the site marks the line as new.
const special = { 'pavlodar-5': notes.loop, 'pavlodar-13': notes.khimprom, 'temirtau-4': notes.temirtau };
const trainOf = new Map(trains.map(train => [train.id, train]));
const noteOf = ({ id }) => special[id] ?? notes[['split', 'abroad', 'short', 'few'].find(key => trainOf.get(id)?.[key])];

const about = [
  'Public passenger services found running in late December 2026: long-distance, regional and commuter trains, the Almaty Metro, the Astana light metro, and the trams of Pavlodar, Oskemen and Temirtau. Freight-only track and lines being built are left out. Trains that join the same two stations by the same route are drawn once. Lengths cover the track drawn here.',
  '收录 2026 年 12 月下旬确认运营的公共客运服务：长途、区域和通勤列车，阿拉木图地铁，阿斯塔纳轻轨，以及巴甫洛达尔、厄斯克门和铁米尔套的有轨电车。不含货运专线和在建线路。起讫站和路径相同的列车只绘制一次。里程仅统计图中轨道。',
  '2026年12月下旬に運行を確認した旅客輸送を収録。長距離列車、地域列車、近郊列車、アルマトイ地下鉄、アスタナのライトメトロ、パヴロダル、オスケメン、テミルタウの路面電車です。貨物専用線と建設中の路線は含みません。同じ2駅を同じ経路で結ぶ列車は1本にまとめています。距離は掲載した線路が対象です。',
];
const method = [
  'Trains were checked on 31 December 2026 against the timetables and running days on poezdato.net, an unofficial site, because the railway’s own sites could not be reached. A few were compared with Yandex Timetables and a Transport Ministry notice, and agreed. Metro and tram routes come from news reports, Wikipedia, Transphoto and OpenStreetMap. Track and station positions are OpenStreetMap data of 30 December 2026. Neighbouring countries are for orientation, and the map takes no position on disputed territory.',
  '列车于 2026 年 12 月 31 日对照非官方网站 poezdato.net 的时刻表和运行日期核实，因为铁路公司官网无法访问。其中少数与 Yandex 时刻表和交通部公告比对，结果一致。地铁与有轨电车线路依据新闻报道、维基百科、Transphoto 和 OpenStreetMap。轨道与车站位置采用 2026 年 12 月 30 日的 OpenStreetMap 数据。邻国仅供定位参考，本图对争议领土不持立场。',
  '列車は2026年12月31日に、非公式サイト poezdato.net の時刻表と運行日で確認しました。鉄道会社の公式サイトには接続できませんでした。一部は Yandex の時刻表および運輸省の告知と照合し、一致しました。地下鉄と路面電車は報道、ウィキペディア、Transphoto、OpenStreetMap によります。線路と駅の位置は2026年12月30日の OpenStreetMap データです。隣国は位置の目安で、係争中の領土について立場を示すものではありません。',
];
const gapTitle = ['Known gaps', '已知缺漏', '未掲載・未確認の内容'];
const gaps = [
  ['Train stops rest on one unofficial timetable site. The track between stops is the likely route, not a confirmed one.',
    '列车停站仅依据一个非官方时刻表网站。站间轨道为推测的可能路径，未经确认。',
    '列車の停車駅は、非公式の時刻表サイト1つによるものです。駅間の線路は推定した経路です。'],
  ['About 185 small stops are missing because their positions could not be matched, most of them halts known only by a kilometre or siding number. Named ones include Burnoye, Kogam, Kokshetau 2 and Ganyushkino. Sidings that share a number were placed where they fit the route best.',
    '约 185 个小站因无法匹配位置而缺失，多数只以公里数或会让站编号命名。有名称的包括 Burnoye、Kogam、科克舍套2站和 Ganyushkino。编号相同的会让站按与线路最吻合的位置标出。',
    '位置を照合できなかった小駅約185か所は掲載していません。多くはキロ程や信号場の番号だけで呼ばれる停留所です。名前のある駅では Burnoye、Kogam、コクシェタウ2駅、Ganyushkino などがあります。同じ番号の信号場は、経路に最も合う位置に置いています。'],
  ['Trains between Uralsk and the rest of the country cross Russia near Sol-Iletsk. That stretch is left blank, and so are about 14 km near Maimak, where the main line between Taraz and Shymkent passes through Kyrgyzstan. Trains to other countries stop at the last mapped station in Kazakhstan, not at the border itself.',
    '乌拉尔斯克与国内其他地区之间的列车在索利-伊列茨克附近穿越俄罗斯，该段留空。塔拉兹与奇姆肯特之间的干线在 Maimak 附近经过吉尔吉斯斯坦约 14 公里，同样留空。开往国外的列车只绘至哈萨克斯坦境内最后一个已测绘车站，而非边境线。',
    'オラルと国内の他地域を結ぶ列車は、ソリ・イレツク付近でロシアを通ります。この区間は空白です。タラズとシムケントを結ぶ幹線が Maimak 付近でキルギスを通る約14kmも空白です。国外へ向かう列車は、国境ではなく、位置が分かる国内最後の駅までを示しています。'],
  ['Pavlodar tram routes 9, 10, 15, 16, 17, 19 and 20 run only a few times a day on track that other routes already show, so they are not listed separately.',
    '巴甫洛达尔有轨电车 9、10、15、16、17、19 和 20 路每天仅有少量班次，且所经轨道已由其他线路绘出，因此未单独列出。',
    'パヴロダル市電の9、10、15、16、17、19、20号線は1日数本のみで、線路は他の系統で示しているため、個別には掲載していません。'],
];
const licence = ['Map data licence', '地图数据许可', '地図データのライセンス'];
const links = [['poezdato.net', 'train-almaty-2-astana-1'], ['Transport Ministry', 'holiday-trains'], ['Almaty Metro', 'city-almaty'],
  ['Astana LRT', 'city-astana'], ['Pavlodar tram', 'city-pavlodar'], ['Oskemen tram', 'city-oskemen'], ['Temirtau tram', 'city-temirtau']];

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
    const note = noteOf(pattern);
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
    id: 'kazakhstan', asOf: dates[0], credits, services, ways, places, rules: { ...rules, boundaryPolygons: land.KAZ },
    land: land.KAZ,
    landOverlays: neighbours.map(([code, part, [name], at]) => ({ name, at, color: '#0e2f50', ring: land[code][part][0] })),
    cityLabels: labelled.map(([name, point]) => ({ name, point, rank: 0 })),
    layers: Object.fromEntries(Object.entries(layerNames).map(([key, [name, kind]]) => [key, { name: name[0], kind: kind[0] }])),
    systems: Object.fromEntries(Object.entries(systems).map(([key, [name, color, at, distance]]) =>
      [key, { name: name[0], city: cityOf(key)[0], color, at, distance }])),
    expected: needed.map(({ id, kind }) => ({ id, kind })),
    omissions: Object.fromEntries(needed.filter(row => row.reason).map(row => [row.id, row.reason])),
    regions: areas.map(([id, name, at, distance, polygons]) => ({ id, name: name[0], at, distance, tilt: .5, polygons })),
    view: { origin: [67, 48], scale: [67, 100], grid: [0, 0], detail: .2, mobileSpan: 2900, mobileMinDistance: 3600,
      near: { r1: 5000, r2: 420, r3: 70, dots: 330 },
      whole: { at: [67, 47.6], distance: 2700, tilt: .45 }, start: { height: 2450, back: 1150 } },
    text: Object.fromEntries(['en', 'zh', 'ja'].map((lang, i) => [lang, language(i)])),
  };
}
