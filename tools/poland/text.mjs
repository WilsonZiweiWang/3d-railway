// The words of the Poland map in English, Chinese and Japanese, in that order.
import { wordsOf } from '../timetable/text.mjs';
import { cities } from './tables.mjs';

export const words = wordsOf({
  title: ['Passenger rail network of Poland', '波兰客运铁路网', 'ポーランドの旅客鉄道網'],
  subtitle: ['Long-distance and regional trains, suburban rail, the Warsaw metro and trams.', '长途列车、区域列车、市郊铁路、华沙地铁和有轨电车。', '長距離列車、地域列車、近郊鉄道、ワルシャワ地下鉄、トラム。'],
  asOf: ['Timetables of 31 December 2026.', '时刻表日期：2026年12月31日。', '2026年12月31日時点の時刻表。'],
  areaWords: { label: ['Voivodeship…', '省…', '県…'], aria: ['Fly to a voivodeship', '飞往省份', '県へ移動'] },
  layers: {
    icr: { name: ['Intercity & night trains', '城际和夜间列车', '都市間・夜行列車'], kind: ['Intercity rail', '城际铁路', '都市間鉄道'] },
    cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
  },
  cityName: system => cities[system],
  about: [
    '<p>This map shows the routes of scheduled public passenger trains, metro and trams in Poland. It leaves out tracks used only by freight. International trains are drawn as far as the border.</p>',
    '<p>本图显示波兰按时刻表运行的公共客运列车、地铁和有轨电车的线路，不含仅供货运使用的轨道。国际列车只画到边境。</p>',
    '<p>ポーランドで時刻表に基づいて運行される旅客列車、地下鉄、トラムの経路を示します。貨物専用の線路は含みません。国際列車は国境までを描いています。</p>',
  ],
  footer: ['Timetables: PKP PLK, Koleje Mazowieckie and city operators · GTFS files: Mikołaj Kuranowski and city operators · Track: © OpenStreetMap contributors (ODbL 1.0) · Neighbours: Natural Earth',
    '时刻表：PKP PLK、Koleje Mazowieckie和各城市运营方 · GTFS文件：Mikołaj Kuranowski和各城市运营方 · 轨道：© OpenStreetMap贡献者（ODbL 1.0）· 邻国轮廓：Natural Earth',
    '時刻表：PKP PLK、Koleje Mazowieckie、各都市の事業者 · GTFSファイル：Mikołaj Kuranowskiと各都市の事業者 · 線路：© OpenStreetMap contributors（ODbL 1.0）· 隣国の輪郭：Natural Earth'],
  scope: ['The map covers all sixteen voivodeships of Poland.', '本图包括波兰全部十六个省。', '対象はポーランドの全16県です。'],
  inside: ['inside Poland', '波兰境内', 'ポーランド国内'],
  gaps: [
    'Left out: rail replacement buses, trolleybuses, funiculars, tourist and narrow-gauge railways, and trains that do not run in those weeks, such as summer trains. Closures and diversions in the timetable show as they ran. The timetables of Gorzów Wielkopolski and Elbląg are for December 2026, and that of Poznań’s trams covers 3 to 5 January 2027.',
    '未收录：铁路代行巴士、无轨电车、缆索铁路、观光和窄轨铁路，以及在上述日期内不运行的列车（如夏季列车）。时刻表中的停运和改道按实际运行显示。大波兰地区戈茹夫和埃尔布隆格采用2026年12月的时刻表，波兹南有轨电车的时刻表只含2027年1月3日至5日。',
    '対象外：列車代行バス、トロリーバス、ケーブルカー、観光鉄道・狭軌鉄道、およびこの期間に走らない列車（夏季列車など）。時刻表にある運休や迂回はそのまま反映しています。ゴジュフ・ヴィエルコポルスキとエルブロンクは2026年12月の時刻表、ポズナンのトラムは2027年1月3日から5日までの時刻表によります。',
  ],
  notes: [[
    'The national timetable file also gives the way of each train. Where that differs from the quickest route, the map follows it.',
    '全国时刻表文件还包含每趟列车的走向。与最快路径不同时，本图采用文件中的走向。',
    '全国時刻表のファイルには各列車の経路も含まれています。最速の経路と異なる場合は、ファイルの経路に従いました。',
  ], [
    'InterCity, TLK, PolRegio and some other trains have no line numbers. They are grouped here by brand and end stations, so those line names are this map’s own.',
    'InterCity、TLK、PolRegio等列车没有线路编号，本图按品牌和起讫站归类，因此这些线路名称为本图自拟。',
    'InterCity、TLK、PolRegioなどの列車には路線番号がないため、ブランドと起終点でまとめました。これらの路線名はこの地図独自のものです。',
  ], [
    'The trams of Wrocław, Częstochowa, Olsztyn and Grudziądz are not taken from a timetable. Their stops and track come from OpenStreetMap, and they have not been checked against the operators’ timetables.',
    '弗罗茨瓦夫、琴斯托霍瓦、奥尔什丁和格鲁琼兹的有轨电车并非取自时刻表，其车站和轨道来自OpenStreetMap，尚未与运营方的时刻表核对。',
    'ヴロツワフ、チェンストホヴァ、オルシュティン、グルジョンツのトラムは時刻表によるものではありません。停留所と線路はOpenStreetMapによるもので、事業者の時刻表とは未照合です。',
  ]],
  data: ['The Poland map data', '波兰地图数据', 'ポーランドの地図データ'],
}, {
  'PKP PLK public sector information terms': 'https://bip.plk-sa.pl/ponowne-wykorzystywanie/',
  'ZTM Warszawa terms': 'https://www.ztm.waw.pl/pliki-do-pobrania/dane-rozkladowe/',
  'ZTM Poznań terms': 'https://www.ztm.poznan.pl/otwarte-dane/dla-deweloperow/',
  'Łódź open data terms': 'https://otwarte.miasto.lodz.pl/',
});
