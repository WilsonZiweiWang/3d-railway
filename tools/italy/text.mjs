// Names and texts of the map in English, Chinese and Japanese.
import { closed } from './coverage.mjs';

export const asOf = ['30 December 2026', '2026年12月30日', '2026年12月30日'];
export const credits = '© OpenStreetMap contributors via Geofabrik (ODbL 1.0) · Trenord, Comune di Milano / AMAT, AMT Genova (timetable data, CC BY 4.0, adapted) · Natural Earth (public domain)';

// [key, region code, English, Chinese, Japanese, position, distance]
export const regions = [
  ['piemonte', '21', 'Piedmont', '皮埃蒙特', 'ピエモンテ', [7.95, 45.0], 330],
  ['valle-d-aosta', '23', 'Aosta Valley', '瓦莱达奥斯塔', 'ヴァッレ・ダオスタ', [7.4, 45.72], 130],
  ['lombardia', '25', 'Lombardy', '伦巴第', 'ロンバルディア', [9.7, 45.6], 330],
  ['trentino-alto-adige', '32', 'Trentino-South Tyrol', '特伦蒂诺-上阿迪杰', 'トレンティーノ＝アルト・アディジェ', [11.3, 46.45], 240],
  ['veneto', '34', 'Veneto', '威尼托', 'ヴェネト', [11.9, 45.6], 280],
  ['friuli-venezia-giulia', '36', 'Friuli Venezia Giulia', '弗留利-威尼斯朱利亚', 'フリウリ＝ヴェネツィア・ジュリア', [13.1, 46.1], 210],
  ['liguria', '42', 'Liguria', '利古里亚', 'リグーリア', [8.75, 44.25], 290],
  ['emilia-romagna', '45', 'Emilia-Romagna', '艾米利亚-罗马涅', 'エミリア＝ロマーニャ', [11.05, 44.5], 330],
  ['toscana', '52', 'Tuscany', '托斯卡纳', 'トスカーナ', [11.0, 43.45], 330],
  ['umbria', '55', 'Umbria', '翁布里亚', 'ウンブリア', [12.5, 42.95], 200],
  ['marche', '57', 'Marche', '马尔凯', 'マルケ', [13.2, 43.35], 220],
  ['lazio', '62', 'Lazio', '拉齐奥', 'ラツィオ', [12.75, 41.95], 280],
  ['abruzzo', '65', 'Abruzzo', '阿布鲁佐', 'アブルッツォ', [13.85, 42.2], 200],
  ['molise', '67', 'Molise', '莫利塞', 'モリーゼ', [14.55, 41.7], 140],
  ['campania', '72', 'Campania', '坎帕尼亚', 'カンパニア', [14.75, 40.85], 250],
  ['puglia', '75', 'Apulia', '普利亚', 'プッリャ', [16.7, 40.6], 480],
  ['basilicata', '77', 'Basilicata', '巴西利卡塔', 'バジリカータ', [16.05, 40.5], 210],
  ['calabria', '78', 'Calabria', '卡拉布里亚', 'カラブリア', [16.3, 38.85], 420],
  ['sicilia', '82', 'Sicily', '西西里', 'シチリア', [13.9, 37.35], 470],
  ['sardegna', '88', 'Sardinia', '撒丁岛', 'サルデーニャ', [9.0, 39.8], 520],
];

const metro = [' Metro', '地铁', '地下鉄', '#c84e77'], tram = [' trams', '有轨电车', '路面電車', '#42b19b'], light = [' light rail', '轻轨', 'ライトレール', '#58aaf5'];
const people = [' people mover', '自动旅客捷运', '新交通システム', '#ec9354'], own = (...names) => [...names, '#ec9354'];
const city = { to: ['Turin', '都灵', 'トリノ'], mi: ['Milan', '米兰', 'ミラノ'], ge: ['Genoa', '热那亚', 'ジェノヴァ'], bs: ['Brescia', '布雷西亚', 'ブレシア'], bg: ['Bergamo', '贝加莫', 'ベルガモ'],
  ve: ['Venice', '威尼斯', 'ヴェネツィア'], pd: ['Padua', '帕多瓦', 'パドヴァ'], ts: ['Trieste', '的里雅斯特', 'トリエステ'], bo: ['Bologna', '博洛尼亚', 'ボローニャ'], fi: ['Florence', '佛罗伦萨', 'フィレンツェ'],
  pi: ['Pisa', '比萨', 'ピサ'], pg: ['Perugia', '佩鲁贾', 'ペルージャ'], rm: ['Rome', '罗马', 'ローマ'], na: ['Naples', '那不勒斯', 'ナポリ'], pa: ['Palermo', '巴勒莫', 'パレルモ'], ct: ['Catania', '卡塔尼亚', 'カターニア'],
  ca: ['Cagliari', '卡利亚里', 'カリアリ'], ss: ['Sassari', '萨萨里', 'サッサリ'] };
// One system for each layer of the city lines: [city, kind, position, distance]
export const systems = {
  tom: ['to', metro, [7.64, 45.06], 22], tot: ['to', tram, [7.67, 45.07], 22], mim: ['mi', metro, [9.18, 45.47], 34], mit: ['mi', tram, [9.18, 45.47], 24],
  gem: ['ge', metro, [8.92, 44.41], 12], ger: ['ge', own(' Granarolo rack railway', '格拉纳罗洛齿轨铁路', 'グラナローロ登山鉄道'), [8.92, 44.42], 5], brm: ['bs', metro, [10.24, 45.54], 16], bgt: ['bg', light, [9.74, 45.72], 17],
  vet: ['ve', tram, [12.26, 45.48], 18], vep: ['ve', people, [12.313, 45.44], 4], pdt: ['pd', tram, [11.88, 45.405], 14], tst: ['ts', own(' – Opicina tram', '—奥皮奇纳电车', '・オピチーナ路面電車'), [13.78, 45.67], 9],
  bom: ['bo', own(' Marconi Express', '马可尼快线', 'マルコーニ・エクスプレス'), [11.31, 44.515], 9], fit: ['fi', tram, [11.22, 43.78], 18], pip: ['pi', own(' PisaMover', '机场捷运', 'ピサムーバー'), [10.398, 43.703], 4], pgm: ['pg', own(' Minimetrò', '小型地铁', 'ミニメトロ'), [12.375, 43.108], 6],
  rmm: ['rm', metro, [12.52, 41.88], 40], rmt: ['rm', tram, [12.49, 41.89], 20], nam: ['na', metro, [14.23, 40.85], 20], nat: ['na', tram, [14.28, 40.85], 14],
  pat: ['pa', tram, [13.35, 38.11], 18], ctm: ['ct', metro, [15.06, 37.51], 12], cat: ['ca', light, [9.14, 39.24], 14], sst: ['ss', light, [8.56, 40.73], 8],
};
export const cityOf = key => city[systems[key][0]];

export const layers = { hsr: ['High-speed trains', '高速列车', '高速列車'], icr: ['Intercity trains', '城际列车', '都市間列車'], cr: ['Regional and suburban trains', '区域及市郊列车', '地域・近郊列車'] };
export const kinds = { icr: ['Intercity railway', '城际铁路', '都市間鉄道'], cr: ['Regional railway', '区域铁路', '地域鉄道'] };
// [English, Chinese, Japanese, position of the label]. FRA2 is the second French outline.
export const neighbours = { FRA: ['France', '法国', 'フランス', [6.75, 44.9]], FRA2: ['Corsica (France)', '科西嘉（法国）', 'コルシカ（フランス）', [9.1, 42.15]], CHE: ['Switzerland', '瑞士', 'スイス', [8.35, 46.55]], AUT: ['Austria', '奥地利', 'オーストリア', [12.6, 47.15]], SVN: ['Slovenia', '斯洛文尼亚', 'スロベニア', [14.2, 45.95]],
  MCO: ['Monaco', '摩纳哥', 'モナコ', [7.42, 43.738]], SM: ['San Marino', '圣马力诺', 'サンマリノ', [12.46, 43.94]], VA: ['Vatican City', '梵蒂冈', 'バチカン市国', [12.4534, 41.9033]] };

// Stations with the largest labels, by their Italian name.
export const major = { 'Torino Porta Nuova': 'Torino', 'Milano Centrale': 'Milano', 'Genova Piazza Principe': 'Genova', 'Venezia Santa Lucia': 'Venezia', 'Verona Porta Nuova': 'Verona', 'Bologna Centrale': 'Bologna', 'Firenze Santa Maria Novella': 'Firenze',
  'Roma Termini': 'Roma', 'Napoli Centrale': 'Napoli', 'Bari Centrale': 'Bari', 'Ancona': 'Ancona', 'Trieste Centrale': 'Trieste', 'Palermo Centrale': 'Palermo', 'Catania Centrale': 'Catania', 'Messina Centrale': 'Messina', 'Cagliari': 'Cagliari', 'Sassari': 'Sassari' };

const about = [
  'High-speed, intercity, regional and suburban trains, metros and trams of Italy with Sicily and Sardinia, in the timetable that began on 13 December 2026. The high-speed layer shows every route of Frecce and Italo trains, also where they use ordinary track. Each line shows its usual stops, so single trains can skip some. Freight-only track, tourist trains, replacement buses and closed sections are left out. Lines stop at the border and at the Strait of Messina, which trains cross by ferry. Lengths cover the track drawn here, and parallel tracks count separately.',
  '收录意大利（含西西里和撒丁岛）的高速、城际、区域及市郊列车、地铁和有轨电车，依据2026年12月13日起的时刻表。高速图层标出 Frecce 和 Italo 列车的全部路线，包括其使用普通线路的区段。每条线路标出常规停站，个别车次可能不停靠其中一些。不含货运专线、观光列车、替代巴士和停运区段。线路止于国境和墨西拿海峡，列车由渡轮运送过海峡。里程仅统计图中轨道，平行轨道分别计算。',
  'イタリア（シチリア、サルデーニャを含む）の高速・都市間・地域・近郊列車、地下鉄、路面電車を、2026年12月13日からの時刻表に基づいて収録。高速列車のレイヤーは、在来線を走る区間も含めて Frecce と Italo の全経路を示します。各路線には通常の停車駅を示しており、通過する列車もあります。貨物専用線、観光列車、代行バス、休止区間は含みません。線路は国境と、列車がフェリーで渡るメッシーナ海峡で終わります。距離は掲載した線路が対象で、並行する線路は別々に数えます。',
];
const evidence = [
  'Services were checked against operators’ timetables and notices from December 2026 (links below). Turin’s tram lines were checked on independent pages because the operator’s site could not be reached. Track and stations are OpenStreetMap data of 29 December 2026. Timetable feeds under CC BY 4.0 gave the stops of Trenord, Milan and Genoa city lines. They were adapted: matched to OpenStreetMap track and reduced to typical stop patterns.',
  '运营情况依据2026年12月的运营方时刻表和公告核对（链接见下）。都灵有轨电车因无法访问运营方网站，改用独立网页核对。轨道和车站采用2026年12月29日的 OpenStreetMap 数据。Trenord 以及米兰、热那亚市内线路的停站来自以 CC BY 4.0 发布的时刻表数据，经过改编：与 OpenStreetMap 轨道匹配，并归纳为典型停站方式。',
  '運行状況は2026年12月の事業者の時刻表と告知（下のリンク）で確認しました。トリノの路面電車は事業者のサイトに接続できず、独立系のページで確認しました。線路と駅は2026年12月29日の OpenStreetMap データです。Trenord とミラノ・ジェノヴァ市内路線の停車駅は CC BY 4.0 の時刻表データによります。OpenStreetMap の線路と照合し、代表的な停車パターンにまとめる加工をしました。',
];
const licence = ['Map data licence', '地图数据许可', '地図データのライセンス'], feed = ['Timetable data licence', '时刻表数据许可', '時刻表データのライセンス'];
const patterns = [[/^Tram (.+)$/, '$1路有轨电车', '路面電車$1号線']];

export function language(i, lineNames, links) {
  const ui = { [asOf[0]]: asOf[i] };
  for (const row of regions) ui[row[2]] = row[2 + i];
  for (const row of [...Object.values(layers), ...Object.values(kinds), ...Object.values(neighbours)]) ui[row[0]] = row[i];
  const lines = {};
  for (const name of lineNames) if (patterns[0][0].test(name)) lines[name] = i ? name.replace(patterns[0][0], patterns[0][i]) : name;
  const list = Object.values(closed).map(([names, title]) => '<p><b>' + title[i] + '</b><br>' + names.join(' · ') + '</p>').join('');
  return {
    title: ['Italy', '意大利', 'イタリア'][i], subtitle: ['Passenger trains, metros and trams', '客运列车、地铁和有轨电车', '旅客列車、地下鉄、路面電車'][i], ui, lines, footer: credits,
    places: Object.fromEntries(Object.values(city).map(row => [row[0], row[i]])),
    systems: Object.fromEntries(Object.entries(systems).map(([key, [, kind]]) => [cityOf(key)[0] + kind[0], cityOf(key)[i] + kind[i]])),
    about: '<p>' + about[i] + '</p>',
    sources: '<p>' + evidence[i] + '</p><p>' + links.map(([name, url]) => '<a href="' + url.replaceAll('&', '&amp;') + '">' + name + '</a>').join(' · ') + '</p>' + list +
      '<p><a href="https://opendatacommons.org/licenses/odbl/1-0/">' + licence[i] + ' · ODbL 1.0</a> · <a href="https://creativecommons.org/licenses/by/4.0/">' + feed[i] + ' · CC BY 4.0</a></p>',
  };
}
