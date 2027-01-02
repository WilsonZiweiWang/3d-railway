// The words of the Czechia map in English, Chinese and Japanese, in that order.
import { dated, wordsOf } from '../timetable/text.mjs';
import { cities } from './tables.mjs';

export const words = wordsOf({
  title: ['Passenger rail network of Czechia', '捷克客运铁路网', 'チェコの旅客鉄道網'],
  subtitle: ['Long-distance, regional and suburban trains, metro and trams.', '长途列车、区域列车、市郊铁路、地铁和有轨电车。', '長距離列車、地域列車、近郊鉄道、地下鉄、トラム。'],
  asOf: ['Timetables published on 2 January 2027.', '依据2027年1月2日发布的时刻表。', '2027年1月2日発表の時刻表による。'],
  areaWords: { label: ['Region…', '州…', '州…'], aria: ['Fly to a region', '飞往州', '州へ移動'] },
  layers: {
    icr: { name: ['Long-distance trains', '长途列车', '長距離列車'], kind: ['Long-distance rail', '长途铁路', '長距離鉄道'] },
    cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
  },
  cityName: system => cities[system],
  about: [
    '<p>This map shows the routes of public passenger trains, the Prague metro and trams in Czechia. It leaves out tracks used only by freight, funiculars and replacement buses. Trains to Germany, Poland, Slovakia and Austria are drawn as far as the border.</p>',
    '<p>本图显示捷克的公共客运列车、布拉格地铁和有轨电车线路，不含仅供货运使用的轨道、缆索铁路和代行巴士。开往德国、波兰、斯洛伐克和奥地利的列车只画到边境。</p>',
    '<p>チェコの旅客列車、プラハ地下鉄、トラムの経路を示します。貨物専用の線路、ケーブルカー、代行バスは含みません。ドイツ、ポーランド、スロバキア、オーストリアへの列車は国境までを描いています。</p>',
  ],
  footer: ['Timetables: CIS JŘ, converted by Oběhy; PID (ROPID), IDS JMK (KORDIS JMK) (CC BY 4.0) · Track: © OpenStreetMap contributors (ODbL 1.0) · Neighbours: Natural Earth',
    '时刻表：CIS JŘ，由Oběhy转换；PID（ROPID）、IDS JMK（KORDIS JMK）（CC BY 4.0）· 轨道：© OpenStreetMap贡献者（ODbL 1.0）· 邻国轮廓：Natural Earth',
    '時刻表：CIS JŘ（Oběhyが変換）、PID（ROPID）、IDS JMK（KORDIS JMK）（CC BY 4.0）· 線路：© OpenStreetMap contributors（ODbL 1.0）· 隣国の輪郭：Natural Earth'],
  scope: ['The map covers Prague and all 13 regions of Czechia.', '本图涵盖布拉格及捷克全部13个州。', '対象はプラハとチェコの全13州です。'],
  inside: ['inside Czechia', '捷克境内', 'チェコ国内'],
  measured: (lang, { start, end }) => ({
    en: `Trains are measured against the national timetable for ${dated(start, lang)} to ${dated(end, lang)}, which covers every operator. The metro and trams are measured against the timetables for ${dated(start, lang)} to ${dated('20270331', lang)}. A pattern is one line with one sequence of stops; both directions count once. Share of the patterns that is drawn in full inside Czechia:`,
    zh: `列车以${dated(start, lang)}至${dated(end, lang)}的全国时刻表为准，该时刻表涵盖所有运营方；地铁和有轨电车以${dated(start, lang)}至${dated('20270331', lang)}的时刻表为准。同一线路、同一停站顺序算作一种运行模式，往返只计一次。在捷克境内完整绘出的运行模式比例：`,
    ja: `列車は${dated(start, lang)}から${dated(end, lang)}までの全国時刻表との照合で、この時刻表はすべての事業者を含みます。地下鉄とトラムは${dated(start, lang)}から${dated('20270331', lang)}までの時刻表との照合です。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。チェコ国内の全区間を描けたパターンの割合：`,
  }[lang]),
  gaps: [
    'Trains added after 2 January 2027 are missing. Also left out: funiculars, the cog tram in Ústí nad Labem, heritage railways that are not in the national timetable, and replacement buses, even where they stand in for trains for part of the year.',
    '2027年1月2日之后增开的列车未收录。同样未收录：缆索铁路、拉贝河畔乌斯季的齿轨电车、未列入全国时刻表的保存铁路，以及代行巴士（包括在部分时段代替列车的巴士）。',
    '2027年1月2日より後に追加された列車は含みません。ケーブルカー、ウースチー・ナド・ラベムのラック式トラム、全国時刻表にない保存鉄道、代行バス（一部の期間だけ列車に代わるものを含む）も対象外です。',
  ],
  notes: [[
    'The train timetable covers most of a year, so the map also shows trains that run only for part of it, such as summer tourist trains. Trains with a line number are listed under it, with the line’s usual ends. In regions that do not number their lines, trains are named here after their kind (Os is a stopping train, Sp a faster one) and their end stations, so those line names are this map’s own.',
    '列车时刻表涵盖近一年，因此图中也包括只在部分时段开行的列车，例如夏季旅游列车。有线路编号的列车按编号列出，并附上该线路通常的起讫站。在没有线路编号的地区，本图以列车种类（Os为普通列车，Sp为较快的列车）加起讫站命名，因此这些线路名称为本图自拟。',
    '列車の時刻表はほぼ1年分のため、夏の観光列車など、一部の期間だけ走る列車も描いています。系統番号のある列車は番号で載せ、その系統の主な起終点を添えています。番号のない地域の列車は、種別（Osは普通列車、Spは速い列車）と起終点で呼んでおり、これらの路線名はこの地図独自のものです。',
  ], [
    'The timetables come from CIS JŘ, the national timetable system. The Ministry of Transport, which runs it, allows both commercial and non-commercial use of the data. The CC0 waiver named below covers only Oběhy’s own work on the train data. In the city timetables, Oběhy also used data of PID and IDS JMK (CC BY 4.0) and placed many stops with the help of OpenStreetMap.',
    '时刻表来自捷克全国时刻表系统CIS JŘ。主管该系统的交通部允许将其数据用于商业和非商业用途。下列CC0声明仅涉及Oběhy对列车数据所做的工作。在城市时刻表中，Oběhy还使用了PID和IDS JMK的数据（CC BY 4.0），并借助OpenStreetMap确定了许多车站的位置。',
    '時刻表はチェコの全国時刻表システムCIS JŘのものです。これを運営する運輸省は、商用・非商用のどちらの利用も認めています。下記のCC0は、列車データに対するOběhy自身の作業だけに及びます。都市の時刻表では、OběhyはPIDとIDS JMKのデータ（CC BY 4.0）も使い、多くの停留所の位置をOpenStreetMapを参考に定めています。',
  ], [
    'The trams of Prague and Most follow temporary timetables in this period because of works, so some routes differ from the usual ones, and trains on metro line A pass Flora without stopping. Night trams and Prague’s heritage lines 41 and 42 are included. Three late-night diversions of Prague’s suburban lines S5 and S50 are not drawn, because the track they use is not clear.',
    '在此期间，布拉格和莫斯特的部分有轨电车因施工执行临时时刻表，走向与平时不同；地铁A线列车在Flora站通过不停。图中包括夜间有轨电车和布拉格的41、42路怀旧电车。布拉格市郊S5、S50线有三种深夜绕行方式因所用轨道不明而未绘出。',
    'この期間、プラハとモストのトラムの一部は工事のため臨時の時刻表で走り、通常と経路が異なります。地下鉄A線はFloraを通過します。夜間のトラムと、プラハの保存トラム41・42系統も含みます。プラハ近郊のS5・S50系統の深夜の迂回3パターンは、使う線路がはっきりしないため描いていません。',
  ]],
  data: ['The Czechia map data', '捷克地图数据', 'チェコの地図データ'],
});
