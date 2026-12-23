// Selects, joins and simplifies the OpenStreetMap ways for lines being built.
import { encode, lengthOf, metres } from '../routes/geo.mjs';
import { piecesFrom, simplifyPieces } from '../routes/pieces.mjs';

const isConstruction = way => way.tags.railway === 'construction' || way.tags.construction || way.tags['construction:railway'];
const endsOf = pieces => pieces.flatMap((piece, i) => [{ at: piece[0], piece: i }, { at: piece.at(-1), piece: i }]);

export function waysForBuilding(entry, ways) {
  const found = new Map();
  for (const selector of entry.ways || []) {
    if (selector.ids) {
      for (const id of selector.ids) {
        const way = ways.find(candidate => String(candidate.id) === String(id));
        if (way) found.set(String(way.id), way);
      }
      continue;
    }
    for (const way of ways) {
      const name = way.tags.name || '';
      if (isConstruction(way) && name.includes(selector.name) &&
          !(selector.except || []).some(part => name.includes(part)) &&
          !(selector.exceptIds || []).some(id => String(id) === String(way.id))) {
        found.set(String(way.id), way);
      }
    }
  }
  return [...found.values()];
}

function routeGaps(pieces) {
  const ends = endsOf(pieces), pairs = [];
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
    let best = null;
    for (const a of ends.filter(end => end.piece === i)) for (const b of ends.filter(end => end.piece === j)) {
      const gap = { from: a.at, to: b.at, metres: metres(a.at, b.at), pieces: [i, j] };
      if (!best || gap.metres < best.metres) best = gap;
    }
    pairs.push(best);
  }
  const parent = pieces.map((_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
  const gaps = [];
  for (const gap of pairs.sort((a, b) => a.metres - b.metres)) {
    const [a, b] = gap.pieces.map(root);
    if (a !== b) { parent[a] = b; gaps.push(gap); }
  }
  return gaps;
}

// select: which ways an entry takes; the US map has its own way of saying it.
export function buildingRoutes(entries, ways, select = waysForBuilding) {
  return entries.map(entry => {
    const selected = select(entry, ways);
    if (!selected.length) throw new Error(`${entry.en}: no construction ways matched`);
    const pieces = simplifyPieces(piecesFrom(selected.map(way => way.points)), 3);
    return {
      ...entry,
      pieces,
      path: pieces.map(piece => encode(piece)),
      length: pieces.reduce((sum, piece) => sum + lengthOf(piece), 0),
      gaps: routeGaps(pieces)
    };
  });
}

const sameGap = (a, b, limit) => {
  const direct = metres(a.from, b.from) + metres(a.to, b.to);
  const reverse = metres(a.from, b.to) + metres(a.to, b.from);
  return Math.min(direct, reverse) <= limit * 2;
};

export function gapProblems(routes, limit = 1000, matchWithin = 100) {
  const problems = [];
  for (const route of routes) {
    const large = route.gaps.filter(gap => gap.metres > limit), expected = route.between || [];
    for (const gap of large) if (!expected.some(item => item.why && sameGap(gap, item, matchWithin))) {
      problems.push(`${route.en}: ${Math.round(gap.metres)} m gap between ${gap.from.join(',')} and ${gap.to.join(',')}`);
    }
    for (const item of expected) if (!large.some(gap => sameGap(gap, item, matchWithin))) {
      problems.push(`${route.en}: documented gap is no longer present (${item.why})`);
    }
  }
  return problems;
}
