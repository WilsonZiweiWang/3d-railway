// Fetches map data from an Overpass server, one file per box, and reads the files back as ways.
// A box is [west, south, east, north] in degrees. Points are [lon, lat].
import fs from 'node:fs';
import path from 'node:path';

export const SERVER = 'https://overpass-api.de/api/interpreter';
const AGENT = 'rail-map-trial/0.1';
const TRIES = 5;                                                // waits between tries: pause, 2 x pause, 4 x pause, 8 x pause
const SLOW = new Set([429, 502, 503, 504]);                     // the server is busy or down: just wait and ask again
const BAD_REMARK = /timed? ?out|out of memory|runtime error|too many/i;
const TILE = /^tile-.*\.json$/;

const sleep = seconds => seconds > 0 ? new Promise(done => setTimeout(done, seconds * 1000)) : Promise.resolve();
const MB = bytes => bytes / 1e6;
const name = ([w, s, e, n]) => `tile-${w}_${s}_${e}_${n}.json`;

// Overpass answers 200 even when it failed, so the body is checked: it must be JSON with elements and no remark about a timeout.
function checked(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(`the answer is not JSON: ${text.slice(0, 120).replace(/\s+/g, ' ')}`); }
  if (typeof data.remark === 'string' && BAD_REMARK.test(data.remark)) throw new Error(`the server says: ${data.remark}`);
  if (!Array.isArray(data.elements)) throw new Error('the answer has no elements');
  return text;
}

// Asks once, with up to 5 tries. Returns the text of a good answer; throws the last error if all tries fail.
export async function ask(query, { pause = 10, get = fetch } = {}) {
  let last;
  for (let t = 0; t < TRIES; t++) {
    if (t > 0) await sleep(pause * 2 ** (t - 1));
    try {
      const res = await get(SERVER, {
        method: 'POST',
        headers: { 'User-Agent': AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
      });
      if (res.status !== 200) { last = new Error(`status ${res.status}${SLOW.has(res.status) ? ' (busy)' : ''}`); continue; }
      return checked(await res.text());
    } catch (err) { last = err; }
  }
  throw last;
}

// Writes to a temporary name and renames when complete, so that a stopped run leaves no half file.
export function saveAtomic(file, text) {
  const temp = file + '.tmp';
  fs.writeFileSync(temp, text);
  fs.renameSync(temp, file);
}

const folderMB = folder => fs.readdirSync(folder).filter(f => TILE.test(f)).reduce((sum, f) => sum + MB(fs.statSync(path.join(folder, f)).size), 0);

const quarters = ([w, s, e, n]) => {
  const x = (w + e) / 2, y = (s + n) / 2;
  return [[w, s, x, y], [x, s, e, y], [w, y, x, n], [x, y, e, n]];
};

// One JSON file per box in `folder`; `{{box}}` in the query becomes south,west,north,east. Files already there are kept.
// A box that fails all its tries is split in four, unless it is already no wider than `smallest` degrees.
// Throws when the files in the folder together pass limitMB. Returns {files: names of all tiles, MB: their total size}.
export async function fetchTiles({ query, boxes, folder, pause = 10, limitMB = 150, get = fetch, smallest = 0.5, log = () => {} }) {
  fs.mkdirSync(folder, { recursive: true });
  for (const f of fs.readdirSync(folder)) if (f.endsWith('.tmp')) fs.rmSync(path.join(folder, f));
  const files = [], todo = boxes.slice();
  let asked = false;
  const total = () => folderMB(folder);
  const stop = () => { throw new Error(`stopped: the files in ${folder} are ${total().toFixed(1)} MB, past the limit of ${limitMB} MB`); };
  if (total() > limitMB) stop();
  while (todo.length) {
    const box = todo.shift(), file = name(box), full = path.join(folder, file);
    if (fs.existsSync(full)) { files.push(file); continue; }
    if (asked) await sleep(pause);
    asked = true;
    const [w, s, e, n] = box;
    try {
      saveAtomic(full, await ask(query.replaceAll('{{box}}', `${s},${w},${n},${e}`), { pause, get }));
    } catch (err) {
      if (e - w <= smallest) throw new Error(`box ${box.join(',')} keeps failing: ${err.message}`);
      log(`box ${box.join(',')} failed (${err.message}), splitting it in four`);
      todo.unshift(...quarters(box));
      continue;
    }
    files.push(file);
    log(`${file} saved, ${total().toFixed(1)} MB in all, ${todo.length} boxes to go`);
    if (total() > limitMB) stop();
  }
  return { files: files.sort(), MB: total() };
}

// All ways from the tiles in `folder`, each once: {id, tags, points}. A way that crosses two boxes is in both tiles;
// if the copies differ, the one with more points is kept. Ways come sorted by id.
export function readWays(folder) {
  const ways = new Map();
  for (const f of fs.readdirSync(folder).filter(f => TILE.test(f)).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'));
    for (const el of data.elements) {
      if (el.type !== 'way' || !el.geometry) continue;
      const points = el.geometry.filter(p => p).map(p => [p.lon, p.lat]);
      const old = ways.get(el.id);
      if (!old || points.length > old.points.length) ways.set(el.id, { id: el.id, tags: el.tags || {}, points });
    }
  }
  return [...ways.values()].sort((a, b) => a.id - b.id);
}
