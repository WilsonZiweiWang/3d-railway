// The words of the Spain map in English, Chinese and Japanese, in that order.
import { wordsOf } from '../timetable/text.mjs';
import { cities } from './tables.mjs';

export const words = wordsOf({
  title: ['Passenger rail network of Spain', '西班牙客运铁路网', 'スペインの旅客鉄道網'],
  subtitle: ['High-speed, long-distance and regional trains, suburban rail, metros and trams.', '高速列车、长途列车、区域列车、市郊铁路、地铁和有轨电车。', '高速列車、長距離列車、地域列車、近郊鉄道、地下鉄、トラム。'],
  asOf: ['Timetables of 31 December 2026.', '时刻表日期：2026年12月31日。', '2026年12月31日時点の時刻表。'],
  areaWords: { label: ['Region…', '自治区…', '自治州…'], aria: ['Fly to an autonomous community', '飞往自治区', '自治州へ移動'] },
  layers: {
    icr: { name: ['Intercity trains', '城际列车', '都市間列車'], kind: ['Intercity rail', '城际铁路', '都市間鉄道'] },
    cr: { name: ['Regional rail', '区域铁路', '地域鉄道'], kind: ['Regional rail', '区域铁路', '地域鉄道'] },
  },
  cityName: system => cities[system],
  about: [
    '<p>This map shows the routes of scheduled public passenger trains, metros and trams in mainland Spain and the Balearic Islands. It leaves out tracks used only by freight. International trains are drawn as far as the border.</p>',
    '<p>本图显示西班牙本土和巴利阿里群岛按时刻表运行的公共客运列车、地铁和有轨电车的线路，不含仅供货运使用的轨道。国际列车只画到边境。</p>',
    '<p>スペイン本土とバレアレス諸島で時刻表に基づいて運行される旅客列車、地下鉄、トラムの経路を示します。貨物専用の線路は含みません。国際列車は国境までを描いています。</p>',
  ],
  footer: ['Origen de los datos: Renfe Operadora · Powered by <a href="https://www.transportes.gob.es/">MITRAMS</a> · Other timetables: see Sources · Track: © OpenStreetMap contributors (ODbL 1.0) · Neighbours: Natural Earth',
    'Origen de los datos: Renfe Operadora · Powered by <a href="https://www.transportes.gob.es/">MITRAMS</a> · 其他时刻表见“数据来源” · 轨道：© OpenStreetMap贡献者（ODbL 1.0）· 邻国轮廓：Natural Earth',
    'Origen de los datos: Renfe Operadora · Powered by <a href="https://www.transportes.gob.es/">MITRAMS</a> · その他の時刻表は「出典」を参照 · 線路：© OpenStreetMap contributors（ODbL 1.0）· 隣国の輪郭：Natural Earth'],
  scope: ['The map covers the fifteen autonomous communities of mainland Spain and the Balearic Islands.', '本图包括西班牙本土的十五个自治区和巴利阿里群岛。', '対象はスペイン本土の15自治州とバレアレス諸島です。'],
  inside: ['inside this area', '上述范围内', 'この範囲内'],
  gaps: [
    'Left out: the Tenerife tram and the rest of the Canary Islands, Ceuta and Melilla, funiculars, tourist railways such as the Sóller train and tram, charter trains, replacement buses, the Portuguese train to Badajoz, and trains that do not run in those weeks. The timetables of the Alicante and Zaragoza trams are for December 2026. No tram runs between Glòries and Can Jaumandreu in Barcelona during works planned to end in spring 2027. Lines 6 and 10 of the Madrid Metro are drawn whole, although part of line 6 is closed for works until 4 January 2027 and line 10 between Cuzco and Nuevos Ministerios until 11 January. Santiago Bernabéu station reopens later. Renfe’s timetable lists some replacement buses as trains. These stretches have no trains at present and are not drawn: Xàtiva – Alcoi, Bobadilla – Ronda – Algeciras, Huércal-Viator – Almería, Albacete – Cieza – Murcia, Murcia – Lorca – Águilas, line R3 between Barcelona and La Garriga, València Nord – Sant Isidre on line C3, and Cercedilla – Los Cotos.',
    '未收录：特内里费有轨电车及加那利群岛其他地区、休达和梅利利亚、缆索铁路、索列尔火车和电车等观光铁路、包车、代行巴士、开往巴达霍斯的葡萄牙列车，以及在上述日期内不运行的列车。阿利坎特和萨拉戈萨有轨电车采用2026年12月的时刻表。巴塞罗那Glòries至Can Jaumandreu之间因施工停运，预计2027年春季完工。马德里地铁6号线部分区段因施工关闭至2027年1月4日，本图仍绘出全线；10号线Cuzco至Nuevos Ministerios关闭至1月11日，同样绘出全线，其中Santiago Bernabéu站更晚恢复。Renfe时刻表把部分代行巴士列为列车。以下区段目前没有列车，故未绘出：Xàtiva – Alcoi、Bobadilla – Ronda – Algeciras、Huércal-Viator – Almería、Albacete – Cieza – Murcia、Murcia – Lorca – Águilas、R3线巴塞罗那至La Garriga、C3线València Nord – Sant Isidre，以及Cercedilla – Los Cotos。',
    '対象外：テネリフェ島のトラムなどカナリア諸島、セウタ、メリリャ、ケーブルカー、ソーリェル鉄道・トラムなどの観光鉄道、貸切列車、代行バス、バダホスへのポルトガルの列車、およびこの期間に走らない列車。アリカンテとサラゴサのトラムは2026年12月の時刻表によります。バルセロナのGlòriesとCan Jaumandreuの間は工事のため運休中で、2027年春に完了の予定です。マドリード地下鉄6号線は一部が2027年1月4日まで工事で閉鎖されていますが、全線を描いています。10号線のCuzcoとNuevos Ministeriosの間も1月11日まで閉鎖中ですが全線を描いており、Santiago Bernabéu駅の再開はその後になります。Renfeの時刻表は一部の代行バスを列車として載せています。次の区間は現在列車が走らないため描いていません：Xàtiva – Alcoi、Bobadilla – Ronda – Algeciras、Huércal-Viator – Almería、Albacete – Cieza – Murcia、Murcia – Lorca – Águilas、R3線のバルセロナ – La Garriga、C3線のValència Nord – Sant Isidre、Cercedilla – Los Cotos。',
  ],
  notes: [[
    'AVE, Avlo, Avant, Intercity, OUIGO, iryo and Renfe’s regional trains have no line numbers. They are grouped here by brand and end stations, so those line names are this map’s own. Renfe’s high-speed trains also run on ordinary lines at some ends of their routes.',
    'AVE、Avlo、Avant、Intercity、OUIGO、iryo和Renfe区域列车没有线路编号，本图按品牌和起讫站归类，因此这些线路名称为本图自拟。Renfe高速列车在部分线路末段也使用普通铁路。',
    'AVE、Avlo、Avant、Intercity、OUIGO、iryoおよびRenfeの地域列車には路線番号がないため、ブランドと起終点でまとめました。これらの路線名はこの地図独自のものです。Renfeの高速列車は、一部の区間で在来線も走ります。',
  ], [
    'The metros of Madrid and Málaga, the TMB metro and the trams of Barcelona, and the Jaén tram are not taken from a timetable. Their stops and track come from OpenStreetMap. The stops were compared with older or current timetable files, except for line 3 in Madrid and the Jaén tram, which opened on 23 December 2026. The iryo timetable was compiled by a third party and is not official.',
    '马德里和马拉加的地铁、巴塞罗那的TMB地铁和有轨电车以及哈恩有轨电车并非取自时刻表，其车站和轨道来自OpenStreetMap。除马德里3号线和2026年12月23日开通的哈恩有轨电车外，车站均与现行或较早的时刻表文件核对过。iryo的时刻表由第三方整理，并非官方数据。',
    'マドリードとマラガの地下鉄、バルセロナのTMB地下鉄とトラム、ハエンのトラムは時刻表によるものではなく、停留所と線路はOpenStreetMapによります。マドリード3号線と、2026年12月23日に開業したハエンのトラムを除き、停留所は現行または過去の時刻表ファイルと照合しました。iryoの時刻表は第三者がまとめたもので、公式のものではありません。',
  ]],
  data: ['The Spain map data', '西班牙地图数据', 'スペインの地図データ'],
}, {
  'Spanish National Access Point open data licence': 'https://nap.transportes.gob.es/licencia-datos',
  'CRTM open data licence': 'https://www.crtm.es/licencia-de-uso',
});
