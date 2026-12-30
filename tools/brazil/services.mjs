// Reviewed 29 December 2026. Operator and government evidence in sources.json decides what runs
// and where it calls. OpenStreetMap supplies positions only.
const t = (en, zh, ja) => ({ en, zh, ja });

// [id, layer, name, city, evidence]. Systems with layer 'met' get their own switch and colour.
export const systems = [
  ['vale', 'icr', t('Vale passenger trains', '淡水河谷客运列车', 'ヴァーレ旅客列車')],
  ['sp-trains', 'cr', t('São Paulo commuter trains', '圣保罗通勤铁路', 'サンパウロ通勤鉄道')],
  ['trensrj', 'cr', t('Rio de Janeiro commuter trains', '里约热内卢通勤铁路', 'リオデジャネイロ通勤鉄道')],
  ['sp-metro', 'met', t('São Paulo Metro', '圣保罗地铁', 'サンパウロ地下鉄'), [-46.64, -23.58], 46, '#3f7fd0'],
  ['gru', 'met', t('Guarulhos airport people mover', '瓜鲁柳斯机场旅客捷运', 'グアルーリョス空港連絡線'), [-46.485, -23.428], 5, '#9aa7b8'],
  ['santos', 'met', t('Santos light rail', '桑托斯轻轨', 'サントス LRT'), [-46.36, -23.955], 20, '#3bb3a0'],
  ['metrorio', 'met', t('Rio de Janeiro Metro', '里约热内卢地铁', 'リオデジャネイロ地下鉄'), [-43.27, -22.92], 36, '#ec8c3a'],
  ['vlt-carioca', 'met', t('Rio de Janeiro light rail', '里约热内卢轻轨', 'リオデジャネイロ LRT'), [-43.19, -22.903], 6, '#48b0e8'],
  ['santa-teresa', 'met', t('Santa Teresa tram', '圣特雷莎有轨电车', 'サンタ・テレーザ路面電車'), [-43.19, -22.925], 8, '#e6c229'],
  ['bh', 'met', t('Belo Horizonte Metro', '贝洛奥里藏特地铁', 'ベロオリゾンテ地下鉄'), [-43.98, -19.89], 32, '#e8963c'],
  ['brasilia', 'met', t('Brasília Metro', '巴西利亚地铁', 'ブラジリア地下鉄'), [-48.0, -15.83], 36, '#57b364'],
  ['metro-bahia', 'met', t('Salvador Metro', '萨尔瓦多地铁', 'サルヴァドール地下鉄'), [-38.42, -12.94], 26, '#d0506a'],
  ['salvador-vlt', 'met', t('Salvador light rail', '萨尔瓦多轻轨', 'サルヴァドール LRT'), [-38.49, -12.91], 15, '#f0a04b'],
  ['fortaleza', 'met', t('Fortaleza Metro', '福塔雷萨地铁', 'フォルタレザ地下鉄'), [-38.57, -3.79], 34, '#4d9de0'],
  ['sobral', 'met', t('Sobral light rail', '索布拉尔轻轨', 'ソブラウ LRT'), [-40.353, -3.681], 9, '#7bc86c'],
  ['cariri', 'met', t('Cariri light rail', '卡里里轻轨', 'カリリ LRT'), [-39.36, -7.22], 15, '#c97be0'],
  ['teresina', 'met', t('Teresina Metro', '特雷西纳地铁', 'テレジーナ地下鉄'), [-42.77, -5.095], 14, '#e07a5f'],
  ['natal', 'met', t('Natal urban trains', '纳塔尔城市铁路', 'ナタール都市鉄道'), [-35.28, -5.85], 60, '#5fc3d9'],
  ['joao-pessoa', 'met', t('João Pessoa light rail', '若昂佩索阿轻轨', 'ジョアン・ペソア LRT'), [-34.88, -7.05], 30, '#e2b04a'],
  ['recife', 'met', t('Recife Metro', '累西腓地铁', 'レシフェ地下鉄'), [-34.97, -8.14], 38, '#d95f8d'],
  ['maceio', 'met', t('Maceió light rail', '马塞约轻轨', 'マセイオ LRT'), [-35.79, -9.6], 34, '#6fb7ff'],
  ['porto-alegre', 'met', t('Porto Alegre Trensurb', '阿雷格里港城铁 Trensurb', 'ポルトアレグレ Trensurb'), [-51.17, -29.88], 58, '#5a8dee'],
].map(([id, layer, name, at, distance, color]) => ({ id, layer, name, at, distance, color }));

const colours = {
  Blue: ['蓝线', '青'], Green: ['绿线', '緑'], Red: ['红线', '赤'], Yellow: ['黄线', '黄'], Lilac: ['紫线', '紫'],
  Orange: ['橙线', '橙'], Silver: ['银线', '銀'], Gold: ['金线', '金'], Ruby: ['红宝石线', 'ルビー'],
  Diamond: ['钻石线', 'ダイヤモンド'], Emerald: ['祖母绿线', 'エメラルド'], Turquoise: ['绿松石线', 'ターコイズ'],
  Coral: ['珊瑚线', 'コーラル'], Sapphire: ['蓝宝石线', 'サファイア'], Jade: ['翡翠线', 'ヒスイ'],
};
const numbered = (number, colour, ends) => t('Line ' + number + (colour ? ' ' + colour : '') + ' · ' + ends,
  number + '号线' + (colour ? '（' + colours[colour][0] + '）' : '') + ' · ' + ends,
  number + '号線' + (colour ? '（' + colours[colour][1] + '）' : '') + ' · ' + ends);
const named = (en, zh, ja, ends) => t(en + ' · ' + ends, zh + ' · ' + ends, ja + ' · ' + ends);
const plain = ends => t(ends, ends, ends);

// [line, system, name, evidence, operator, mode, {pattern: inventory IDs beyond the line's own}]
const rows = [
  ['efvm', 'vale', named('Vitória–Minas', '维多利亚—米纳斯铁路', 'ヴィトーリア・ミナス鉄道', 'Cariacica – Belo Horizonte'), 'efvm', 'Vale', 'intercity', { efvm: [] }],
  ['itabira', 'vale', named('Vitória–Minas', '维多利亚—米纳斯铁路', 'ヴィトーリア・ミナス鉄道', 'Nova Era – Itabira'), 'efvm', 'Vale', 'intercity', { itabira: [] }],
  ['efc', 'vale', named('Carajás', '卡拉雅斯铁路', 'カラジャス鉄道', 'São Luís – Parauapebas'), 'efc', 'Vale', 'intercity', { efc: [] }],

  ['sp-7', 'sp-trains', numbered(7, 'Ruby', 'Palmeiras-Barra Funda – Jundiaí'), 'sp-7', 'TIC Trens', 'commuter', { 'sp-7': [] }],
  ['sp-8', 'sp-trains', numbered(8, 'Diamond', 'Júlio Prestes – Amador Bueno'), 'sp-8', 'ViaMobilidade', 'commuter',
    { 'sp-8': [], 'sp-8b': ['sp-8-amador-bueno'] }],
  ['sp-9', 'sp-trains', numbered(9, 'Emerald', 'Osasco – Varginha'), 'sp-8', 'ViaMobilidade', 'commuter', { 'sp-9': [] }],
  ['sp-10', 'sp-trains', numbered(10, 'Turquoise', 'Palmeiras-Barra Funda – Rio Grande da Serra'), 'sp-10', 'CPTM', 'commuter', { 'sp-10': [] }],
  ['sp-11', 'sp-trains', numbered(11, 'Coral', 'Palmeiras-Barra Funda – Estudantes'), 'sp-11', 'Trivia Trens', 'commuter', { 'sp-11': [] }],
  ['sp-12', 'sp-trains', numbered(12, 'Sapphire', 'Brás – Calmon Viana'), 'sp-11', 'Trivia Trens', 'commuter', { 'sp-12': [] }],
  ['sp-13', 'sp-trains', numbered(13, 'Jade', 'Engenheiro Goulart – Aeroporto-Guarulhos'), 'sp-11', 'Trivia Trens', 'commuter', { 'sp-13': [] }],
  ['expresso-aeroporto', 'sp-trains', named('Airport Express', '机场快线', '空港急行', 'Palmeiras-Barra Funda – Aeroporto-Guarulhos'), 'sp-11', 'Trivia Trens', 'commuter', { 'sp-ex': [] }],

  ['deodoro', 'trensrj', named('Deodoro line', '德奥多罗线', 'デオドーロ線', 'Central do Brasil – Deodoro'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-deo': [] }],
  ['santa-cruz', 'trensrj', named('Santa Cruz line', '圣克鲁斯线', 'サンタ・クルス線', 'Central do Brasil – Santa Cruz'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-scz': [] }],
  ['japeri', 'trensrj', named('Japeri line', '雅佩里线', 'ジャペリ線', 'Central do Brasil – Japeri'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-jap': [], 'rj-jap-direct': [] }],
  ['paracambi', 'trensrj', named('Paracambi extension', '帕拉坎比延长线', 'パラカンビ延伸線', 'Japeri – Paracambi'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-par': [] }],
  ['belford-roxo', 'trensrj', named('Belford Roxo line', '贝尔福罗舒线', 'ベルフォード・ロショ線', 'Central do Brasil – Belford Roxo'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-bel': [] }],
  ['saracuruna', 'trensrj', named('Saracuruna line', '萨拉库鲁纳线', 'サラクルーナ線', 'Central do Brasil – Saracuruna'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-sar': [] }],
  ['vila-inhomirim', 'trensrj', named('Vila Inhomirim extension', '伊尼奥米林延长线', 'ヴィラ・イニョミリン延伸線', 'Saracuruna – Vila Inhomirim'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-vin': [] }],
  ['guapimirim', 'trensrj', named('Guapimirim extension', '瓜皮米林延长线', 'グアピミリン延伸線', 'Saracuruna – Guapimirim'), 'trensrj', 'TrensRJ', 'commuter', { 'rj-gua': [] }],

  ['sp-1', 'sp-metro', numbered(1, 'Blue', 'Tucuruvi – Jabaquara'), 'sp-metro', 'Metrô de São Paulo', 'metro', { 'sp-1': [] }],
  ['sp-2', 'sp-metro', numbered(2, 'Green', 'Vila Madalena – Vila Prudente'), 'sp-metro', 'Metrô de São Paulo', 'metro', { 'sp-2': [] }],
  ['sp-3', 'sp-metro', numbered(3, 'Red', 'Palmeiras-Barra Funda – Corinthians-Itaquera'), 'sp-metro', 'Metrô de São Paulo', 'metro', { 'sp-3': [] }],
  ['sp-4', 'sp-metro', numbered(4, 'Yellow', 'Vila Sônia – Luz'), 'sp-metro', 'ViaQuatro', 'metro', { 'sp-4': [] }],
  ['sp-5', 'sp-metro', numbered(5, 'Lilac', 'Capão Redondo – Chácara Klabin'), 'sp-metro', 'ViaMobilidade', 'metro', { 'sp-5': [] }],
  ['sp-6', 'sp-metro', numbered(6, 'Orange', 'João Paulo I – Perdizes'), 'sp-6', 'Linha Uni', 'metro', { 'sp-6': [] }],
  ['sp-15', 'sp-metro', numbered(15, 'Silver', 'Vila Prudente – Jardim Colonial'), 'sp-metro', 'Metrô de São Paulo', 'monorail', { 'sp-15': [] }],
  ['sp-17', 'sp-metro', numbered(17, 'Gold', 'Morumbi – Aeroporto de Congonhas / Washington Luís'), 'sp-17', 'Metrô de São Paulo', 'monorail',
    { 'sp-17a': [], 'sp-17b': ['sp-17-washington-luis'] }],
  ['aerogru', 'gru', plain('Aeroporto-Guarulhos – Terminal 3'), 'gru', 'GRU Airport', 'people_mover', { gru: [] }],
  ['santos-1', 'santos', numbered(1, '', 'Barreiros – Porto'), 'santos', 'BR Mobilidade', 'light_rail', { 'san-1': [] }],
  ['santos-2', 'santos', numbered(2, '', 'Conselheiro Nébias – Valongo'), 'santos-centro', 'BR Mobilidade', 'light_rail', { 'san-2': [], 'san-2r': [] }],
  ['rio-1', 'metrorio', numbered(1, '', 'Uruguai – General Osório'), 'metrorio', 'MetrôRio', 'metro', { 'rio-1': [] }],
  ['rio-2', 'metrorio', numbered(2, '', 'Pavuna – Botafogo'), 'metrorio', 'MetrôRio', 'metro', { 'rio-2': [] }],
  ['rio-4', 'metrorio', numbered(4, '', 'General Osório – Jardim Oceânico'), 'metrorio', 'MetrôRio', 'metro', { 'rio-4': [] }],
  ['vlt-1', 'vlt-carioca', numbered(1, '', 'Santos Dumont – Terminal Gentileza'), 'vltrio', 'VLT Carioca', 'light_rail', { 'vlt-1': [], 'vlt-1r': [] }],
  ['vlt-2', 'vlt-carioca', numbered(2, '', 'Praça XV – Praia Formosa'), 'vltrio', 'VLT Carioca', 'light_rail', { 'vlt-2': [], 'vlt-2r': [] }],
  ['vlt-3', 'vlt-carioca', numbered(3, '', 'Santos Dumont – Central'), 'vltrio', 'VLT Carioca', 'light_rail', { 'vlt-3': [] }],
  ['vlt-4', 'vlt-carioca', numbered(4, '', 'Praça XV – Terminal Gentileza'), 'vltrio', 'VLT Carioca', 'light_rail', { 'vlt-4': [], 'vlt-4r': [] }],
  ['silvestre', 'santa-teresa', plain('Carioca – Dois Irmãos – Silvestre'), 'silvestre', 'CENTRAL', 'tram', { 'ste-1': [] }],
  ['largo-das-neves', 'santa-teresa', plain('Carioca – Largo das Neves'), 'bonde', 'CENTRAL', 'tram', { 'ste-2': [] }],
  ['bh-1', 'bh', numbered(1, '', 'Vilarinho – Novo Eldorado'), 'metrobh', 'Metrô BH', 'metro', { 'bh-1': [] }],
  ['bh-2', 'bh', numbered(2, '', 'Nova Suíça – Amazonas'), 'metrobh', 'Metrô BH', 'metro', { 'bh-2': [] }],
  ['bsb-green', 'brasilia', named('Green Line', '绿线', 'グリーンライン', 'Central – Ceilândia'), 'metrodf', 'Metrô-DF', 'metro', { 'bsb-g': [] }],
  ['bsb-orange', 'brasilia', named('Orange Line', '橙线', 'オレンジライン', 'Central – Samambaia'), 'metrodf', 'Metrô-DF', 'metro', { 'bsb-o': [] }],
  ['ssa-1', 'metro-bahia', numbered(1, '', 'Lapa – Águas Claras'), 'metrobahia', 'Metrô Bahia', 'metro', { 'ssa-1': [] }],
  ['ssa-2', 'metro-bahia', numbered(2, '', 'Acesso Norte – Aeroporto'), 'metrobahia', 'Metrô Bahia', 'metro', { 'ssa-2': [] }],
  ['ssa-vlt', 'salvador-vlt', plain('São Joaquim – Ara Ketu'), 'ctb', 'CTB', 'light_rail', { ctb: [] }],
  ['for-south', 'fortaleza', named('South Line', '南线', '南線', 'Chico da Silva – Carlito Benevides'), 'metrofor', 'Metrofor', 'metro', { 'for-s': [] }],
  ['for-west', 'fortaleza', named('West Line', '西线', '西線', 'Moura Brasil – Caucaia'), 'metrofor', 'Metrofor', 'commuter', { 'for-w': [] }],
  ['for-northeast', 'fortaleza', named('Northeast Line', '东北线', '北東線', 'Parangaba – Iate'), 'metrofor', 'Metrofor', 'light_rail', { 'for-n': [] }],
  ['for-airport', 'fortaleza', named('Airport branch', '机场支线', '空港支線', 'Expedicionários – Aeroporto'), 'metrofor', 'Metrofor', 'light_rail', { 'for-a': [] }],
  ['sobral-north', 'sobral', named('North Line', '北线', '北線', 'Novo Recanto – Cohab III'), 'sobral', 'Metrofor', 'light_rail', { 'sob-n': [] }],
  ['sobral-south', 'sobral', named('South Line', '南线', '南線', 'Sumaré – Cohab II'), 'sobral', 'Metrofor', 'light_rail', { 'sob-s': [] }],
  ['cariri-1', 'cariri', plain('Crato – Fátima'), 'cariri', 'Metrofor', 'light_rail', { car: [] }],
  ['teresina-itarare', 'teresina', plain('Alberto Silva – Itararé'), 'teresina', 'CFLP', 'light_rail', { 'the-i': [] }],
  ['teresina-todos-os-santos', 'teresina', plain('Alberto Silva – Todos os Santos'), 'teresina', 'CFLP', 'light_rail', { 'the-s': [] }],
  ['natal-north', 'natal', named('North Line', '北线', '北線', 'Natal – Ceará-Mirim'), 'natal', 'CBTU', 'commuter', { 'nat-n': [] }],
  ['natal-south', 'natal', named('South Line', '南线', '南線', 'Natal – Nísia Floresta'), 'natal', 'CBTU', 'commuter', { 'nat-s': [] }],
  ['joao-pessoa-1', 'joao-pessoa', plain('Cabedelo – Santa Rita'), 'joaopessoa', 'CBTU', 'light_rail', { jpa: [] }],
  ['recife-jaboatao', 'recife', named('Central Line', '中央线', '中央線', 'Recife – Jaboatão'), 'recife', 'CBTU', 'metro', { 'rec-j': [] }],
  ['recife-camaragibe', 'recife', named('Central Line', '中央线', '中央線', 'Recife – Camaragibe'), 'recife', 'CBTU', 'metro', { 'rec-c': [] }],
  ['recife-south', 'recife', named('South Line', '南线', '南線', 'Recife – Cajueiro Seco'), 'recife', 'CBTU', 'metro', { 'rec-s': [] }],
  ['recife-vlt-curado', 'recife', named('Light rail', '轻轨', 'LRT', 'Curado – Cajueiro Seco'), 'recife', 'CBTU', 'light_rail', { 'rec-o': [] }],
  ['recife-vlt-cabo', 'recife', named('Light rail', '轻轨', 'LRT', 'Cajueiro Seco – Cabo'), 'recife', 'CBTU', 'light_rail', { 'rec-v': [] }],
  ['maceio-blue', 'maceio', named('Blue Line', '蓝线', 'ブルーライン', 'Lourenço de Albuquerque – Bebedouro'), 'maceio', 'CBTU', 'light_rail', { 'mcz-a': [] }],
  ['maceio-green', 'maceio', named('Green Line', '绿线', 'グリーンライン', 'Bom Parto – Jaraguá'), 'maceio', 'CBTU', 'light_rail', { 'mcz-v': [] }],
  ['poa-1', 'porto-alegre', numbered(1, '', 'Mercado – Novo Hamburgo'), 'trensurb', 'Trensurb', 'metro', { poa: [] }],
];

// Stops in operator order: an OpenStreetMap ID (w marks a way), then the name shown.
// Ordinary words mark a stop placed by hand, listed in the tables below.
const calls = {
  'sp-1': `171933597 Tucuruvi|171932199 Parada Inglesa|171925381 Jardim São Paulo-Ayrton Senna|
    2736447255 Santana|2736447222 Carandiru|60634870 Portuguesa-Tietê|2736447216 Armênia|
    246649660 Tiradentes|1658464892 Luz|12066002196 São Bento|2736447261 Sé|
    176004373 Japão-Liberdade|6904156161 São Joaquim|652635451 Vergueiro|2736447251 Paraíso|
    247905119 Ana Rosa|2736447265 Vila Mariana|247905111 Santa Cruz|2736447253 Praça da Árvore|
    5153861350 Saúde|247905099 São Judas|247905094 Conceição|247904866 Jabaquara`,
  'sp-2': `2736907863 Vila Madalena|2757587885 Santuário Nossa Senhora de Fátima-Sumaré|605663555 Clínicas|
    2757587882 Consolação|605663490 Trianon-Masp|2757587879 Brigadeiro|2757587883 Paraíso|
    247905119 Ana Rosa|499647559 Chácara Klabin|2757587884 Santos-Imigrantes|
    661582972 Alto do Ipiranga|661582968 Sacomã|2281353319 Tamanduateí|922094750 Vila Prudente`,
  'sp-3': `1700896613 Palmeiras-Barra Funda|175995653 Marechal Deodoro|175688340 Santa Cecília|
    2487413802 República|2271182458 Anhangabaú|2271182463 Sé|2249399087 Pedro II|2249399086 Brás|
    2249399084 Bresser-Mooca|173995296 Belém|2251287914 Tatuapé|5369281661 Carrão|5369270115 Penha|
    2487412726 Vila Matilde|173978296 Guilhermina-Esperança|5369274765 Patriarca|
    2487412721 Artur Alvim|2163596385 Corinthians-Itaquera`,
  'sp-4': `9346910951 Vila Sônia|4531084492 São Paulo-Morumbi|2311379677 Butantã|2751703417 Pinheiros|
    926616651 Faria Lima|2751703381 Fradique Coutinho|2751703402 Oscar Freire|656072831 Paulista|
    w555252628 Higienópolis-Mackenzie|2487413802 República|2751703395 Luz`,
  'sp-5': `181763110 Capão Redondo|2692001775 Campo Limpo|181763144 Vila das Belezas|
    2692001776 Giovanni Gronchi|2692001778 Santo Amaro|2692001777 Largo Treze|
    2692001773 Adolfo Pinheiro|4968320186 Alto da Boa Vista|3972195880 Borba Gato|4968320192 Brooklin|
    5086228494 Campo Belo|3972290666 Eucaliptos|5086228506 Moema|5086228508 AACD-Servidor|
    3972290667 Hospital São Paulo|1990838219 Santa Cruz|3972290665 Chácara Klabin`,
  'sp-6': `7717251151 João Paulo I|7717251152 Freguesia do Ó|5137924318 Santa Marina|5137924319 Água Branca|
    7717251171 SESC-Pompeia|5137924621 Perdizes`,
  'sp-15': `3738699141 Vila Prudente|3738699125 Oratório|5070446537 São Lucas|5070450452 Camilo Haddad|
    5070450437 Vila Tolstói|5070450421 Vila União|6764734910 Jardim Planalto|7058843483 Sapopemba|
    7058843471 Fazenda da Juta|4439833384 São Mateus|14294028393 Jardim Colonial`,
  'sp-17a': `4423811207 Morumbi|4962013931 Chucri Zaidan|2790912091 Vila Cordeiro|3972195882 Campo Belo|
    2790912132 Vereador José Diniz|6291995577 Brooklin Paulista|2790877223 Aeroporto de Congonhas`,
  'sp-17b': `3980521357 Brooklin Paulista|12343720433 Washington Luís`,
  'sp-7': `175691647 Palmeiras-Barra Funda|1997695941 Água Branca|w520671386 Lapa|1851440659 Piqueri|
    1997642392 Pirituba|1870174118 Vila Clarice|656317076 Jaraguá|4449870323 Vila Aurora|
    1991668450 Perus|656319559 Caieiras|4465135250 Franco da Rocha|656322906 Baltazar Fidélis|
    7859944627 Francisco Morato|656324713 Botujuru|1672428938 Campo Limpo Paulista|
    1997343101 Várzea Paulista|1997343092 Jundiaí`,
  'sp-8': `1743222016 Júlio Prestes|1743222023 Palmeiras-Barra Funda|w520671386 Lapa|
    1743113188 Domingos de Moraes|1743113189 Imperatriz Leopoldina|1743056338 Presidente Altino|
    184047839 Osasco|4593692583 Comandante Sampaio|656261487 Quitaúna|1746141780 General Miguel Costa|
    184047950 Carapicuíba|656281406 Santa Terezinha|1746141755 Antônio João|1744738796 Barueri|
    1746141785 Jardim Belval|1746141789 Jardim Silveira|1746141774 Jandira|656265762 Sagrado Coração|
    656266125 Engenheiro Cardoso|1744764229 Itapevi`,
  'sp-8b': `4593623419 Itapevi|4593630372 Santa Rita|656274653 Ambuitá|656276737 Amador Bueno`,
  'sp-9': `1744776415 Osasco|181800566 Presidente Altino|1748886852 Ceasa|1748886857 Villa Lobos-Jaguaré|
    1748886854 Cidade Universitária|1749215676 Pinheiros|181795308 Hebraica-Rebouças|
    1749215665 Cidade Jardim|1749655218 Vila Olímpia|181791553 Berrini|4423811207 Morumbi|
    1749725592 Granja Julieta|1749725681 João Dias|1749749852 Santo Amaro|1749803080 Socorro|
    1750474550 Jurubatuba|1751018588 Autódromo|656393186 Primavera-Interlagos|1751040010 Grajaú|
    8997093804 Bruno Covas-Mendes-Vila Natal|4647981714 Varginha`,
  'sp-10': `1743222027 Palmeiras-Barra Funda|1843331320 Luz|2262086003 Brás|6684992821 Juventus-Mooca|
    2281353270 Ipiranga|2510860830 Tamanduateí|656349268 São Caetano do Sul|2280117742 Utinga|
    2278811013 Prefeito Saladino|656353782 Prefeito Celso Daniel-Santo André|1814129475 Capuava|
    6341935399 Mauá|2277751750 Guapituba|2277751751 Ribeirão Pires|2277644253 Rio Grande da Serra`,
  'sp-11': `1743222027 Palmeiras-Barra Funda|1843331318 Luz|2262085997 Brás|248816022 Tatuapé|
    2262086005 Corinthians-Itaquera|330733503 Dom Bosco|330733313 José Bonifácio|
    656371999 Guaianases|2264931697 Antônio Gianetti Neto|656375982 Ferraz de Vasconcelos|
    2258747790 Poá|656377551 Calmon Viana|2264931708 Suzano|2264931701 Jundiapeba|
    2264931698 Braz Cubas|318591487 Mogi das Cruzes|2264931699 Estudantes`,
  'sp-12': `2262085997 Brás|2251287911 Tatuapé|5027167224 Engenheiro Goulart|2266249932 USP Leste|
    330722968 Comendador Ermelino|2251542454 São Miguel Paulista|2266249930 Jardim Helena-Vila Mara|
    2266249928 Itaim Paulista|330721635 Jardim Romano|330721737 Engenheiro Manoel Feio|
    330719934 Itaquaquecetuba|2266249924 Aracaré|2258747773 Calmon Viana`,
  'sp-13': `5759519380 Engenheiro Goulart|5759545173 Guarulhos-Cecap|5759545125 Aeroporto-Guarulhos`,
  'sp-ex': `1743222027 Palmeiras-Barra Funda|1843331318 Luz|2262085997 Brás|5759545173 Guarulhos-Cecap|
    5759545125 Aeroporto-Guarulhos`,
  'gru': `12705334933 Aeroporto-Guarulhos|w1327186590 Terminal 1|w1372115437 Terminal 2|
    w1327187939 Terminal 3`,
  'san-1': `6399258037 Barreiros|w598685993 Mascarenhas de Moraes|4688953585 São Vicente|
    w598685990 Antônio Emmerich|6399257921 Nossa Senhora das Graças|6399257918 José Monteiro|
    6399257914 Itararé|4688954881 João Ribeiro|6399257909 Nossa Senhora de Lourdes|
    4688954910 Pinheiro Machado|6399257899 Bernardino de Campos|w501429623 Ana Costa|
    4688954955 Washington Luiz|4688954996 Conselheiro Nébias|4858506347 Porto`,
  'san-2': `6399257814 Conselheiro Nébias|w1550202399 Xavier Pinheiro|12396954301 Universidades I|
    w1550403905 Mercado|w1550407982 Paquetá|w1550627272 Poupatempo|3690034847 Mauá|13743115215 Valongo`,
  'san-2r': `13743115215 Valongo|3690034826 José Bonifácio|3690034301 Bittencourt|4924878973 Campos Sales|
    12396641227 Universidades II|4835535927 Carvalho de Mendonça|6399257814 Conselheiro Nébias`,
  'rio-1': `1784229907 Uruguai|13811686263 Saens Peña|13811793114 São Francisco Xavier|710950083 Afonso Pena|
    13811851556 Estácio|13811827414 Praça Onze|712849025 Central do Brasil|2726866239 Saara|
    5284484734 Uruguaiana|9908441600 Carioca|4195530689 Cinelândia|180337351 Glória|332517552 Catete|
    712849086 Largo do Machado|9113671311 Flamengo|9861438984 Botafogo|165688241 Cardeal Arcoverde|
    712849129 Siqueira Campos|712849124 Cantagalo|4804770898 General Osório`,
  'rio-4': `9791138911 General Osório|11154498678 Nossa Senhora da Paz|4317159359 Jardim de Alah|
    4317159358 Antero de Quental|11154549011 São Conrado|5302148205 Jardim Oceânico`,
  'rio-2': `5372874901 Pavuna|712848991 Engenheiro Rubens Paiva|14505787613 Acari|14505787611 Coelho Neto|
    14505787609 Colégio|14505787607 Irajá|14505787604 Vicente de Carvalho|14505787602 Thomaz Coelho|
    14505763700 Engenho da Rainha|14505763698 Inhaúma|14505763695 Del Castilho|
    14505763694 Maria da Graça|14505763692 Triagem|6754229488 Maracanã|2156594932 São Cristóvão|
    14505763687 Cidade Nova|712849025 Central do Brasil|2726866239 Saara|5284484734 Uruguaiana|
    9908441600 Carioca|4195530689 Cinelândia|180337351 Glória|332517552 Catete|
    712849086 Largo do Machado|9113671311 Flamengo|9861438984 Botafogo`,
  'rj-deo': `6744789672 Central do Brasil|2915946936 Praça da Bandeira|6754240789 São Cristóvão|
    6754229493 Maracanã|6750699337 Mangueira/Jamelão|982354261 São Francisco Xavier|
    6744577064 Riachuelo|5457472818 Sampaio|6753925292 Engenho Novo|5457472817 Méier|
    823908958 Engenho de Dentro|6754238349 Piedade|5457472813 Quintino|6754238347 Cascadura|
    6754238346 Madureira|6754238345 Oswaldo Cruz|6754238344 Prefeito Bento Ribeiro|
    981325820 Marechal Hermes|981318501 Deodoro`,
  'rj-scz': `6744789672 Central do Brasil|2915946936 Praça da Bandeira|6754240789 São Cristóvão|
    6754229493 Maracanã|6750699337 Mangueira/Jamelão|982354261 São Francisco Xavier|
    6744577064 Riachuelo|5457472818 Sampaio|6753925292 Engenho Novo|5457472817 Méier|
    823908958 Engenho de Dentro|6754238349 Piedade|5457472813 Quintino|6754238347 Cascadura|
    6754238346 Madureira|6754238345 Oswaldo Cruz|6754238344 Prefeito Bento Ribeiro|
    981325820 Marechal Hermes|5458104498 Deodoro|4316677820 Vila Militar|981238371 Magalhães Bastos|
    4316668574 Realengo|823909046 Padre Miguel|4318193060 Guilherme da Silveira|981240865 Bangu|
    981239996 Senador Camará|4318205262 Santíssimo|981219300 Augusto Vasconcelos|
    4318464567 Campo Grande|981218388 Benjamim do Monte|4318464568 Inhoaíba|981221242 Cosmos|
    981217888 Paciência|4318900971 Tancredo Neves|5457365935 Santa Cruz`,
  'rj-jap': `6744789672 Central do Brasil|2915946936 Praça da Bandeira|6754240789 São Cristóvão|
    6754229493 Maracanã|6750699337 Mangueira/Jamelão|982354261 São Francisco Xavier|
    6744577064 Riachuelo|5457472818 Sampaio|6753925292 Engenho Novo|5457472817 Méier|823908958 Engenho de Dentro|6754238349 Piedade|5457472813 Quintino|
    6754238347 Cascadura|6754238346 Madureira|6754238345 Oswaldo Cruz|
    6754238344 Prefeito Bento Ribeiro|981325820 Marechal Hermes|6754243069 Deodoro|
    981316371 Ricardo de Albuquerque|5457748660 Anchieta|5457748661 Olinda|5457748662 Nilópolis|
    5457748663 Edson Passos|6753989455 Mesquita|1064406641 Presidente Juscelino|5457748666 Nova Iguaçu|
    6753989454 Comendador Soares|4322205315 Austin|4322205635 Queimados|5457748668 Engenheiro Pedreira|
    6753937075 Japeri`,
  'rj-jap-direct': `6744789664 Central do Brasil|5457472821 São Cristóvão|6754229493 Maracanã|982341563 Silva Freire|
    823908958 Engenho de Dentro|6754340374 Madureira|6754243069 Deodoro|
    981316371 Ricardo de Albuquerque|5457748660 Anchieta|5457748661 Olinda|5457748662 Nilópolis|
    5457748663 Edson Passos|6753989455 Mesquita|1064406641 Presidente Juscelino|5457748666 Nova Iguaçu|
    6753989454 Comendador Soares|4322205315 Austin|4322205635 Queimados|5457748668 Engenheiro Pedreira|
    6753937075 Japeri`,
  'rj-par': `6754019081 Japeri|5457748670 Lages|5457748671 Paracambi`,
  'rj-bel': `6744789664 Central do Brasil|5457472821 São Cristóvão|6754229493 Maracanã|5457770596 Triagem|
    5457804061 Jacarezinho|6757615237 Del Castilho|5457804063 Pilares|6757615240 Tomás Coelho|
    5457804065 Cavalcanti|6757607542 Mercadão de Madureira|5457804067 Rocha Miranda|
    6757384596 Honório Gurgel|5457804069 Barros Filho|6757565294 Costa Barros|5372874901 Pavuna|
    6853824964 Vila Rosali|5457804072 Agostinho Porto|5457804073 Coelho da Rocha|
    5457804074 Belford Roxo`,
  'rj-sar': `6744789664 Central do Brasil|5457472821 São Cristóvão|6754229493 Maracanã|5457770596 Triagem|
    6753772514 Manguinhos|2780678607 Bonsucesso|5457770597 Ramos|981573292 Olaria|5457770599 Penha|
    5457770600 Penha Circular|981575982 Brás de Pina|981571557 Cordovil|5457770603 Parada de Lucas|
    981573981 Vigário Geral|5457770605 Duque de Caxias|5457770606 Corte Oito|4698244656 Gramacho|
    5457770608 Campos Elíseos|5457770609 Jardim Primavera|6691739665 Saracuruna`,
  'rj-vin': `6691739664 Saracuruna|5457770611 Morabi|5457770612 Imbariê|5457770613 Manoel Belo|
    5457770614 Parada Angélica|5457770615 Piabetá|5457770616 Fragoso|5457770617 Vila Inhomirim`,
  'rj-gua': `5457770610 Saracuruna|8934843758 Parque Estrela|1054609033 Santa Dalila|5457784074 Suruí|
    5913831124 Santa Guilhermina|1305341874 Iriri|5457784075 Magé|5457784076 Jardim Nova Marília|
    5457784077 Jororó|5457784078 Citrolândia|5457784079 Parada Ideal|5457784080 Jardim Guapimirim|
    5457784081 Parada Modelo|5457784082 Parada Bananal|338169501 Guapimirim`,
  'vlt-1': `4195530691 Santos Dumont|13811995340 Antônio Carlos|5220117858 Cinelândia|4195521388 Carioca|
    5220116807 Sete de Setembro|6584001902 Candelária|5220116806 São Bento|
    4190491352 Parada dos Museus|4254926696 Parada dos Navios|4275919054 Utopia|
    4441989754 Cidade do Samba|5220111928 Santo Cristo|4887593676 Cordeiro da Graça|
    4463336905 Rodoviária|11655990450 Terminal Gentileza`,
  'vlt-2': `4970876625 Praça XV|4970876624 Colombo|4729442287 Tiradentes|4729443489 Saara|
    5067417594 Cristiano Ottoni|9433254035 Central|4887604319 Gamboa|5220111928 Santo Cristo|
    4887593676 Cordeiro da Graça|4463336905 Rodoviária|13824544089 Praia Formosa`,
  'vlt-3': `4195530691 Santos Dumont|13811995340 Antônio Carlos|5220117858 Cinelândia|4195521388 Carioca|
    5220116807 Sete de Setembro|6584001902 Candelária|13812001393 Santa Rita|6270017982 Camerino|
    5067417595 Cristiano Ottoni|9433254037 Central`,
  'ste-1': `479023344 Carioca|479993136 Curvelo|468684529 Guimarães|6013376666 Vista Alegre|6010874117 França|
    6227573313 Dois Irmãos|12633327502 Silvestre`,
  'ste-2': `479023344 Carioca|479993136 Curvelo|468684529 Guimarães|745821898 Largo das Neves`,
  'bh-1': `5310823863 Vilarinho|60337182 Floramar|5310823860 Waldomiro Lobo|60337140 Primeiro de Maio|
    5371461011 São Gabriel|5310823858 Minas Shopping|5310823856 José Cândido da Silveira|
    4077404920 Santa Inês|5325804806 Horto|4077394954 Santa Tereza|4077394977 Santa Efigênia|
    7773976736 Central|60281759 Lagoinha|4063415090 Carlos Prates|4062490411 Calafate|
    13931210637 Nova Suíça|5325804813 Gameleira|4062460665 Vila Oeste|4062463917 Cidade Industrial|
    4062460612 Eldorado|13529176322 Novo Eldorado`,
  'bh-2': `13931210637 Nova Suíça|13996387943 Amazonas`,
  'bsb-g': `8603327847 Central|2705401531 Galeria|2524907501 102 Sul|516640052 106 Sul|516640049 108 Sul|
    516640047 110 Sul|516640044 112 Sul|2889616445 114 Sul|2682370666 Asa Sul|251810547 Shopping|
    8539732696 Feira|839630410 Guará|8539722412 Arniqueiras|8530716679 Águas Claras|
    8534347057 Concessionárias|8534361936 Estrada Parque|278295965 Praça do Relógio|
    8534361567 Centro Metropolitano|503227567 Ceilândia Sul|601165345 Guariroba|
    8534361747 Ceilândia Centro|1468359682 Ceilândia Norte|1468359687 Terminal Ceilândia`,
  'bsb-o': `8603327847 Central|2705401531 Galeria|2524907501 102 Sul|516640052 106 Sul|516640049 108 Sul|
    516640047 110 Sul|516640044 112 Sul|2889616445 114 Sul|2682370666 Asa Sul|251810547 Shopping|
    8539732696 Feira|839630410 Guará|8539722412 Arniqueiras|8530716680 Águas Claras|
    8530716666 Taguatinga Sul|8530716645 Furnas|8530716644 Samambaia Sul|656724989 Terminal Samambaia`,
  'ssa-1': `2717215778 Lapa|5693609245 Campo da Pólvora|1196095713 Brotas|3934695393 Bonocô|
    5341047830 Acesso Norte|5800854932 Retiro|5029197234 Bom Juá|5796060869 Pirajá|8632217969 Campinas|
    11462474655 Águas Claras`,
  'ssa-2': `5340800315 Acesso Norte|4313768777 Detran|5796060868 Rodoviária|4872872581 Pernambués|
    4872872580 Imbuí|6466981417 CAB|4872872579 Pituaçu|5150178984 Flamboyant|5150178986 Tamburugy|
    5150178992 Bairro da Paz|5150178985 Mussurunga|5455666755 Aeroporto`,
  'ctb': `14502367860 São Joaquim|14502367856 Calçada|4210078247 Baixa do Fiscal|2641671402 Santa Luzia|
    5490043486 Pedreira|5490043500 Voluntários da Pátria|2641671398 Lobato|w753530989 União|
    14501511616 Marisqueiras|plataforma Plataforma|14503482606 Itacaranha|5491864847 Praia Grande|
    ara-ketu Ara Ketu`,
  'for-s': `2865636521 Chico da Silva|8984214502 José de Alencar|7085050924 São Benedito|2865636511 Benfica|
    4102886828 Padre Cícero|3305894425 Porangabussu|3305894424 Couto Fernandes|
    4103581125 Juscelino Kubitschek|4109056597 Parangaba|2280379119 Vila Pery|4109059489 Manoel Sátiro|
    4109059490 Mondubim|4109065076 Esperança|4109065073 Aracapé|4115041522 Alto Alegre|
    7055759117 Raquel de Queiroz|4115053630 Virgílio Távora|4117457648 Maracanaú|4115082191 Jereissati|
    4115082189 Carlito Benevides`,
  'for-w': `4354994459 Moura Brasil|2895356056 Álvaro Weyne|2895356216 Padre Andrade|
    2895356215 Antônio Bezerra|4718998732 São Miguel|2365017525 Parque Albano|
    7045250279 Conjunto Ceará|2895345391 Jurema|479158293 Araturi|263981996 Caucaia`,
  'for-n': `5700883170 Parangaba|5697461140 Montese|5697462163 Expedicionários|5697461168 Vila União|
    5697481666 Borges de Melo|5700473504 São João do Tauape|5703630006 Pontes Vieira|
    5703629987 Antônio Sales|5703629942 Papicu|7914157895 Mucuripe|7790417865 Iate`,
  'for-a': `13532576908 Expedicionários|13153113785 Aeroporto`,
  'sob-n': `4563799252 Cohab III|4563799229 José Euclides|4563799220 Junco|4563799268 Campo dos Velhos|
    2907017013 Alto da Brasília|2907016491 Grendene|5137679732 Novo Recanto`,
  'sob-s': `2889395545 Sumaré|5137679709 Dom José|2556545040 Campo dos Velhos|2888230883 Boulevard do Arco|
    5137679710 Dom Expedito|5137679707 Cohab II`,
  'car': `1712535620 Crato|1712535625 Padre Cícero|1712535622 Muriti|1700512776 São José|2429714179 Escola|
    1712535617 Antônio Vieira|1712535630 Teatro|2487367413 Juazeiro|1712516077 Fátima`,
  'the-i': `3832030280 Alberto Silva|342698113 Matinha|342696656 Frei Serafim|656826877 Ilhotas|
    3832030278 Boa Esperança|3832030283 Renascença|3832030282 Parque Ideal|3832030281 Itararé`,
  'the-s': `3832030280 Alberto Silva|342698113 Matinha|342696656 Frei Serafim|656826877 Ilhotas|
    7227572195 São João|3832030278 Boa Esperança|12338901119 Colorado|13249580274 Todos os Santos`,
  'nat-n': `301429466 Natal|1437149887 Alecrim I|302592195 Quintas|317020692 Igapó|317049041 Santa Catarina|
    14452501154 Soledade|14452501157 Nova Natal|6080726317 Nordelândia|317014436 Estrela do Mar|
    314993841 Extremoz|6393744721 Raposa|317013327 Massangana|317042633 Lagoa Grande|
    6750758715 Ceará-Mirim`,
  'nat-s': `301429466 Natal|317047291 Alecrim II|317024122 Padre João Maria|317024128 Bom Pastor|
    14452554588 Esperança|6080723213 Promorar|317025913 Pitimbu|317028638 Satélite|
    5923157614 Jardim Aeroporto|6080726258 Parnamirim|9559406358 Boa Esperança|9630434344 Cajupiranga|
    10275647191 Bonfim|10275647190 São José de Mipibu|10743602238 Nísia Floresta`,
  'jpa': `1675102261 Cabedelo|1675101552 Jardim Manguinhos|8807152026 Jardim Camboinha|13276497452 Poço|
    8807164309 Jacaré|1672897885 Renascer|8807184850 Mandacaru|5212428248 João Pessoa|
    670611259 Ilha do Bispo|11718195492 Alto do Mateus|2111531413 Bayeux|921663459 Várzea Nova|
    7123565397 Santa Rita`,
  'rec-j': `5279929239 Recife|341781757 Joana Bezerra|341780661 Afogados|3742033842 Ipiranga|
    5279929235 Mangueira|341778825 Santa Luzia|5279929231 Edgar Werneck|341694886 Barro|
    341714462 Tejipió|5279929223 Coqueiral|1712349670 Cavaleiro|5279927401 Floriano|
    341684345 Engenho Velho|5279927397 Jaboatão`,
  'rec-c': `5279929239 Recife|341781757 Joana Bezerra|341780661 Afogados|3742033842 Ipiranga|
    5279929235 Mangueira|341778825 Santa Luzia|5279929231 Edgar Werneck|341694886 Barro|
    341714462 Tejipió|341714873 Coqueiral|5279927419 Alto do Céu|5279927417 Curado|
    656809756 Rodoviária|2458671719 Cosme e Damião|5279927405 Camaragibe`,
  'rec-s': `5279929239 Recife|5279929243 Joana Bezerra|5280081385 Largo da Paz|3600812355 Imbiribeira|
    5280081382 Antônio Falcão|1428483993 Shopping|5280081376 Tancredo Neves|1428485867 Aeroporto|
    3741592962 Porta Larga|3741592949 Monte dos Guararapes|5280081369 Prazeres|
    3746482927 Cajueiro Seco`,
  'rec-o': `5367738381 Curado|6554129529 Jorge Lins|2458671718 Marcos Freire|5367764841 Cajueiro Seco`,
  'rec-v': `5367764841 Cajueiro Seco|6467050376 Ângelo de Souza|6467050377 Pontezinha|
    6467050561 Ponte dos Carvalhos|5508744319 Santo Inácio|5012884936 Cabo`,
  'mcz-a': `645756265 Bebedouro|4438452894 Sururu de Capote|5807457155 Goiabeira|5807456336 Fernão Velho|
    625719259 ABC|625719497 Rio Novo|787002569 Satuba|5807315956 Utinga|7119146211 Gustavo Paiva|
    5807315997 Rio Largo|3513582778 Lourenço de Albuquerque`,
  'mcz-v': `1395166068 Bom Parto|6521986084 Mercado|4438452893 Maceió|645758111 Jaraguá`,
  'poa': `5320504017 Mercado|5320504014 Rodoviária|656505163 São Pedro|656505730 Farrapos|
    5320503984 Aeroporto|5320503979 Anchieta|5326341304 Niterói|5326341302 Fátima|429599812 Canoas|
    5326341303 Mathias Velho|5326341306 São Luís|418133153 Petrobras|418137154 Esteio|
    418137179 Luiz Pasteur|5321921203 Sapucaia|5320922604 Unisinos|5320922725 São Leopoldo|
    1825345122 Rio dos Sinos|1825345123 Santo Afonso|5320922759 Industrial|2978228806 Fenac|
    5320922787 Novo Hamburgo`,
  'efvm': `602886959 Pedro Nolasco|3236051909 Flexal|13001696495 Fundão|279422118 Aricanga|
    2634024025 Piraqueaçu|12605384966 Colatina|3485719629 Itapina|12597039281 Mascarenhas|
    12596579050 Baixo Guandu|2634023077 Aimorés|3485719633 Resplendor|3485719630 Crenaque (Krenak)|
    2273435125 Conselheiro Pena|2633962865 Barra do Cuieté|2633914902 São Tomé do Rio Doce|
    2633914948 Tumiritinga|1405761156 Governador Valadares|2653846055 Pedra Corrida|
    2495244406 Periquito|1512010609 Frederico Sellow|3485719628 Ipaba|6216448341 Intendente Câmara|
    6216448383 Mário Carvalho|6215396583 Antônio Dias|w663910814 Desembargador Drummond|
    2632547067 João Monlevade|7181836820 Rio Piracicaba|2495062415 Dois Irmãos|
    12486937155 Belo Horizonte`,
  'itabira': `w663910814 Desembargador Drummond|2998717151 Itabira`,
  'efc': `2754600649 Anjo da Guarda|arari Arari|3484414480 Vitória do Mearim|3484414478 Santa Inês|
    3484414476 Alto Alegre do Pindaré|3484414477 Mineirinho|auzilandia Auzilândia|altamira Altamira|
    presa-de-porco Presa de Porco (Vila Pindaré)|nova-vida Nova Vida|1870150872 Açailândia|
    3484414479 São Pedro da Água Branca|w902673888 Marabá|itainopolis Itainópolis|
    1407005883 Parauapebas`,
  'vlt-1r': `11655990450 Terminal Gentileza|4463336906 Rodoviária|4441989763 Equador|4441989764 Pereira Reis|
    4887604319 Gamboa|4876772518 Providência|3369477047 Harmonia|13822599460 Parada dos Navios|
    13822858824 Parada dos Museus|5220116806 São Bento|6584001902 Candelária|
    5220116807 Sete de Setembro|4195521388 Carioca|5220117858 Cinelândia|13811995340 Antônio Carlos|
    4195530691 Santos Dumont`,
  'vlt-2r': `13824544089 Praia Formosa|4463336906 Rodoviária|4441989763 Equador|4441989764 Pereira Reis|
    5218270988 Vila Olímpica|9433254035 Central|5067417594 Cristiano Ottoni|4729442288 Saara|
    4729442286 Tiradentes|4970876623 Colombo|4970876625 Praça XV`,
  'vlt-4': `4970876625 Praça XV|4970876624 Colombo|4729442287 Tiradentes|4729443489 Saara|
    5067417594 Cristiano Ottoni|9433254035 Central|4887604319 Gamboa|5220111928 Santo Cristo|
    4887593676 Cordeiro da Graça|4463336905 Rodoviária|11655990450 Terminal Gentileza`,
  'vlt-4r': `11655990450 Terminal Gentileza|4463336906 Rodoviária|4441989763 Equador|4441989764 Pereira Reis|
    5218270988 Vila Olímpica|9433254035 Central|5067417594 Cristiano Ottoni|4729442288 Saara|
    4729442286 Tiradentes|4970876623 Colombo|4970876625 Praça XV`,
};

// OpenStreetMap still tags this open station as being built. Its outline gives the position.
export const outlined = { plataforma: { point: [-38.4900047, -12.8940329], way: 753530991 } };

// No source gives a surveyed position for these stops. Each point is on the mapped main line. The
// kilometre posts published for the Carajás stops run 6 to 9 km short of the track measured from
// Anjo da Guarda, at every stop whose position is known.
const village = (point, km) => ({ point, basis: 'Where the main line passes the village of the same name. Published post: km ' + km + '.' });
export const approximate = {
  arari: { point: [-44.703013, -3.575249], basis: 'From the published post, km 126, plus the 8.3 km difference measured at Vitória do Mearim. The town of Arari is about 15 km away.' },
  auzilandia: village([-46.0927437, -3.7263749], 299),
  altamira: village([-46.188008, -3.8590421], 315),
  'presa-de-porco': village([-46.3004494, -4.0280505], 334),
  'nova-vida': village([-46.5881704, -4.3159169], 384),
  itainopolis: { point: [-49.4132011, -5.6474054], basis: 'Nearest main line to the village of Itainópolis, which fits the published post, km 785.' },
  'ara-ketu': { point: [-38.4778746, -12.8707552], basis: '10.7 km along the track from São Joaquim, the operating length CTB gives for Ara Ketu.' },
};

export const lines = rows.map(([id, system, name]) => ({ id, system, name }));
export const patterns = rows.flatMap(([lineId, system, name, evidenceId, operator, mode, own]) =>
  Object.entries(own).map(([id, extra]) => ({
    id, lineId, system, name: name.en, evidenceId, operator, mode, inventoryIds: [system, lineId, ...extra],
    layer: systems.find(s => s.id === system).layer === 'met' ? system : systems.find(s => s.id === system).layer,
    stops: calls[id].split('|').map(call => {
      const [, key, label] = /^\s*(\S+) (.+?)\s*$/s.exec(call);
      return [/^\d+$/.test(key) ? +key : key, label];
    }),
  })));

const branches = [
  ['sp-8-amador-bueno', 'Line 8 Diamond · Itapevi – Amador Bueno', 'sp-8'],
  ['sp-17-washington-luis', 'Line 17 Gold · Brooklin Paulista – Washington Luís', 'sp-17'],
];
const excluded = [
  ['rio-2-estacio', 'Rio Line 2 · São Cristóvão – Estácio', 'metrorio-weekend', 'Weekend trains now run through to General Osório, so no regular train uses this link.'],
  ['muratori', 'Santa Teresa tram · Francisco Muratori', 'bonde', 'Runs on request. No standing public timetable was found.'],
  ['maceio-mutange', 'Maceió · Bebedouro – Bom Parto via Mutange', 'maceio', 'Track closed by ground subsidence. A road transfer replaces it.'],
  ['aeromovel-porto-alegre', 'Porto Alegre airport Aeromóvel', 'aeromovel', 'Closed for rebuilding after the 2024 floods.'],
  ['vale-night', 'Vitória–Minas night train', 'efvm', 'Runs only in January, July and December, on track already shown.'],
  ['sp-6-extension', 'São Paulo Line 6 beyond João Paulo I and Perdizes', 'sp-6', 'Not open yet.'],
  ['sp-17-extension', 'São Paulo Line 17 beyond the eight open stations', 'sp-17', 'Not open yet.'],
  ['bh-2-extension', 'Belo Horizonte Line 2 · Amazonas – Barreiro', 'metrobh', 'Not open yet.'],
  ['salvador-vlt-extension', 'Salvador light rail beyond Ara Ketu, and the unopened stops Antônia Garcia, Escada and Pata-Pata', 'ctb', 'Not open yet.'],
  ['fortaleza-east', 'Fortaleza East Line', 'metrofor', 'Under construction.'],
  ['natal-roxa', 'Natal Purple Line', 'natal', 'No public service was found.'],
  ['corcovado', 'Corcovado rack railway', 'corcovado', 'Tourist service.'],
  ['curitiba-morretes', 'Curitiba – Morretes', 'curitiba-morretes', 'Tourist train.'],
  ['santos-historic-tram', 'Santos historic tram', 'santos-historic', 'Tourist service.'],
  ['expresso-turistico', 'CPTM Expresso Turístico', 'expresso-turistico', 'Tourist train.'],
  ['campos-do-jordao', 'Campos do Jordão railway', 'expresso-turistico', 'Tourist service.'],
  ['maria-fumaca', 'Maria Fumaça steam trains', 'maria-fumaca', 'Tourist trains.'],
  ['funiculars', 'Funiculars, inclines, lifts and cable cars', 'funiculars', 'Outside the modes covered by this map.'],
];
const open = (id, kind, name, evidenceId) => ({ id, kind, name, evidenceId, status: 'open' });
export const inventory = [
  ...systems.map(({ id, name }) => open(id, 'system', name.en, rows.find(row => row[1] === id)[3])),
  ...rows.map(([id, system, name, evidenceId]) => open(id, 'corridor', name.en, evidenceId)),
  ...branches.map(([id, name, evidenceId]) => open(id, 'corridor', name, evidenceId)),
  ...excluded.map(([id, name, evidenceId, reason]) => ({ id, kind: 'corridor', name, evidenceId, status: 'excluded', reason })),
];

// Platform and connecting tracks that OpenStreetMap tags as sidings or yards, and that these trains use.
export const stationTracks = {
  'sp-11': [189121707, 215649053, 739432925, 1081174097],
  'sp-ex': [189121707, 710525705, 710525707, 739432925, 1081174097],
};
