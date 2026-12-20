import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { metres } from '../tools/routes/geo.mjs';
import { assign } from '../tools/japan/assign.mjs';
import { COUNTS } from '../tools/japan/counts.mjs';
import { FOLDER, readOfficial } from '../tools/japan/official.mjs';
import { cleanEnglish, cleanJapanese, isRomaji, placeProblems, placesFor, readingProblems, sameReading, textTables, toChinese, wrongChinese } from '../tools/japan/stations.mjs';
import { leftOut } from '../tools/japan/tables/left-out.mjs';
import { lines as entries } from '../tools/japan/tables/lines.mjs';
import { newStations, renamedStations } from '../tools/japan/tables/openings.mjs';
import { english, englishAt, ranks } from '../tools/japan/tables/stations.mjs';
import { characters, chinese, rare } from '../tools/japan/tables/zh.mjs';

// A small made-up country. 0.01 degrees of latitude are 1112 m; of longitude, at 35 north, 911 m.
const M = 1 / 111195, north = n => 35 + n * M, east = n => 139 + n * M / Math.cos(35 * Math.PI / 180);
const at = (x, y = 0) => [east(x), north(y)];
const stop = (name, x, y = 0, more) => ({ operator: 'JR', line: 'L', name, group: name.padStart(6, '0'), at: at(x, y), ...more });
const line = (en, type, pieces, stations, more) => ({ en, type, take: [], pieces: pieces.map(p => p.map(([x, y]) => at(x, y))), stations, ...more });
const word = (name, x, y, en, more) => ({ lon: east(x), lat: north(y), tags: { name, ...(en && { 'name:en': en }), ...more } });
const NONE = { newStations: [], renamedStations: [], ranks: {}, english: {}, englishAt: {}, joined: [] };
const place = (lines, tables) => placesFor(lines, [], { ...NONE, ...tables });
const key = name => 's' + name.padStart(6, '0');
const order = (l, others = []) => place([l, ...others]).stops[0].map(s => (Array.isArray(s) ? s[0] : s).replace(/^s0*/, ''));

test('a place sits on its busiest line, and a stop far from it has its own position', () => {
  const main = line('Main', 'cr', [[[0, 0], [5000, 0]]], [stop('A', 0, 12), stop('B', 2500), stop('C', 5000)]);
  const metro = line('Metro', 'tokyometro', [[[0, 430], [5000, 430]]], [stop('A', 10, 412)]);
  const tram = line('Tram', 'hakodate', [[[5000, 30], [5000, 900]]], [stop('C', 5000, 30)]);
  const { places, stops } = place([tram, metro, main]);
  assert.ok(metres(places[key('A')].at, at(0)) < 2, 'on the main line, not 12 m beside it');
  assert.deepEqual(stops[2], [key('A'), key('B'), key('C')]);
  assert.deepEqual(stops[0], [key('C')], '30 m away: a plain key');
  const [[k, lon, lat]] = stops[1];
  assert.equal(k, key('A')); assert.ok(metres([lon, lat], at(10, 430)) < 2, 'on its own line, not at its platform');
  assert.deepEqual(places[key('A')].lines, ['Metro', 'Main']);
});
test('the busiest line is the one of the highest level, then the one with the most stations', () => {
  const s = y => stop('A', 0, y), metro = line('Metro', 'osaka', [[[0, 0], [9000, 0]]], [s(0), stop('B', 3000), stop('C', 6000), stop('D', 9000)]);
  const short = line('Short', 'icr', [[[0, 100], [900, 100]]], [s(100)]), long = line('Long', 'icr', [[[0, 200], [3000, 200]]], [s(200), stop('E', 3000, 200)]);
  const fast = line('Fast', 'hsr', [[[0, 300], [900, 300]]], [s(300)]);
  const y = lines => Math.round((place(lines).places[key('A')].at[1] - 35) / M);
  assert.equal(y([metro, short, long]), 200); assert.equal(y([metro, short, long, fast]), 300); assert.equal(y([metro, short]), 100);
});
test('a station on track that another line draws is measured on that line', () => {
  const main = line('Main', 'cr', [[[0, 0], [4000, 0]]], [stop('A', 0), stop('B', 2000), stop('C', 4000)]);
  const branch = line('Branch', 'cr', [[[2000, 0], [2000, 3000]]], [stop('A', 0, 0, { on: 'Main' }), stop('B', 2000, 0, { on: 'Main' }), stop('X', 2000, 3000)]);
  assert.deepEqual(place([branch, main]).stops[0], [key('A'), key('B'), key('X')]);
});
test('stops follow the track: the main line first, then its branches from where they leave', () => {
  const stations = [stop('E', 4000), stop('Y', 2000, 2000), stop('A', 0), stop('D', 3000), stop('X', 2000, 1000), stop('B', 1000)];
  const tee = [[[0, 0], [2000, 0], [4000, 0]], [[2000, 2000], [2000, 0]]];
  assert.equal(order(line('L', 'cr', tee, stations)).join(''), 'ABDEXY');
  assert.equal(order(line('L', 'cr', tee, stations, { take: [{ operator: 'JR', line: 'L', from: 'E', to: 'A' }] })).join(''), 'EDBAXY');
});
test('a station where trains turn round comes where the line passes it', () => {
  // The line comes from A, ends at S, and goes back to B.
  const pieces = [[[0, 0], [2000, 0], [2300, 0]], [[2000, 0], [1000, 500], [0, 900]]];
  assert.equal(order(line('L', 'cr', pieces, [stop('A', 0), stop('S', 2300), stop('B', 0, 900), stop('M', 1000)])).join(''), 'AMSB');
});
test('a closed line has each station once', () => {
  const ring = [[[0, 0], [2000, 0], [2000, 2000], [0, 2000], [0, 0]]];
  assert.equal(order(line('L', 'cr', ring, [stop('A', 0), stop('C', 2000, 2000), stop('B', 2000), stop('D', 0, 2000), stop('A', 3)])).join(''), 'ABCD');
});
test('ranks: by hand, else Shinkansen stations and those with four lines, else the rest', () => {
  const s = [stop('A', 0), stop('B', 1000), stop('C', 2000), stop('D', 3000)], track = [[[0, 0], [3000, 0]]];
  const lines = [line('1', 'hsr', track, [s[0], s[1]]), line('2', 'cr', track, s), line('3', 'cr', track, s.slice(2)), line('4', 'cr', track, s.slice(2)), line('5', 'osaka', track, s.slice(3))];
  const { places } = place(lines, { ranks: { [key('A')]: ['A', 0] } });
  assert.deepEqual(Object.entries(places).map(([k, p]) => k.at(-1) + p.rank), ['A0', 'D2', 'B2', 'C3']);
});
test('stations that are new, renamed or moved', () => {
  const tables = { newStations: [{ line: 'Main', between: ['A', 'C'], group: '900001', ja: '新', en: 'New', zh: '新', at: at(1500, 8) }],
    renamedStations: [{ line: 'Main', was: 'C', ja: '丙', en: 'Hei', zh: '丙', at: at(2600) }] };
  const { places, stops } = place([line('Main', 'cr', [[[0, 0], [3000, 0]]], [stop('A', 0), stop('C', 3000)])], tables);
  assert.deepEqual(stops[0], [key('A'), 's900001', key('C')]);
  assert.deepEqual([places.s900001.en, places[key('C')].en, places[key('C')].ja], ['New', 'Hei', '丙']);
  assert.ok(metres(places[key('C')].at, at(2600)) < 2);
});

test('stations with one English name keep their own names', () => {
  const twoHonmachi = { a: { en: 'Honmachi', ja: '本町', zh: '本町' }, b: { en: 'Honmachi', ja: '本街', zh: '本街' }, c: { en: 'Honmachi', ja: '本町', zh: '本町' } };
  const t = textTables(twoHonmachi, 'ja');
  assert.equal(t.places.Honmachi, '本町'); assert.deepEqual(t.placeKeys, { b: '本街' });
});
test('English names get one style', () => {
  for (const [from, to, ja] of [['Shin-Ōsaka', 'Shin-Osaka'], ['Higashi-Gyōda Station', 'Higashi-Gyoda'], ['Mukaijima Sta.', 'Mukaijima'], ['Shin-kiba', 'Shin-Kiba'], ['Sendagaya  ', 'Sendagaya'],
    ['Takeo Onsen', 'Takeo-Onsen'], ['Yoyogi-Kōen', 'Yoyogi-koen'], ['Higashi kuyakusho mae', 'Higashi-Kuyakusho-mae'], ['Okayama Ekimae', 'Okayama-ekimae'], ['Minami-Kagoshima Eki-mae', 'Minami-Kagoshima-ekimae'],
    ['Tanimachi 4-chome', 'Tanimachi 4-chome'], ['Kansai Airport', 'Kansai Airport'], ['Ehime Pref. Office', 'Ehime Pref. Office'], ['Peace Park (Matsuyama-machi)', 'Peace Park'], ["Meiji-jingumae 'Harajuku'", 'Meiji-Jingumae'],
    ['Dokkyodaigakumae〈Soka-Matsubara〉', 'Dokkyodaigakumae'], ["Shizen'en‐mae", "Shizen'en-mae"], ['Nagasaki Station', 'Nagasaki Station', '長崎駅前'], ['JR Matsuyama Station-mae', 'JR Matsuyama Station', 'JR松山駅前'],
    ['Daikan-Yama', 'Daikan-yama'], ['Ibaraki-Shi', 'Ibaraki-shi'], ['Ishikawa-dai', 'Ishikawa-dai'], ['Mikuni Gaoka', 'Mikuni-gaoka'], ['Omote-sandō', 'Omote-sando'],
    ['Abikomae', 'Abiko-mae', '我孫子前'], ['Gakuemmae', 'Gakuen-mae', '学園前'], ['Dokkyodaigakumae', 'Dokkyodaigaku-mae', '獨協大学前（草加松原）'], ['Omae', 'Omae', '大舞']])
    assert.equal(cleanEnglish(from, ja), to, from);
});
test('-mae is joined at the operators that write it so, and has a hyphen elsewhere', () => {
  const at0 = (operator, x) => ({ ...stop('明大前', x), group: String(x).padStart(6, '0'), operator }), names = [0, 9000].map(x => word('明大前', x, 0, 'Meidaimae'));
  const { places } = placesFor([line('Main', 'cr', [[[0, 0], [9000, 0]]], [at0('京王電鉄', 0), at0('JR', 9000)])], names, { ...NONE, joined: ['京王電鉄'] });
  assert.deepEqual([places.s000000.en, places.s009000.en], ['Meidaimae', 'Meidai-mae']);
});
test('Japanese names keep their characters, but not full-width digits and letters', () => {
  assert.equal(cleanJapanese('ＪＲ難波２'), 'JR難波2'); assert.equal(cleanJapanese('ベイサイド･ステーション'), 'ベイサイド・ステーション'); assert.equal(cleanJapanese('茅ヶ崎（南）'), '茅ヶ崎（南）');
});
test('English comes from OpenStreetMap by the Japanese name, close by, or from the tables', () => {
  const lines = [line('Main', 'cr', [[[0, 0], [9000, 0]]], [stop('本町', 0), stop('茅ヶ崎', 3000), stop('虹', 6000), stop('遠い', 9000)])];
  const names = [word('本町駅', 400, 0, 'Hommachi'), word('茅ケ崎', 3000, 100, 'Chigasaki Station'), word('虹', 6000, 0, 'Rainbow'), word('遠い', 9000, 900, 'Toi')];
  const run = (names, more) => placesFor(lines, names, { ...NONE, ...more }), en = r => Object.fromEntries(Object.values(r.places).map(p => [p.ja, p.en]));
  const r = run(names, { english: { 虹: 'Niji' } });
  assert.deepEqual(en(r), { 本町: 'Hommachi', 茅ヶ崎: 'Chigasaki', 虹: 'Niji', 遠い: '' });
  assert.ok(r.problems.some(p => p.includes('遠い') && p.includes('no English')), r.problems.join());
  const two = run([...names, word('本町', 10, 0, 'Motomachi')]);
  assert.ok(two.problems.some(p => p.includes('本町') && p.includes('Hommachi, Motomachi')));
  assert.equal(en(run([...names, word('本町', 10, 0, 'Motomachi')], { englishAt: { [key('本町')]: ['本町', 'Honcho'] } })).本町, 'Honcho');
  assert.ok(run(names, { englishAt: { [key('本町')]: ['虹', 'Niji'] } }).problems.some(p => p.includes('englishAt')));
});
test('zh conversion', () => {
  for (const [ja, zh] of [['横浜', '横滨'], ['渋谷', '涩谷'], ['桜木町', '樱木町'], ['安芸', '安艺'], ['豊橋', '丰桥'], ['広島', '广岛'], ['新大阪', '新大阪'], ['新潟', '新潟'], ['栃木', '栃木'], ['代々木', '代代木'], ['新千歳空港', '新千岁机场'],
    ['逗子・葉山', '逗子·叶山'], ['広島港（宇品）', '广岛港'], ['長崎駅前', '长崎站前'], ['駅家', '驿家'], ['なんば', 'なんば'], ['みなとみらい', '港未来']]) assert.equal(toChinese(ja), zh);
});
test('a Chinese name with kana, traditional or Japanese characters is wrong', () => {
  for (const zh of ['广岛', '辻堂', 'JR难波', '羽田机场第1·第2航站楼', '西铁福冈（天神）']) assert.equal(wrongChinese(zh), '', zh);
  for (const zh of ['', '広岛', '廣岛', '一ノ关', '中·ノ', 'ｱ']) assert.notEqual(wrongChinese(zh), '', zh);
});
test('an English name is compared with its kana: long o and u may be short, but ii counts', () => {
  for (const [en, kana] of [['Osaka', 'おおさか'], ['Kyoto', 'きょうと'], ['Shimbashi', 'しんばし'], ['Iigura', 'いいぐら'], ['Hatchobori', 'はっちょうぼり'], ["Shin'ei", 'しんえい'], ['Nishi-Tomii', 'にしとみい'], ['Inoue', 'いのうえ'], ['Tokyo', 'トウキョウ'], ['Uozu', 'うおづ'], ['Nikko', 'にっこう']])
    assert.ok(sameReading(en, kana), en);
  for (const [en, kana] of [['Igura', 'いいぐら'], ['Ugo-Izuka', 'うごいいづか'], ['Hibari', 'ひらばり'], ['Hijiki', 'ひきじ'], ['Wakita', 'わきだ'], ['Niko', 'にっこう']])
    assert.ok(!sameReading(en, kana), en);
});
test('words that are not romaji are found, unless they are on the list of plain words', () => {
  for (const en of ['Shimo-Shimmei', 'Shim-Misato', "Shin'ei", 'Hatchobori', 'Tanimachi 4-chome', 'Kappa', 'Kansai Airport', 'JR-Namba', 'YRP Nobi', 'Ehime Pref. Office', 'Hiro-o']) assert.ok(isRomaji(en), en);
  for (const en of ['Shimo-Simmei', 'Sionomiya', 'Inoysuki', 'Tamati', 'Honjyo', 'Hunatsu', 'Konzozi-x', 'Kansai Airprt', "Gan'nosu", 'Kaihim-Makuhari-Eki-l']) assert.ok(!isRomaji(en), en);
});
test('names whose reading is wrong are problems, except where the kana is known to be wrong', () => {
  const lines = [line('Main', 'cr', [[[0, 0], [9000, 0]]], [stop('平針', 0), stop('空', 3000), stop('虹', 6000), stop('丘', 9000)])];
  const names = [word('平針', 0, 0, 'Hibari', { 'name:ja-Hira': 'ひらばりえき' }), word('空', 3000, 0, 'Sora', { 'name:ja-Hira': 'そら' }), word('虹', 6000, 0, 'Nizi'), word('丘', 9000, 0, 'Oka', { 'name:ja-Hira': 'おがわ' })];
  const { places } = placesFor(lines, names, NONE), run = misread => readingProblems(places, names, { misread });
  const all = run({});
  assert.equal(all.length, 3, all.join('; '));
  for (const text of ['平針', '虹', '丘']) assert.ok(all.some(p => p.includes(text)), text);
  assert.equal(run({ 丘: 'おがわ' }).length, 2);
  assert.ok(run({ 丘: 'おかわ' }).some(p => p.includes('丘')), 'only this one reading is an exception');
  assert.ok(run({ 丘: 'おがわ', 空: 'から' }).some(p => p.includes('misread') && p.includes('空')), 'an exception that is not needed');
});
test('the checks find names and stops that are wrong', () => {
  const track = [[[0, 0], [4000, 0]]], lines = [line('Main', 'cr', track, [stop('本町', 0), stop('虹', 2000), stop('空', 4000)]), line('Side', 'icr', [[[0, 300], [4000, 300]]], [stop('丘', 500, 300)])];
  const good = () => placesFor(lines, [], { ...NONE, english: { 本町: 'Hommachi', 虹: 'Niji', 空: 'Sora', 丘: 'Oka' } });
  assert.deepEqual(placeProblems(lines, good(), NONE), []);
  const wrong = (change, text, tables = NONE) => { const r = good(); change(r); const p = placeProblems(lines, r, tables); assert.ok(p.some(x => x.includes(text)), `${text}: ${p.join('; ')}`); };
  wrong(r => { r.places[key('虹')].en = 'Nijī'; }, 'not plain');
  wrong(r => { r.places[key('虹')].zh = '橋'; }, 'has 橋');
  wrong(r => { r.places[key('虹')].zh = ''; }, 'is missing');
  wrong(r => { r.stops[0][1] = [key('虹'), ...at(2000, 60)]; }, '60 m from the line');
  wrong(r => { r.places[key('丘')].at = at(500, 340); }, 'none of its lines');
  wrong(r => { r.stops[0].pop(); }, '2 stops for 3');
  const twins = r => { r.places[key('丘')].ja = '本町'; };
  wrong(twins, 'close by');
  const r = good(); twins(r);
  assert.deepEqual(placeProblems(lines, r, { ...NONE, englishAt: { [key('丘')]: [], [key('本町')]: [] } }), []);
  const taken = place(lines, { newStations: [{ line: 'Side', group: '本町'.padStart(6, '0'), ja: '新', en: 'New', zh: '新', at: at(900, 300) }] });
  assert.ok(taken.problems.some(p => p.includes('code of another station')));
});

// The tables themselves.
const rows = fs.readFileSync(new URL('../tools/japan/official.tsv', import.meta.url), 'utf8').trimEnd().split('\n').map(r => r.split('\t'));
const official = new Map(rows.map(([, , group, name]) => ['s' + group, name]));
test('ranks name stations of the official list, and new stations have keys that it does not use', () => {
  for (const [k, [ja, rank]] of Object.entries(ranks)) { assert.equal(official.get(k), ja, k); assert.ok(rank === 0 || rank === 1); }
  assert.equal(Object.values(ranks).filter(r => r[1] === 0).length, 13);
  const groups = newStations.map(s => s.group);
  assert.equal(new Set(groups).size, groups.length);
  for (const g of groups) assert.ok(/^9\d{5}$/.test(g) && !official.has('s' + g), g);
  assert.ok([...official.keys()].every(k => /^s[0-8]\d{5}$/.test(k)));
});
test('English names by hand are plain, and fit stations of the official list', () => {
  const names = new Set([...official.values(), ...newStations.map(s => s.ja), ...renamedStations.map(s => s.ja)].map(cleanJapanese));
  for (const [ja, en] of Object.entries(english)) { assert.ok(names.has(ja), ja); assert.match(en, /^[A-Za-z0-9 '\-/().&]+$/); }
  for (const [k, [ja, en]] of Object.entries(englishAt)) { assert.equal(cleanJapanese(official.get(k)), ja, k); assert.match(en, /^[A-Z][a-z-]+$/); assert.ok(!Object.hasOwn(english, ja), ja); }
});
test('every station of the official list has a Chinese name', () => {
  const names = new Set([...official.values()].map(cleanJapanese));
  assert.deepEqual([...names].map(ja => [ja, wrongChinese(toChinese(ja))]).filter(x => x[1]), []);
  for (const s of [...newStations, ...renamedStations]) assert.equal(wrongChinese(s.zh), '', s.ja);
  for (const ja of Object.keys(chinese)) assert.ok(names.has(ja), ja);
});
test('the character table has each character once and gives simplified ones', () => {
  const pairs = characters.trim().split(/\s+/).map(p => [...p]), all = [...official.values(), ...Object.values(chinese)].join('');
  assert.equal(new Set(pairs.map(p => p[0])).size, pairs.length);
  for (const [from, to, more] of pairs) { assert.ok(to && !more && from !== to, from); assert.equal(wrongChinese(to), '', from); }
  for (const c of rare) assert.ok(all.includes(c) || pairs.some(p => p[1] === c), c);
});

// With the downloads: all stations on the routes that tools/japan/report.mjs wrote last.
const downloads = new URL('../downloads/japan/', import.meta.url), routesFile = new URL('routes.json', downloads);
const missing = [new URL(FOLDER, downloads), routesFile].some(f => !fs.existsSync(f)) && 'needs the downloads and node tools/japan/report.mjs';
test('every station has a place and three names, and every stop is on its line', { skip: missing }, () => {
  const routes = JSON.parse(fs.readFileSync(routesFile, 'utf8')), { lines: assigned } = assign(readOfficial(fileURLToPath(downloads)), entries, leftOut);
  assert.deepEqual(routes.map(r => r.en), assigned.map(l => l.en), 'run node tools/japan/report.mjs');
  const lines = assigned.map((l, i) => ({ ...l, pieces: routes[i].pieces })), names = JSON.parse(fs.readFileSync(new URL('station-names.json', downloads), 'utf8')).elements;
  const found = placesFor(lines, names);
  assert.deepEqual([...placeProblems(lines, found), ...readingProblems(found.places, names)], []);
  // The same numbers of stations as in line-stations.tsv. A line made of several official lines counts the stations where they meet once.
  const counts = Map.groupBy(fs.readFileSync(COUNTS, 'utf8').trimEnd().split('\n').map(r => r.split('\t')), r => r[0]);
  lines.forEach((l, i) => {
    const n = found.stops[i].length - newStations.filter(s => s.line === l.en).length, rows = counts.get(l.en).map(r => Number(r.at(-1)));
    assert.ok(rows.length === 1 ? n === rows[0] : n >= Math.max(...rows) && n <= rows.reduce((a, b) => a + b), `${l.en}: ${n} stops, ${rows}`);
  });
  const { places, placeKeys } = textTables(found.places, 'zh');
  for (const [k, p] of Object.entries(found.places)) assert.equal(placeKeys[k] ?? places[p.en], p.zh, k);
});
