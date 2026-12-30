import { readFileSync } from 'node:fs';

// Known gaps, published in Sources in three languages. The construction rows are also the
// audit's omissions. The other rows are outside the 22 corridors that the audit requires.
// url defaults to the first link recorded for the same ID in sources.json.
const { pending } = JSON.parse(readFileSync(new URL('./sources.json', import.meta.url)));
const languages = ['en', 'zh', 'ja'];
const text = values => Object.fromEntries(languages.map((lang, i) => [lang, values[i]]));
const gap = (category, disposition, id, label, reason, url = pending[id]?.[0]) =>
  ({ id, category, disposition, label: text(label), reason: text(reason), url });

const categories = {
  service: text(['Trains and tram routes', '列车和电车线路', '列車・路面電車の系統']),
  station: text(['Stations', '车站', '駅']),
  system: text(['Networks not fully covered', '未完整收录的网络', '一部または全部が未掲載の路線網']),
  construction: text(['Construction', '在建线路', '建設中の路線']),
};
const dispositions = {
  'outside-scope': text(['Not covered', '未收录', '対象外']),
  represented: text(['Shown on another train’s route', '以其他列车的线路显示', '別の列車の経路で表示']),
  unresolved: text(['Unresolved', '待核实', '未確認']),
};

const services = [
  ['outside-scope', 'border-gaps-moscow-makhachkala',
    ['Moscow–Makhachkala: two breaks at the Kazakhstan border', '莫斯科—马哈奇卡拉：哈萨克斯坦边境处的两段空缺', 'モスクワ～マハチカラ：カザフスタン国境の2か所の空白'],
    ['The train crosses about 95 km of Kazakhstan, between Kaysatskaya and Elton and between Elton and Verkhny Baskunchak. This map draws only the track in Russia, so both stretches are left empty.',
      '该列车在凯萨茨卡亚与埃利通之间、埃利通与上巴斯昆恰克之间两次穿过哈萨克斯坦，合计约95公里。本图只绘制俄罗斯境内的轨道，因此这两段留空。',
      'この列車はカイサツカヤ～エリトン間とエリトン～ヴェルフニー・バスクンチャク間で、合計約95kmにわたりカザフスタンを通ります。この地図はロシア国内の線路だけを描くため、この2区間は空白です。'],
    'https://www.tutu.ru/poezda/view_d.php?np=23074b'],
  ['represented', 'khabarovsk-neryungri-325',
    ['Khabarovsk–Neryungri 325/326', '哈巴罗夫斯克—涅留恩格里325/326次', 'ハバロフスク～ネリュングリ325/326列車'],
    ['OpenStreetMap had no route for this train on 1 December 2026. The line joins its timetable stops along the OpenStreetMap routes of passenger trains 375Э, 081Э and 002Э.',
      'OpenStreetMap 在2026年12月1日没有该列车的线路。本图按其时刻表停站，沿 OpenStreetMap 中375Э、081Э和002Э次客运列车的线路绘制。',
      '2026年12月1日の OpenStreetMap にこの列車の経路はありません。時刻表の停車駅を、OpenStreetMap の旅客列車375Э、081Э、002Эの経路に沿って結んでいます。'],
    'https://www.tutu.ru/poezda/view_d.php?np=4915a7'],
  ['represented', 'samara-novy-urengoy-143',
    ['Samara–Novy Urengoy 143/144', '萨马拉—新乌连戈伊143/144次', 'サマーラ～ノーヴイ・ウレンゴイ143/144列車'],
    ['OpenStreetMap had no route for this train on 1 December 2026. The line joins its timetable stops along the OpenStreetMap routes of passenger trains 462С and 332Й.',
      'OpenStreetMap 在2026年12月1日没有该列车的线路。本图按其时刻表停站，沿 OpenStreetMap 中462С和332Й次客运列车的线路绘制。',
      '2026年12月1日の OpenStreetMap にこの列車の経路はありません。時刻表の停車駅を、OpenStreetMap の旅客列車462С、332Йの経路に沿って結んでいます。'],
    'https://www.tutu.ru/poezda/view_d.php?np=90e56b'],
  ['represented', 'kazan-adler-385',
    ['Kazan–Adler 385/386', '喀山—阿德列尔385/386次', 'カザン～アドレル385/386列車'],
    ['OpenStreetMap had no route for this train on 1 December 2026. The line joins its timetable stops along the OpenStreetMap routes of passenger trains 023Г, 497Г and 117Й.',
      'OpenStreetMap 在2026年12月1日没有该列车的线路。本图按其时刻表停站，沿 OpenStreetMap 中023Г、497Г和117Й次客运列车的线路绘制。',
      '2026年12月1日の OpenStreetMap にこの列車の経路はありません。時刻表の停車駅を、OpenStreetMap の旅客列車023Г、497Г、117Йの経路に沿って結んでいます。'],
    'https://www.tutu.ru/poezda/view_d.php?np=3d18f3'],
  ['represented', 'moscow-saint-petersburg-61',
    ['Moscow–Saint Petersburg 61/62', '莫斯科—圣彼得堡61/62次', 'モスクワ～サンクトペテルブルク61/62列車'],
    ['Other trains on the same main line are shown.', '图中已收录同一干线上的其他列车。', '同じ幹線を走る別の列車を掲載しています。'],
    pending['Moscow–Saint Petersburg 61/62'][0]],
  ['represented', 'aurora-745-749',
    ['Aurora 745/746 and 749/750', '“阿芙乐尔”号745/746次和749/750次', '「アヴローラ」745/746列車と749/750列車'],
    ['Another Aurora train on the same line is shown.', '图中已收录同一线路上的另一趟“阿芙乐尔”号。', '同じ路線の別の「アヴローラ」を掲載しています。'],
    'https://t.me/telerzd/7940'],
  ['represented', 'moscow-chelyabinsk-391',
    ['Moscow–Chelyabinsk 391/392', '莫斯科—车里雅宾斯克391/392次', 'モスクワ～チェリャビンスク391/392列車'],
    ['Train 013У shows this corridor.', '该走廊由013У次列车代表。', 'この区間は013У列車で示しています。'],
    pending['Moscow–Chelyabinsk 391/392'][0]],
  ['represented', 'vorkuta-labytnangi-643',
    ['Vorkuta–Labytnangi 643', '沃尔库塔—拉贝特南吉643次', 'ヴォルクタ～ラビトナンギ643列車'],
    ['Train 353Я shows this corridor.', '该走廊由353Я次列车代表。', 'この区間は353Я列車で示しています。'],
    'https://www.tutu.ru/poezda/view_d.php?np=74368a'],
  ['represented', 'moscow-adler-83',
    ['Moscow–Adler 83/84', '莫斯科—阿德列尔83/84次', 'モスクワ～アドレル83/84列車'],
    ['Train 102М shows this corridor.', '该走廊由102М次列车代表。', 'この区間は102М列車で示しています。'],
    pending['Moscow–Adler 83/84'][0]],
  ['represented', 'moscow-makhachkala-85',
    ['Moscow–Makhachkala 85/86', '莫斯科—马哈奇卡拉85/86次', 'モスクワ～マハチカラ85/86列車'],
    ['Moscow–Derbent train 085В shows this corridor.', '该走廊由莫斯科—杰尔宾特085В次列车代表。', 'この区間はモスクワ～デルベント085В列車で示しています。'],
    pending['Moscow–Makhachkala 85/86'][0]],
  ['represented', 'samara-adler-337',
    ['Samara–Adler 337/338', '萨马拉—阿德列尔337/338次', 'サマーラ～アドレル337/338列車'],
    ['The mapped route of train 117Й shows this corridor.', '该走廊由117Й次列车的已绘制线路代表。', 'この区間は117Й列車の経路で示しています。'],
    'https://www.tutu.ru/poezda/view_d.php?np=0cb5dc97'],
  ['unresolved', 'kazan-tram-1',
    ['Kazan tram 1', '喀山有轨电车1路', 'カザン路面電車1系統'],
    ['Sources disagree about its end stops, so this route is not shown.', '各来源的终点站不一致，因此未收录该线路。', '出典によって終点が異なるため、掲載していません。'],
    'https://kazantransport.ru/electric_transport/shedule/'],
  ['outside-scope', 'sapsan-763',
    ['Sapsan 763/764', '“游隼”号763/764次', '「サプサン」763/764列車'],
    ['These are extra trains on holidays.', '这是节假日加开列车。', '祝日の臨時列車です。'],
    'https://www.spbtrain.ru/marshrut-sledovanija'],
  ['outside-scope', 'international-track',
    ['Trains to Minsk, Vitebsk, Ulaanbaatar and Dushanbe', '开往明斯克、维捷布斯克、乌兰巴托和杜尚别的列车', 'ミンスク、ヴィテプスク、ウランバートル、ドゥシャンベ行きの列車'],
    ['Track beyond the last mapped stop in Russia is not shown.', '未显示俄罗斯境内最后一个已绘制车站以外的轨道。', 'ロシア国内の最後の掲載駅より先の線路は表示していません。'],
    'https://e-cis.info/news/566/136194/'],
  ['outside-scope', 'timetable-variants',
    ['Individual long-distance trains and timetable variants', '各趟长途列车及时刻表变体', '個々の長距離列車と時刻表の違い'],
    ['Russian Railways announced 627 pairs of long-distance trains for 2024–27. This map shows part of them, and calls can vary by date.', '俄罗斯铁路公司公布2024—2027年有627对长途列车。本图仅收录其中一部分，停站可能因日期而异。', 'ロシア鉄道は2024～27年の長距離列車を627往復と発表しています。この地図に載せたのはその一部で、停車駅は日によって変わることがあります。'],
    'https://t.me/telerzd/5679'],
  ['outside-scope', 'novocherkassk-trams',
    ['Novocherkassk trams 1 and 3', '新切尔卡斯克有轨电车1路和3路', 'ノヴォチェルカッスク路面電車1・3系統'],
    ['These routes stopped running in 2025.', '这些线路已于2025年停运。', '2025年に運行を終えています。'],
    'https://donday.ru/obshhestvo/139048-v-tretij-raz-vozbudili-ugolovnoe-delo-iz-za-ostanovki-tramvaev-v-novocherkasske.html'],
  ['outside-scope', 'pyatigorsk-tram-6',
    ['Pyatigorsk tram 6', '皮亚季戈尔斯克有轨电车6路', 'ピャチゴルスク路面電車6系統'],
    ['The operator does not list this route as running.', '运营方的现行线路中没有该线路。', '事業者の運行系統に含まれていません。'],
    'https://www.trampark.ru/passengers/routes/'],
  ['outside-scope', 'volchansk-trams',
    ['Volchansk trams', '沃尔昌斯克有轨电车', 'ヴォルチャンスク路面電車'],
    ['Service is suspended while the track is rebuilt.', '因轨道重建暂停运营。', '線路の改修のため運休中です。'],
    'https://provolchansk.ru/amp/novosti/mer-volchanska-prinyala-uchastie-v-programme-na-oblastnom-televidenii/'],
];

const stations = [
  ['unresolved', 'selikhin',
    ['Selikhin on Vladivostok–Sovetskaya Gavan', '符拉迪沃斯托克—苏维埃港线的谢利欣站', 'ウラジオストク～ソヴィエツカヤ・ガヴァニ間のセリヒン駅'],
    ['The train calls here, but the recorded stop is on a siding tagged for freight. The stop is left out and the line follows the main track beside it.', '列车在此停靠，但数据中的停车点位于标为货运用途的侧线上。本图略去该站，线路沿旁边的正线绘制。', '列車は停車しますが、記録された停車位置は貨物用とされる側線上です。駅は省き、線は隣の本線に沿って描いています。'],
    'https://www.tutu.ru/poezda/view_d.php?np=4472c8'],
  ['unresolved', 'dyuanka',
    ['Dyuanka on Vladivostok–Sovetskaya Gavan', '符拉迪沃斯托克—苏维埃港线的久安卡站', 'ウラジオストク～ソヴィエツカヤ・ガヴァニ間のデュアンカ駅'],
    ['The train calls here, but the recorded stop is on a siding joined at one end only through track tagged for freight. The stop is left out and the line follows the main track beside it.', '列车在此停靠，但数据中的停车点位于侧线上，该侧线一端仅经标为货运用途的轨道连接。本图略去该站，线路沿旁边的正线绘制。', '列車は停車しますが、記録された停車位置は側線上で、その一端は貨物用とされる線路だけにつながっています。駅は省き、線は隣の本線に沿って描いています。'],
    'https://www.tutu.ru/poezda/view_d.php?np=4472c8'],
  ['unresolved', 'polar-halts',
    ['165 km and 177 km on Vorkuta–Labytnangi', '沃尔库塔—拉贝特南吉线的165公里站和177公里站', 'ヴォルクタ～ラビトナンギ間の165km駅と177km駅'],
    ['Both halts are shown from the OpenStreetMap route, but the current timetable of train 353Я does not list them.', '这两个乘降所依据 OpenStreetMap 线路显示，但353Я次列车的现行时刻表未列出。', '両停留所は OpenStreetMap の経路に基づいて表示していますが、353Я列車の現在の時刻表にはありません。'],
    'https://www.tutu.ru/poezda/view_d.php?np=74368a'],
  ['outside-scope', 'park-pobedy',
    ['Park Pobedy, Saint Petersburg metro Line 2', '圣彼得堡地铁2号线胜利公园站', 'サンクトペテルブルク地下鉄2号線パルク・ポベードゥイ駅'],
    ['The station is closed, so trains pass through without stopping.', '该站关闭，列车通过不停。', '閉鎖中のため列車は通過します。'],
    'https://metro.spb.ru/rejimrabotystancii.html?v=1'],
  ['unresolved', 'subjects-without-stations',
    ['Regions without a mapped station', '没有已绘制车站的联邦主体', '掲載駅のない連邦構成主体'],
    ['Altai Republic, Chukotka, Ingushetia, Ivanovo, Kamchatka, Karachay-Cherkessia, Kurgan, Magadan, Nenets and Tuva. Some have no passenger railway. Trains may cross others without a mapped stop.',
      '阿尔泰共和国、楚科奇、印古什、伊万诺沃、堪察加、卡拉恰伊-切尔克斯、库尔干、马加丹、涅涅茨和图瓦。其中一些没有客运铁路，另一些可能有列车经过但没有已绘制的停站。',
      'アルタイ共和国、チュクチ、イングーシ、イヴァノヴォ、カムチャツカ、カラチャイ・チェルケス、クルガン、マガダン、ネネツ、トゥヴァ。旅客鉄道のない地域もあれば、掲載駅のないまま列車が通る地域もあります。'],
    'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/'],
];

const cities = {
  'Stary Oskol': ['旧奥斯科尔', 'スタールイ・オスコル'], Angarsk: ['安加尔斯克', 'アンガルスク'],
  Barnaul: ['巴尔瑙尔', 'バルナウル'], Biysk: ['比斯克', 'ビイスク'],
  Chelyabinsk: ['车里雅宾斯克', 'チェリャビンスク'], Izhevsk: ['伊热夫斯克', 'イジェフスク'],
  Kemerovo: ['克麦罗沃', 'ケメロヴォ'], Khabarovsk: ['哈巴罗夫斯克', 'ハバロフスク'],
  Kolomna: ['科洛姆纳', 'コロムナ'], Kursk: ['库尔斯克', 'クルスク'],
  Magnitogorsk: ['马格尼托哥尔斯克', 'マグニトゴルスク'], 'Naberezhnye Chelny': ['卡马河畔切尔尼', 'ナベレジヌイェ・チェルヌイ'],
  Nizhnekamsk: ['下卡姆斯克', 'ニジネカムスク'], 'Nizhny Novgorod': ['下诺夫哥罗德', 'ニジニ・ノヴゴロド'],
  'Nizhny Tagil': ['下塔吉尔', 'ニジニ・タギル'], Novokuznetsk: ['新库兹涅茨克', 'ノヴォクズネツク'],
  Novotroitsk: ['新特罗伊茨克', 'ノヴォトロイツク'], Omsk: ['鄂木斯克', 'オムスク'],
  Oryol: ['奥廖尔', 'オリョール'], Orsk: ['奥尔斯克', 'オルスク'], Osinniki: ['奥辛尼基', 'オシンニキ'],
  Prokopyevsk: ['普罗科皮耶夫斯克', 'プロコピエフスク'], 'Rostov-on-Don': ['顿河畔罗斯托夫', 'ロストフ・ナ・ドヌ'],
  Salavat: ['萨拉瓦特', 'サラヴァト'], Samara: ['萨马拉', 'サマーラ'], Saratov: ['萨拉托夫', 'サラトフ'],
  Smolensk: ['斯摩棱斯克', 'スモレンスク'], Taganrog: ['塔甘罗格', 'タガンログ'], Tomsk: ['托木斯克', 'トムスク'],
  Tula: ['图拉', 'トゥーラ'], 'Ulan-Ude': ['乌兰乌德', 'ウラン・ウデ'], Ulyanovsk: ['乌里扬诺夫斯克', 'ウリヤノフスク'],
  'Usolye-Sibirskoye': ['西伯利亚乌索利耶', 'ウソリエ・シビルスコエ'], Volzhsky: ['伏尔加斯基', 'ヴォルシスキー'],
  Yaroslavl: ['雅罗斯拉夫尔', 'ヤロスラヴリ'], Yekaterinburg: ['叶卡捷琳堡', 'エカテリンブルク'], Zlatoust: ['兹拉托乌斯特', 'ズラトウスト'],
  Kazan: ['喀山', 'カザン'], Novosibirsk: ['新西伯利亚', 'ノヴォシビルスク'], Lipetsk: ['利佩茨克', 'リペツク'],
  Irkutsk: ['伊尔库茨克', 'イルクーツク'], Perm: ['彼尔姆', 'ペルミ'], 'Volgograd surface': ['伏尔加格勒地面', 'ヴォルゴグラード地上の'],
};
const partial = new Set(['Angarsk', 'Taganrog', 'Tomsk', 'Ulan-Ude']);

function pendingSystem(id) {
  const [kind, name] = id.split(' · ');
  if (kind === 'Suburban') return ['outside-scope', id,
    ['Suburban trains · ' + name, '市郊列车 · ' + name, '近郊列車 · ' + name],
    ['Some routes may be shown. The operator’s full timetable and branches have not been compared.', '可能已收录部分线路。尚未与运营方的完整时刻表和支线核对。', '一部の路線は掲載している場合があります。事業者の全時刻表と支線との照合は済んでいません。']];
  const city = name.replace(' remaining branches', '');
  if (kind !== 'Tram' || !Object.hasOwn(cities, city)) throw Error('Describe pending system ' + id);
  const [zh, ja] = cities[city], rest = city !== name || partial.has(city);
  return [city === 'Irkutsk' ? 'unresolved' : 'outside-scope', id,
    rest ? [city + ' trams, other routes', zh + '有轨电车其他线路', ja + '路面電車のほかの系統']
      : [city + ' trams', zh + '有轨电车', ja + '路面電車'],
    rest ? ['Some routes are shown. The others still need current evidence of service or continuous track and stops.', '已收录部分线路。其余线路尚缺现行运营依据，或缺少连续的轨道和车站数据。', '一部の系統を掲載しています。ほかは現在の運行の根拠、または連続した線路と停留所の確認が必要です。']
      : ['Current routes have not been verified.', '现行线路尚未核实。', '現在の系統は未確認です。']];
}

const systems = [
  ['unresolved', 'Irkutsk trams 1 and 3',
    ['Irkutsk trams 1 and 3', '伊尔库茨克有轨电车1路和3路', 'イルクーツク路面電車1・3系統'],
    ['Some platforms have not been matched to the track.', '部分站台尚未与轨道对应。', '一部の乗り場を線路と対応づけられていません。'],
    pending['Tram · Irkutsk remaining branches'][0]],
  ...Object.keys(pending).filter(id => !id.includes('–')).map(pendingSystem),
  ['outside-scope', 'Saint Petersburg tram 22',
    ['Saint Petersburg tram 22', '圣彼得堡有轨电车22路', 'サンクトペテルブルク路面電車22系統'],
    ['It opened after the 1 December 2026 track data.', '该线路在2026年12月1日的轨道数据之后开通。', '2026年12月1日の線路データより後に開業しました。'],
    'https://orgp.spb.ru/2026-441/'],
  ['outside-scope', 'Regional rail',
    ['Suburban rail nationwide', '全国市郊铁路', '全国の近郊鉄道'],
    ['Operator timetables and stops have not been fully compared.', '尚未全面核对各运营方的时刻表和停站。', '各事業者の時刻表と停車駅の照合は完了していません。'],
    'https://www.interfax.ru/world/992900'],
  ['outside-scope', 'Surface tram',
    ['Trams nationwide', '全国有轨电车', '全国の路面電車'],
    ['City timetables and temporary diversions have not been fully compared.', '尚未全面核对各城市的时刻表和临时改道。', '各都市の時刻表と一時的な迂回の照合は完了していません。'],
    'https://ru.wikipedia.org/wiki/%D0%A1%D0%BF%D0%B8%D1%81%D0%BE%D0%BA_%D1%82%D1%80%D0%B0%D0%BC%D0%B2%D0%B0%D0%B9%D0%BD%D1%8B%D1%85_%D1%81%D0%B8%D1%81%D1%82%D0%B5%D0%BC_%D0%A0%D0%BE%D1%81%D1%81%D0%B8%D0%B8'],
  ['outside-scope', 'FPC',
    ['Long-distance trains of АО «ФПК»', 'АО «ФПК» 长途列车', 'АО «ФПК» の長距離列車'],
    ['There is no complete list of the operator’s current year-round trains to compare.', '没有可供核对的该运营方现行全年列车完整清单。', '照合できる、現在の通年列車の完全な一覧がありません。'],
    'https://ar2025.fpc.ru/'],
];

const construction = [
  ['unresolved', 'Moscow metro extensions',
    ['Moscow metro Lines 16 and 17 extensions', '莫斯科地铁16号线和17号线延伸段', 'モスクワ地下鉄16・17号線の延伸'],
    ['The route of the works has not been verified.', '施工线路走向尚未核实。', '工事区間の経路は未確認です。'],
    'https://transport.mos.ru/metro/map'],
  ['unresolved', 'Saint Petersburg metro extension',
    ['Saint Petersburg metro Line 6 extension', '圣彼得堡地铁6号线延伸段', 'サンクトペテルブルク地下鉄6号線の延伸'],
    ['The route of the works has not been verified.', '施工线路走向尚未核实。', '工事区間の経路は未確認です。'],
    'https://metro.spb.ru/map.html?v=1'],
];

export const gaps = Object.entries({ service: services, station: stations, system: systems, construction })
  .flatMap(([category, rows]) => rows.map(row => gap(category, ...row)));

export function validateGaps(rows) {
  const errors = [], seen = new Set();
  for (const { id, category, disposition, label, reason, url } of rows) {
    if (!id?.trim() || seen.has(id)) errors.push('Missing or duplicate gap ID: ' + id);
    seen.add(id);
    if (!Object.hasOwn(categories, category)) errors.push('Unknown category on ' + id + ': ' + category);
    if (!Object.hasOwn(dispositions, disposition)) errors.push('Unknown disposition on ' + id + ': ' + disposition);
    for (const [field, value] of Object.entries({ label, reason })) for (const lang of languages)
      if (!value?.[lang]?.trim()) errors.push('Missing ' + lang + ' ' + field + ' on ' + id);
    if (!URL.canParse(url) || new URL(url).protocol !== 'https:') errors.push('Invalid link on ' + id + ': ' + url);
  }
  return errors;
}

const escape = value => value.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function renderGaps(rows, lang) {
  const source = { en: 'Source', zh: '来源', ja: '出典' }[lang];
  const stop = lang === 'en' ? '. ' : '。';
  return Object.entries(categories).map(([category, heading]) => {
    const items = rows.filter(row => row.category === category).map(({ id, disposition, label, reason, url }) =>
      `<li data-gap="${escape(id)}"><strong>${escape(label[lang])}</strong><br>${escape(dispositions[disposition][lang])}${stop}`
      + `${escape(reason[lang])} <a href="${escape(url)}">${source}</a></li>`);
    return items.length ? `<h3>${escape(heading[lang])}</h3><ul>${items.join('')}</ul>` : '';
  }).join('');
}
