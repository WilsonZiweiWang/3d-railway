// Gives every station of the lines a place on the map: where it is, how large its label is, and its names. Also the stops of each line.
// Points are [lon, lat] in degrees; lengths are in metres.
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { cutAtMeetings } from '../routes/pieces.mjs';
import { angle, lookFrom } from '../routes/trace.mjs';
import { newStations, renamedStations } from './tables/openings.mjs';
import { english, englishAt, joined, misread, plain, ranks } from './tables/stations.mjs';
import { characters, chinese, rare, words } from './tables/zh.mjs';

const OWN = 50;                         // a stop farther than this from its place has a position of its own
const JOIN = 300;                       // a line whose end is this close to the track it shares goes on over it
const STUB = 1200, SHARP = 90;          // trains turn round, with a bend sharper than SHARP, only where a dead end this short goes straight on
const ASIDE = 600;                      // a station on a dead end this short is one on the way, not a branch
const LEVELS = ['hsr', 'cr', 'icr', 'metro', 'tram'], LARGE = 4;       // a station with this many lines has rank 2

const NAMED = 500;                      // a station of OpenStreetMap with the same Japanese name is the same station up to this far away

const TABLES = { newStations, renamedStations, ranks, english, englishAt, joined, misread };
const key = p => p.join(','), round = p => p.map(x => Math.round(x * 1e5) / 1e5);
const closest = (at, pieces) => pieces.map(p => nearest(at, p)).reduce((a, b) => b.metres < a.metres ? b : a);
const levelOf = line => LEVELS.indexOf(['hsr', 'cr', 'icr'].includes(line.type) ? line.type : line.thin ? 'tram' : 'metro');

// lines: as assign gives them, each with the `pieces` of its route. names: the stations of OpenStreetMap, {lat, lon or center, tags}.
// places: {key: {at, en, ja, zh, rank, lines}}, the largest first. stops: for each line its list of keys, or [key, lon, lat] where the line's
// platforms are away from the place. problems: names that are missing or in doubt, and entries of the tables that fit nothing.
export function placesFor(lines, names, tables = TABLES) {
  const problems = [], list = withChanges(lines, tables, problems), routes = new Map(list.map(l => [l.en, l.pieces])), groups = new Map(), englishOf = englishNames(names, tables, problems);
  // One stop for each station, at the platform that is closest to the track.
  const stationsOf = list.map(line => {
    const own = new Map();
    for (const s of line.stations) {
      const way = s.on ? routes.get(s.on) : line.pieces, { point, metres: off } = closest(s.at, way);
      if (!(own.get(s.group)?.off <= off)) own.set(s.group, { ...s, way, off, spot: round(point) });
    }
    return [...own.values()];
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
  const stops = list.map((line, i) => inOrder(stationsOf[i], waysOf(line, stationsOf[i], routes), line.take?.[0]?.from).map(({ group, way, spot }) =>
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

// The track that trains of a line use: its own, and the stretches of other lines between its stations there and its own track.
function waysOf(line, stations, routes) {
  const ends = line.pieces.flatMap(p => [p[0], p.at(-1)]), ways = line.pieces.slice();
  for (const name of [...new Set(stations.map(s => s.on).filter(Boolean))].sort()) {
    const marksOf = piece => stations.filter(s => s.on === name && nearest(s.spot, piece).metres < 1).map(s => s.spot);
    const used = routes.get(name).filter(p => marksOf(p).length), has = (piece, p) => piece.some(q => key(q) === key(p));
    const joints = used.flatMap(p => [p[0], p.at(-1)].filter(q => used.some(o => o !== p && has(o, q))));
    for (const piece of used) {
      const spots = [...marksOf(piece), ...ends.filter(p => nearest(p, piece).metres <= JOIN), ...joints.filter(p => has(piece, p))];
      ways.push(stretch(piece, spots));
    }
  }
  return ways.filter(w => w.length > 1);
}

// The part of a piece from the first of the spots to the last, with all of them as points.
function stretch(piece, spots) {
  let run = 0;
  const marks = spots.map(p => ({ p, at: nearest(p, piece).along })).sort((a, b) => a.at - b.at);
  const inner = piece.map((p, i) => ({ p, at: run += i ? metres(piece[i - 1], p) : 0 })).filter(q => q.at > marks[0].at && q.at < marks.at(-1).at);
  return [...marks, ...inner].sort((a, b) => a.at - b.at).map(q => q.p);
}

// The stations of a line in the order of travel: along the way through its track that has the most of them, starting at `from` if that is one
// of its ends, then along each branch from where it leaves.
function inOrder(stations, ways, from) {
  const sections = cutAtMeetings(ways).map(points => ({ points, length: lengthOf(points), stations: [] })), near = new Map(), out = [], done = new Set();
  for (const s of stations) {
    const spots = sections.map(section => ({ section, ...nearest(s.spot, section.points) })), best = spots.reduce((a, b) => b.metres < a.metres ? b : a);
    best.section.stations.push({ ...s, along: best.along });
  }
  for (const s of sections) { s.stations.sort((a, b) => a.along - b.along); s.ends = [s.points[0], s.points.at(-1)].map(key); s.ends.forEach((k, i) => near.set(k, [...(near.get(k) ?? []), { s, way: i ? -1 : 1 }])); }
  const isStub = ({ s, way }, most = STUB) => s.length <= most && s.stations.length < 2 && near.get(s.ends[way > 0 ? 1 : 0]).length === 1;
  const ahead = ({ s, way }) => way > 0 ? lookFrom(s.points, 0, 1) : lookFrom(s.points, s.points.length - 1, -1);
  const bend = (a, b) => angle(a.way > 0 ? a.s.points.at(-1) : a.s.points[0], ahead({ s: a.s, way: -a.way }), ahead(b));
  // All ways on from a section that has been run through. Trains turn round only where nothing but a dead end goes straight on.
  const next = last => {
    const open = near.get(last.s.ends[last.way > 0 ? 1 : 0]).filter(n => n.s !== last.s && !done.has(n.s)), straight = open.filter(n => bend(last, n) >= SHARP);
    return straight.some(n => !isStub(n)) ? straight : open;
  };
  const better = (a, b) => !a || b.count > a.count || b.count === a.count && b.length < a.length - 1e-6 ? b : a;
  const longest = start => {
    let best = null;
    const walk = (way, count, length) => {
      best = better(best, { way, count, length });
      for (const n of next(way.at(-1))) if (!way.some(w => w.s === n.s)) walk([...way, n], count + n.s.stations.length, length + n.s.length);
    };
    walk([start], start.s.stations.length, start.s.length);
    return best;
  };
  const take = way => {
    for (const { s } of way) done.add(s);
    way.forEach((w, i) => {
      out.push(...(w.way > 0 ? w.s.stations : w.s.stations.toReversed()));
      if (i + 1 < way.length) for (const n of near.get(w.s.ends[w.way > 0 ? 1 : 0])) if (!done.has(n.s) && isStub(n, bend(w, way[i + 1]) < SHARP ? STUB : ASIDE)) { done.add(n.s); out.push(...n.s.stations); }
    });
  };
  const reached = () => [...near.values()].filter(list => list.some(n => done.has(n.s))).flat();
  for (;;) {
    const open = sections.filter(s => !done.has(s) && s.stations.length).flatMap(s => [{ s, way: 1 }, { s, way: -1 }]);
    if (!open.length) break;
    const branches = reached().filter(n => !done.has(n.s)), best = (branches.length ? branches : open).map(longest).reduce(better, null);
    if (!best.count) { for (const { s } of best.way) done.add(s); continue; }
    const names = best.way.flatMap(w => w.way > 0 ? w.s.stations : w.s.stations.toReversed()).map(s => s.name), i = names.indexOf(from);
    take(!out.length && i >= names.length / 2 ? best.way.toReversed().map(w => ({ s: w.s, way: -w.way })) : best.way);
  }
  return out;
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
