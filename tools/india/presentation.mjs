// Wording, layers and camera positions. English, Chinese and Japanese are listed in that order.
const languages = ['en', 'zh', 'ja'];
const COVERAGE = 'https://github.com/WilsonZiweiWang/3d-railway/blob/main/tools/india/coverage.md';

// The six groups follow India's zonal councils and the north-eastern states.
export const regions = [
  ['n', 'North India', '印度北部', '北インド', ['HR','HP','PB','RJ','DL','CH','JK','LA'], [75.6, 29.2], 1150],
  ['c', 'Central India', '印度中部', '中央インド', ['CT','UT','UP','MP'], [80, 25], 1250],
  ['e', 'East India', '印度东部', '東インド', ['BR','JH','OR','WB'], [86, 23], 1000],
  ['ne', 'Northeast India', '印度东北部', '北東インド', ['AR','AS','MN','ML','MZ','NL','SK','TR'], [92.9, 25.8], 800],
  ['w', 'West India', '印度西部', '西インド', ['GJ','MH','GA','DH'], [74, 20], 1150],
  ['s', 'South India', '印度南部', '南インド', ['AP','KA','KL','TN','TG','PY'], [78, 13.8], 1300],
].map(([id, name, zh, ja, states, at, distance]) => ({ id, name, zh, ja, states, at, distance, tilt: .5 }));

const cities = {
  del: ['Delhi', '德里', 'デリー', '#e0607e'],
  rrts: ['Delhi–Meerut', '德里至密拉特', 'デリー・メーラト間', '#8f7bf0'],
  mee: ['Meerut', '密拉特', 'メーラト', '#3fb68b'],
  noi: ['Noida', '诺伊达', 'ノイダ', '#35b6c9'],
  gur: ['Gurugram', '古尔冈', 'グルグラム', '#d59a3a'],
  mum: ['Mumbai', '孟买', 'ムンバイ', '#4f9df0'],
  nmu: ['Navi Mumbai', '新孟买', 'ナビムンバイ', '#e07a3f'],
  blr: ['Bengaluru', '班加罗尔', 'ベンガルール', '#a45fd0'],
  kol: ['Kolkata', '加尔各答', 'コルカタ', '#3f8fd8'],
  che: ['Chennai', '金奈', 'チェンナイ', '#4bb36b'],
  hyd: ['Hyderabad', '海得拉巴', 'ハイデラバード', '#d85c5c'],
  ahm: ['Ahmedabad and Gandhinagar', '艾哈迈达巴德和甘地讷格尔', 'アーメダバード・ガンディーナガル', '#d8b13f'],
  pun: ['Pune', '浦那', 'プネー', '#9a6fe0'],
  nag: ['Nagpur', '那格浦尔', 'ナーグプル', '#e58a4a'],
  koc: ['Kochi', '科钦', 'コーチ', '#38b5a8'],
  luc: ['Lucknow', '勒克瑙', 'ラクナウ', '#d9536f'],
  kan: ['Kanpur', '坎普尔', 'カーンプル', '#e39a45'],
  jai: ['Jaipur', '斋浦尔', 'ジャイプル', '#e276ac'],
  agr: ['Agra', '阿格拉', 'アーグラ', '#c9b24a'],
  ind: ['Indore', '印多尔', 'インドール', '#dcc04c'],
  bho: ['Bhopal', '博帕尔', 'ボーパール', '#ea8d52'],
  pat: ['Patna', '巴特那', 'パトナ', '#5a9be6'],
};
const kinds = key => key === 'rrts' ? [' Namo Bharat rapid rail', ' Namo Bharat 快速铁路', ' ナモ・バーラト高速通勤鉄道']
  : key === 'gur' ? [' Rapid Metro', '快速地铁', ' ラピッドメトロ'] : [' Metro', '地铁', ' メトロ'];

// Frame each city on the stops that its own lines serve.
export function systems(used, services) {
  return Object.fromEntries(Object.entries(cities).filter(([key]) => used.has(key)).map(([key, [city, , , color]]) => {
    const points = services.filter(s => s.layer === key).flatMap(s => s.stops.map(stop => stop.point));
    const [west, east] = [Math.min, Math.max].map(pick => pick(...points.map(p => p[0])));
    const [south, north] = [Math.min, Math.max].map(pick => pick(...points.map(p => p[1])));
    const span = Math.max((east - west) * 92, (north - south) * 100);
    return [key, { name: city + kinds(key)[0], city, color,
      at: [(west + east) / 2, (south + north) / 2], distance: Math.round(Math.max(14, span * 1.6)) }];
  }));
}

export const layers = {
  icr: { name: 'Intercity trains', kind: 'Intercity train' },
  cr: { name: 'Regional & suburban rail', kind: 'Regional or suburban railway' },
};

export const view = {
  origin: [82.8, 22.5], scale: [92, 100], grid: [0, 0], detail: .1, mobileSpan: 2900, mobileMinDistance: 4100,
  near: { r1: 6500, r2: 700, r3: 60, dots: 320 },
  whole: { at: [81, 20.4], distance: 4100, tilt: .46 },
  start: { height: 3674, back: 1820 },
};

const titles = ['India · Passenger rail preview', '印度 · 客运铁路预览', 'インド · 旅客鉄道プレビュー'];
const subtitles = ['Selected passenger services', '部分客运服务', '主な旅客列車'];
export const date = ['29 December 2026', '2026年12月29日', '2026年12月29日'];
const scope = [
  'This preview shows selected, regularly scheduled public passenger services: intercity, regional and suburban trains, metros and rapid rail. It includes track shared with freight where a mapped passenger service uses it. Freight-only, closed, planned, tourist and seasonal lines are left out. Figures cover the mapped services only, not all of Indian Railways. Each line is drawn in one direction and shared track counts once. Trains that use parallel tracks add about 5% to the length. Stops with the same name count as one station per network.',
  '本预览收录部分定期开行的公共客运服务，包括城际、区域和市郊列车，以及地铁和快速铁路。客货共线区段如有收录的客运列车经过，也会显示。纯货运、停运、规划、观光和季节性线路不在其中。数据仅统计图示服务，并非印度铁路全网。每条线路只画一个方向，共用轨道只计一次。部分列车走并行轨道，使总里程约多出5%。同一网络内的同名车站计为一站。',
  '定期運行の公共旅客列車の一部を収録したプレビューです。都市間、地域、近郊列車、メトロ、高速通勤鉄道を含みます。貨物と共用の線路も、収録した旅客列車が走る区間は表示します。貨物専用、休廃止、計画中、観光用、季節運行の路線は対象外です。数値は収録した列車のみの集計で、インド鉄道全体ではありません。各路線は片方向だけを描き、共用区間は1回だけ数えます。並行する線路を走る列車があるため、距離は約5%多くなっています。同じ事業網の同名駅は1駅とします。',
];
const evidence = [
  'Track and station positions come from OpenStreetMap on 29 December 2026. Services were checked against the sources in the coverage report, which lists what is mapped, partial or missing. The official train timetable could not be opened, so train stops were compared with a public timetable site.',
  '轨道和车站位置来自2026年12月29日的 OpenStreetMap 数据。各项服务已对照覆盖报告所列资料核查，报告说明了已收录、部分收录和缺失的内容。由于无法打开官方列车时刻表，列车停站是与公开时刻表网站比对的。',
  '線路と駅の位置は2026年12月29日の OpenStreetMap によります。列車は収録範囲の報告に挙げた資料と照合しました。報告には収録済み、一部収録、未収録の内容を記しています。公式の列車時刻表を開けなかったため、停車駅は公開の時刻表サイトと照合しました。',
];
const report = ['Inventory and known gaps', '收录清单与已知缺口', '収録一覧と未収録の範囲'];
const licence = ['Open Database License', '开放数据库许可证', 'Open Database License'];
const layerNames = {
  'Intercity trains': ['Intercity trains', '城际列车', '都市間列車'],
  'Intercity train': ['Intercity train', '城际列车', '都市間列車'],
  'Regional & suburban rail': ['Regional & suburban rail', '区域及市郊铁路', '地域・近郊鉄道'],
  'Regional or suburban railway': ['Regional or suburban railway', '区域或市郊铁路', '地域・近郊鉄道'],
};

export function text(used) {
  return Object.fromEntries(languages.map((language, i) => {
    const shown = Object.entries(cities).filter(([key]) => used.has(key));
    return [language, {
      title: titles[i], subtitle: subtitles[i], about: '<p>' + scope[i] + '</p>',
      sources: `<p>${scope[i]}</p><p>${evidence[i]}</p><p><a href="${COVERAGE}">${report[i]}</a> · `
        + `<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · `
        + `<a href="https://opendatacommons.org/licenses/odbl/1-0/">${licence[i]}</a></p>`,
      footer: '© OpenStreetMap contributors (ODbL 1.0) · Natural Earth',
      ui: { [date[0]]: date[i], ...Object.fromEntries(Object.entries(layerNames).map(([key, names]) => [key, names[i]])),
        ...Object.fromEntries(regions.map(({ name, zh, ja }) => [name, [name, zh, ja][i]])) },
      places: Object.fromEntries(shown.map(([, city]) => [city[0], city[i]])),
      systems: Object.fromEntries(shown.map(([key, city]) => [city[0] + kinds(key)[0], city[i] + kinds(key)[i]])),
    }];
  }));
}
