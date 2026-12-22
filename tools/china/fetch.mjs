// Downloads the OpenStreetMap track around the China map's lines: `node tools/china/fetch.mjs [folder]`.
// Tiles go to the folder, by default downloads/china/tracks/ (git-ignored). Tiles already there are not asked for again,
// so a run that stops can be started again and carries on. ODbL, credit: OpenStreetMap contributors.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchTiles } from '../routes/overpass.mjs';
import { guidePoints, readChinaMap } from './routes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const TRACKS_FOLDER = path.join(here, '..', '..', 'downloads', 'china', 'tracks');
export const LIMIT_MB = 400;

// Mapped tracks in one box; {{box}} is filled in for each box.
export const TRACKS = `[out:json][timeout:180];(
 way["railway"~"^(rail|subway|light_rail|tram|monorail|narrow_gauge|funicular|construction)$"][!"service"]({{box}}););out tags geom;`;

// The grid cells [cx, cy] that the straight segment a-b passes through, ends included.
function cellsOnSegment([ax, ay], [bx, by], size) {
  const cuts = [0, 1];
  for (const [from, to] of [[ax, bx], [ay, by]]) {
    if (from === to) continue;
    const lo = Math.min(from, to), hi = Math.max(from, to);
    for (let k = Math.floor(lo / size) + 1; k * size < hi; k++) cuts.push((k * size - from) / (to - from));
  }
  cuts.sort((p, q) => p - q);
  const cell = t => [Math.floor((ax + (bx - ax) * t) / size), Math.floor((ay + (by - ay) * t) / size)];
  const cells = [cell(0), cell(1)];
  for (let i = 1; i < cuts.length; i++) if (cuts[i] > cuts[i - 1]) cells.push(cell((cuts[i - 1] + cuts[i]) / 2));
  return cells;
}

// Boxes of `size` degrees on a fixed grid, one for each that a segment of a line's guide passes through (or has a point in),
// sorted west to east, then south to north.
export function boxesFor(map, size = 2) {
  const cells = new Map();
  for (const line of map.lines) {
    if (line.points === undefined) continue;
    const guide = guidePoints(line, map.places);
    for (let i = 0; i < guide.length; i++) {
      for (const [cx, cy] of i ? cellsOnSegment(guide[i - 1], guide[i], size) : cellsOnSegment(guide[0], guide[0], size)) {
        cells.set(`${cx},${cy}`, [cx * size, cy * size, cx * size + size, cy * size + size]);
      }
    }
  }
  return [...cells.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

const quartersOf = ([w, s, e, n]) => {
  const x = (w + e) / 2, y = (s + n) / 2;
  return [[w, s, x, y], [x, s, e, y], [w, y, x, n], [x, y, e, n]];
};
const same = (a, b) => a.every((v, i) => v === b[i]);

// fetchTiles splits a failing box in four once. When one of those quarters keeps failing, this swaps the box for its quarters, with the
// failing one in four again, and carries on; finished tiles are kept. A box narrower than `minSize` degrees stops the run, as do `maxRounds` such splits.
export async function fetchAll({ boxes, folder, minSize = 0.25, maxRounds = 40, ...options }) {
  let todo = boxes;
  for (let round = 0; ; round++) {
    try {
      return await fetchTiles({ query: TRACKS, boxes: todo, folder, ...options });
    } catch (err) {
      const m = /^quarter (\S+) of box (\S+) keeps failing/.exec(err.message);
      if (!m || round >= maxRounds) throw err;
      const [failed, parent] = [m[1], m[2]].map(t => t.split(',').map(Number));
      if (failed[2] - failed[0] <= minSize) throw new Error(`${err.message}; the box is already down to ${minSize} degrees`);
      options.log?.(`quarter ${failed.join(',')} keeps failing, fetching it in smaller boxes`);
      const parts = quartersOf(parent).flatMap(q => same(q, failed) ? quartersOf(q) : [q]);
      todo = todo.flatMap(b => same(b, parent) ? parts : [b]);
      if (!todo.some(b => parts.some(p => same(p, b)))) todo = [...todo, ...parts];
    }
  }
}

async function main(folder) {
  const boxes = boxesFor(readChinaMap());
  console.log(`fetching tracks in ${boxes.length} boxes`);
  const { files, MB } = await fetchAll({ boxes, folder, limitMB: LIMIT_MB, log: t => console.log(t) });
  console.log(`tracks: ${files.length} files, ${MB.toFixed(1)} MB`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv[2] ? path.resolve(process.argv[2]) : TRACKS_FOLDER).catch(err => { console.error(err.message); process.exitCode = 1; });
}
