// Gives every official section and station to a line of the map (tables/lines.mjs) or to the list of what is left out (tables/left-out.mjs),
// and lists everything that doesn't fit, so that nothing disappears silently. Points are [lon, lat] in degrees.
import { lengthOf, metres, nearest } from '../routes/geo.mjs';
import { lineIndex } from '../routes/trace.mjs';

const MAX_SHARED = 3000;      // metres of track that two lines may both draw on their way out of one junction station
const SAME = 0.5;             // track of two lines this close is the same track, even if their sections are cut at other stations
const SCRAP = 50;             // a shorter stretch on the same track is only where two tracks cross or part

const pairOf = x => x.operator + '\t' + x.line;
const at = pair => pair.replace('\t', ' ');
const spot = p => p.join(',');
// The same for both directions of a section, so that track listed under two lines can be recognised.
const shapeOf = points => { const a = points.map(spot), b = a.slice().reverse().join(';'), f = a.join(';'); return f < b ? f : b; };
const addTo = (map, key, value) => { const list = map.get(key); if (list) list.push(value); else map.set(key, [value]); };
const some = names => { const list = [...new Set(names)]; return list.slice(0, 6).join(', ') + (list.length > 6 ? ` and ${list.length - 6} more` : ''); };

// official: {sections, stations} from readOfficial, or only {stations} from official.tsv. Then stations are checked, but not which part of a split line has them.
// A take in lines, and an item of leftOut, is {operator, line} for a whole official line, or also has from, to and via (station names) for the shortest way between them.
// The same station as from and to means all the track that connects to it. trackOnly: an official line without stations, which official.tsv can't list.
// The result has each entry of `lines` with its sections (cut in the middle of a station where a line is split) and its official station records.
// `shares: [names of lines]` on an entry: track that one of those lines also uses is left to that line. The stations stay on both, marked `on: <that line>`.
// `passes: [station names]` on an entry: stations on its track that it doesn't serve.
export function assign(official, lines, leftOut = []) {
  const problems = [], stationsOf = new Map(), sectionsOf = new Map(), shapes = new Set();
  for (const s of official.stations) addTo(stationsOf, pairOf(s), s);
  for (const s of official.sections ?? []) {
    const once = pairOf(s) + '\t' + shapeOf(s.points);          // one section is listed twice in the official file
    if (!shapes.has(once)) { shapes.add(once); addTo(sectionsOf, pairOf(s), s); }
  }
  const pairs = [...new Set([...sectionsOf.keys(), ...stationsOf.keys()])];
  const closed = leftOut.filter(x => x.stations);
  const takers = [...lines.map(e => ({ name: e.en, overlap: e.overlap, take: e.take ?? [], entry: e })),
    ...leftOut.filter(x => !x.stations).map(x => ({ name: 'the list of what is left out', take: [x] }))];
  const takes = new Map();      // pair -> [{taker, from, to, via}]
  for (const taker of takers) for (const t of taker.take) {
    const pair = pairOf(t), known = stationsOf.get(pair) ?? [];
    if (t.trackOnly && !official.sections) continue;
    if (!pairs.includes(pair)) { problems.push(`${taker.name}: ${at(pair)} is not an official line`); continue; }
    if (!t.from !== !t.to) { problems.push(`${taker.name}: ${at(pair)} needs both from and to`); continue; }
    const unknown = [t.from, t.to, ...(t.via ?? [])].filter(n => n && !known.some(s => s.name === n));
    if (unknown.length) problems.push(`${taker.name}: ${at(pair)} has no station ${unknown.join(', ')}`);
    else addTo(takes, pair, { ...t, taker });
  }
  for (const x of closed) for (const n of x.stations)
    if (!(stationsOf.get(pairOf(x)) ?? []).some(s => s.name === n)) problems.push(`left out: ${at(pairOf(x))} has no station ${n}`);
  const isClosed = s => closed.some(x => pairOf(x) === pairOf(s) && x.stations.includes(s.name));

  const found = new Map(takers.map(t => [t, { pieces: [], stations: new Set() }]));
  for (const pair of pairs) {
    const own = takes.get(pair) ?? [], stations = stationsOf.get(pair) ?? [];
    if (!own.length) { problems.push(`${at(pair)} is in no line: ${some(stations.map(s => s.name))}`); continue; }
    if (official.sections) shareOut(pair, own, sectionsOf.get(pair) ?? [], stations, found, problems);
    else {
      const drawn = own.map(t => t.taker).filter(t => !t.overlap && !own.some(o => t.entry?.shares?.includes(o.taker.name)));
      if (drawn.length > 1 && own.some(t => !t.from && drawn.includes(t.taker))) problems.push(`${at(pair)} is used twice: ${some(drawn.map(t => t.name))}`);
      for (const t of own) if (!t.from) for (const s of stations) found.get(t.taker).stations.add(s);
    }
  }
  const out = lines.map((entry, i) => {
    const { pieces, stations } = found.get(takers[i]);
    for (const n of entry.passes ?? []) if (official.sections && ![...stations].some(s => s.name === n)) problems.push(`${entry.en}: passes ${n}, which is not on its track`);
    return { ...entry, sections: official.sections && joinCuts(pieces), stations: [...stations].filter(s => !isClosed(s) && !entry.passes?.includes(s.name)) };
  });
  if (official.sections) {
    const served = new Set(out.flatMap(l => l.stations.map(s => s.group)));
    out.forEach((l, i) => {
      for (const s of found.get(takers[i]).stations) if (l.passes?.includes(s.name) && !served.has(s.group)) problems.push(`${at(pairOf(s))}: ${s.name} is passed by ${l.en} and on no other line`);
    });
    leaveShared(out, found, takers, problems);
    findShared(out, problems);
  }
  return { lines: out, problems };
}

// Shares one official line out between the entries that take it.
function shareOut(pair, takes, sections, stations, found, problems) {
  const ends = new Set(takes.flatMap(t => t.from ? [t.from, t.to] : [])), cuts = new Set([...ends, ...takes.flatMap(t => t.via ?? [])]);
  const platforms = new Map(), middles = new Map(), walls = new Set();
  for (const s of stations) addTo(platforms, platformOf(s, sections), s);
  const pieces = [];
  for (const section of sections) {
    const here = platforms.get(section) ?? [], cut = here.filter(s => cuts.has(s.name));
    const halves = cut.length ? cutAt(section.points, cut[0].at) : [section.points];
    for (const points of halves) pieces.push({ section, points, stations: here, a: spot(points[0]), b: spot(points.at(-1)), takers: new Set(), ending: new Set() });
    for (const s of cut) { addTo(middles, s.name, spot(halves[0].at(-1))); if (ends.has(s.name)) walls.add(spot(halves[0].at(-1))); }
  }
  const near = new Map();
  for (const p of pieces) { addTo(near, p.a, p); addTo(near, p.b, p); }

  for (const t of takes) {
    const stops = [t.from, ...(t.via ?? []), t.to].map(n => middles.get(n));
    const way = !t.from ? pieces : t.from === t.to ? reach(near, stops[0]) : shortestWay(near, stops, p => [...p.takers].some(o => o !== t.taker && !o.overlap));
    if (!way) { problems.push(`${t.taker.name}: ${at(pair)} has no way from ${t.from} to ${t.to}`); continue; }
    for (const p of way) { p.takers.add(t.taker); if (p.stations.some(s => s.name === t.from || s.name === t.to)) p.ending.add(t.taker); }
  }
  const twice = new Map();      // a platform where one of the lines ends doesn't count
  for (const p of pieces) {
    const drawn = [...p.takers].filter(t => !t.overlap && !p.ending.has(t)), names = drawn.filter(t => !drawn.some(o => t.entry?.shares?.includes(o.name))).map(t => t.name);
    if (names.length > 1) addTo(twice, names.join(' and '), p.stations.length ? [p] : [...near.get(p.a), ...near.get(p.b)]);
  }
  for (const [names, where] of twice) problems.push(`${at(pair)} is used twice, by ${names}: ${some(where.flat().flatMap(p => p.stations.map(s => s.name)))}`);

  // What is left: platforms beyond the end of a line, side tracks and spurs go with the line they leave. A stretch with other stations is a problem.
  const groups = new Map();
  for (const p of pieces) for (const t of p.takers) for (const s of p.stations) addTo(groups, t, s.group);
  for (let again = true; again;) {
    again = false;
    const taken = new Map(), seen = new Set(), lost = [];
    for (const p of pieces) if (p.takers.size) for (const n of [p.a, p.b]) taken.set(n, new Set([...(taken.get(n) ?? []), ...p.takers]));
    for (const first of pieces) {
      if (first.takers.size || seen.has(first)) continue;
      const run = [first], edge = new Set(); seen.add(first);
      for (const p of run) for (const n of [p.a, p.b]) {
        if (taken.has(n)) { edge.add(n); continue; }
        if (!walls.has(n)) for (const q of near.get(n)) if (!q.takers.size && !seen.has(q)) { seen.add(q); run.push(q); }
      }
      // The line must have all the stations there. One that the track both leaves and comes back to goes first, and a line that may overlap last.
      const here = run.flatMap(p => p.stations);
      const fits = takes.map(t => t.taker).sort((a, b) => !!a.overlap - !!b.overlap).filter(t => [...edge].some(n => taken.get(n).has(t)) && here.every(s => (groups.get(t) ?? []).includes(s.group)));
      const owner = fits.find(t => [...edge].every(n => taken.get(n).has(t))) ?? fits[0];
      if (owner) { again = true; for (const p of run) p.takers.add(owner); }
      else lost.push(`${at(pair)} has track in no line (${(run.reduce((sum, p) => sum + lengthOf(p.points), 0) / 1000).toFixed(1)} km at ${first.points[0].map(x => x.toFixed(5)).join(', ')}): ${some(here.map(s => s.name)) || 'no station'}`);
    }
    if (!again) problems.push(...lost);
  }
  for (const p of pieces) for (const t of p.takers) {
    found.get(t).pieces.push(p);
    for (const s of p.stations) found.get(t).stations.add(s);
  }
}

// The section that a station's platform is. Its `at` is the middle of one.
function platformOf(station, sections) {
  let best = null, least = Infinity;
  for (const s of sections) {
    const [x, y] = station.at;
    if (least < Infinity && !s.points.some(p => Math.abs(p[0] - x) < 0.05 && Math.abs(p[1] - y) < 0.05)) continue;
    const d = nearest(station.at, s.points).metres;
    if (d < least) { least = d; best = s; }
  }
  return best;
}

function cutAt(points, at) {
  const { point, along } = nearest(at, points), before = [points[0]], after = [];
  let run = 0;
  for (let i = 1; i < points.length; i++) {
    run += metres(points[i - 1], points[i]);
    (run < along ? before : after).push(points[i]);
  }
  return [[...before, point], [point, ...after]];
}

// Everything that connects to one of the spots.
function reach(near, spots) {
  const open = [...spots], seen = new Set(open), way = new Set();
  for (const n of open) for (const p of near.get(n)) { way.add(p); for (const next of [p.a, p.b]) if (!seen.has(next)) { seen.add(next); open.push(next); } }
  return way;
}

// The shortest way through one spot of each stop in turn. near: spot -> pieces that end there; stops: lists of spots.
// Track for which taken(piece) is true counts five times, so that a line finds its own track where the official list has several side by side.
function shortestWay(near, stops, taken) {
  const way = new Set();
  let from = stops[0];
  for (const to of stops.slice(1)) {
    const cost = new Map(from.map(n => [n, 0])), back = new Map(), open = new Set(from), goal = new Set(to);
    let end = null;
    while (open.size) {
      let n = null;
      for (const m of open) if (n === null || cost.get(m) < cost.get(n)) n = m;
      open.delete(n);
      if (goal.has(n)) { end = n; break; }
      for (const p of near.get(n)) {
        const next = p.a === n ? p.b : p.a, c = cost.get(n) + lengthOf(p.points) * (taken(p) ? 5 : 1);
        if (c < (cost.get(next) ?? Infinity)) { cost.set(next, c); back.set(next, [p, n]); open.add(next); }
      }
    }
    if (end === null) return null;
    for (let n = end; back.has(n);) { const [p, before] = back.get(n); way.add(p); n = before; }
    from = [end];
  }
  return way;
}

// Puts the two halves of a section together again where one line has both.
function joinCuts(pieces) {
  const halves = new Map();
  for (const p of pieces) addTo(halves, p.section, p);
  return [...halves].map(([section, parts]) => parts.length === 1 ? { ...section, points: parts[0].points } : section);
}

// Which parts of a section lie on other track, as [from, to] point numbers. onTrack(p): whether a spot does.
function sharedRuns(points, onTrack) {
  const spots = points.map(onTrack), runs = [];
  for (let i = 1; i < points.length; i++) {
    if (!spots[i - 1] || !spots[i]) continue;
    const n = Math.ceil(metres(points[i - 1], points[i]) / 25);
    let on = true;
    for (let k = 1; k < n && on; k++) on = onTrack([0, 1].map(j => points[i - 1][j] + (points[i][j] - points[i - 1][j]) * k / n));
    if (!on) continue;
    if (runs.at(-1)?.[1] === i - 1) runs.at(-1)[1] = i; else runs.push([i - 1, i]);
  }
  return runs.filter(([from, to]) => from === 0 && to === points.length - 1 || lengthOf(points.slice(from, to + 1)) >= SCRAP);
}

// Whether a spot lies on one of the lists of points.
function trackOf(lists) {
  const list = lists.map(points => ({ index: lineIndex(points, 25), box: [0, 1].map(k => [Math.min(...points.map(p => p[k])) - 1e-5, Math.max(...points.map(p => p[k])) + 1e-5]) }));
  return p => list.some(({ index, box }) => box.every(([from, to], k) => p[k] >= from && p[k] <= to) && index(p, true)?.metres <= SAME);
}

// Takes the track that an entry shares with the lines it names away from it, and marks the stations there.
function leaveShared(out, found, takers, problems) {
  out.forEach((line, i) => {
    for (const name of line.shares ?? []) {
      const j = out.findIndex(o => o.en === name);
      if (j < 0) { problems.push(`${line.en}: shares track with ${name}, which is not a line`); continue; }
      const onTrack = trackOf(found.get(takers[j]).pieces.map(p => p.section.points)), own = found.get(takers[i]), there = new Set(), left = [];
      for (const p of own.pieces) {
        const whole = p.section.points, runs = sharedRuns(whole, onTrack);
        if (!runs.length) { left.push(p); continue; }
        for (const s of p.stations) if (runs.some(([from, to]) => nearest(s.at, whole.slice(from, to + 1)).metres <= SAME)) there.add(s);
        if (runs[0][0] === 0 && runs[0][1] === whole.length - 1) continue;
        // Only a part is shared: what is left of this piece stays.
        const inner = sharedRuns(p.points, onTrack), ends = [0, ...inner.flat(), p.points.length - 1];
        for (let k = 0; k < ends.length; k += 2) if (ends[k + 1] > ends[k]) {
          const points = p.points.slice(ends[k], ends[k + 1] + 1);
          left.push({ ...p, points, section: { ...p.section, points } });
        }
      }
      if (left.length === own.pieces.length && left.every((p, k) => p === own.pieces[k])) { problems.push(`${line.en}: shares no track with ${name}`); continue; }
      own.pieces = left;
      line.sections = joinCuts(own.pieces);
      line.stations = line.stations.map(s => there.has(s) ? { ...s, on: name } : s);
    }
  });
}

// The stretches of track that two of the lines draw both: {a, b, length, stations}, with the names of the stations there that both have.
// Lines that may overlap are left out. Sections need not be the same: only where the track lies counts.
export function sharedTrack(lines) {
  const cells = new Map(), size = 0.002, cellOf = x => Math.floor(x / size), shared = new Map();
  lines.forEach((line, i) => { if (!line.overlap) for (const s of line.sections) for (let k = 1; k < s.points.length; k++) {
    const a = s.points[k - 1], b = s.points[k], [x, y] = [0, 1].map(j => [cellOf(Math.min(a[j], b[j]) - 1e-5), cellOf(Math.max(a[j], b[j]) + 1e-5)]);
    for (let cx = x[0]; cx <= x[1]; cx++) for (let cy = y[0]; cy <= y[1]; cy++) addTo(cells, cx + ',' + cy, { i, a, b });
  } });
  const linesAt = p => new Set((cells.get(cellOf(p[0]) + ',' + cellOf(p[1])) ?? []).filter(({ a, b }) => nearest(p, [a, b]).metres <= SAME).map(x => x.i));
  lines.forEach((line, i) => { if (!line.overlap) for (const s of line.sections) {
    const at = new Map(), spotsOf = p => { const k = spot(p); if (!at.has(k)) at.set(k, linesAt(p)); return at.get(k); };
    for (const j of new Set(s.points.flatMap(p => [...spotsOf(p)]))) if (j > i)
      for (const [from, to] of sharedRuns(s.points, p => spotsOf(p).has(j))) addTo(shared, i + ' ' + j, s.points.slice(from, to + 1));
  } });
  return [...shared].flatMap(([pair, parts]) => {
    const [a, b] = pair.split(' ').map(i => lines[i]), near = new Map(), seen = new Set(), found = [];
    for (const p of parts) { addTo(near, spot(p[0]), p); addTo(near, spot(p.at(-1)), p); }
    for (const first of parts) {
      if (seen.has(first)) continue;
      const run = [first]; seen.add(first);
      for (const p of run) for (const end of [p[0], p.at(-1)]) for (const q of near.get(spot(end))) if (!seen.has(q)) { seen.add(q); run.push(q); }
      const both = new Set(a.stations.filter(s => b.stations.some(q => q.group === s.group) && run.some(r => nearest(s.at, r).metres < 1)).map(s => s.name));
      found.push({ a: a.en, b: b.en, length: run.reduce((sum, p) => sum + lengthOf(p), 0), stations: [...both] });
    }
    return found;
  });
}

// Near one junction station two lines may draw the same track: that is how a branch reaches it. More than that needs `shares`.
export const isDoubled = ({ length, stations }) => stations.length > 1 || length > MAX_SHARED;
export const doubledText = ({ a, b, length, stations }) => `${a} and ${b} both draw ${(length / 1000).toFixed(1)} km of the same track: ${some(stations) || 'no station'}`;
function findShared(out, problems) {
  problems.push(...sharedTrack(out).filter(isDoubled).map(doubledText));
}
