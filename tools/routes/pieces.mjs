// Works on the pieces of one line, each a list of [lon, lat]: cleans its track sections, makes one track of two that run side by side,
// carries the junctions over to another route, and simplifies without pulling the pieces apart.
// Pieces meet where an end of one is exactly a point of another.
import { metres, lengthOf, nearest, simplify } from './geo.mjs';
import { angle, follow, joinSections, lineIndex, lookFrom } from './trace.mjs';

const ZIGZAG = 40, KINK = 60;           // two bends sharper than KINK degrees within ZIGZAG metres are a slip in the data
const TURN = 30;                        // a section is cut where it turns back more sharply than this
const TOUCH = 0.5;                      // a section's end this close to another section touches it
const NUDGE = 20;                       // a break up to this long is closed by moving the end, a longer one by a straight piece
const STEP = 25;                        // distance between the spots that are measured
const BESIDE = 30, MEET = 300;          // tracks this close run side by side; where they part, the branch may start up to MEET metres earlier
const APART = 500, FAR = 100;           // tracks have parted if they stay more than BESIDE metres away for APART metres, or get FAR metres away
const HOLD = 60;                        // an end that lost its junction is put on another track of its line up to this far away
const GENTLE = 4;                       // a line moves over to a track beside it over this many times the distance
const TIGHT = 2;                        // the same at the end of a loop, where the line is bent
const CROSS = 200;                      // a shorter stretch side by side is only two tracks that cross or touch
const WIDE = 600, SHORT = 5000;         // the corridor for a piece up to SHORT metres that has no track in the usual one
const PATCH = 1500;                     // parts of a piece without track are narrowed down to about this length
const STUB = 400, SERVED = 50;          // a shorter dead end goes, unless a spot it has to serve is farther than SERVED metres from the other track

const key = p => p[0] + ',' + p[1];
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const tidy = points => points.filter((p, i) => i === 0 || !same(p, points[i - 1]));
const closed = points => points.length > 2 && same(points[0], points.at(-1));
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Takes out small zigzags: where the line goes back a few metres and on again.
export function dropZigzags(points) {
  const line = tidy(points);
  for (let i = 1, last = -1, run = 0; i + 1 < line.length; i++) {
    run += metres(line[i - 1], line[i]);
    if (angle(line[i], line[i - 1], line[i + 1]) >= KINK) continue;
    if (last > 0 && run <= ZIGZAG) { line.splice(last, i - last + 1); i = Math.max(0, last - 2); last = -1; }
    else { last = i; run = 0; }
  }
  return line;
}

function cutAt(points, numbers) {
  const parts = [];
  let from = 0;
  for (const i of [...numbers, points.length - 1]) if (i > from) { parts.push(points.slice(from, i + 1)); from = i; }
  return parts;
}
const cutAtTurns = points => cutAt(points, [...points.keys()].slice(1, -1).filter(i => angle(points[i], points[i - 1], points[i + 1]) < TURN));

// Makes p a point of the line, if it isn't one, where the line passes it. Returns its number.
function insert(line, p) {
  const there = line.findIndex(q => same(q, p));
  if (there >= 0) return there;
  let best = Infinity, at = 1;
  for (let i = 1; i < line.length; i++) { const d = nearest(p, [line[i - 1], line[i]]).metres; if (d < best) { best = d; at = i; } }
  line.splice(at, 0, p.slice());
  return at;
}

// Cuts sections where the end of another one touches them. The end becomes a point of both.
function cutAtTouches(sections) {
  const boxes = sections.map(s => [0, 1].flatMap(k => [Math.min(...s.map(p => p[k])) - 1e-5, Math.max(...s.map(p => p[k])) + 1e-5]));
  const ends = [...new Map(sections.flatMap(s => [s[0], s.at(-1)]).map(p => [key(p), p])).values()];
  return sections.flatMap((s, n) => {
    const line = s.slice(), [w, e, south, north] = boxes[n], cuts = [];
    for (const p of ends) {
      if (p[0] < w || p[0] > e || p[1] < south || p[1] > north || same(p, s[0]) || same(p, s.at(-1))) continue;
      if (nearest(p, s).metres <= TOUCH && metres(p, s[0]) > TOUCH && metres(p, s.at(-1)) > TOUCH) { insert(line, p); cuts.push(p); }
    }
    return cutAt(line, cuts.map(p => line.findIndex(q => same(q, p))).sort((a, b) => a - b));
  });
}

// Cuts pieces where the end of another one is a point of theirs.
export function cutAtMeetings(pieces) {
  const ends = new Set(pieces.flatMap(p => [key(p[0]), key(p.at(-1))]));
  return pieces.flatMap(p => cutAt(p, [...p.keys()].slice(1, -1).filter(i => ends.has(key(p[i])))));
}

// The ends of pieces where no other track goes on.
export function looseEnds(pieces) {
  const uses = new Map();
  for (const p of pieces) for (const [i, q] of p.entries()) uses.set(key(q), (uses.get(key(q)) ?? 0) + (i === 0 || i === p.length - 1 ? 1 : 2));
  return pieces.flatMap(p => [p[0], p.at(-1)]).filter(q => uses.get(key(q)) === 1);
}

// The spots where track ends: loose ends, and spots from which all track leaves to the same side, as where two tracks of a line begin.
export function trackStops(sections) {
  const leaving = new Map(), list = cutAtMeetings(sections);
  for (const s of list) for (const line of [s, s.toReversed()]) leaving.set(key(line[0]), [...(leaving.get(key(line[0])) ?? []), { at: line[0], ahead: lookFrom(line, 0, 1) }]);
  return [...leaving.values()].filter(ways => ways.every((a, i) => ways.every((b, j) => i >= j || angle(a.at, a.ahead, b.ahead) < 90))).map(ways => ways[0].at);
}

// In how many parts that don't meet the pieces fall.
export function partsOf(pieces) {
  const groups = [];
  for (const p of pieces) {
    const keys = new Set(p.map(key)), met = groups.filter(g => [...keys].some(k => g.has(k)));
    for (const g of met) { for (const k of g) keys.add(k); groups.splice(groups.indexOf(g), 1); }
    groups.push(keys);
  }
  return groups.length;
}

// The line with extra points, so that no two are more than STEP metres apart. `own` tells which points it had.
function dense(points) {
  const out = [points[0]], own = [true];
  for (let i = 1; i < points.length; i++) {
    const n = Math.ceil(metres(points[i - 1], points[i]) / STEP);
    for (let k = 1; k < n; k++) { out.push(between(points[i - 1], points[i], k / n)); own.push(false); }
    out.push(points[i]); own.push(true);
  }
  return { out, own };
}

// Joins the sections of a line into pieces, ready to be followed: no zigzags, and one track where two run side by side.
// breaks: [{from, to}], the end of a section and the spot where the track really goes on.
// spurs: [{at, to}], loose ends whose track is left out, back to the spot `to` or else to the first junction.
// serve: spots, such as stations, that must not lose their track. tips: loose ends that stay however short they are.
// An entry of breaks or spurs that fits nothing throws.
export function piecesFrom(sections, { breaks = [], spurs = [], serve = [], tips = [] } = {}) {
  let list = cutAtTouches(joinSections(sections).map(dropZigzags).flatMap(cutAtTurns));
  for (const { from, to } of breaks) {
    const section = list.find(s => metres(s[0], from) < 2 || metres(s.at(-1), from) < 2);
    if (!section) throw new Error(`no section ends at ${from}`);
    const end = metres(section[0], from) < 2 ? 0 : section.length - 1, others = list.filter(s => s !== section);
    // It may go on at the other end of the same section, which closes a ring.
    let goal = [section[section.length - 1 - end], ...others.flatMap(s => [s[0], s.at(-1)])].find(p => metres(p, to) < 2);
    if (!goal) {
      const spot = others.map(s => nearest(to, s)).reduce((a, b) => b.metres < a.metres ? b : a, { metres: Infinity });
      if (spot.metres > 2) throw new Error(`no track at ${to}`);
      goal = spot.point;
    }
    if (metres(section[end], goal) <= NUDGE) section[end] = goal.slice(); else list.push([section[end], goal.slice()]);
    list = cutAtTouches(list);
  }
  for (const { at, to } of spurs) list = cutBack(list, at, to);
  return thin(joinSections(list), serve, tips);
}

// Leaves out the track from a loose end back to the first junction, or to the spot `to` on the way.
function cutBack(sections, at, to) {
  const list = sections.slice();
  let end = looseEnds(list).find(p => metres(p, at) < 2);
  if (!end) throw new Error(`no track ends at ${at}`);
  for (;;) {
    const here = list.filter(s => same(s[0], end) || same(s.at(-1), end));
    if (here.length !== 1) break;
    const line = same(here[0][0], end) ? here[0] : here[0].toReversed(), spot = to && nearest(to, line);
    list.splice(list.indexOf(here[0]), 1);
    if (spot?.metres < SERVED) {
      const rest = line.slice();
      list.push(rest.slice(insert(rest, spot.point)));
      return list;
    }
    end = line.at(-1);
  }
  if (to) throw new Error(`no track from ${at} to ${to}`);
  return list;
}

const isTip = (p, tips) => tips.some(t => metres(p, t) < SERVED);

// Leaves out short dead ends at a junction where the line goes on without them. At a switchback it doesn't, so its ends stay.
function dropStubs(sections, serve, tips) {
  let list = sections;
  for (const stub of sections) {
    if (lengthOf(stub) > STUB || closed(stub) || [stub[0], stub.at(-1)].some(p => isTip(p, tips))) continue;
    const rest = list.filter(s => s !== stub), meets = p => rest.flatMap(s => [...(same(s[0], p) ? [s] : []), ...(same(s.at(-1), p) ? [s.toReversed()] : [])]);
    const [a, b] = [meets(stub[0]), meets(stub.at(-1))], others = a.length ? a : b;
    if (a.length && b.length || others.length < 2) continue;
    const ahead = others.map(s => lookFrom(s, 0, 1)), goesOn = ahead.some((p, i) => ahead.some((q, j) => i < j && angle(others[0][0], p, q) > 90));
    if (goesOn && !serve.some(s => nearest(s, stub).metres <= SERVED && rest.every(r => nearest(s, r).metres > SERVED))) list = rest;
  }
  return list;
}

// Makes one track of two that run side by side. The longest piece stays whole; of the others, only the parts that go away from it stay,
// and they start on the track they leave. A piece that holds others together stays whole too, like the middle leg of a switchback.
export function thin(pieces, serve = [], tips = []) {
  const kept = [], indexes = [], distance = p => indexes.reduce((d, index) => Math.min(d, index(p, true)?.metres ?? Infinity), Infinity);
  const keep = piece => { kept.push(piece); indexes.push(lineIndex(piece, MEET)); };
  // The spot on the kept track nearest p, as a point of that track.
  const meet = p => {
    let best = { metres: Infinity }, line = null;
    for (const k of kept) { const n = nearest(p, k); if (n.metres < best.metres) { best = n; line = k; } }
    const there = line.find(q => metres(q, best.point) < 1);
    if (!there) insert(line, best.point);
    return there ?? best.point;
  };
  const loose = new Set(looseEnds(pieces).map(key)), met = new Set(pieces.flatMap(p => [key(p[0]), key(p.at(-1))]).filter(k => !loose.has(k)));
  let others = pieces.map(p => p.map(q => q.slice())).sort((a, b) => lengthOf(b) - lengthOf(a));
  while (others.length) {
    const piece = others.shift();
    if (!kept.length) { keep(piece); continue; }
    const { out, own } = dense(piece), away = out.map(distance), run = [0], last = out.length - 1;
    for (let i = 1; i <= last; i++) run.push(run[i - 1] + metres(out[i - 1], out[i]));
    // Where others meet this piece, and where any of them pass.
    const starts = new Set(others.flatMap(p => [key(p[0]), key(p.at(-1))])), passed = new Set(others.flatMap(p => p.map(key)));
    const runs = [];
    away.forEach((d, i) => {
      if (d <= BESIDE) return;
      const before = runs.at(-1);
      if (before && run[i] - run[before[1]] < CROSS) before[1] = i; else runs.push([i, i]);
    });
    const dead = i => (i === 0 || i === last) && !closed(piece) && !passed.has(key(out[i]));
    const stays = ([from, to]) => {
      const part = out.slice(from, to + 1), length = run[to] - run[from];
      if (part.some((p, i) => away[from + i] > BESIDE && starts.has(key(p)))) return true;
      if (serve.some(s => distance(s) > SERVED && nearest(s, part).metres <= SERVED)) return true;
      if (dead(from) || dead(to)) return length > STUB || [from, to].some(i => dead(i) && isTip(out[i], tips));
      return from === 0 || to === last || length >= APART || part.some((_, i) => away[from + i] >= FAR);
    };
    const parts = runs.filter(stays).map(([from, to]) => {
      let a = from, b = to;
      for (let i = from; i >= 0 && run[from] - run[i] <= MEET; i--) if (away[i] < away[a]) a = i;
      for (let i = to; i <= last && run[i] - run[to] <= MEET; i++) if (away[i] < away[b]) b = i;
      const [first, end] = [a, b].map(i => away[i] <= BESIDE), inner = [], room = i => Math.min(GENTLE * away[i], (run[b] - run[a]) / 4);
      for (let i = a; i <= b; i++) if (own[i] && !(first && run[i] - run[a] <= room(a)) && !(end && run[b] - run[i] <= room(b))) inner.push(out[i]);
      return tidy([...(first ? [meet(out[a])] : []), ...inner, ...(end ? [meet(out[b])] : [])]);
    }).filter(p => p.length > 1);
    // Others that met this piece where it goes now meet the track beside it.
    const left = new Set(parts.flat().map(key)), gone = new Set(piece.map(key).filter(k => !left.has(k)));
    const moved = others.map(p => {
      const ends = [p[0], p.at(-1)].map(q => gone.has(key(q)) && distance(q) <= BESIDE ? meet(q) : q);
      return same(ends[0], p[0]) && same(ends[1], p.at(-1)) ? p : tidy([ends[0], ...p.slice(1, -1), ends[1]]);
    }).filter(p => p.length > 1);
    if (partsOf([...kept, ...parts, ...moved]) > partsOf([...kept, piece, ...others])) { keep(piece); continue; }
    parts.forEach(keep);
    others = moved;
  }
  holdOn(kept, met);
  return joinSections(dropStubs(cutAtMeetings(kept), serve, tips));
}

// Ends in `met` had a junction. Where the track they met is gone, they are put on the other track beside them.
// The other track has to pass by. At a tip where the line turns back it only starts there, so there is nothing to hold on to.
function holdOn(kept, met) {
  for (const end of looseEnds(kept)) {
    if (!met.has(key(end))) continue;
    const line = kept.find(p => same(p[0], end) || same(p.at(-1), end)), others = kept.filter(p => p !== line);
    if (!others.length) continue;
    const spots = others.map(p => ({ p, ...nearest(end, p) })), { p, point, metres: gap } = spots.reduce((a, b) => b.metres < a.metres ? b : a);
    if (gap > HOLD || [p[0], p.at(-1)].some(q => metres(q, point) < STEP)) continue;
    const goal = p.find(q => metres(q, point) < 1) ?? point;
    insert(p, goal);
    moveEnd(line, same(line[0], end) ? 0 : -1, goal);
  }
}

// Moves one end of a line to a spot beside it, gently: over `times` the distance.
function moveEnd(line, side, goal, times = GENTLE) {
  const way = times * metres(goal, line.at(side)), moved = side === 0 ? [goal.slice(), ...shorten(line.toReversed(), way).reverse()] : [...shorten(line, way), goal.slice()];
  line.splice(0, line.length, ...moved);
}

// The track that runs along a piece, as `follow` finds it. Where the mapped track is broken or doesn't connect, the piece is followed part by
// part, and the piece itself fills what is left. So it is where the route would leave one of the spots to serve, as it does on another line's track.
// Returns {points, gaps, missing}: missing is how many metres come from the piece.
export function trackAlong(graph, piece, { serve = [], ...options } = {}) {
  const find = line => {
    const spots = serve.filter(s => nearest(s, line).metres <= SERVED), serves = found => found && spots.every(s => nearest(s, found.points).metres <= 2 * SERVED);
    const near = follow(graph, line, options), length = lengthOf(line);
    if (serves(near)) return near;
    const wide = length <= SHORT && follow(graph, line, { ...options, corridor: WIDE });
    if (!wide || !serves(wide)) return null;
    const longer = lengthOf(wide.points) / length;       // a shorter one took a short cut
    return longer > 0.95 && longer < 1.2 ? wide : null;
  };
  const whole = find(piece);
  if (whole) {
    const { points, gaps, missing } = fill(whole, piece);
    if (closed(piece)) return { points, gaps, missing };
    const fitted = fitEnds(points, piece);
    return { points: fitted.points, gaps, missing: missing + fitted.added };
  }
  const line = dense(piece).out, run = [0], parts = [];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + metres(line[i - 1], line[i]));
  const part = (from, to) => {
    const found = run[to] - run[from] < 2 * STEP ? null : find(line.slice(from, to + 1));
    return { from, to, ...(found ? fill(found, line.slice(from, to + 1)) : { points: line.slice(from, to + 1), gaps: [], missing: run[to] - run[from], lost: true }) };
  };
  const split = (from, to) => {
    const one = part(from, to);
    if (!one.lost || run[to] - run[from] <= PATCH || to - from < 2) { parts.push(one); return; }
    const half = (run[from] + run[to]) / 2;
    let middle = from + 1;
    while (middle < to - 1 && run[middle] < half) middle++;
    split(from, middle); split(middle, to);
  };
  split(0, line.length - 1);
  // Parts that can be followed in one go are one part.
  const joined = [parts[0]];
  for (const next of parts.slice(1)) {
    const before = joined.at(-1), both = !next.lost && !before.lost && part(before.from, next.to);
    if (both && !both.lost) joined[joined.length - 1] = both; else joined.push(next);
  }
  let missing = joined.reduce((sum, p) => sum + p.missing, 0);
  const ready = joined.map(p => {
    if (p.lost) return p.points;
    const { points, added } = fitEnds(p.points, line.slice(p.from, p.to + 1));
    missing += added;
    return points;
  });
  // A part that ends far to the side of the next one doesn't belong with it. Then the piece is better than a route with a jump.
  if (ready.some((p, i) => i > 0 && metres(ready[i - 1].at(-1), p[0]) > 2 * BESIDE)) return { points: piece.map(p => p.slice()), gaps: [], missing: run.at(-1) };
  return { points: ready.reduce(changeOver), gaps: joined.flatMap(p => p.gaps), missing };
}

// The line without its last `by` metres, but at least half of it.
function shorten(line, by) {
  let left = Math.min(by, lengthOf(line) / 2), i = line.length - 1;
  for (let d; i > 0 && (d = metres(line[i], line[i - 1])) <= left; i--) left -= d;
  return left > 0 && i > 0 ? [...line.slice(0, i), between(line[i], line[i - 1], left / metres(line[i], line[i - 1]))] : line.slice(0, i + 1);
}

// Puts b after a. If they are on two tracks side by side, the line changes over gently.
function changeOver(a, b) {
  const apart = metres(a.at(-1), b[0]);
  return apart < 1 ? [...a, ...b.slice(1)] : [...shorten(a, GENTLE / 2 * apart), ...shorten(b.toReversed(), GENTLE / 2 * apart).reverse()];
}

// Puts the piece where the route jumps over a gap in the mapped track.
function fill({ points, gaps }, piece) {
  const run = [0];
  let missing = 0;
  for (let i = 1; i < piece.length; i++) run.push(run[i - 1] + metres(piece[i - 1], piece[i]));
  for (const gap of gaps) {
    const [a, b] = [gap.from, gap.to].map(p => nearest(p, piece).along);
    missing += gap.metres;
    if (gap.metres < BESIDE || b - a < gap.metres * 0.9 || b - a > gap.metres * 1.5) continue;
    const at = points.findIndex((p, i) => i > 0 && same(p, gap.to) && same(points[i - 1], gap.from));
    points = [...points.slice(0, at), ...piece.filter((_, i) => run[i] > a + 1 && run[i] < b - 1), ...points.slice(at)];
  }
  return { points, gaps, missing };
}

// Puts routes together the way their pieces are: routes[i] runs along pieces[i], as trackAlong gives it. Where pieces meet, their routes do.
// Returns the pieces of the new route.
export function meetLike(routes, pieces, serve = [], tips = []) {
  const lines = routes.map(r => r.map(p => p.slice()));
  const spots = new Map();               // where only ends meet: official spot -> the one for all routes
  pieces.forEach((piece, i) => {
    if (closed(piece)) return;
    for (const side of [0, -1]) {
      const spot = piece.at(side), through = pieces.findIndex((q, j) => (j !== i || !same(piece[0], piece.at(-1))) && q.slice(1, -1).some(p => same(p, spot)) || j !== i && closed(q) && same(q[0], spot));
      const meeting = pieces.some((q, j) => j !== i && (same(q[0], spot) || same(q.at(-1), spot)));
      if (through < 0 && !meeting) continue;
      const line = lines[i], end = line.at(side);
      let goal = spots.get(key(spot));
      if (!goal) {
        if (through >= 0) {
          // A line that ends on its own track: the last stretch, up to half of the loop, is not where it ends.
          const track = through === i ? shorten(side === 0 ? line.toReversed() : line, loopOf(piece, side) / 2) : lines[through], { point } = nearest(end, track);
          goal = track.find(p => metres(p, point) < 1) ?? point;
          insert(lines[through], goal);
        } else goal = end;
        spots.set(key(spot), goal.slice());
      }
      if (same(goal, end)) continue;
      moveEnd(line, side, goal, through === i ? TIGHT : GENTLE);
    }
  });
  return thin(lines, serve, tips);
}

// How long the loop is that a piece makes from a spot of its own to its end.
function loopOf(piece, side) {
  const line = side === 0 ? piece.toReversed() : piece;
  return lengthOf(line.slice(line.slice(0, -1).findLastIndex(p => same(p, line.at(-1)))));
}

// The spot on a line near p, as close to the line's end as there is one: a loop passes the same spot twice. `left` is the way from there to the end.
function lastNear(p, line) {
  const { out } = dense(line.toReversed()), away = out.map(q => metres(p, q)), least = away.reduce((a, b) => Math.min(a, b));
  let i = away.findIndex(d => d <= least + STEP);
  while (i + 1 < out.length && away[i + 1] < away[i]) i++;
  const near = out.slice(Math.max(0, i - 1), i + 2), spot = nearest(p, near);
  return { point: spot.point, left: lengthOf(out.slice(0, Math.max(0, i - 1) + 1)) + spot.along };
}

// The points of a line up to `left` metres before its end.
function without(line, left) {
  let i = line.length - 1;
  for (let run = 0; i > 0 && run < left + 1; i--) run += metres(line[i], line[i - 1]);
  return line.slice(0, i + 1);
}

// Cuts a route where its piece ends, or continues it along the piece if it stops short. `added` is how many metres that adds.
// A route whose end is far to the side goes back to where it was beside the piece first.
function fitEnds(route, piece) {
  let line = route.map(p => p.slice()), added = 0;
  for (let side = 0; side < 2; side++) {
    // Both run towards the end that is looked at.
    line.reverse(); piece = piece.toReversed();
    while (line.length > 1 && nearest(line.at(-1), piece).metres > 2 * BESIDE) line.pop();
    if (line.length < 2) return { points: side ? piece : piece.toReversed(), added: lengthOf(piece) };
    const stop = lastNear(piece.at(-1), line), { left, point } = lastNear(line.at(-1), piece);
    if (stop.left > 1 && stop.left < 2 * STUB) line = tidy([...without(line, stop.left), stop.point]);
    else if (left > BESIDE) { line = changeOver(line, [point, ...without(piece.toReversed(), lengthOf(piece) - left).reverse()]); added += left; }
  }
  return { points: line, added };
}

// Simplifies each piece, but keeps the points where pieces meet. Points come out in steps of 1 / unit degree, as `encode` writes them.
export function simplifyPieces(pieces, tolerance, unit = 1e5) {
  const ends = new Set(pieces.flatMap(p => [key(p[0]), key(p.at(-1))])), round = p => p.map(x => Math.round(x * unit) / unit);
  return pieces.map(p => tidy(cutAt(p, [...p.keys()].slice(1, -1).filter(i => ends.has(key(p[i])))).flatMap(part => simplify(part, tolerance)).map(round)));
}
