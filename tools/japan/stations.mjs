// Gives every station of the lines a place on the map: where it is, how large its label is, and its names. Also the stops of each line.
// Points are [lon, lat] in degrees; lengths are in metres.
import { metres, nearest } from '../routes/geo.mjs';
import { newStations, renamedStations } from './tables/openings.mjs';
import { english, englishAt, joined, misread, plain, ranks } from './tables/stations.mjs';
import { characters, chinese, rare, words } from './tables/zh.mjs';

const OWN = 50;                         // a stop farther than this from its place has a position of its own
const LEVELS = ['hsr', 'cr', 'icr', 'metro', 'tram'], LARGE = 4;       // a station with this many lines has rank 2
const NAMED = 500;                      // a station of OpenStreetMap with the same Japanese name is the same station up to this far away

const TABLES = { newStations, renamedStations, ranks, english, englishAt, joined, misread };
const round = p => p.map(x => Math.round(x * 1e5) / 1e5);
const closest = (at, pieces) => pieces.map(p => nearest(at, p)).reduce((a, b) => b.metres < a.metres ? b : a);
const levelOf = line => LEVELS.indexOf(['hsr', 'cr', 'icr'].includes(line.type) ? line.type : line.thin ? 'tram' : 'metro');

// lines: as assign gives them, each with the `pieces` of its route. names: the stations of OpenStreetMap, {lat, lon or center, tags}.
// places: {key: {at, en, ja, zh, rank, lines}}, the largest first. stops: for each line its list of keys, or [key, lon, lat] where the line's
// platforms are away from the place. The list is in the order of the group codes, not of travel: the page only draws dots from it.
// problems: names that are missing or in doubt, and entries of the tables that fit nothing.
export function placesFor(lines, names, tables = TABLES) {
  const problems = [], list = withChanges(lines, tables, problems), routes = new Map(list.map(l => [l.en, l.pieces])), groups = new Map(), englishOf = englishNames(names, tables, problems);
  // One stop for each station, at the platform that is closest to the track.
  const stationsOf = list.map(line => {
    const own = new Map();
    for (const s of line.stations) {
      const way = s.on ? routes.get(s.on) : line.pieces, { point, metres: off } = closest(s.at, way);
      if (!(own.get(s.group)?.off <= off)) own.set(s.group, { ...s, way, off, spot: round(point) });
    }
    return [...own.values()].sort((a, b) => a.group < b.group ? -1 : 1);
  });
  list.forEach((line, i) => stationsOf[i].forEach(s => {
    const g = groups.get(s.group) ?? { key: 's' + s.group, name: s.name, records: [], on: [] };
    groups.set(s.group, g); g.records.push(s); g.on.push({ line, spot: s.spot, size: stationsOf[i].length });
  }));
  const places = [...groups.values()].map(g => {
    const busiest = g.on.reduce((a, b) => (levelOf(a.line) - levelOf(b.line) || b.size - a.size) > 0 ? b : a);
    const rank = tables.ranks[g.key]?.[1] ?? (g.on.some(o => o.line.type === 'hsr') || g.on.length >= LARGE ? 2 : 3);
    const own = g.records.find(s => s.names)?.names;
    return [g.key, { at: busiest.spot, en: own?.en ?? englishOf(g), ja: cleanJapanese(g.name), zh: own?.zh ?? toChinese(g.name), rank, lines: g.on.map(o => o.line.en) }];
  }).sort(([a, p], [b, q]) => p.rank - q.rank || q.lines.length - p.lines.length || (a < b ? -1 : 1));
  for (const [k, [ja]] of Object.entries(tables.ranks)) if (groups.get(k.slice(1))?.name !== ja) problems.push(`ranks: ${k} is not ${ja}`);
  const where = new Map(places.map(([k, p]) => [k, p.at]));
  const stops = stationsOf.map(list => list.map(({ group, way, spot }) =>
    closest(where.get('s' + group), way).metres <= OWN ? 's' + group : ['s' + group, ...spot]));
  return { places: Object.fromEntries(places), stops, problems };
}

// The lines with the stations that opened, got a new name or moved since the official list was made.
function withChanges(lines, { newStations, renamedStations }, problems) {
  const list = lines.map(l => ({ ...l, stations: l.stations.slice() })), lineOf = name => list.find(l => l.en === name);
  for (const { line, group, ja, en, zh, at } of newStations) {
    const stations = lineOf(line)?.stations;
    if (list.some(l => l.stations.some(s => s.group === group))) problems.push(`${ja} has the code of another station, ${group}`);
    else if (stations) stations.push({ name: ja, group, at, names: { en, zh } });
    else problems.push(`${line} is not a line, but ${ja} is new on it`);
  }
  for (const { line, was, ja, en, zh, at } of renamedStations) {
    const stations = lineOf(line)?.stations ?? [], i = stations.findIndex(s => s.name === was);
    if (i < 0) problems.push(`${line} has no station ${was}, which is now ${ja}`);
    else stations[i] = { ...stations[i], name: ja, at: at ?? stations[i].at, names: { en, zh } };
  }
  return list;
}

// Full-width letters and digits become plain ones; the rest of an official name stays.
export const cleanJapanese = name => name.normalize('NFKC').replaceAll('(', '（').replaceAll(')', '）');

// The same name in another spelling: kana, old forms of characters, digits, and a second name in brackets.
const sameName = name => name.normalize('NFKC').replace(/[(〈<].*/, '').replace(/(.)駅$/, '$1').replace(/(\d)丁目/, (_, n) => '〇一二三四五六七八九'[n] + '丁目')
  .replace(/[\s・]/g, '').replace(/[ヶケ]/g, 'ケ').replace(/[驒祗曾]/g, c => ({ 驒: '騨', 祗: '祇', 曾: '曽' })[c]);

// Plain words in a name. Elsewhere a hyphen joins the parts.
const WORDS = new RegExp(`\\b(${plain.join('|')})(?![A-Za-z])`);
const ENDINGS = 'mae|machi|cho|chome|dori|guchi|bashi|koen|eki|ekimae|no|jo|shita|iriguchi|shi|dai|yama|gaoka|sando|jaya';
// OpenStreetMap's English name in the map's style: plain letters, no "Station", no second name in brackets, and a capital after a hyphen except
// in endings such as -mae. `ja`: "Station" stays if the Japanese name has it, as a tram stop in front of one does.
// joinMae: 前 at the end is written -mae, unless the operator joins it.
export function cleanEnglish(text, ja = '', joinMae = false) {
  let s = text.normalize('NFD').replace(/[\u0300-\u036f\u200b]/g, '').replace(/[’‘ʼ`´]/g, "'").replace(/[‐‑–—−]/g, '-').replace(/ ?[・･·/] ?/g, '/')
    .replace(/\s*([(〈<]|'[A-Z][a-z]+'$).*$/, '').replace(/\s+/g, ' ').trim();
  if (ja.includes('駅')) s = s.replace(/ (Station|Sta\.?)-mae$/, ' Station'); else s = s.replace(/ (Station|Sta\.?|Stop)$/i, '');
  if (!WORDS.test(s) && !/ Station\b/.test(s)) s = s.replace(/ (?!\d)/g, '-');
  s = s.replace(new RegExp(`[ -](${ENDINGS})(?![A-Za-z])`, 'gi'), (_, w) => '-' + w.toLowerCase()).replace(/-eki-mae\b/, '-ekimae').replace(/([a-z])(?<!-)ekimae$/, '$1-ekimae');
  if (/前(（.*)?$/.test(ja) && !joinMae) s = s.replace(/([a-z])mae$/, (all, before) => /eki$/.test(s.slice(0, -3)) ? all : (before === 'm' ? 'n' : before) + '-mae');
  return s.replace(/(^|[- /])([a-z][a-z']*)/g, (all, before, w) => before === '-' && new RegExp(`^(${ENDINGS})$`).test(w) ? all : before + w[0].toUpperCase() + w.slice(1));
}

// Gives the function that finds the stations of OpenStreetMap with a Japanese name close to one of the spots: their tags.
function byName(names) {
  const cells = new Map(), cellOf = ([lon, lat]) => [Math.floor(lon * 50), Math.floor(lat * 50)];
  for (const { lat, lon, center, tags } of names) {
    const at = [lon ?? center.lon, lat ?? center.lat], cell = cellOf(at).join(), words = [tags.name, tags['name:ja'], tags.alt_name].flatMap(n => n?.split(';') ?? []).map(sameName);
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push({ at, words, tags });
  }
  return (name, spots) => {
    const word = sameName(name), found = new Set();
    for (const at of spots) {
      const [x, y] = cellOf(at);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of cells.get((x + i) + ',' + (y + j)) ?? []) if (n.words.includes(word) && metres(n.at, at) <= NAMED) found.add(n.tags);
    }
    return [...found];
  };
}

// Gives the function that finds a station's English name: from the tables, or from OpenStreetMap.
function englishNames(names, { english, englishAt, joined }, problems) {
  const near = byName(names);
  return ({ key, name, records }) => {
    const ja = cleanJapanese(name), byHand = englishAt[key] ?? (Object.hasOwn(english, ja) ? [ja, english[ja]] : null);
    if (byHand) { if (byHand[0] !== ja) problems.push(`englishAt: ${key} is ${ja}, not ${byHand[0]}`); return byHand[1]; }
    const joinMae = records.some(s => joined.includes(s.operator));
    const found = [...new Set(near(name, records.map(s => s.at)).filter(t => t['name:en']).map(t => cleanEnglish(t['name:en'], ja, joinMae)))].sort();
    if (found.length > 1) problems.push(`${key} ${ja} has several English names: ${found.join(', ')}`);
    if (!found.length) problems.push(`${key} ${ja} has no English name`);
    return found[0] ?? '';
  };
}

const KANA = Object.fromEntries(`あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo
  やya ゆyu よyo らra りri るru れre ろro わwa をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo`.trim().split(/\s+/).map(x => [x[0], x.slice(1)]));
// Kana in Hepburn romaji, with every vowel written out: おおさか is oosaka.
const romaji = kana => kana.normalize('NFKC').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・ー]/g, '')
  .replace(/([きぎしじちぢにひびぴみり])([ゃゅょ])/g, (_, a, b) => KANA[a].slice(0, -1) + (/[しじちぢ]/.test(a) ? '' : 'y') + { ゃ: 'a', ゅ: 'u', ょ: 'o' }[b]).replace(/[ぁ-ゖ]/g, c => KANA[c] ?? c)
  .replace(/っ(.)/g, (_, c) => (c === 'c' ? 't' : c) + c);
// Whether an English name is the reading in kana. Long o and u may be written short, and n before b, m and p as m.
export function sameReading(en, kana) {
  const [a, b] = [en, romaji(kana)].map(s => s.toLowerCase().replace(/[^a-zぁ-ゖ]/g, '').replace(/m(?=[bmp])/g, 'n').replace(/o[ou]+/g, 'o').replace(/uu+/g, 'u'));
  return a === b;
}

const SYLLABLE = "(?:(?:ky|gy|ny|hy|by|py|my|ry|sh|ch|ts|[kgsztdnhbpmyrwfj])?[aiueo]|n'(?=[aiueoy])|n(?![aiueoy'])|m(?=[bmp])|k(?=k)|s(?=s)|t(?=t|ch)|p(?=p))";
const ROMAJI = new RegExp(`^(?:(?!si|ti|tu|hu|zi|di|du|yi|ye|wi|we|wu)${SYLLABLE})*$`);
// Whether an English name is made of romaji, plain words, numbers and abbreviations in capitals.
export const isRomaji = en => en.split(/[ /]/).every(part => ROMAJI.test(part.split('-').filter(w => !plain.includes(w.replace(/[^A-Za-z]/g, '')) && !/^[^a-z]{2,}$/.test(w)).join('').replace(/[^A-Za-z']/g, '').toLowerCase()));

// English names that can't be right: spelt in no known way, or not what OpenStreetMap has in kana. `misread` holds the kana that is wrong itself.
export function readingProblems(places, names, { misread } = TABLES) {
  const near = byName(names), found = [], used = new Set();
  for (const [k, { ja, en, at }] of Object.entries(places)) {
    if (!isRomaji(en)) found.push(`${k} ${ja}: ${en} is not romaji`);
    if (WORDS.test(en)) continue;
    const kana = [...new Set(near(ja, [at]).map(t => (t['name:ja-Hira'] ?? '').replace(/[(（〈<].*/, '').replace(/(.)(駅|えき|ていりゅうじょう)$/, '$1').trim()))].filter(x => /^[ぁ-ゖァ-ヺー・\s]+$/.test(x));
    if (!kana.length || kana.some(x => sameReading(en, x))) continue;
    if (kana.includes(misread[ja])) used.add(ja); else found.push(`${k} ${ja}: ${en} is not ${kana.join(' or ')}`);
  }
  for (const ja of Object.keys(misread)) if (!used.has(ja)) found.push(`misread: ${ja} is not needed`);
  return found;
}

const changed = new Map(characters.trim().split(/\s+/).map(pair => [...pair]));
// The Chinese name for a Japanese one: from the table, or character by character, without a second name in brackets. Kana stays, for the checks to find.
export function toChinese(ja) {
  const name = cleanJapanese(ja);
  if (Object.hasOwn(chinese, name)) return chinese[name];
  const text = Object.entries(words).reduce((s, [a, b]) => s.replaceAll(a, b), name.replace(/（.*/, '')).replaceAll('・', '·').replace(/(.)々/g, '$1$1');
  return [...text].map(c => changed.get(c) ?? c).join('');
}

// The names of the places in one language, as the page looks them up: by English name, and by key where a place with that English name
// is called something else.
export function textTables(places, language) {
  const tables = { places: {}, placeKeys: {} };
  for (const [k, p] of Object.entries(places)) {
    if (!Object.hasOwn(tables.places, p.en)) tables.places[p.en] = p[language];
    else if (tables.places[p.en] !== p[language]) tables.placeKeys[k] = p[language];
  }
  return tables;
}

const SAME_PLACE = 1000;                // two stations of one name this close should have one English name, unless englishAt says otherwise for both
// What is wrong with the places and stops that placesFor gives for the lines.
export function placeProblems(lines, { places, stops, problems }, tables = TABLES) {
  const found = problems.slice(), routes = new Map(lines.map(l => [l.en, l.pieces])), byName = new Map(), off = (at, pieces) => closest(at, pieces).metres;
  for (const [k, p] of Object.entries(places)) {
    if (!p.ja) found.push(`${k} has no Japanese name`);
    if (p.en && !/^[A-Za-z0-9][A-Za-z0-9 '\-/().&]*$/.test(p.en)) found.push(`${k} ${p.ja}: the English name ${p.en} is not plain`);
    const wrong = wrongChinese(p.zh);
    if (wrong) found.push(`${k} ${p.ja}: the Chinese name ${p.zh} ${wrong}`.replace('  ', ' '));
    const others = byName.get(p.ja) ?? [];
    for (const [q, o] of others) if (o.en !== p.en && metres(o.at, p.at) < SAME_PLACE && !(tables.englishAt[k] && tables.englishAt[q])) found.push(`${p.ja}: ${q} is ${o.en} and ${k}, close by, is ${p.en}`);
    byName.set(p.ja, [...others, [k, p]]);
  }
  const offRoute = new Set(Object.keys(places));
  lines.forEach((line, i) => {
    const shared = new Map(line.stations.filter(s => s.on).map(s => ['s' + s.group, routes.get(s.on)])), keys = stops[i].map(s => Array.isArray(s) ? s[0] : s);
    stops[i].forEach((stop, n) => {
      const k = keys[n], at = Array.isArray(stop) ? stop.slice(1) : places[k].at, ways = [...line.pieces, ...(shared.get(k) ?? [])];
      if (off(at, ways) > OWN) found.push(`${line.en}: ${places[k].ja} is ${Math.round(off(at, ways))} m from the line`);
      if (off(places[k].at, ways) < 2) offRoute.delete(k);
    });
    const all = new Set([...line.stations.map(s => s.group), ...tables.newStations.filter(s => s.line === line.en).map(s => s.group)]);
    if (new Set(keys).size !== keys.length || keys.length !== all.size) found.push(`${line.en}: ${keys.length} stops for ${all.size} stations`);
  });
  for (const k of offRoute) found.push(`${k} ${places[k].ja} lies on none of its lines`);
  return found;
}

// The simplified characters of GB2312. The decoder takes more than the standard has, so only its two blocks of characters are read.
const GB2312 = (() => {
  const decoder = new TextDecoder('gb2312'), bytes = [];
  for (let high = 0xb0; high <= 0xf7; high++) for (let low = 0xa1; low <= 0xfe; low++) bytes.push(high, low);
  return new Set(decoder.decode(new Uint8Array(bytes)).replace(/[^\p{Script=Han}]/gu, ''));
})();
// What is wrong with a Chinese name, or ''.
export function wrongChinese(zh) {
  if (!zh) return 'is missing';
  const odd = [...zh.replace(/[A-Za-z0-9 '\-·、（）]/g, '')].filter(c => !GB2312.has(c) && !rare.includes(c));
  return odd.length ? `has ${odd.join('')}` : '';
}
