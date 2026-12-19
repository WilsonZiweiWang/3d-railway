// Repeats all downloads for the Japan map: `node tools/japan/fetch.mjs`. Everything goes to downloads/japan/ (git-ignored).
// What is already there is not downloaded again. A run that stops can be started again and carries on.
// Sources:
//   the land ministry's list of lines and stations (N02), CC BY 4.0, credit: the ministry (MLIT, Kokudo Suuchi Joho)
//   OpenStreetMap tracks and station names through the Overpass server, ODbL, credit: OpenStreetMap contributors
//   prefecture outlines from smartnews-smri/japan-topography, free to use if the ministry is credited
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fetchTiles, ask, saveAtomic } from '../routes/overpass.mjs';
import { readOfficial, writeOfficialList, FOLDER } from './official.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DOWNLOADS = path.join(here, '..', '..', 'downloads', 'japan');
const ZIP = path.join(DOWNLOADS, 'N02-25_GML.zip');
const MINISTRY_PAGE = 'https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html';
const OUTLINES = 'https://raw.githubusercontent.com/smartnews-smri/japan-topography/main/data/municipality/geojson/s0010/prefectures.json';
const AGENT = 'rail-map-trial/0.1';

// Mapped tracks in one box; {{box}} is filled in for each box.
export const TRACKS = `[out:json][timeout:180];(
 way["railway"~"^(rail|subway|light_rail|tram|monorail|narrow_gauge|funicular|construction)$"][!"service"]({{box}});
 way["highway"="bus_guideway"]({{box}}););out tags geom;`;

// Stations in the whole country, for their names.
export const STATION_NAMES = `[out:json][timeout:240];
area["ISO3166-1"="JP"][admin_level=2]->.j;
(node["railway"~"^(station|halt|tram_stop)$"](area.j);
way["railway"~"^(station|halt)$"](area.j););
out tags center;`;

// Boxes of 2 degrees on a fixed grid, one for each that has a point of an official section in it.
export function boxesFor(sections, size = 2) {
  const cells = new Map();
  for (const s of sections) for (const [x, y] of s.points) {
    const cx = Math.floor(x / size), cy = Math.floor(y / size);
    cells.set(cx * 1000 + cy, [cx * size, cy * size, cx * size + size, cy * size + size]);
  }
  return [...cells.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// bsdtar, which unpacks zip files. On Windows the one in System32 is used, as Git's own tar cannot read zip.
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';

async function download(url, file) {
  const res = await fetch(url, { headers: { 'User-Agent': AGENT } });
  if (res.status !== 200) throw new Error(`${url}: status ${res.status}`);
  const text = await res.text();
  JSON.parse(text);
  saveAtomic(file, text);
}

async function main() {
  fs.mkdirSync(DOWNLOADS, { recursive: true });
  const say = text => console.log(text);

  const geojson = ['N02-25_RailroadSection.geojson', 'N02-25_Station.geojson'].map(f => `${FOLDER}/${f}`);
  if (!geojson.every(f => fs.existsSync(path.join(DOWNLOADS, f)))) {
    if (!fs.existsSync(ZIP)) {
      say(`The ministry's file is not here. Download "N02-25_GML.zip" (Railway data, 2025) by hand from\n  ${MINISTRY_PAGE}\nsave it as ${ZIP} and run this command again.`);
      process.exitCode = 1;
      return;
    }
    say('unpacking the ministry file');
    execFileSync(tar, ['-xf', ZIP, ...geojson], { cwd: DOWNLOADS });
  }
  const official = readOfficial(DOWNLOADS);
  writeOfficialList(official.stations, path.join(here, 'official.tsv'));
  say(`official list: ${official.sections.length} sections, ${official.stations.length} station records`);

  const outlines = path.join(DOWNLOADS, 'prefectures.json');
  if (!fs.existsSync(outlines)) { say('downloading prefecture outlines'); await download(OUTLINES, outlines); }

  const names = path.join(DOWNLOADS, 'station-names.json');
  if (!fs.existsSync(names)) { say('asking for station names'); saveAtomic(names, await ask(STATION_NAMES)); }

  const boxes = boxesFor(official.sections);
  say(`fetching tracks in ${boxes.length} boxes`);
  const { files, MB } = await fetchTiles({ query: TRACKS, boxes, folder: path.join(DOWNLOADS, 'tracks'), log: say });
  say(`tracks: ${files.length} files, ${MB.toFixed(1)} MB`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err.message); process.exitCode = 1; });
}
