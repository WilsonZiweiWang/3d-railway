// Hand-kept tables: cities with trams and metros, S-Bahn networks, states and view presets.
// Names are [English, Chinese, Japanese]; positions are [longitude, latitude].

export const COLORS = { sbahn: '#4ade80', metro: '#60a5fa', tram: '#fb923c' };

// A tram or metro line belongs to the nearest of these.
export const cities = {
  augsburg: [['Augsburg', '奥格斯堡', 'アウクスブルク'], [10.898, 48.371]],
  badschandau: [['Bad Schandau', '巴特尚道', 'バート・シャンダウ'], [14.19, 50.92]],
  berlin: [['Berlin', '柏林', 'ベルリン'], [13.405, 52.52]],
  bielefeld: [['Bielefeld', '比勒费尔德', 'ビーレフェルト'], [8.532, 52.021]],
  bochum: [['Bochum and Gelsenkirchen', '波鸿和盖尔森基兴', 'ボーフム・ゲルゼンキルヒェン'], [7.17, 51.5]],
  bonn: [['Bonn', '波恩', 'ボン'], [7.1, 50.735]],
  brandenburg: [['Brandenburg an der Havel', '哈弗尔河畔勃兰登堡', 'ブランデンブルク・アン・デア・ハーフェル'], [12.556, 52.412]],
  braunschweig: [['Braunschweig', '不伦瑞克', 'ブラウンシュヴァイク'], [10.526, 52.264]],
  bremen: [['Bremen', '不来梅', 'ブレーメン'], [8.807, 53.076]],
  chemnitz: [['Chemnitz', '开姆尼茨', 'ケムニッツ'], [12.922, 50.833]],
  cologne: [['Cologne', '科隆', 'ケルン'], [6.957, 50.938]],
  cottbus: [['Cottbus', '科特布斯', 'コトブス'], [14.332, 51.757]],
  darmstadt: [['Darmstadt', '达姆施塔特', 'ダルムシュタット'], [8.651, 49.873]],
  dessau: [['Dessau', '德绍', 'デッサウ'], [12.243, 51.836]],
  dortmund: [['Dortmund', '多特蒙德', 'ドルトムント'], [7.466, 51.514]],
  dresden: [['Dresden', '德累斯顿', 'ドレスデン'], [13.738, 51.05]],
  duisburg: [['Duisburg', '杜伊斯堡', 'デュースブルク'], [6.763, 51.435]],
  dusseldorf: [['Düsseldorf', '杜塞尔多夫', 'デュッセルドルフ'], [6.776, 51.226]],
  erfurt: [['Erfurt', '埃尔福特', 'エアフルト'], [11.029, 50.978]],
  essen: [['Essen', '埃森', 'エッセン'], [7.012, 51.456]],
  frankfurt: [['Frankfurt am Main', '美因河畔法兰克福', 'フランクフルト・アム・マイン'], [8.68, 50.111]],
  frankfurtoder: [['Frankfurt (Oder)', '奥得河畔法兰克福', 'フランクフルト・アン・デア・オーダー'], [14.55, 52.342]],
  freiburg: [['Freiburg', '弗赖堡', 'フライブルク'], [7.85, 47.997]],
  gera: [['Gera', '格拉', 'ゲーラ'], [12.08, 50.88]],
  gorlitz: [['Görlitz', '格尔利茨', 'ゲルリッツ'], [14.987, 51.153]],
  gotha: [['Gotha', '哥达', 'ゴータ'], [10.7, 50.93]],
  halberstadt: [['Halberstadt', '哈尔伯施塔特', 'ハルバーシュタット'], [11.05, 51.895]],
  halle: [['Halle (Saale)', '萨勒河畔哈雷', 'ハレ（ザーレ）'], [11.97, 51.483]],
  hamburg: [['Hamburg', '汉堡', 'ハンブルク'], [9.993, 53.551]],
  hanover: [['Hanover', '汉诺威', 'ハノーファー'], [9.732, 52.375]],
  heidelberg: [['Heidelberg', '海德堡', 'ハイデルベルク'], [8.69, 49.405]],
  jena: [['Jena', '耶拿', 'イェーナ'], [11.586, 50.927]],
  karlsruhe: [['Karlsruhe', '卡尔斯鲁厄', 'カールスルーエ'], [8.404, 49.01]],
  kassel: [['Kassel', '卡塞尔', 'カッセル'], [9.48, 51.315]],
  kehl: [['Kehl', '凯尔', 'ケール'], [7.815, 48.573]],
  krefeld: [['Krefeld', '克雷费尔德', 'クレーフェルト'], [6.565, 51.333]],
  leipzig: [['Leipzig', '莱比锡', 'ライプツィヒ'], [12.374, 51.34]],
  magdeburg: [['Magdeburg', '马格德堡', 'マクデブルク'], [11.628, 52.131]],
  mainz: [['Mainz', '美因茨', 'マインツ'], [8.25, 49.995]],
  mannheim: [['Mannheim and Ludwigshafen', '曼海姆和路德维希港', 'マンハイム・ルートヴィヒスハーフェン'], [8.466, 49.487]],
  mulheim: [['Mülheim and Oberhausen', '米尔海姆和奥伯豪森', 'ミュールハイム・オーバーハウゼン'], [6.87, 51.45]],
  munich: [['Munich', '慕尼黑', 'ミュンヘン'], [11.576, 48.137]],
  naumburg: [['Naumburg', '瑙姆堡', 'ナウムブルク'], [11.81, 51.15]],
  nordhausen: [['Nordhausen', '北豪森', 'ノルトハウゼン'], [10.79, 51.5]],
  nuremberg: [['Nuremberg', '纽伦堡', 'ニュルンベルク'], [11.077, 49.452]],
  plauen: [['Plauen', '普劳恩', 'プラウエン'], [12.13, 50.497]],
  potsdam: [['Potsdam', '波茨坦', 'ポツダム'], [13.06, 52.395]],
  rostock: [['Rostock', '罗斯托克', 'ロストック'], [12.12, 54.09]],
  saarbrucken: [['Saarbrücken', '萨尔布吕肯', 'ザールブリュッケン'], [6.99, 49.235]],
  schwerin: [['Schwerin', '什未林', 'シュヴェリーン'], [11.41, 53.62]],
  strausberg: [['Strausberg', '施特劳斯贝格', 'シュトラウスベルク'], [13.88, 52.57]],
  stuttgart: [['Stuttgart', '斯图加特', 'シュトゥットガルト'], [9.18, 48.777]],
  ulm: [['Ulm', '乌尔姆', 'ウルム'], [9.99, 48.4]],
  wurzburg: [['Würzburg', '维尔茨堡', 'ヴュルツブルク'], [9.93, 49.79]],
  zwickau: [['Zwickau', '茨维考', 'ツヴィッカウ'], [12.49, 50.72]],
};

// An S-Bahn line belongs to the network with the nearest of these spots, except for those that name their operators.
export const suburban = {
  aachen: [['Aachen', '亚琛', 'アーヘン'], [[6.09, 50.768]]],
  basel: [['Basel region', '巴塞尔地区', 'バーゼル地域'], [[7.66, 47.61]]],
  berlin: [cities.berlin[0], [[13.405, 52.52]]],
  constance: [['Lake Constance and High Rhine', '博登湖和上莱茵', 'ボーデン湖・高ライン'], [[8.84, 47.76], [8.22, 47.62], [9.7, 47.55]]],
  dresden: [cities.dresden[0], [[13.738, 51.05]]],
  freiburg: [cities.freiburg[0], [[7.85, 47.997]]],
  hamburg: [cities.hamburg[0], [[9.993, 53.551]]],
  hanover: [cities.hanover[0], [[9.732, 52.375]]],
  karlsruhe: [cities.karlsruhe[0], [[8.404, 49.01]], /Albtal|KVV|Karlsruher/],
  magdeburg: [cities.magdeburg[0], [[11.628, 52.131]]],
  mitteldeutschland: [['Leipzig and Halle', '莱比锡和哈雷', 'ライプツィヒ・ハレ'], [[12.374, 51.34], [11.97, 51.483]]],
  munich: [cities.munich[0], [[11.576, 48.137]]],
  nuremberg: [cities.nuremberg[0], [[11.077, 49.452]]],
  rheinmain: [['Rhine-Main', '莱茵-美因', 'ライン・マイン'], [[8.66, 50.107]]],
  rheinneckar: [['Rhine-Neckar', '莱茵-内卡', 'ライン・ネッカー'], [[8.47, 49.48], [8.675, 49.403], [7.77, 49.436]]],
  rheinruhr: [['Rhine-Ruhr', '莱茵-鲁尔', 'ライン・ルール'], [[6.96, 50.943], [6.794, 51.22], [7.014, 51.451], [7.459, 51.518], [7.1, 50.73]]],
  rostock: [cities.rostock[0], [[12.12, 54.09]]],
  saarland: [['Saarland', '萨尔兰', 'ザールラント'], [[6.99, 49.24], [6.64, 49.75]]],
  salzburg: [['Salzburg region', '萨尔茨堡地区', 'ザルツブルク地域'], [[12.98, 47.75]]],
  stuttgart: [cities.stuttgart[0], [[9.18, 48.784]]],
  tyrol: [['Tyrol border', '蒂罗尔边境', 'チロル国境'], [[11.1, 47.49]]],
};

// What a network is called. Only four cities have a metro that runs apart from the street throughout; the feed files light rail with tunnels under metro too.
const METRO = ['berlin', 'hamburg', 'munich', 'nuremberg'];
export function systemName(kind, key) {
  const [en, zh, ja] = (kind === 'sbahn' ? suburban : cities)[key][0];
  if (kind === 'sbahn') return [en + ' S-Bahn', zh + '城市快铁', ja + ' Sバーン'];
  if (kind === 'tram') return [en + ' tram', zh + '有轨电车', ja + ' 路面電車'];
  return METRO.includes(key) ? [en + ' U-Bahn', zh + '地铁', ja + ' Uバーン'] : [en + ' Stadtbahn', zh + '轻轨', ja + ' シュタットバーン'];
}

// By ISO 3166-2 code.
export const states = {
  'DE-BB': ['Brandenburg', '勃兰登堡', 'ブランデンブルク'], 'DE-BE': ['Berlin', '柏林', 'ベルリン'],
  'DE-BW': ['Baden-Württemberg', '巴登-符腾堡', 'バーデン＝ヴュルテンベルク'], 'DE-BY': ['Bavaria', '巴伐利亚', 'バイエルン'],
  'DE-HB': ['Bremen', '不来梅', 'ブレーメン'], 'DE-HE': ['Hesse', '黑森', 'ヘッセン'], 'DE-HH': ['Hamburg', '汉堡', 'ハンブルク'],
  'DE-MV': ['Mecklenburg-Western Pomerania', '梅克伦堡-前波美拉尼亚', 'メクレンブルク＝フォアポンメルン'],
  'DE-NI': ['Lower Saxony', '下萨克森', 'ニーダーザクセン'], 'DE-NW': ['North Rhine-Westphalia', '北莱茵-威斯特法伦', 'ノルトライン＝ヴェストファーレン'],
  'DE-RP': ['Rhineland-Palatinate', '莱茵兰-普法尔茨', 'ラインラント＝プファルツ'], 'DE-SH': ['Schleswig-Holstein', '石勒苏益格-荷尔斯泰因', 'シュレースヴィヒ＝ホルシュタイン'],
  'DE-SL': ['Saarland', '萨尔兰', 'ザールラント'], 'DE-SN': ['Saxony', '萨克森', 'ザクセン'],
  'DE-ST': ['Saxony-Anhalt', '萨克森-安哈尔特', 'ザクセン＝アンハルト'], 'DE-TH': ['Thuringia', '图林根', 'テューリンゲン'],
};

export const regions = [
  { id: 'berlin', name: cities.berlin[0], at: [13.4, 52.5], distance: 150, tilt: .72 },
  { id: 'hamburg', name: cities.hamburg[0], at: [10, 53.55], distance: 130, tilt: .72 },
  { id: 'rheinruhr', name: suburban.rheinruhr[0], at: [7, 51.25], distance: 220, tilt: .72 },
  { id: 'rheinmain', name: suburban.rheinmain[0], at: [8.55, 50.05], distance: 160, tilt: .72 },
  { id: 'munich', name: cities.munich[0], at: [11.57, 48.13], distance: 140, tilt: .72 },
];

// The label of each of these cities shows from the farthest away: the long-distance station nearest to it.
export const main = [[13.369, 52.525], [10.006, 53.553], [11.558, 48.14], [6.959, 50.943], [8.663, 50.107], [9.182, 48.784], [6.794, 51.22],
  [12.382, 51.345], [13.732, 51.04], [9.741, 52.377], [11.083, 49.446], [8.814, 53.083], [7.459, 51.518], [11.627, 52.13], [12.13, 54.078], [7.842, 47.998], [6.991, 49.241]];
