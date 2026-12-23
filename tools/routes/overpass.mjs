// Fetches map data from an Overpass server, one file per box, and reads the files back as ways.
// A box is [west, south, east, north] in degrees. Points are [lon, lat].
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

export const SERVER = 'https://overpass-api.de/api/interpreter';
const AGENT = 'rail-map-trial/0.1';
const TRIES = 5;                                                // waits between tries: pause, 2 x pause, 4 x pause, 8 x pause
const SPLIT_WAIT = 80;                                          // seconds to wait after a box failed, before the first of its quarters is asked
const BAD_REMARK = /timed? ?out|out of memory|runtime error|too many/i;
const TILE = /^tile-.*\.json$/;

// The clock that every request goes by. `lastEnd` is when the last request to the server ended, so that all callers share one
// limiter: a request starts at least `pause` seconds after the one before. Tests give their own clock, which never waits.
export const realClock = { lastEnd: null, now: () => Date.now(), sleep: seconds => new Promise(done => setTimeout(done, seconds * 1000)) };

const MB = bytes => bytes / 1e6;
const name = ([w, s, e, n]) => `tile-${w}_${s}_${e}_${n}.json`;
const sizeOf = files => files.reduce((sum, f) => sum + (fs.existsSync(f) ? fs.statSync(f).size : 0), 0);

// Overpass answers 200 even when it failed, so the body is checked: it must be JSON with elements and no remark about a timeout.
// Returns the answer as compact JSON.
function checked(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(`the answer is not JSON: ${text.slice(0, 120).replace(/\s+/g, ' ')}`); }
  if (typeof data.remark === 'string' && BAD_REMARK.test(data.remark)) throw new Error(`the server says: ${data.remark}`);
  if (!Array.isArray(data.elements)) throw new Error('the answer has no elements');
  return JSON.stringify(data);
}

// Asks once, with up to 5 tries. Returns the answer as compact JSON text. A busy server (429, 5xx), a network error and
// a 200 answer that is really an error are tried again; any other status fails at once (the error has fatal = true).
// Every try starts at least `pause` seconds after the last request ended, and the tries after the first wait 1, 2, 4 and
// 8 times that. `first` is a longer wait for the first try, in seconds. `server` is the Overpass interpreter URL.
export async function ask(query, { pause = 10, get = fetch, clock = realClock, first = 0, server = SERVER } = {}) {
  let last;
  for (let t = 0; t < TRIES; t++) {
    const gap = Math.max(pause, t > 0 ? pause * 2 ** (t - 1) : first);
    if (clock.lastEnd !== null) {
      const wait = (clock.lastEnd + gap * 1000 - clock.now()) / 1000;
      if (wait > 0) await clock.sleep(wait);
    }
    try {
      const res = await get(server, {
        method: 'POST',
        headers: { 'User-Agent': AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
      });
      if (res.status !== 200) {
        const busy = res.status === 429 || res.status >= 500;
        throw Object.assign(new Error(`status ${res.status}${busy ? ' (busy)' : ''}`), { fatal: !busy });
      }
      return checked(await res.text());
    } catch (err) {
      if (err.fatal) throw err;
      last = err;
    } finally { clock.lastEnd = clock.now(); }
  }
  throw last;
}

// Writes to a temporary name and renames when complete, so that a stopped run leaves no half file.
export function saveAtomic(file, text) {
  const temp = file + '.tmp';
  fs.writeFileSync(temp, text);
  fs.renameSync(temp, file);
}

// Rewrites a JSON file as compact JSON, if it is not that already. Nothing may be lost: the file is replaced only if the
// parsed content is equal before and after. Returns whether it was rewritten.
export function compactFile(file) {
  const text = fs.readFileSync(file, 'utf8'), data = JSON.parse(text), compact = JSON.stringify(data);
  if (compact === text) return false;
  assert.deepStrictEqual(JSON.parse(compact), data);
  saveAtomic(file, compact);
  return true;
}

export const tileFiles = folder => fs.existsSync(folder) ? fs.readdirSync(folder).filter(f => TILE.test(f)).sort().map(f => path.join(folder, f)) : [];

const stopped = (kept, why, limitMB, missing) =>
  new Error(`stopped: ${MB(kept).toFixed(1)} MB are kept${why} the limit of ${+limitMB.toFixed(2)} MB; missing: ${missing.map(b => typeof b === 'string' ? b : `box ${b.join(',')}`).join(', ') || 'nothing'}`);

// Saves an answer, unless the files kept (`counted`) and this answer together would pass the limit. Then nothing is written
// and it throws, saying how much is kept and what `missing` lists (boxes, or texts).
export function keepWithin(file, text, { limitMB, counted, missing = [] }) {
  const kept = sizeOf(counted), size = Buffer.byteLength(text);
  if (kept + size > limitMB * 1e6) throw stopped(kept, `, and the next answer, ${MB(size).toFixed(1)} MB, would pass`, limitMB, missing);
  saveAtomic(file, text);
}

const quarters = ([w, s, e, n]) => {
  const x = (w + e) / 2, y = (s + n) / 2;
  return [[w, s, x, y], [x, s, e, y], [w, y, x, n], [x, y, e, n]];
};

// One compact JSON file per box in `folder`; `{{box}}` in the query becomes south,west,north,east. Files already there are kept,
// and rewritten as compact JSON if they are not. A box that fails all its tries is split in four, once: after SPLIT_WAIT seconds
// its quarters are asked, and a quarter that fails stops the run. If some quarters of a box are there, a rerun asks the others.
// The files in the folder and the `others` (paths of other files that count) must stay within limitMB; an answer that would
// pass it is not kept and the run stops. `keep` turns each answer (compact JSON text) into the text saved and counted; by default all of it.
// `server` is the Overpass interpreter URL. Returns {files: names of the tiles, MB: size of all tiles in the folder}.
export async function fetchTiles({ query, boxes, folder, pause = 10, limitMB = 200, others = [], get = fetch, clock = realClock, log = () => {}, keep = text => text, server = SERVER }) {
  fs.mkdirSync(folder, { recursive: true });
  for (const f of fs.readdirSync(folder)) if (f.endsWith('.tmp')) fs.rmSync(path.join(folder, f));
  for (const f of [...tileFiles(folder), ...others.filter(f => fs.existsSync(f))]) if (compactFile(f)) log(`${path.basename(f)} rewritten as compact JSON`);
  const counted = () => [...tileFiles(folder), ...others];
  const files = [], todo = boxes.map(box => ({ box }));
  const missing = () => todo.map(t => t.box);
  if (sizeOf(counted()) > limitMB * 1e6) throw stopped(sizeOf(counted()), ', which is past', limitMB, missing());
  while (todo.length) {
    const { box, parent, wait = 0 } = todo[0], file = name(box), full = path.join(folder, file);
    if (fs.existsSync(full)) { todo.shift(); files.push(file); continue; }
    const parts = quarters(box);
    if (!parent && parts.some(q => fs.existsSync(path.join(folder, name(q))))) {
      todo.splice(0, 1, ...parts.map(q => ({ box: q, parent: box })));
      continue;
    }
    const [w, s, e, n] = box;
    let text;
    try {
      text = await ask(query.replaceAll('{{box}}', `${s},${w},${n},${e}`), { pause, get, clock, first: wait, server });
    } catch (err) {
      if (err.fatal) throw err;
      if (parent) throw new Error(`quarter ${box.join(',')} of box ${parent.join(',')} keeps failing: ${err.message}`);
      log(`box ${box.join(',')} failed (${err.message}), splitting it in four`);
      todo.splice(0, 1, ...parts.map((q, i) => ({ box: q, parent: box, wait: i === 0 ? SPLIT_WAIT : 0 })));
      continue;
    }
    keepWithin(full, keep(text), { limitMB, counted: counted(), missing: missing() });
    todo.shift();
    files.push(file);
    log(`${file} saved, ${MB(sizeOf(counted())).toFixed(1)} MB in all, ${todo.length} boxes to go`);
  }
  return { files: files.sort(), MB: MB(sizeOf(tileFiles(folder))) };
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
