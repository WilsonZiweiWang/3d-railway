// The words of the Romania map in English, Chinese and Japanese, in that order.
import { dated, wordsOf } from '../timetable/text.mjs';
import { cities } from './tables.mjs';

export const words = wordsOf({
  title: ['Passenger rail network of Romania', '罗马尼亚客运铁路网', 'ルーマニアの旅客鉄道網'],
  subtitle: ['Long-distance and regional trains, metro and trams.', '长途列车、区域列车、地铁和有轨电车。', '長距離列車、地域列車、地下鉄、トラム。'],
  asOf: ['Train timetable published on 20 December 2026.', '依据2026年12月20日发布的列车时刻表。', '2026年12月20日発表の列車時刻表による。'],
  areaWords: { label: ['Region…', '地区…', '地方…'], aria: ['Fly to a region', '飞往地区', '地方へ移動'] },
  layers: {
    icr: { name: ['Long-distance trains', '长途列车', '長距離列車'], kind: ['Long-distance rail', '长途铁路', '長距離鉄道'] },
    cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
  },
  cityName: system => cities[system],
  about: [
    '<p>This map shows the routes of public passenger trains, the Bucharest metro and trams in Romania. It leaves out tracks used only by freight, heritage railways and replacement buses. Trains to Hungary, Bulgaria and Moldova are drawn as far as the border.</p>',
    '<p>本图显示罗马尼亚的公共客运列车、布加勒斯特地铁和有轨电车线路，不含仅供货运使用的轨道、保存铁路和代行巴士。开往匈牙利、保加利亚和摩尔多瓦的列车只画到边境。</p>',
    '<p>ルーマニアの旅客列車、ブカレスト地下鉄、トラムの経路を示します。貨物専用の線路、保存鉄道、代行バスは含みません。ハンガリー、ブルガリア、モルドバへの列車は国境までを描いています。</p>',
  ],
  footer: ['Train timetable: Informatică Feroviară (OGL-ROU-1.0) · Track, metro and trams: © OpenStreetMap contributors (ODbL 1.0) · Neighbours: Natural Earth',
    '列车时刻表：Informatică Feroviară（OGL-ROU-1.0）· 轨道、地铁和有轨电车：© OpenStreetMap贡献者（ODbL 1.0）· 邻国轮廓：Natural Earth',
    '列車時刻表：Informatică Feroviară（OGL-ROU-1.0）· 線路・地下鉄・トラム：© OpenStreetMap contributors（ODbL 1.0）· 隣国の輪郭：Natural Earth'],
  scope: ['The map covers all 41 counties of Romania and Bucharest, grouped into its eight development regions.', '本图涵盖罗马尼亚全部41个县及布加勒斯特，并按八个发展地区归组。', '対象はルーマニアの全41県とブカレストで、8つの開発地域にまとめています。'],
  inside: ['inside Romania', '罗马尼亚境内', 'ルーマニア国内'],
  measured: (lang, { start, end }) => ({
    en: `Trains are measured against the national timetable for ${dated(start, lang)} to ${dated(end, lang)}, which covers every operator. Metro and tram lines are measured against the list of lines that the operators run. A pattern is one line with one sequence of stops; both directions count once. Share of the patterns that is drawn in full inside Romania:`,
    zh: `列车以${dated(start, lang)}至${dated(end, lang)}的全国时刻表为准，该时刻表涵盖所有运营方；地铁和有轨电车以各运营方现行的线路清单为准。同一线路、同一停站顺序算作一种运行模式，往返只计一次。在罗马尼亚境内完整绘出的运行模式比例：`,
    ja: `列車は${dated(start, lang)}から${dated(end, lang)}までの全国時刻表との照合で、この時刻表はすべての事業者を含みます。地下鉄とトラムは各事業者が運行する路線の一覧との照合です。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。ルーマニア国内の全区間を描けたパターンの割合：`,
  }[lang]),
  drawn: [
    'Each route is the quickest one over mapped track between its stops, checked for detours and, for trains, against the running times. Where a train could take more than one track, the drawn one is likely but not confirmed by the operator. Tracks side by side are drawn as one line and slightly simplified. Stops sit on the drawn line.',
    '每条线路是各站之间沿已测绘轨道的最快路径，并检查了绕行；列车还核对了运行时间。列车可能经由多条轨道时，图中为最可能的一条，未经运营方确认。并行轨道合并为一条线并略作简化。车站标在绘出的线路上。',
    '各経路は、停車駅の間を地図上の線路で結ぶ最速の経路で、遠回りがないかを確認し、列車については所要時間とも照合しています。複数の線路を通りうる場合は可能性の高いものを描いており、事業者の確認は得ていません。並行する線路は1本にまとめ、少し簡略化しています。駅は描いた線の上に置いています。',
  ],
  gaps: [
    'Trains added after 20 December 2026 are missing. Also left out: heritage and forest railways such as the Mocănița lines, trams to and from the depot, and replacement buses. Galați’s tram line 39B is missing, and in Arad the stops of lines 7 and 18b west of the centre, because OpenStreetMap does not have those stops. A few stops in Oradea and Brăila are missing for the same reason.',
    '2026年12月20日之后增开的列车未收录。同样未收录：保存铁路和森林铁路（如Mocănița）、进出车库的电车，以及代行巴士。加拉茨的39B路电车，以及阿拉德7路和18b路在市中心以西的车站，因OpenStreetMap中没有这些车站而缺失。奥拉迪亚和布勒伊拉也有少数车站因同样原因缺失。',
    '2026年12月20日より後に追加された列車は含みません。Mocănițaなどの保存鉄道・森林鉄道、入出庫のトラム、代行バスも対象外です。ガラツィのトラム39B系統と、アラドの7・18b系統の中心部より西の停留所は、OpenStreetMapに停留所がないため含みません。オラデアとブライラのいくつかの停留所も同じ理由で欠けています。',
  ],
  notes: [[
    'The timetable covers most of a year, so the map also shows trains that run only for part of it, such as the summer trains to the Black Sea. Romania’s trains are filed by train number. They are named here after their kind or operator and their end stations, so those line names are this map’s own.',
    '该时刻表涵盖近一年，因此图中也包括只在部分时段开行的列车，例如夏季开往黑海沿岸的列车。罗马尼亚的列车按车次编列，本图以列车种类或运营方加起讫站命名，因此这些线路名称为本图自拟。',
    '時刻表はほぼ1年分のため、黒海沿岸への夏の列車など、一部の期間だけ走る列車も描いています。ルーマニアの列車は列車番号で載っています。ここでは種別または事業者と起終点で呼んでおり、これらの路線名はこの地図独自のものです。',
  ], [
    'The metro and tram lines are those that their operators listed around the turn of the year 2027. Iași’s lines 1, 8, 9 and 13 are shown cut short, as they are while tracks in Copou are rebuilt. The operators’ pages for Brăila and Ploiești are undated, so their lines are less certain.',
    '地铁和有轨电车线路以各运营方在2027年年初前后公布的为准。雅西的1、8、9、13路因Copou一带轨道重建而缩短，图中按缩短后的线路绘制。布勒伊拉和普洛耶什蒂的运营方资料未注明日期，因此这两地的线路较不确定。',
    '地下鉄とトラムは、2027年の年明け前後に各事業者が掲げていた路線です。ヤシの1・8・9・13系統は、Copouの線路改築に伴う短縮後の区間を描いています。ブライラとプロイェシュティは事業者の資料に日付がなく、路線の確かさはやや劣ります。',
  ]],
  data: ['The Romania map data', '罗马尼亚地图数据', 'ルーマニアの地図データ'],
}, { 'OGL-ROU-1.0': 'https://data.gov.ro/base/images/logoinst/OGL-ROU-1.0.pdf' });
