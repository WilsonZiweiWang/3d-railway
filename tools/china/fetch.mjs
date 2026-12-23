// Downloads the OpenStreetMap track around the China map's lines: `node tools/china/fetch.mjs [folder]`.
// Tiles go to the folder, by default downloads/china/tracks/ (git-ignored). Tiles already there are not asked for again,
// so a run that stops can be started again and carries on. ODbL, credit: OpenStreetMap contributors.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ask, compactFile, keepWithin, realClock, tileFiles } from '../routes/overpass.mjs';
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
const tileName = ([w, s, e, n]) => `tile-${w}_${s}_${e}_${n}.json`;
const TILE = /^tile-(-?[\d.]+)_(-?[\d.]+)_(-?[\d.]+)_(-?[\d.]+)\.json$/;
const contains = ([w, s, e, n], [a, b, c, d]) => a >= w && b >= s && c <= e && d <= n;
const overlaps = ([w, s, e, n], [a, b, c, d]) => a < e && b < n && c > w && d > s;
const sizeMB = files => files.reduce((sum, f) => sum + fs.statSync(f).size, 0) / 1e6;

// One file per box in `folder`, asked with the shared helpers. A box that fails all its tries is split in four, and so on down to
// `minSize` degrees: no request is ever narrower, and a box at that size that fails stops the run. The subdivision is rebuilt from the
// tiles on disk, so a restarted run asks nothing for a box that is a tile, or that tiles of any depth already fill, and carries on in the rest.
// Returns {files: names of the tiles that cover the boxes, MB: size of all tiles in the folder}.
export async function fetchAll({ boxes, folder, minSize = 0.25, limitMB = LIMIT_MB, others = [], pause = 10, get = fetch, clock = realClock, log = () => {} }) {
  if (!Number.isFinite(minSize) || minSize <= 0) throw new RangeError('minSize must be positive and finite');
  const fits = ([w, s, e, n]) => e - w >= minSize && n - s >= minSize;
  fs.mkdirSync(folder, { recursive: true });
  for (const f of fs.readdirSync(folder)) if (f.endsWith('.tmp') && TILE.test(f.slice(0, -4))) fs.rmSync(path.join(folder, f));
  const counted = () => [...tileFiles(folder), ...others.filter(f => fs.existsSync(f))];
  for (const f of counted()) if (compactFile(f)) log(`${path.basename(f)} rewritten as compact JSON`);
  const kept = sizeMB(counted());
  if (kept > limitMB) throw new Error(`stopped: ${kept.toFixed(1)} MB are kept, which is past the limit of ${limitMB} MB`);
  const tiles = tileFiles(folder).map(f => TILE.exec(path.basename(f)).slice(1).map(Number));
  const files = new Set(), todo = [...boxes];
  while (todo.length) {
    const box = todo.shift(), file = tileName(box);
    // Follow the old subdivision even below today's request floor. Only uncovered boxes need to fit.
    const cached = tiles.find(t => contains(t, box));
    if (cached) { files.add(tileName(cached)); continue; }
    if (tiles.some(t => contains(box, t))) { todo.unshift(...quartersOf(box)); continue; }
    if (tiles.some(t => overlaps(box, t))) throw new Error(`box ${box} overlaps a cached tile on a different grid`);
    if (!fits(box)) throw new RangeError(`uncovered box ${box} is smaller than minSize ${minSize}; lower minSize to fetch it`);
    const [w, s, e, n] = box;
    let text;
    try {
      text = await ask(TRACKS.replaceAll('{{box}}', `${s},${w},${n},${e}`), { pause, get, clock });
    } catch (err) {
      if (err.fatal) throw err;
      const parts = quartersOf(box);
      if (!parts.every(fits)) throw new Error(`box ${box.join(',')} keeps failing: ${err.message}; the box is already down to ${minSize} degrees`);
      log(`box ${box.join(',')} failed (${err.message}), splitting it in four`);
      todo.unshift(...parts);
      continue;
    }
    keepWithin(path.join(folder, file), text, { limitMB, counted: counted(), missing: [box, ...todo] });
    tiles.push(box);
    files.add(file);
    log(`${file} saved, ${sizeMB(counted()).toFixed(1)} MB in all, ${todo.length} boxes to go`);
  }
  return { files: [...files].sort(), MB: sizeMB(tileFiles(folder)) };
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
