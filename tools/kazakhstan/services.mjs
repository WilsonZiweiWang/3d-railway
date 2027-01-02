// Reviewed 31 December 2026. lines.json holds every line drawn: its stops as OpenStreetMap nodes in
// order, the train numbers that run it and the length measured while its stops were placed.
import { readFileSync } from 'node:fs';

const { stations, trains, city } = JSON.parse(readFileSync(new URL('./lines.json', import.meta.url), 'utf8'));
export { stations, trains };

// English, Chinese, Japanese.
export const cityNames = [
  ['Astana', '阿斯塔纳', 'アスタナ'], ['Almaty', '阿拉木图', 'アルマトイ'], ['Astana-1', '阿斯塔纳1站', 'アスタナ1駅'],
  ['Nurly Zhol', '光明之路站', 'ヌルルィ・ジョル駅'], ['Almaty-1', '阿拉木图1站', 'アルマトイ1駅'],
  ['Almaty-2', '阿拉木图2站', 'アルマトイ2駅'], ['Shymkent', '奇姆肯特', 'シムケント'],
  ['Karaganda', '卡拉干达', 'カラガンダ'], ['Aktobe', '阿克托别', 'アクトベ'], ['Aktobe-1', '阿克托别1站', 'アクトベ1駅'],
  ['Atyrau', '阿特劳', 'アティラウ'], ['Uralsk', '乌拉尔斯克', 'オラル'], ['Kostanay', '科斯塔奈', 'コスタナイ'],
  ['Kyzylorda', '克孜勒奥尔达', 'クズロルダ'], ['Pavlodar', '巴甫洛达尔', 'パヴロダル'],
  ['Petropavlovsk', '彼得罗巴甫尔', 'ペトロパブル'], ['Semey', '塞梅伊', 'セメイ'], ['Oskemen', '厄斯克门', 'オスケメン'],
  ['Oskemen-1', '厄斯克门1站', 'オスケメン1駅'], ['Taraz', '塔拉兹', 'タラズ'], ['Turkistan', '突厥斯坦', 'トルキスタン'],
  ['Temirtau', '铁米尔套', 'テミルタウ'], ['Kokshetau-1', '科克舍套1站', 'コクシェタウ1駅'],
  ['Taldykorgan', '塔尔迪库尔干', 'タルドコルガン'], ['Zhezkazgan', '杰兹卡兹甘', 'ジェズカズガン'],
  ['Mangistau', '曼格斯套', 'マンギスタウ'], ['Dostyk', '多斯特克', 'ドストゥク'], ['Altynkol', '阿腾科里', 'アルティンコル'],
  ['Saryagash', '萨雷阿加什', 'サルイアガシュ'], ['Balkhash 1', '巴尔喀什1站', 'バルハシ1駅'],
  ['Balkhash 2', '巴尔喀什2站', 'バルハシ2駅'], ['Shu', '楚河', 'シュー'], ['Lugovoy', '卢戈沃伊', 'ルゴヴォイ'],
  ['Merke', '梅尔克', 'メルケ'], ['Toretam', '秋拉塔姆', 'トレタム'], ['Aral', '咸海站', 'アラリスク'],
  ['Beyneu', '别伊涅乌', 'ベイネウ'], ['Aktogay', '阿克斗卡', 'アクトガイ'], ['Ayagoz', '阿亚古兹', 'アヤゴズ'],
  ['Burabay', '博拉拜', 'ブラバイ'], ['Konaev', '科纳耶夫', 'コナエフ'], ['Arkalyk', '阿尔卡雷克', 'アルカルク'],
  ['Zhitikara', '日特卡拉', 'ジティカラ'], ['Ridder', '里德尔', 'リッダー'], ['Zyryanovsk', '济良诺夫斯克', 'ズィリャノフスク'],
  ['Shalkar', '沙尔卡尔', 'シャルカル'], ['Karazhal', '卡拉扎尔', 'カラジャル'], ['Arys 1', '阿雷斯1站', 'アルス1駅'],
  ['Kandyagash', '坎德阿加什', 'カンドゥアガシュ'], ['Kulsary', '库尔萨雷', 'クルサリ'], ['Moyynty', '莫因特', 'モインティ'],
  ['Yereymentau', '叶列缅套', 'エレイメンタウ'], ['Sayak', '萨亚克', 'サヤク'], ['Saryshagan', '萨雷沙甘', 'サルイシャガン'],
];

const systems = {
  almaty: ['Almaty Metro', '阿拉木图地铁', 'アルマトイ地下鉄'], astana: ['Astana LRT', '阿斯塔纳轻轨', 'アスタナLRT'],
  oskemen: ['Oskemen tram', '厄斯克门有轨电车', 'オスケメン市電'], pavlodar: ['Pavlodar tram', '巴甫洛达尔有轨电车', 'パヴロダル市電'],
  temirtau: ['Temirtau tram', '铁米尔套有轨电车', 'テミルタウ市電'],
};
const layerTitle = { icr: ['Long-distance train', '长途列车', '長距離列車'], cr: ['Regional train', '区域列车', '地域列車'] };
const translated = (name, i) => i ? cityNames.find(row => row[0] === name)?.[i] ?? name : name;
const lineNo = [n => ' ' + n, n => n + '路', n => n + '号線'];
const listed = stops => stops.map(stop => [stations[stop], stop]);

// Two trains can join the same towns by different tracks, so the second one also carries its train number.
const seen = new Set();
const trainPatterns = trains.map(train => {
  const ends = [train.stops[0], train.stops.at(-1)].map(stop => stations[stop]);
  const base = i => layerTitle[train.layer][i] + ' · ' + ends.map(end => translated(end, i)).join(' – ');
  const twin = seen.has(base(0));
  seen.add(base(0));
  const names = [0, 1, 2].map(i => base(i) + (twin ? ' (' + train.numbers[0] + ')' : ''));
  return { id: train.id, lineId: train.id, name: names[0], names, layer: train.layer, mode: train.layer === 'icr' ? 'intercity' : 'commuter', operator: 'Not listed in the timetable', stops: listed(train.stops),
    evidenceId: 'train-' + train.id, inventoryIds: [train.id] };
});
const cityPatterns = city.map(({ id, layer, line, stops }) => {
  const names = systems[layer].map((name, i) => layer === 'almaty' ? name + [' Line 1', '1号线', '1号線'][i]
    : name + (line ? lineNo[i](line) : ''));
  return { id, lineId: id, name: names[0], names, layer, operator: systems[layer][0], mode: ['almaty', 'astana'].includes(layer) ? 'metro' : 'tram',
    stops: listed(stops), evidenceId: 'city-' + layer, inventoryIds: [id] };
});
export const patterns = [...trainPatterns, ...cityPatterns];
export const expectedKm = Object.fromEntries([...trains, ...city].map(({ id, km }) => [id, km]));

const excluded = [
  ['russian-transit', 'Russian trains that only call at Petropavlovsk', 'geometry', 'Russian domestic trains on a short stretch of track that the map already shows.'],
  ['pavlodar-peak', 'Pavlodar tram routes 9, 10, 15, 16, 17, 19 and 20', 'city-pavlodar', 'A few trips a day, over track that other routes already show.'],
  ['pavlodar-dostyk', 'Pavlodar tram line to the Dostyk district', 'pavlodar-plans', 'Under construction.'],
];
export const inventory = [
  ...patterns.map(({ id, name, evidenceId }) => ({ id, kind: 'corridor', name, status: 'open', evidenceId })),
  ...excluded.map(([id, name, evidenceId, reason]) => ({ id, kind: 'corridor', name, status: 'excluded', evidenceId, reason })),
];

// Trains leave these stations the way they came. The timetable gives each a stop of 20 minutes or more.
export const rules = { stopToleranceMetres: 150, exceptions: Object.fromEntries(trains.filter(train => train.reverse)
  .map(({ id, reverse }) => [id, { evidence: 'train-' + id, reverseAtStopIds: reverse.map(String) }])) };
