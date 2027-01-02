// The words of the United Kingdom map in English, Chinese and Japanese, in that order.
import { dated, wordsOf } from '../timetable/text.mjs';
import { cities } from './tables.mjs';

const OGL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/', ogl = text => `<a href="${OGL}">${text}</a>`;

export const words = wordsOf({
  title: ['Passenger rail network of the United Kingdom', '英国客运铁路网', 'イギリスの旅客鉄道網'],
  subtitle: ['High-speed, long-distance and regional trains, suburban rail, metros and trams.', '高速列车、长途列车、区域列车、市郊铁路、地铁和有轨电车。', '高速列車、長距離列車、地域列車、近郊鉄道、地下鉄、トラム。'],
  asOf: ['National Rail routes: OpenStreetMap, 31 December 2026.', '国家铁路线路：OpenStreetMap，2026年12月31日。', 'ナショナル・レールの経路：OpenStreetMap、2026年12月31日。'],
  areaWords: { label: ['Nation…', '构成国…', '構成国…'], aria: ['Fly to a nation', '飞往构成国', '構成国へ移動'] },
  layers: {
    icr: { name: ['Intercity trains', '城际列车', '都市間列車'], kind: ['Intercity rail', '城际铁路', '都市間鉄道'] },
    cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
  },
  cityName: system => cities[system],
  about: [
    '<p>This map shows the routes of public passenger trains, metros and trams in England, Scotland, Wales and Northern Ireland. It leaves out tracks used only by freight and heritage railways. International trains are drawn as far as the border.</p>',
    '<p>本图显示英格兰、苏格兰、威尔士和北爱尔兰的公共客运列车、地铁和有轨电车线路，不含仅供货运使用的轨道和保存铁路。国际列车只画到边境。</p>',
    '<p>イングランド、スコットランド、ウェールズ、北アイルランドの旅客列車、地下鉄、トラムの経路を示します。貨物専用の線路と保存鉄道は含みません。国際列車は国境までを描いています。</p>',
  ],
  footer: [`Trains and track: © OpenStreetMap contributors (ODbL 1.0) · Trams, metros and Northern Ireland: contains public sector information licensed under the ${ogl('Open Government Licence v3.0')} · Neighbours: Natural Earth`,
    `列车和轨道：© OpenStreetMap贡献者（ODbL 1.0）· 有轨电车、地铁和北爱尔兰：Contains public sector information licensed under the ${ogl('Open Government Licence v3.0')} · 邻国轮廓：Natural Earth`,
    `列車と線路：© OpenStreetMap contributors（ODbL 1.0）· トラム、地下鉄、北アイルランド：Contains public sector information licensed under the ${ogl('Open Government Licence v3.0')} · 隣国の輪郭：Natural Earth`],
  scope: ['The map covers England, Scotland, Wales and Northern Ireland.', '本图包括英格兰、苏格兰、威尔士和北爱尔兰。', '対象はイングランド、スコットランド、ウェールズ、北アイルランドです。'],
  inside: ['inside this area', '上述范围内', 'この範囲内'],
  measured: (lang, { start, end }) => ({
    en: `The operators’ timetable files for National Rail trains in Great Britain may not be republished here. Those trains, and the Nottingham trams, are taken from OpenStreetMap, where volunteers map them. They have not been checked against a timetable: some may be out of date, and some trains that run may be missing. The other trams and metros are taken from timetables for ${dated(start, lang)} to ${dated(end, lang)}. A pattern is one line with one sequence of stops; both directions count once. Share of the patterns in these sources that is drawn in full inside this area:`,
    zh: `大不列颠国家铁路列车的运营方时刻表文件不可在此再发布。这些列车以及诺丁汉有轨电车取自由志愿者绘制的OpenStreetMap，未与时刻表核对：部分内容可能过时，也可能缺少实际运行的列车。其他有轨电车和地铁取自${dated(start, lang)}至${dated(end, lang)}的时刻表。同一线路、同一停站顺序算作一种运行模式，往返只计一次。这些来源中，在上述范围内完整绘出的运行模式比例：`,
    ja: `グレートブリテンのナショナル・レールの列車は、事業者の時刻表ファイルをここで再配布できません。これらの列車とノッティンガムのトラムは、ボランティアが作成するOpenStreetMapによります。時刻表とは照合していないため、古い情報や、実際に走る列車の欠落がありえます。その他のトラムと地下鉄は${dated(start, lang)}から${dated(end, lang)}までの時刻表によります。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。これらの出典のパターンのうち、この範囲内の全区間を描けた割合：`,
  }[lang]),
  drawn: [
    'Each route is the quickest one over mapped track between the stops in the source, checked for detours and, where there is a timetable, against the scheduled time. Where a train could take more than one track, the drawn one is likely but not confirmed by the operator. Tracks side by side are drawn as one line and slightly simplified. Stops sit on the drawn line. Station names are those of OpenStreetMap or the timetable.',
    '每条线路是数据来源所列各站之间沿已测绘轨道的最快路径，并检查了绕行；有时刻表的还核对了运行时间。列车可能经由多条轨道时，图中为最可能的一条，未经运营方确认。并行轨道合并为一条线并略作简化。车站标在绘出的线路上，站名按OpenStreetMap或时刻表显示。',
    '各経路は、出典にある停車駅の間を地図上の線路で結ぶ最速の経路で、遠回りと、時刻表がある場合は所要時間を確認しています。複数の線路を通りうる場合は可能性の高いものを描いており、事業者の確認は得ていません。並行する線路は1本にまとめ、少し簡略化しています。駅は描いた線の上に置き、駅名はOpenStreetMapまたは時刻表によります。',
  ],
  gaps: [
    'Left out: heritage, miniature and tourist railways such as the Jacobite steam train, charter trains, car trains through the Channel Tunnel, airport shuttles between terminals, replacement buses, and the railways of the Isle of Man and the Channel Islands. Services that began with the timetable of 13 December 2026 may be missing. Also left out are the few Circle line trains that run to Barking or Ealing Broadway, and Hammersmith &amp; City line trains beyond Barking. No train runs between Corkickle and Whitehaven, where the tunnel has been shut since July 2025 with no date for reopening. The Northern Ireland timetable ended on 13 December 2026, so services there may have changed since.',
    '未收录：保存铁路、微型铁路和观光列车（如Jacobite蒸汽列车）、包车、英吉利海峡隧道汽车列车、机场航站楼间的接驳车、代行巴士，以及马恩岛和海峡群岛的铁路。2026年12月13日改点后新增的车次可能缺失。环线（Circle）开往Barking或Ealing Broadway的少数列车，以及Hammersmith &amp; City线驶过Barking的列车也未收录。Corkickle至Whitehaven的隧道自2025年7月起关闭，重开日期未定，目前没有列车。北爱尔兰的时刻表已于2026年12月13日到期，此后班次可能有变化。',
    '対象外：保存鉄道、ミニ鉄道、蒸気機関車ジャコバイト号などの観光列車、貸切列車、英仏海峡トンネルのカートレイン、空港ターミナル間の連絡車両、代行バス、およびマン島とチャンネル諸島の鉄道。2026年12月13日のダイヤ改正で始まった列車は欠けている可能性があります。BarkingやEaling Broadwayへ向かう一部のサークル線の列車と、Barkingより先へ行くハマースミス＆シティ線の列車も含みません。CorkickleとWhitehavenの間はトンネルが2025年7月から閉鎖されて再開日が決まっておらず、列車は走っていません。北アイルランドの時刻表は2026年12月13日で終了しており、その後変わっている可能性があります。',
  ],
  notes: [[
    'Most National Rail trains have no line numbers. They are grouped here by operator and end stations, so those line names are this map’s own. About sixty small stations are missing from the train routes in OpenStreetMap. They were added by hand to a local train on the same track, and that train need not call at all of them.',
    '大多数国家铁路列车没有线路编号，本图按运营方和起讫站归类，因此这些线路名称为本图自拟。约六十个小站未列入OpenStreetMap的列车线路，由人工加到同一轨道的普通列车上，该列车未必在所有这些车站停靠。',
    'ナショナル・レールの列車の多くには路線番号がないため、事業者と起終点でまとめました。これらの路線名はこの地図独自のものです。約60の小さな駅はOpenStreetMapの列車の経路に含まれていないため、同じ線路を走る普通列車に手作業で加えました。その列車がこれらの駅すべてに停まるとは限りません。',
  ], [
    'The stops of Hull Trains and of Grand Central’s Bradford trains were checked in those companies’ own timetables. A few local lines with no usable route in OpenStreetMap, such as Crewe – Derby and Ipswich – Peterborough, are drawn with the stations along them.',
    'Hull Trains以及Grand Central布拉德福德列车的停站按两家公司自己的时刻表核对。少数在OpenStreetMap中没有可用线路的地方线（如Crewe – Derby和Ipswich – Peterborough）按沿线车站绘出。',
    'Hull TrainsとGrand Centralのブラッドフォード行きの停車駅は、各社の時刻表で確認しました。OpenStreetMapに使える経路がない一部の地方路線（Crewe – Derby、Ipswich – Peterboroughなど）は、沿線の駅を結んで描いています。',
  ]],
  data: ['The United Kingdom map data', '英国地图数据', 'イギリスの地図データ'],
}, { 'Open Government Licence v3.0': OGL });
