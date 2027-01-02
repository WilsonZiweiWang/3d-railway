// The words of the Turkey map in English, Chinese and Japanese, in that order.
import { dated, wordsOf } from '../timetable/text.mjs';
import { cities } from './tables.mjs';

const LISTS = 'https://www.e-yasamrehberi.com/tren-saatleri/', lists = text => `<a href="${LISTS}">${text}</a>`;

export const words = wordsOf({
  title: ['Passenger rail network of Turkey', '土耳其客运铁路网', 'トルコの旅客鉄道網'],
  subtitle: ['High-speed, long-distance and regional trains, suburban rail, metros and trams.', '高速列车、长途列车、区域列车、市郊铁路、地铁和有轨电车。', '高速列車、長距離列車、地域列車、近郊鉄道、地下鉄、トラム。'],
  asOf: ['Services known on 1 January 2027.', '截至2027年1月1日已知的运营线路。', '2027年1月1日時点で判明している運行。'],
  areaWords: { label: ['Region…', '地区…', '地方…'], aria: ['Fly to a region', '飞往地区', '地方へ移動'] },
  layers: {
    icr: { name: ['Long-distance trains', '长途列车', '長距離列車'], kind: ['Long-distance rail', '长途铁路', '長距離鉄道'] },
    cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
  },
  cityName: system => cities[system],
  about: [
    '<p>This map shows the routes of public passenger trains, metros and trams in Turkey. It leaves out tracks used only by freight, tourist trains and lines where trains are suspended. The train to Sofia is drawn as far as the border.</p>',
    '<p>本图显示土耳其的公共客运列车、地铁和有轨电车线路，不含仅供货运使用的轨道、观光列车和停运线路。开往索非亚的列车只画到边境。</p>',
    '<p>トルコの旅客列車、地下鉄、トラムの経路を示します。貨物専用の線路、観光列車、運休中の路線は含みません。ソフィア行きの列車は国境までを描いています。</p>',
  ],
  footer: ['Track and most city lines: © OpenStreetMap contributors (ODbL 1.0) · İzmir metro and trams: İzmir Metro and İzmir Tramvay (CC BY 4.0) · Neighbours: Natural Earth',
    '轨道和大部分城市线路：© OpenStreetMap贡献者（ODbL 1.0）· 伊兹密尔地铁和有轨电车：İzmir Metro、İzmir Tramvay（CC BY 4.0）· 邻国轮廓：Natural Earth',
    '線路と大半の都市路線：© OpenStreetMap contributors（ODbL 1.0）· イズミルの地下鉄とトラム：İzmir Metro、İzmir Tramvay（CC BY 4.0）· 隣国の輪郭：Natural Earth'],
  scope: ['The map covers all of Turkey, in its seven geographical regions.', '本图涵盖土耳其全境，按七个地理区域划分。', '対象はトルコ全土で、7つの地理的地方に分けています。'],
  inside: ['inside Turkey', '土耳其境内', 'トルコ国内'],
  measured: (lang, { start, end }) => ({
    en: `TCDD Taşımacılık, which runs the trains, publishes no open timetable file. The stops of its trains were typed from ${lists('published stop lists')}, most of them updated on 28 December 2026, not from TCDD itself. City lines come from OpenStreetMap, where volunteers map them, and were compared with published stop lists where there are any. Only İzmir’s metro and trams come from timetables, for ${dated(start, lang)} to ${dated(end, lang)}. A pattern is one line with one sequence of stops; both directions count once. Share of the patterns in these sources that is drawn in full inside Turkey:`,
    zh: `列车运营方TCDD Taşımacılık没有公开的时刻表文件。列车停站由人工按${lists('公开的停站列表')}录入（大多更新于2026年12月28日），并非直接来自TCDD。城市线路取自由志愿者绘制的OpenStreetMap，并尽可能与公开的停站列表比对。只有伊兹密尔的地铁和有轨电车取自时刻表（${dated(start, lang)}至${dated(end, lang)}）。同一线路、同一停站顺序算作一种运行模式，往返只计一次。这些来源中，在土耳其境内完整绘出的运行模式比例：`,
    ja: `列車を運行するTCDD Taşımacılıkは、時刻表のオープンデータを公開していません。列車の停車駅は、${lists('公開されている停車駅の一覧')}（大半は2026年12月28日更新）から手作業で入力したもので、TCDDから直接得たものではありません。都市の路線はボランティアが作成するOpenStreetMapにより、公開された一覧がある場合は照合しました。時刻表によるのはイズミルの地下鉄とトラムだけです（${dated(start, lang)}から${dated(end, lang)}まで）。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。これらの出典のパターンのうち、トルコ国内の全区間を描けた割合：`,
  }[lang]),
  drawn: [
    'Each route is the quickest one over mapped track between the stops in the source, checked for detours. Where a train could take more than one track, the drawn one is likely but not confirmed by the operator. Tracks side by side are drawn as one line and slightly simplified. Stops sit on the drawn line. Station names are those of OpenStreetMap or of İzmir’s timetables.',
    '每条线路是数据来源所列各站之间沿已测绘轨道的最快路径，并检查了绕行。列车可能经由多条轨道时，图中为最可能的一条，未经运营方确认。并行轨道合并为一条线并略作简化。车站标在绘出的线路上，站名按OpenStreetMap或伊兹密尔的时刻表显示。',
    '各経路は、出典にある停車駅の間を地図上の線路で結ぶ最速の経路で、遠回りがないか確認しています。複数の線路を通りうる場合は可能性の高いものを描いており、事業者の確認は得ていません。並行する線路は1本にまとめ、少し簡略化しています。駅は描いた線の上に置き、駅名はOpenStreetMapまたはイズミルの時刻表によります。',
  ],
  gaps: [
    'Left out because trains are suspended, as far as published pages say: Adana – Mersin, Adana – Niğde, Kayseri – Niğde, Adana – İskenderun, Adana – Osmaniye – İslahiye and İzmir – Söke, and the Toros, Erciyes, Fırat, Boğaziçi and Karesi expresses. Adapazarı station is shut, so its trains start at Mithatpaşa. Also left out: the Van – Tehran train, which could not be confirmed, tourist trains, the historic trams of İstiklal Avenue, Moda, Bursa (T3) and Antalya (T2), funiculars including İstanbul’s F3, and replacement buses. Missing stops: a few halts named only by their kilometre, the halts Gökçe, İsmailbey, Kayacık, Kepçeli and Yeniköy, and the tram stops Neo and Stadyum in Eskişehir, none of which could be placed.',
    '据公开网页，以下线路停运，因此未收录：阿达纳－梅尔辛、阿达纳－尼代、开塞利－尼代、阿达纳－伊斯肯德伦、阿达纳－奥斯曼尼耶－伊斯拉希耶、伊兹密尔－瑟凯，以及Toros、Erciyes、Fırat、Boğaziçi和Karesi特快。阿达帕扎勒站已关闭，该线列车从Mithatpaşa始发。同样未收录：无法确认是否开行的凡城－德黑兰列车、观光列车、独立大街、Moda、布尔萨（T3）和安塔利亚（T2）的怀旧电车、缆索铁路（包括伊斯坦布尔F3）以及代行巴士。缺少的车站：几个仅以里程命名的乘降所，Gökçe、İsmailbey、Kayacık、Kepçeli和Yeniköy乘降所，以及埃斯基谢希尔的Neo和Stadyum电车站，均无法定位。',
    '公開ページで運休とされているため含まないもの：アダナ～メルスィン、アダナ～ニーデ、カイセリ～ニーデ、アダナ～イスケンデルン、アダナ～オスマニエ～イスラヒエ、イズミル～ソケ、およびToros、Erciyes、Fırat、Boğaziçi、Karesi急行。アダパザル駅は閉鎖中のため、列車はMithatpaşa発です。このほか、運行を確認できなかったヴァン～テヘランの列車、観光列車、イスティクラル通り・Moda・ブルサ（T3）・アンタルヤ（T2）の保存トラム、イスタンブールのF3を含むケーブルカー、代行バスも対象外です。欠けている駅：キロ程だけで呼ばれるいくつかの停留所、Gökçe、İsmailbey、Kayacık、Kepçeli、Yeniköyの各停留所、エスキシェヒルのトラム停留所NeoとStadyum。いずれも位置を特定できませんでした。',
  ],
  notes: [[
    'High-speed and regional trains have no line numbers. They are named here after their end stations, so those line names are this map’s own; Bölgesel is the Turkish word for regional trains. Each high-speed line has every station that any of its trains serves, and most trains pass some of them. No times were checked, and a few trains run only on some days.',
    '高速列车和区域列车没有线路编号，本图按起讫站命名，因此这些线路名称为本图自拟；Bölgesel是土耳其语的“区域列车”。每条高速线路包括其任一车次停靠的所有车站，多数车次会跳过其中一些。本图未核对时刻，少数列车并非每天开行。',
    '高速列車と地域列車には路線番号がないため、起終点の名前で呼んでいます。これらの路線名はこの地図独自のものです。Bölgeselはトルコ語で地域列車を意味します。各高速路線には、いずれかの列車が停まるすべての駅を含めており、多くの列車は一部を通過します。時刻は確認しておらず、一部の列車は毎日は走りません。',
  ], [
    'We could not confirm that Bozüyük’s tram, Boztram, still runs regularly. The regions are the seven in common use; each province is placed whole in the one that holds most of it.',
    '无法确认博聚于克的有轨电车Boztram目前是否仍定期运行。地区采用通行的七大地理区域，每个省整体归入其大部分所在的地区。',
    'ボズユクのトラムBoztramが現在も定期運行しているかは確認できませんでした。地方は一般的な7区分で、各県はその大部分が属する地方にまとめて入れています。',
  ]],
  data: ['The Turkey map data', '土耳其地图数据', 'トルコの地図データ'],
});
