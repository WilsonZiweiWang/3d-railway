// The words of the Sweden map in English, Chinese and Japanese, in that order.
import { dated, wordsOf } from '../timetable/text.mjs';
import { cities } from './tables.mjs';

export const words = wordsOf({
  title: ['Passenger rail network of Sweden', '瑞典客运铁路网', 'スウェーデンの旅客鉄道網'],
  subtitle: ['Long-distance and regional trains, commuter rail, metro and trams.', '长途列车、区域列车、市郊铁路、地铁和有轨电车。', '長距離列車、地域列車、近郊鉄道、地下鉄、トラム。'],
  asOf: ['Timetable published on 31 December 2026.', '依据2026年12月31日发布的时刻表。', '2026年12月31日発表の時刻表による。'],
  areaWords: { label: ['Area…', '地区…', '地域…'], aria: ['Fly to an area', '飞往地区', '地域へ移動'] },
  layers: {
    icr: { name: ['Long-distance trains', '长途列车', '長距離列車'], kind: ['Long-distance rail', '长途铁路', '長距離鉄道'] },
    cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
  },
  cityName: system => cities[system],
  about: [
    '<p>This map shows the routes of public passenger trains, the metro and trams in Sweden. It leaves out tracks used only by freight, heritage railways and replacement buses. Trains to Norway, Denmark and Germany are drawn as far as the border.</p>',
    '<p>本图显示瑞典的公共客运列车、地铁和有轨电车线路，不含仅供货运使用的轨道、保存铁路和代行巴士。开往挪威、丹麦和德国的列车只画到边境。</p>',
    '<p>スウェーデンの旅客列車、地下鉄、トラムの経路を示します。貨物専用の線路、保存鉄道、代行バスは含みません。ノルウェー、デンマーク、ドイツへの列車は国境までを描いています。</p>',
  ],
  footer: ['Timetables: Samtrafiken, GTFS Sverige 2 (CC0 1.0) · Track: © OpenStreetMap contributors (ODbL 1.0) · Neighbours: Natural Earth',
    '时刻表：Samtrafiken，GTFS Sverige 2（CC0 1.0）· 轨道：© OpenStreetMap贡献者（ODbL 1.0）· 邻国轮廓：Natural Earth',
    '時刻表：Samtrafiken、GTFS Sverige 2（CC0 1.0）· 線路：© OpenStreetMap contributors（ODbL 1.0）· 隣国の輪郭：Natural Earth'],
  scope: ['The map covers all 21 counties of Sweden, grouped into the eight national areas that its statistics office uses.', '本图涵盖瑞典全部21个省，并按瑞典统计局使用的八个国家地区归组。', '対象はスウェーデンの全21県で、統計局が用いる8つの国内地域にまとめています。'],
  inside: ['inside Sweden', '瑞典境内', 'スウェーデン国内'],
  measured: (lang, { start, end }) => ({
    en: `Measured against the national timetable for ${dated(start, lang)} to ${dated(end, lang)}, which covers every public operator. A pattern is one line with one sequence of stops; both directions count once. Share of the patterns that is drawn in full inside Sweden:`,
    zh: `以${dated(start, lang)}至${dated(end, lang)}的全国时刻表为准，该时刻表涵盖所有公共运营方。同一线路、同一停站顺序算作一种运行模式，往返只计一次。在瑞典境内完整绘出的运行模式比例：`,
    ja: `${dated(start, lang)}から${dated(end, lang)}までの全国時刻表との照合です。この時刻表はすべての公共交通事業者を含みます。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。スウェーデン国内の全区間を描けたパターンの割合：`,
  }[lang]),
  drawn: [
    'Each route is the quickest one over mapped track between the stops in the timetable, checked for detours and against the running times. Where a train could take more than one track, the drawn one is likely but not confirmed by the operator. Tracks side by side are drawn as one line and slightly simplified. Stops sit on the drawn line.',
    '每条线路是时刻表所列各站之间沿已测绘轨道的最快路径，并检查了绕行和运行时间。列车可能经由多条轨道时，图中为最可能的一条，未经运营方确认。并行轨道合并为一条线并略作简化。车站标在绘出的线路上。',
    '各経路は、時刻表の停車駅の間を地図上の線路で結ぶ最速の経路で、遠回りと所要時間を確認しています。複数の線路を通りうる場合は可能性の高いものを描いており、事業者の確認は得ていません。並行する線路は1本にまとめ、少し簡略化しています。駅は描いた線の上に置いています。',
  ],
  gaps: [
    'Trains that do not run in these weeks are missing. So are Inlandsbanan’s trains between Mora, Östersund and Gällivare, which the timetable lists without any dates. Also left out: heritage railways (Lennakatten, and the narrow gauge between Hultsfred and Västervik), funiculars, Gothenburg’s trams to and from the depot, and replacement buses. Saltsjöbanan ends at Saltsjö-Järla while its last stretch to Slussen is shut.',
    '在这几周内不开行的列车未收录。Inlandsbanan在穆拉、厄斯特松德和耶利瓦勒之间的列车也未收录，因为时刻表没有给出其开行日期。同样未收录：保存铁路（Lennakatten，以及胡尔茨弗雷德与韦斯特维克之间的窄轨铁路）、缆索铁路、哥德堡进出车库的电车，以及代行巴士。Saltsjöbanan至Slussen的最后一段关闭期间，列车止于Saltsjö-Järla。',
    'この期間に走らない列車は含みません。Inlandsbananの列車（ムーラ、エステルスンド、イェリヴァレの間）も、時刻表に運行日の記載がないため含みません。保存鉄道（Lennakatten、フルツフレード～ヴェステルヴィーク間の狭軌線）、ケーブルカー、ヨーテボリの入出庫のトラム、代行バスも対象外です。SaltsjöbananはSlussenまでの末端区間が閉鎖中のため、Saltsjö-Järla止まりです。',
  ],
  notes: [[
    'Two lines on the map are not open for all of this period. Trains between Gothenburg and Stenungsund are replaced by buses until mid-March 2027, and trains between Storlien and Trondheim start in February 2027.',
    '图中有两条线路并非全程开通：哥德堡与斯泰农松德之间在2027年3月中旬前由巴士代行；斯图利恩与特隆赫姆之间的列车自2027年2月起开行。',
    'この期間を通しては走らない路線が2つあります。ヨーテボリ～ステーヌングスンド間は2027年3月中旬までバス代行、ストールリエン～トロンハイム間の列車は2027年2月からの運行です。',
  ], [
    'The timetable files most trains by train number. They are named here after the operator or brand and their end stations, so those line names are this map’s own. Since December 2026 some of Gothenburg’s trains use the new underground platforms of the West Link; the timetable does not say which, so the map shows one station.',
    '时刻表大多只按车次编列列车，本图以运营方或品牌加起讫站命名，因此这些线路名称为本图自拟。自2026年12月起，哥德堡部分列车使用西线隧道（Västlänken）的新地下站台；时刻表未注明是哪些列车，因此图中只显示一个车站。',
    '時刻表では大半の列車が列車番号だけで載っています。ここでは事業者またはブランドと起終点で呼んでおり、これらの路線名はこの地図独自のものです。2026年12月から、ヨーテボリの一部の列車は西リンク（Västlänken）の新しい地下ホームを使っていますが、どの列車かは時刻表に示されていないため、駅は1つとして描いています。',
  ]],
  data: ['The Sweden map data', '瑞典地图数据', 'スウェーデンの地図データ'],
});
