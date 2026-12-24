// Makes the land from the Census state outlines: each state with its rings, every coast and border once, and Alaska, Hawaii and
// Puerto Rico moved next to the mainland in framed insets. Points are [lon, lat] in degrees; lengths are in metres.
import { boxOf, insideOf, landOf, trails, withoutSpikes, within } from '../routes/land.mjs';
import { insets, leftOut } from './tables/outlines.mjs';

const STEPS = 1000;                     // points are whole steps of 1/1000 degree
const TOLERANCE = { coast: 250, inland: 500 };      // for simplifying, as for Japan: a border between two states lies beside no shore
const MARGIN = 0.5;                     // degrees between an inset's land and its frame
const LATITUDE = 38;                    // the mainland is drawn true at this latitude (view.scale [79, 100])
const COS = Math.cos(LATITUDE * Math.PI / 180);

const step = p => p.map(x => Math.round(x * STEPS) / STEPS);
// Twice the signed area: the shapefile's outer rings go clockwise, so theirs is negative; holes go the other way.
const turning = ring => ring.slice(1).reduce((sum, q, i) => sum + ring[i][0] * q[1] - q[0] * ring[i][1], 0);

// Where a point of an inset is drawn: moved so that the inset's centre is at `to`, at the mainland's scale, with its shape true at the
// centre's latitude. Lengths and figures are measured before this.
export function moveInset([lon, lat], { centre, to }) {
  return [to[0] + (lon - centre[0]) * Math.cos(centre[1] * Math.PI / 180) / COS, to[1] + (lat - centre[1])];
}

// The true place of a point that moveInset has moved: its inverse.
export function unmoveInset([x, y], { centre, to }) {
  return [centre[0] + (x - to[0]) * COS / Math.cos(centre[1] * Math.PI / 180), centre[1] + (y - to[1])];
}

// The inset that a point in its true place belongs to, or undefined on the mainland. frames: the insets as outlinesFor gives them.
export function insetOf(point, frames) {
  return frames.find(frame => within(point, frame.from));
}

// states: [{name, rings}] as readStates gives them. stations: [{at}], in true places.
// areas: [{name: {en}, box, rings}], the largest ring first, every ring closed, in steps of 0.001°; the areas of an inset are moved.
// The box holds only rings with stations. borders: lines that together have every edge of the rings once, as drawn.
// insets: the table's entries with `from`, the box in true places that holds all their land, and `box`, their frame as drawn.
export function outlinesFor(states, stations, tables = {}) {
  const { insets: list, leftOut: gone, tolerance } = { insets, leftOut, tolerance: TOLERANCE, ...tables };
  const goneAreas = new Set(gone.filter(x => !x.box).map(x => x.name)), goneRings = gone.filter(x => x.box);
  for (const inset of list) for (const name of inset.states) if (!states.some(s => s.name === name)) throw new Error(`The inset ${inset.name} names ${name}, which is not in the outlines`);
  const rings = states.filter(({ name }) => !goneAreas.has(name)).flatMap(({ name, rings }) => rings.map(source => {
    if (turning(source) > 0) throw new Error(`${name} has a hole, which is not handled`);
    const holds = insideOf(source);
    return { area: name, source, served: stations.some(s => holds(s.at)) };
  })).filter(({ source }) => { const [w, s, e, n] = boxOf(source); return !goneRings.some(({ box }) => within([w, s], box) && within([e, n], box)); });

  const { areas } = landOf(rings, { tolerance, steps: STEPS });
  const framed = list.map(inset => {
    const from = boxOf(areas.filter(a => inset.states.includes(a.area)).flatMap(a => a.rings.flat()));
    const [w, s] = moveInset(from.slice(0, 2), inset), [e, n] = moveInset(from.slice(2), inset);
    return { ...inset, from, box: step([w - MARGIN, s - MARGIN, e + MARGIN, n + MARGIN]) };
  });
  // Moved last, so that sizes, and which rings have stations, are measured in true places.
  const drawn = areas.map(({ area, box, rings }) => {
    const inset = framed.find(i => i.states.includes(area));
    if (!inset) return { name: { en: area }, box, rings };
    const move = p => step(moveInset(p, inset));
    return { name: { en: area }, box: [...move(box.slice(0, 2)), ...move(box.slice(2))], rings: rings.map(ring => withoutSpikes(ring.map(move))) };
  });
  for (const { name, rings } of drawn) for (const ring of rings) if (ring.length < 4) throw new Error(`${name.en}: a ring at ${ring[0]} is too small to draw once moved`);
  return { areas: drawn, borders: trails(drawn.flatMap(a => a.rings)), insets: framed };
}
