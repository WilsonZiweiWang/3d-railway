// The Chinese and Japanese names of lines, systems, operators, states and cities: Wikidata's labels, kept in downloads/us/wikidata.json
// by fetchLabels (../fetch.mjs) for the ids of labelIds. Every label was compared with its English name by eye on 23 December 2026.
// Where Wikidata has none, or one that names something else, the name stays in English. Station names always do.
import fs from 'node:fs';
import { buildings } from './building.mjs';
import { lines } from './lines.mjs';
import { systems } from './systems.mjs';

const LABELS = new URL('../../../downloads/us/wikidata.json', import.meta.url);

// The states with the District of Columbia and Puerto Rico, by the names of the Census outlines. The insets have the names of theirs.
export const states = {
  Alabama: 'Q173', Alaska: 'Q797', Arizona: 'Q816', Arkansas: 'Q1612', California: 'Q99', Colorado: 'Q1261', Connecticut: 'Q779', Delaware: 'Q1393',
  'District of Columbia': 'Q3551781', Florida: 'Q812', Georgia: 'Q1428', Hawaii: 'Q782', Idaho: 'Q1221', Illinois: 'Q1204', Indiana: 'Q1415', Iowa: 'Q1546',
  Kansas: 'Q1558', Kentucky: 'Q1603', Louisiana: 'Q1588', Maine: 'Q724', Maryland: 'Q1391', Massachusetts: 'Q771', Michigan: 'Q1166', Minnesota: 'Q1527',
  Mississippi: 'Q1494', Missouri: 'Q1581', Montana: 'Q1212', Nebraska: 'Q1553', Nevada: 'Q1227', 'New Hampshire': 'Q759', 'New Jersey': 'Q1408', 'New Mexico': 'Q1522',
  'New York': 'Q1384', 'North Carolina': 'Q1454', 'North Dakota': 'Q1207', Ohio: 'Q1397', Oklahoma: 'Q1649', Oregon: 'Q824', Pennsylvania: 'Q1400', 'Puerto Rico': 'Q1183',
  'Rhode Island': 'Q1387', 'South Carolina': 'Q1456', 'South Dakota': 'Q1211', Tennessee: 'Q1509', Texas: 'Q1439', Utah: 'Q829', Vermont: 'Q16551', Virginia: 'Q1370',
  Washington: 'Q1223', 'West Virginia': 'Q1371', Wisconsin: 'Q1537', Wyoming: 'Q1214',
};

// Who runs or owns the lines, under the name riders know, by the agency of the National Transit Map (of a line's takes, the first counts)
// or, for lines from OpenStreetMap, by the network, operator or name of the take. Lines with neither here have no operator in their note.
export const operators = {
  Amtrak: { en: 'Amtrak', wikidata: 'Q23239' },
  'Altamont Corridor Express': { en: 'Altamont Corridor Express', wikidata: 'Q434302' },
  'Bi State Development Agency of the Missouri Illinois Metropolitan District': { en: 'Metro Transit (St. Louis)', wikidata: 'Q122879277' },
  'Capital Metropolitan Transportation Authority': { en: 'CapMetro', wikidata: 'Q587830' },
  'Central Florida Commuter Rail': { en: 'SunRail', wikidata: 'Q3503715' },
  'Central Oklahoma Transportation and Parking Authority': { en: 'EMBARK' },
  'Central Puget Sound Regional Transit Authority': { en: 'Sound Transit', wikidata: 'Q3965367' },
  'Chicago Transit Authority': { en: 'Chicago Transit Authority', wikidata: 'Q117309' },
  'City and County of Honolulu': { en: 'Honolulu Department of Transportation Services' },
  'City and County of San Francisco': { en: 'San Francisco Municipal Transportation Agency', wikidata: 'Q7414072' },
  'City of Charlotte North Carolina': { en: 'Charlotte Area Transit System', wikidata: 'Q5085831' },
  'City of Cincinnati': { en: 'City of Cincinnati' },
  'City of Galveston': { en: 'Island Transit', wikidata: 'Q6083418' },
  'City of Kenosha': { en: 'Kenosha Area Transit', wikidata: 'Q6391318' },
  'City of Phoenix / City of Glendale / City of Scottsdale / Regional Public Transportation Authority / Valley Metro Rail, Inc.': { en: 'Valley Metro', wikidata: 'Q3553869' },
  'City of Portland': { en: 'City of Portland' },
  'City of Seattle': { en: 'City of Seattle' },
  'City of Tucson': { en: 'City of Tucson' },
  'County of Miami-Dade': { en: 'Miami-Dade County', wikidata: 'Q16994342' },
  'Dallas Area Rapid Transit': { en: 'Dallas Area Rapid Transit', wikidata: 'Q380660' },
  'Denton County Transportation Authority': { en: 'Denton County Transportation Authority', wikidata: 'Q5259601' },
  'Denver Regional Transportation District': { en: 'Regional Transportation District', wikidata: 'Q7309183' },
  'Detroit Transportation Corporation': { en: 'Detroit Transportation Corporation' },
  'Fort Worth Transportation Authority': { en: 'Trinity Metro', wikidata: 'Q5472408' },
  'Hillsborough Area Regional Transit Authority': { en: 'Hillsborough Area Regional Transit', wikidata: 'Q5763656' },
  'Jacksonville Transportation Authority': { en: 'Jacksonville Transportation Authority', wikidata: 'Q15051623' },
  'Kansas City, City of Missouri': { en: 'Kansas City Streetcar Authority' },
  'King County': { en: 'King County Metro', wikidata: 'Q6411393' },
  'Los Angeles County Metropolitan Transportation Authority': { en: 'LA Metro', wikidata: 'Q3259702' },
  'MTA Long Island Rail Road': { en: 'Long Island Rail Road', wikidata: 'Q125943' },
  'MTA New York City Transit': { en: 'MTA New York City Transit', wikidata: 'Q1325591' },
  'Maryland Transit Administration': { en: 'Maryland Transit Administration', wikidata: 'Q1863801' },
  'Massachusetts Bay Transportation Authority': { en: 'MBTA', wikidata: 'Q171985' },
  'McKinney Avenue Transit Authority': { en: 'McKinney Avenue Transit Authority' },
  'Metro Transit': { en: 'Metro Transit (Minnesota)', wikidata: 'Q3307442' },
  'Metro-North Commuter Railroad Company': { en: 'Metro-North Railroad', wikidata: 'Q125908' },
  'Metropolitan Atlanta Rapid Transit Authority': { en: 'MARTA', wikidata: 'Q1423792' },
  'Metropolitan Bus Authority / Alternativa de Transporte Integrado': { en: 'Alternativa de Transporte Integrado' },
  'Metropolitan Transit Authority of Harris County, Texas': { en: 'METRO (Harris County)', wikidata: 'Q5015387' },
  'New Jersey Transit Corporation': { en: 'NJ Transit', wikidata: 'Q498553' },
  'New Orleans Regional Transit Authority': { en: 'New Orleans Regional Transit Authority', wikidata: 'Q2138272' },
  'Niagara Frontier Transportation Authority': { en: 'Niagara Frontier Transportation Authority', wikidata: 'Q15114900' },
  'North County Transit District': { en: 'North County Transit District', wikidata: 'Q7054956' },
  'Northeast Illinois Regional Commuter Railroad Corporation': { en: 'Metra', wikidata: 'Q1814208' },
  'Northern Indiana Commuter Transportation District': { en: 'Northern Indiana Commuter Transportation District' },
  'Peninsula Corridor Joint Powers Board': { en: 'Peninsula Corridor Joint Powers Board' },
  'Pittsburgh Regional Transit': { en: 'Pittsburgh Regional Transit', wikidata: 'Q7230500' },
  'Port Authority Trans-Hudson Corporation': { en: 'Port Authority of New York and New Jersey', wikidata: 'Q908666' },
  'Port Authority Transit Corporation': { en: 'Port Authority Transit Corporation' },
  // M-1 Rail is still in the federal list, but the authority has owned and run the QLine since 2024: https://en.wikipedia.org/wiki/QLine
  'M-1 Rail': { en: 'Regional Transit Authority of Southeast Michigan', wikidata: 'Q16984055' },
  'Regional Transportation Authority': { en: 'Regional Transportation Authority (Tennessee)' },
  'Rio Metro Regional Transit District': { en: 'Rio Metro Regional Transit District' },
  'Rock Region Metropolitan Transit Authority': { en: 'Rock Region METRO', wikidata: 'Q5060353' },
  'Sacramento Regional Transit District': { en: 'Sacramento Regional Transit District', wikidata: 'Q7397015' },
  'San Diego Metropolitan Transit System': { en: 'San Diego Metropolitan Transit System', wikidata: 'Q3471406' },
  'San Francisco Bay Area Rapid Transit District': { en: 'BART', wikidata: 'Q610120' },
  'Santa Clara Valley Transportation Authority': { en: 'Santa Clara Valley Transportation Authority', wikidata: 'Q1456861' },
  'Sonoma-Marin Area Rail Transit District': { en: 'Sonoma-Marin Area Rail Transit District' },
  'South Florida Regional Transportation Authority': { en: 'South Florida Regional Transportation Authority', wikidata: 'Q7567246' },
  'Southeastern Pennsylvania Transportation Authority': { en: 'SEPTA', wikidata: 'Q2037863' },
  'Staten Island Rapid Transit Operating Authority': { en: 'Metropolitan Transportation Authority', wikidata: 'Q1146109' },
  'The Greater Cleveland Regional Transit Authority': { en: 'Greater Cleveland Regional Transit Authority', wikidata: 'Q1544412' },
  'Transportation District Commission of Hampton Roads': { en: 'Hampton Roads Transit', wikidata: 'Q5646293' },
  'Tri-County Metropolitan Transportation District of Oregon': { en: 'TriMet', wikidata: 'Q1766623' },
  'Utah Transit Authority': { en: 'Utah Transit Authority', wikidata: 'Q7902494' },
  'Virginia Railway Express': { en: 'Virginia Railway Express', wikidata: 'Q170781' },
  'Washington Metropolitan Area Transit Authority': { en: 'Washington Metropolitan Area Transit Authority', wikidata: 'Q7972051' },
  // Lines from OpenStreetMap. Those by name were looked up in the operator or owner of their English Wikipedia articles.
  Metrolink: { en: 'Metrolink', wikidata: 'Q766647' },
  CTrail: { en: 'CTrail', wikidata: 'Q105960269' },
  RTD: { en: 'Regional Transportation District', wikidata: 'Q7309183' },
  SacRT: { en: 'Sacramento Regional Transit District', wikidata: 'Q7397015' },
  'The Hop': { en: 'City of Milwaukee' },
  'MATA Trolley': { en: 'Memphis Area Transit Authority', wikidata: 'Q12061679' },
  Brightline: { en: 'Brightline', wikidata: 'Q27012668' },
  'Alaska Railroad': { en: 'Alaska Railroad', wikidata: 'Q1235460' },
  'AirTrain JFK': { en: 'Port Authority of New York and New Jersey', wikidata: 'Q908666' },
  'AirTrain Newark': { en: 'Port Authority of New York and New Jersey', wikidata: 'Q908666' },
  'Monongahela Incline': { en: 'Pittsburgh Regional Transit', wikidata: 'Q7230500' },
  'Duquesne Incline': { en: 'Pittsburgh Regional Transit', wikidata: 'Q7230500' },
  'Morgantown Personal Rapid Transit': { en: 'West Virginia University', wikidata: 'Q115376' },
  'Las Vegas Monorail': { en: 'Las Vegas Convention and Visitors Authority' },
  'El Paso Streetcar': { en: 'Sun Metro', wikidata: 'Q7638408' },
};

// Line names that several systems use. The page translates a line by its English name, so all of them have one translation; the system's
// name stands beside it. The words are those of Wikidata's labels of such lines without the system's name, as 红线 (BART) and
// レッドライン (MBTA). Null: no label has them.
const colour = (zh, ja) => ({ zh, ja }), letter = l => [`${l} Line`, { zh: `${l}线`, ja: `${l}線` }];
export const shared = {
  'Red Line': colour('红线', 'レッドライン'), 'Blue Line': colour('蓝线', 'ブルーライン'), 'Green Line': colour('绿线', 'グリーンライン'), 'Orange Line': colour('橙线', 'オレンジライン'),
  'Yellow Line': colour('黄线', 'イエローライン'), 'Purple Line': colour('紫线', 'パープルライン'), 'Silver Line': colour('银线', 'シルバーライン'), 'Gold Line': colour('金线', 'ゴールドライン'),
  'Brown Line': colour('棕线', 'ブラウンライン'), 'Pink Line': colour('粉红线', 'ピンクライン'),
  ...Object.fromEntries([...'ABCDEKLRTW'].map(letter)),
  'M-Line': { zh: null, ja: null },
};

// Labels put right, by id: {zh?, ja?, why}; null keeps the English name.
const former = 'The label is a former name.';
export const overrides = {
  Q6986548: { zh: '尼德罕线', why: 'The zh-hans label is not how Needham is said; this is the zh label.' },
  Q7294577: { zh: '拉里腾河谷线', why: 'The zh-hans label shortens the name beyond recognition; this is the zh label.' },
  Q481759: { zh: null, ja: null, why: 'The labels are the former name, Acela Express.' },
  Q6715935: { zh: '迈阿密国际机场旅客捷运系统', why: 'The label misspells Miami.' },
  Q1423792: { ja: null, why: 'The label is Atlanta and the short name run together, not the name of the authority.' },
  Q7055732: { ja: 'ノース・ジャージー・コースト線', why: 'The label misspells North.' },
  Q4338668: { zh: null, why: 'The label names the whole system, not the line.' },
  Q8565193: { zh: null, why: 'The label calls it a railway company, not a line.' },
  Q1217449: { ja: null, why: 'The label names the shuttle that ran before the Hartford Line.' },
  Q287167: { zh: '淘金者号', ja: null, why: 'The zh-hans and Japanese labels are the former name, San Joaquins; the zh label is the new one.' },
  Q5491659: { zh: '弗兰克林线', why: 'The zh-hans label names another place, Blackstone; this is the zh label.' },
  Q172516: { zh: '纽伯里波特/罗克波特线', why: 'The zh-hans label names a part of the Boston and Maine Railroad; this is the zh label.' },
  Q6805374: { zh: null, ja: null, why: 'The labels are the former name, Media/Elwyn.' },
  Q7008596: { ja: null, why: 'The label says Hartford Railroad.' },
  Q6941488: { zh: null, ja: null, why: 'The labels are the former name, Music City Star.' },
  Q4645737: { zh: null, why: 'The label is the former name, 91 Line.' },
  Q7562166: { ja: null, why: 'The label names the agency, not the line.' },
  Q1484044: { zh: '丹佛通勤铁路G线', why: 'The zh-hans label calls it a metro line; this is the zh label.' },
  Q19877104: { zh: '丹佛通勤铁路N线', why: 'The zh-hans label calls it light rail; this is the zh label.' },
  Q823251: { zh: null, ja: null, why: 'SEPTA now calls it the L; the label is its former name.' },
  Q837022: { zh: null, ja: null, why: 'SEPTA now calls it the B; the labels are its former name.' },
  Q2205806: { zh: null, ja: null, why: 'SEPTA now calls it the M; the labels are its former name.' },
  Q3444107: { zh: null, ja: null, why: 'SEPTA now calls it the G; the labels are its former number, 15.' },
  Q66788923: { zh: null, why: 'The label only says light rail line.' },
  Q3537097: { zh: '辛辛那提街车', ja: null, why: 'The zh-hans label has a former sponsor\'s name, and the Japanese one is English; this is the zh label.' },
  Q18153875: { ja: null, why: former },
  Q1067251: { ja: null, why: 'The label is the former name, Central Link.' },
  Q5328844: { ja: null, why: 'The label is the former name, Blue Line.' },
  Q1999971: { ja: null, why: 'The label is the former name, Orange Line.' },
  Q1137818: { zh: '旧金山轻轨F线', why: 'The zh-hans label is half translated; this is the zh label.' },
  Q962390: { ja: null, why: 'Without its brackets the label only says streetcar.' },
  Q3537134: { ja: null, why: 'The label is the former name, River Rail.' },
  Q2778618: { ja: null, why: 'The label is a link into the article on the airport.' },
  Q2138272: { zh: null, why: 'The label names the streetcars, not the authority.' },
  Q7054956: { ja: null, why: 'The label is a general term for a union of local governments.' },
  Q7230500: { zh: null, ja: null, why: 'The labels are the former name, Port Authority of Allegheny County.' },
  Q7397015: { zh: null, why: 'The label names the light rail, not the agency.' },
};

// Traditional characters and their simplified forms, in pairs: many labels have only a zh form, written in traditional ones.
export const simplified = '亞亚倫伦傑杰內内務务區区喬乔單单國国園园圖图場场奧奥學学寬宽島岛帶带廣广會会東东楓枫樂乐機机漢汉澤泽灘滩灣湾烏乌爾尔猶犹畫画眾众磯矶約约紅红納纳紐纽統统綠绿綫线維维線线緬缅縣县總总纜缆羅罗'
  + '聖圣聯联與与舊旧茲兹華华萊莱葉叶薩萨藍蓝蘇苏蘭兰號号蠔蚝計计設设誌志諸诸諾诺貝贝費费賓宾蹟迹車车軌轨輕轻輸输迺乃連连運运過过達达遜逊遠远邁迈銀银鐵铁長长門门關关陽阳際际雜杂電电頓顿風风馬马駁驳騰腾鳳凤鹽盐黃黄';
const pairs = [...simplified], SIMPLE = new Map(pairs.flatMap((c, i) => i % 2 ? [] : [[c, pairs[i + 1]]]));

const bare = label => label.replace(/\s*[(（][^()（）]*[)）]$/, '');
const simple = text => [...text].map(c => SIMPLE.get(c) ?? c).join('');

// labels: {id: {language: label}} as fetchLabels keeps them. Returns nameOf(id, language, english), the language being 'en', 'zh' or 'ja'.
export function namesFrom(labels, corrections = overrides, common = shared) {
  return (id, language, english) => {
    if (language === 'en') return english;
    if (Object.hasOwn(common, english)) return common[english][language] ?? english;
    if (!id) return english;
    const correction = corrections[id];
    if (correction && Object.hasOwn(correction, language)) return correction[language] ?? english;
    const own = labels[id];
    if (!own) throw new Error(`No Wikidata labels were fetched for ${id} (${english})`);
    const label = language === 'zh' ? own['zh-hans'] ?? own.zh : own[language];
    return label ? language === 'zh' ? simple(bare(label)) : bare(label) : english;
  };
}

let real;
// The name of a Wikidata item in 'en', 'zh' or 'ja'; english where there is no label. Needs the downloaded labels.
export function nameOf(id, language, english) {
  real ??= namesFrom(JSON.parse(fs.readFileSync(LABELS, 'utf8')));
  return real(id, language, english);
}

// Every Wikidata id of the tables, for fetchLabels.
export const labelIds = () => [...new Set([
  ...lines.map(l => l.wikidata), ...buildings.map(b => b.wikidata), ...Object.values(systems).flatMap(s => [s.wikidata, s.city.wikidata]),
  ...Object.values(operators).map(o => o.wikidata), ...Object.values(states),
])].filter(Boolean);
