// The notes of the lines: a computed part (operator, length, stations, lines on the same track) and sentences written by hand, each with
// the page it was read on.
import { lengthOf } from '../../routes/geo.mjs';
import { isCity } from '../routes.mjs';
import { changes } from './changes.mjs';
import { nameOf, operators } from './names.mjs';
import { systems } from './systems.mjs';

// The federal list of services, which names the services that a line of the map takes in.
export const TRANSIT_MAP = 'https://catalog.data.gov/dataset/national-transit-map-routes';
const wiki = page => 'https://en.wikipedia.org/wiki/' + page;

const say = (kind, type, en, date, source, what) => ({ en, type, kind, date, what, source });
const includes = (type, en, { en: list, zh, ja }) => say('includes', type, en, '', TRANSIT_MAP, { en: `Includes ${list}.`, zh: `包括${zh}。`, ja: `${ja}を含みます。` });

// {en, type, kind, date, what: {en, zh, ja}, source}: one sentence on a line of lines.mjs. kind: 'opened' (the line itself is new),
// 'extended', 'changed', 'suspended', 'onward' (where a train goes on to in Canada), 'includes' (variants folded into the line) or 'about'.
// date: when it happened, or '' if that is not the point.
export const sentences = [
  ...changes,
  say('about', 'hsr', 'Acela', '2025-08-28', wiki('Acela'), {
    en: 'Runs between Washington and Boston; the first five NextGen Acela trainsets entered service on 28 August 2025.',
    zh: '往返于华盛顿与波士顿之间；首批5列NextGen Acela新列车于2025年8月28日投入运营。',
    ja: 'ワシントンとボストンを結びます。新型車両NextGen Acelaの最初の5編成は2025年8月28日に営業運転を始めました。',
  }),

  say('opened', 'cr', 'Mardi Gras Service', '2025-08-18', wiki('Mardi_Gras_Service'), {
    en: 'Began on 18 August 2025, with two trains a day each way between New Orleans and Mobile.',
    zh: '2025年8月18日开行，往返于新奥尔良与莫比尔之间，每日双向各两班。',
    ja: '2025年8月18日に運行を始め、ニューオーリンズとモービルの間を1日2往復しています。',
  }),
  say('opened', 'icr', 'DART Silver Line', '2025-10-25', wiki('Silver_Line_(DART)'), {
    en: 'Opened on 25 October 2025 between DFW Airport Terminal B and Shiloh Road.',
    zh: '2025年10月25日开通，连接DFW Airport Terminal B与Shiloh Road。',
    ja: '2025年10月25日にDFW Airport Terminal BとShiloh Roadの間で開業しました。',
  }),
  say('opened', 'phoenix', 'B Line', '2025-06-07', wiki('B_Line_(Valley_Metro_Rail)'), {
    en: 'Began on 7 June 2025, when the track along Central Avenue south of downtown Phoenix opened as far as Baseline/Central Avenue; the part north of downtown to Metro Parkway is mostly older.',
    zh: '2025年6月7日开始运行，当天菲尼克斯市中心以南沿Central Avenue至Baseline/Central Avenue的新线路开通；市中心以北至Metro Parkway的路段大部分早已建成。',
    ja: '2025年6月7日、フェニックス中心部から南へCentral Avenue沿いにBaseline/Central Avenueまでの新しい区間が開業し、運行を始めました。中心部から北のMetro Parkwayまでは大部分が以前からある区間です。',
  }),

  say('extended', 'icr', 'MBTA Fall River/New Bedford Line', '2025-03-24', wiki('Fall_River/New_Bedford_Line'), {
    en: 'Took its present name on 24 March 2025, when the Middleborough/Lakeville Line was extended to Fall River and New Bedford.',
    zh: '2025年3月24日，Middleborough/Lakeville Line延伸至Fall River和New Bedford，并改为现名。',
    ja: '2025年3月24日にMiddleborough/Lakeville LineがFall RiverとNew Bedfordまで延伸され、現在の名称になりました。',
  }),
  say('extended', 'seattle', '2 Line', '2026-03-28', wiki('2_Line_(Sound_Transit)'), {
    en: 'Extended to Downtown Redmond on 10 May 2025 and across Lake Washington, joining Seattle and Bellevue, on 28 March 2026.',
    zh: '2025年5月10日延伸至Downtown Redmond，2026年3月28日跨越华盛顿湖，将西雅图与贝尔维尤连接起来。',
    ja: '2025年5月10日にDowntown Redmondまで延び、2026年3月28日にはワシントン湖を渡る区間が開業してシアトルとベルビューが結ばれました。',
  }),
  say('extended', 'seattle', '1 Line', '2025-12-06', wiki('1_Line_(Sound_Transit)'), {
    en: 'Extended south to Federal Way on 6 December 2025; Pinehurst station opened on 30 September 2026.',
    zh: '2025年12月6日向南延伸至Federal Way；Pinehurst站于2026年9月30日启用。',
    ja: '2025年12月6日に南のFederal Wayまで延伸し、2026年9月30日にPinehurst駅が開業しました。',
  }),
  say('extended', 'lametro', 'A Line', '2025-09-19', wiki('A_Line_(Los_Angeles_Metro)'), {
    en: 'Extended to Pomona North on 19 September 2025.', zh: '2025年9月19日延伸至Pomona North。', ja: '2025年9月19日にPomona Northまで延伸しました。',
  }),
  say('extended', 'lametro', 'C Line', '2025-06-06', wiki('2025_in_rail_transport'), {
    en: 'Extended from Aviation/Century to the LAX/Metro Transit Center on 6 June 2025.', zh: '2025年6月6日从Aviation/Century延伸至LAX/Metro Transit Center。', ja: '2025年6月6日にAviation/CenturyからLAX/Metro Transit Centerまで延伸しました。',
  }),
  say('extended', 'lametro', 'K Line', '2025-06-06', wiki('2025_in_rail_transport'), {
    en: 'Extended from Westchester/Veterans to Aviation/Century, by way of the LAX/Metro Transit Center, on 6 June 2025.', zh: '2025年6月6日从Westchester/Veterans经LAX/Metro Transit Center延伸至Aviation/Century。', ja: '2025年6月6日にWestchester/VeteransからLAX/Metro Transit Centerを経てAviation/Centuryまで延伸しました。',
  }),
  say('extended', 'lametro', 'D Line', '2026-05-08', 'https://www.metro.net/purple', {
    en: 'Extended by three stations to Wilshire/La Cienega on 8 May 2026.', zh: '2026年5月8日延伸3站，至Wilshire/La Cienega。', ja: '2026年5月8日にWilshire/La Cienegaまでの3駅が延伸開業しました。',
  }),
  say('extended', 'icr', 'SMART', '2025-05-31', wiki('Sonoma%E2%80%93Marin_Area_Rail_Transit'), {
    en: 'Extended north to Windsor on 31 May 2025.', zh: '2025年5月31日向北延伸至Windsor。', ja: '2025年5月31日に北のWindsorまで延伸しました。',
  }),
  say('extended', 'honolulu', 'Skyline', '2025-10-16', wiki('Skyline_(Honolulu)'), {
    en: 'Extended to Kahauiki on 16 October 2025.', zh: '2025年10月16日延伸至Kahauiki。', ja: '2025年10月16日にKahauikiまで延伸しました。',
  }),
  say('extended', 'kansascity', 'KC Streetcar', '2026-05-18', wiki('KC_Streetcar'), {
    en: 'Extended south to UMKC on 24 October 2025 and north to Berkley Riverfront on 18 May 2026.', zh: '2025年10月24日向南延伸至UMKC，2026年5月18日向北延伸至Berkley Riverfront。', ja: '2025年10月24日に南のUMKCまで、2026年5月18日に北のBerkley Riverfrontまで延伸しました。',
  }),
  say('extended', 'buffalo', 'Metro Rail', '2025-12-08', wiki('Buffalo_Metro_Rail'), {
    en: 'DL&W station opened on 8 December 2025.', zh: 'DL&W站于2025年12月8日启用。', ja: '2025年12月8日にDL&W駅が開業しました。',
  }),
  say('extended', 'icr', 'South Shore Line', '2026-03-31', 'https://mysouthshoreline.com/cmonon-corridor-service-commencement-march-31-2026/', {
    en: 'The Monon Corridor, a branch to Munster/Dyer, opened on 31 March 2026.', zh: '通往Munster/Dyer的支线Monon Corridor于2026年3月31日开通。', ja: 'Munster/Dyerへの支線Monon Corridorが2026年3月31日に開業しました。',
  }),

  say('changed', 'cr', 'Gold Runner', '2025-11', wiki('Gold_Runner'), {
    en: 'Called the San Joaquins until November 2025.', zh: '2025年11月前称San Joaquins。', ja: '2025年11月まではSan Joaquinsという名称でした。',
  }),
  say('changed', 'cr', 'Floridian', '2024-11-10', wiki('Floridian_(train)'), {
    en: 'Combines the Capitol Limited and the Silver Star since 10 November 2024; those two are to replace it in March 2027.', zh: '自2024年11月10日起由首都特快与银星号列车合并而成，计划于2027年3月恢复为原来的两趟列车。', ja: '2024年11月10日からキャピトル・リミテッドとシルバー・スターを統合して運行しています。2027年3月に元の2本の列車に戻る予定です。',
  }),
  say('changed', 'icr', 'Arrow', '2025-09-13', wiki('Arrow_(rail_service)'), {
    en: 'A hydrogen train has run here since 13 September 2025.', zh: '自2025年9月13日起有氢动力列车运行。', ja: '2025年9月13日から水素燃料の列車が走っています。',
  }),
  say('changed', 'nycsubway', 'F train', '2025-12-08', 'https://www.cbsnews.com/newyork/news/f-m-subway-lines-tunnel-swap', {
    en: 'Since 8 December 2025 it has crossed between Queens and Manhattan through the 53rd Street tunnel on weekdays, having swapped with the M.', zh: '自2025年12月8日起，工作日改经53rd Street隧道往返皇后区与曼哈顿，与M线互换。', ja: '2025年12月8日から、平日はM系統と入れ替わって53rd Streetのトンネルでクイーンズとマンハッタンの間を走ります。',
  }),
  say('changed', 'nycsubway', 'M train', '2025-12-08', 'https://www.cbsnews.com/newyork/news/f-m-subway-lines-tunnel-swap', {
    en: 'Since 8 December 2025 it has crossed between Queens and Manhattan through the 63rd Street tunnel on weekdays, having swapped with the F.', zh: '自2025年12月8日起，工作日改经63rd Street隧道往返皇后区与曼哈顿，与F线互换。', ja: '2025年12月8日から、平日はF系統と入れ替わって63rd Streetのトンネルでクイーンズとマンハッタンの間を走ります。',
  }),
  say('changed', 'cr', 'Amtrak Cascades', '2026-09-30', wiki('Amtrak_Cascades'), {
    en: 'The first two Airo trainsets entered service here on 30 September 2026.', zh: '首批2列Airo新列车于2026年9月30日在本线投入运营。', ja: '新型車両Airoの最初の2編成が2026年9月30日にこの路線で営業運転を始めました。',
  }),
  say('changed', 'sacramento', 'Blue Line', '2026-09-28', wiki('2026_in_rail_transport'), {
    en: 'Dos Rios station opened on 28 September 2026.', zh: 'Dos Rios站于2026年9月28日启用。', ja: '2026年9月28日にDos Rios駅が開業しました。',
  }),
  say('changed', 'sacramento', 'Green Line', '2026-10-15', wiki('2026_in_rail_transport'), {
    en: 'The station 7th & Railyards opened on 15 October 2026.', zh: '7th & Railyards站于2026年10月15日启用。', ja: '2026年10月15日に7th & Railyards駅が開業しました。',
  }),

  say('onward', 'cr', 'Adirondack', '', wiki('Adirondack_(train)'), { en: 'Trains go on to Montreal in Canada.', zh: '列车继续驶往加拿大蒙特利尔。', ja: '列車はカナダのモントリオールまで運行します。' }),
  say('onward', 'cr', 'Maple Leaf', '', wiki('Maple_Leaf_(train)'), { en: 'Trains go on to Toronto in Canada.', zh: '列车继续驶往加拿大多伦多。', ja: '列車はカナダのトロントまで運行します。' }),
  say('onward', 'cr', 'Amtrak Cascades', '', wiki('Amtrak_Cascades'), { en: 'The route goes on to Vancouver in Canada.', zh: '线路继续通往加拿大温哥华。', ja: '路線はカナダのバンクーバーまで続きます。' }),

  say('about', 'cr', 'Alaska Railroad', '', 'https://www.alaskarailroad.com/ride-a-train/schedules', {
    en: 'Trains shown: Denali Star, Aurora Winter Train and Hurricane Turn.', zh: '本图所示列车：Denali Star、Aurora Winter Train和Hurricane Turn。', ja: '対象の列車はDenali Star、Aurora Winter Train、Hurricane Turnです。',
  }),
  includes('nycsubway', '6 train', { en: 'the Pelham Bay Park Express (<6>)', zh: 'Pelham Bay Park Express（<6>）', ja: 'Pelham Bay Park Express（<6>）' }),
  includes('nycsubway', '7 train', { en: 'the Flushing Express (<7>)', zh: 'Flushing Express（<7>）', ja: 'Flushing Express（<7>）' }),
  includes('nycsubway', 'F train', { en: 'the Brooklyn F Express (<F>)', zh: 'Brooklyn F Express（<F>）', ja: 'Brooklyn F Express（<F>）' }),
  includes('path', 'Journal Square-33rd Street', { en: 'the service via Hoboken', zh: '经由Hoboken的班次', ja: 'Hoboken経由の列車' }),
  includes('icr', 'LIRR Ronkonkoma Branch', { en: 'the Greenport Service', zh: 'Greenport Service', ja: 'Greenport Service' }),
  includes('icr', 'Tri-Rail', { en: 'the Downtown Miami Link', zh: 'Downtown Miami Link', ja: 'Downtown Miami Link' }),
  includes('icr', 'Caltrain', { en: 'Local, Limited and Express trains and the South County Connector', zh: 'Local、Limited、Express列车和South County Connector', ja: 'Local、Limited、Expressの各列車とSouth County Connector' }),
  includes('septa', 'B', { en: 'the Broad Street Local, the Broad Street Express and the Broad-Ridge Spur', zh: 'Broad Street Local、Broad Street Express和Broad-Ridge Spur', ja: 'Broad Street Local、Broad Street Express、Broad-Ridge Spur' }),
  includes('okc', 'Downtown Loop', { en: 'the Thunder Shuttle Loop', zh: 'Thunder Shuttle Loop', ja: 'Thunder Shuttle Loop' }),
];

const own = line => sentences.filter(n => n.en === line.en && n.type === line.type);

// Whether the page marks a line as new: only one that opened in 2025 or 2026, not one that was extended. Always give the page this value,
// since it otherwise looks for those years in the note.
export const isRecent = line => own(line).some(n => n.kind === 'opened' && /^202[56]/.test(n.date));

// Who runs a line, {en, wikidata}, or undefined.
const operatorOf = ({ take: [first] }) => first.osm ? [first.osm.network, first.osm.operator, first.osm.name].map(n => operators[n]).find(Boolean) : operators[first.agency];

const number = (n, digits) => n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
// Whole kilometres from 100 on, else one decimal.
export const kilometres = metres => number(metres / 1000, metres < 99950 ? 1 : 0);

const SHOWN = 5;             // how many lines on the same track a note names
const and = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);

function sharedWith(line, sharing, name) {
  const called = language => sharing.slice(0, SHOWN).map(other => {
    const text = name(other.wikidata, language, other.en), system = other.type !== line.type && isCity(other.type) && systems[other.type];
    if (!system) return text;
    const place = name(system.wikidata, language, system.name.en);
    return place === text ? text : language === 'en' ? `${text} (${place})` : `${text}（${place}）`;
  });
  const more = sharing.length - SHOWN, all = sharing.length;
  return {
    en: `Shares track with ${and(more > 0 ? [called('en').join(', '), `${more} more`] : called('en'))}.`,
    zh: `与${called('zh').join('、')}${more > 0 ? `等${all}条线路` : ''}共用轨道。`,
    ja: `${called('ja').join('、')}${more > 0 ? `など${all}路線` : ''}と線路を共用しています。`,
  };
}

// The note of an entry of lines.mjs, or of one being built. stats: {length in metres, stations: how many}; sharing: the entries that use
// track of this one in the same layer; name: as nameOf of names.mjs.
export function noteFor(line, stats, sharing = [], name = nameOf) {
  const building = line.type === 'uc' || !!line.becomes;
  if (!Number.isFinite(stats?.length) || !building && !Number.isInteger(stats.stations)) throw new Error(`${line.en} (${line.type}): a note needs the length and the number of stations`);
  const km = kilometres(stats.length), count = stats.stations;
  const parts = [];
  if (building) parts.push(line.note, { en: `${km} km shown.`, zh: `本图所示长度为${km}公里。`, ja: `地図上の延長は${km} kmです。` });
  else {
    const operator = operatorOf(line), runs = language => operator ? name(operator.wikidata, language, operator.en) + { en: '; ', zh: '，', ja: '。' }[language] : '';
    parts.push({ en: `${runs('en')}${km} km, ${count} ${count === 1 ? 'station' : 'stations'}.`, zh: `${runs('zh')}${km}公里，${count}站。`, ja: `${runs('ja')}${km} km、${count}駅。` });
    if (sharing.length) parts.push(sharedWith(line, sharing, name));
    parts.push(...own(line).map(n => n.what));
  }
  return { en: parts.map(p => p.en).join(' '), zh: parts.map(p => p.zh).join(''), ja: parts.map(p => p.ja).join('') };
}

// Lines that are drawn as one where they run side by side, though each has tracks of its own: {type, one, other, source}, no line of `one`
// sharing track with a line of `other`.
export const ownTracks = [
  { type: 'nycsubway', one: ['1 train', '2 train', '3 train', '4 train', '5 train', '6 train', '7 train'], other: [...'ABCDEFGJLMNQRWZ'].map(l => `${l} train`), source: wiki('New_York_City_Subway_rolling_stock') },
  { type: 'nycsubway', one: ['E train'], other: ['J train', 'Z train'], source: wiki('Archer_Avenue_lines') },
  { type: 'mbta', one: ['Orange Line'], other: ['Green Line D Branch', 'Green Line E Branch'], source: wiki('Haymarket_station_(MBTA)') },
  { type: 'septa', one: ['L'], other: ['T1', 'T2', 'T3', 'T4', 'T5'], source: wiki('Drexel_Station_at_30th_Street') },
];
const apart = (a, b) => ownTracks.some(({ type, one, other }) => a.type === type && b.type === type && (one.includes(a.en) && other.includes(b.en) || one.includes(b.en) && other.includes(a.en)));

const TOGETHER = 500;        // metres: lines that only meet at a junction, or cross, don't share track
// What noteFor needs of every line, by its number: [{length in metres, stations, sharing}], sharing being the entries that use at least
// TOGETHER metres of its track, the longest first. stretches: routesFor's. places: placesFor's. In true places, before the insets move.
export function statsFor({ entries, stretches, places }) {
  const stats = entries.map(() => ({ length: 0, stations: 0, shared: new Map() }));
  for (const { services, points } of stretches) {
    const metres = lengthOf(points);
    for (const i of services) {
      stats[i].length += metres;
      for (const j of services) if (j !== i) stats[i].shared.set(j, (stats[i].shared.get(j) ?? 0) + metres);
    }
  }
  for (const { lines } of Object.values(places)) for (const i of lines) stats[i].stations++;
  return stats.map(({ length, stations, shared }, i) => ({
    length, stations, sharing: [...shared].filter(([j, metres]) => metres >= TOGETHER && !apart(entries[i], entries[j])).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([j]) => entries[j]),
  }));
}
