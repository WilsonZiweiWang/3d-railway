// Checks the map and language files listed in js/maps.js. Run with: node tests/check-data.mjs
// Errors (exit code 1): broken structure, missing values, unknown keys, bad routes, missing or broken files.
// Warnings: map text with no translation in a language that the map lists, and shared text or a map name
// that a lang/<id>.js lacks.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { nearest } from '../tools/routes/geo.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({ URLSearchParams });
const run = (file, name) => vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: name });
run(path.join(root, 'js/maps.js'), 'js/maps.js');
vm.runInContext('globalThis.R = RailMaps', ctx);
const R = ctx.R;

const own = (o, k) => o != null && typeof o === 'object' && Object.hasOwn(o, k);
const TYPES = ['hsr', 'icr', 'cr', 'uc'], BECOMES = ['hsr', 'icr', 'cr', 'met'], LAYERS = ['icr', 'cr'], STOP_METRES = 50;
const SUBS = { icr: ['i', 's'], cr: ['f', 'c'] };
const text = x => typeof x === 'string' && x !== '';
const hex = x => typeof x === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(x);
const object = x => x !== null && typeof x === 'object';
const number = x => typeof x === 'number' && !Number.isNaN(x);
const lonLat = (lon, lat) => Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 90;

// Returns {errors, warnings}. texts: {languageId: tables with the shared ui merged in} for the languages the map lists.
export function checkMap(country, id, texts) {
  const errors = [], warnings = [];
  const err = m => errors.push(m);
  const where = (label, a) => label + (a ? ' [' + a.join(', ') + ']' : '');
  const coord = (label, p) => { if (!Array.isArray(p) || !lonLat(p[0], p[1])) err(where(label + ': longitude or latitude is missing or out of range', p)); };
  const unit = country.outlineUnit === undefined ? 100 : country.outlineUnit;
  // An encoded string (land, border or province outline): reports the first point out of range.
  const encoded = (label, s) => {
    if (typeof s !== 'string') return err(label + ': is not text');
    const pts = R.decodeBorder(s, Number.isInteger(unit) && unit > 0 ? unit : 100);
    if (!pts.length) err(label + ': has no points');
    else if (!pts.every(p => lonLat(p[0], p[1]))) err(label + ': a point is out of range or not a number');
  };

  const finite = (label, x) => { if (!Number.isFinite(x)) err(label + ' is missing or not a number'); };
  const named = (label, x) => { if (!text(x)) err(label + ' is missing or not text'); };
  // Reports the entries that aren't objects and returns the rest, so that the checks below can read their fields.
  const objects = (label, entries) => entries.filter(([k, x]) => { if (!object(x)) err(label + ' ' + k + ': is not an object'); return object(x); });

  if (country.id !== id) err('id "' + country.id + '" differs from the list entry "' + id + '"');
  named('title', country.title);
  if (country.outlineUnit !== undefined && !(Number.isInteger(country.outlineUnit) && country.outlineUnit > 0)) err('outlineUnit is not a whole number above zero');
  if (country.footer !== undefined && !text(country.footer)) err('footer is not text');
  const layers = object(country.layers) && !Array.isArray(country.layers) ? country.layers : {};
  if (country.layers !== undefined && layers !== country.layers) err('layers is not an object');
  else for (const [k, l] of Object.entries(layers)) {
    if (!LAYERS.includes(k)) err('layers: "' + k + '" is not one of ' + LAYERS.join(', '));
    else if (!object(l) || !text(l.name) || !text(l.kind)) err('layers.' + k + ': needs name and kind, both text');
  }

  const places = country.places || {}, systems = country.systems || {};
  const systemList = objects('system', Object.entries(systems));
  const regions = objects('region', (country.regions || []).map((r, i) => [i + 1, r])).map(([, r]) => r);
  const areaList = objects('area', ((country.areas && country.areas.list) || []).map((a, i) => [i + 1, a])).map(([, a]) => a);
  const lines = objects('line', (country.lines || []).map((l, i) => [i + 1, l]));

  const view = country.view || {}, whole = view.whole || {}, start = view.start || {};
  coord('view.origin', view.origin);
  for (const k of ['scale', 'grid']) if (!Array.isArray(view[k]) || !Number.isFinite(view[k][0]) || !Number.isFinite(view[k][1])) err('view.' + k + ': expected two numbers');
  coord('view.whole.at', whole.at);
  finite('view.whole.distance', whole.distance); finite('view.whole.tilt', whole.tilt);
  finite('view.start.height', start.height); finite('view.start.back', start.back);
  if (view.detail !== undefined && !(Number.isFinite(view.detail) && view.detail > 0)) err('view.detail is not a number above zero');
  if (view.near !== undefined) {
    if (!object(view.near)) err('view.near is not an object');
    else for (const k of ['r1', 'r2', 'r3', 'dots']) if (view.near[k] !== undefined && !(number(view.near[k]) && view.near[k] >= 0)) err('view.near.' + k + ' is not a number of zero or more');
  }
  for (const [k, p] of Object.entries(places)) {
    // The page skips a place with an empty name, so only a named place needs a numeric rank.
    if (!Array.isArray(p) || typeof p[2] !== 'string' || (p[3] !== undefined && !Number.isFinite(p[3])) || (p[2] !== '' && p[3] === undefined)) err('place ' + k + ': expected [lon, lat, name, rank] (rank may be left out when the name is empty)');
    else coord('place ' + k, p);
  }
  for (const [k, s] of systemList) {
    const label = 'system ' + k;
    named(label + ': city', s.city); named(label + ': name', s.name);
    if (!hex(s.color)) err(label + ': color "' + s.color + '" is not a hex colour such as #ffc44d');
    coord(label + ' at', s.at); finite(label + ': distance', s.distance);
  }
  for (const r of regions) {
    const label = 'region ' + r.id;
    named(label + ': name', r.name); coord(label + ' at', r.at); finite(label + ': distance', r.distance); finite(label + ': tilt', r.tilt);
  }
  for (const a of areaList) {
    const label = 'area ' + a.name, b = a.box;
    named(label + ': name', a.name);
    if (!Array.isArray(b) || b.length !== 4 || !lonLat(b[0], b[1]) || !lonLat(b[2], b[3])) err(label + ': box: expected [west, south, east, north]');
    if (a.labelAt) coord(label + ' labelAt', a.labelAt);
    if (!Array.isArray(a.outlines) || !a.outlines.length) err(label + ': needs a list of outlines');
    else a.outlines.forEach((s, i) => encoded(label + ' outline ' + (i + 1), s));
  }
  (country.land || []).forEach((s, i) => encoded('land ' + (i + 1), s));
  (country.borders || []).forEach((s, i) => encoded('border ' + (i + 1), s));
  for (const overlay of country.landOverlays ?? []) {
    named('land overlay name', overlay.name);
    coord('land overlay label', overlay.at);
    if (!hex(overlay.color)) err('land overlay color is not a hex colour');
    encoded('land overlay ring', overlay.ring);
  }

  // One encoded path: whole numbers that decode to at least two different points in range.
  const route = (at, piece) => {
    const error = R.pathError(piece);
    if (error) err(at + ' ' + error);
  };
  if (country.tracks !== undefined && !Array.isArray(country.tracks)) err('tracks is not a list');
  const tracks = Array.isArray(country.tracks) ? country.tracks : [], used = new Set();
  tracks.forEach((s, i) => { if (typeof s !== 'string') err('track ' + i + ' is not text'); else route('track ' + i, s); });

  if (country.insets !== undefined && !Array.isArray(country.insets)) err('insets is not a list');
  const insets = objects('insets', (Array.isArray(country.insets) ? country.insets : []).map((x, i) => [i + 1, x])).map(([n, x]) => {
    const b = x.box;
    named('insets ' + n + ': name', x.name);
    if (!Array.isArray(b) || b.length !== 4 || !lonLat(b[0], b[1]) || !lonLat(b[2], b[3]) || !(b[0] < b[2] && b[1] < b[3]))
      err('insets ' + n + ': box: expected [west, south, east, north]');
    return x;
  });
  if (country.stationNames !== undefined && country.stationNames !== 'en') err('stationNames is not "en"');

  const names = new Set();
  if (!(country.lines || []).length) err('there are no lines');
  lines.forEach(([n, line]) => {
    const label = 'line ' + n + (text(line.name) ? ' "' + line.name + '"' : '');
    if (!text(line.name)) err(label + ': has no name');
    // Several systems may each have a Red Line, as the page names the system too. Any other name is there once.
    const unique = (own(systems, line.type) ? line.type : '') + '\n' + line.name;
    if (names.has(unique)) err(label + ': duplicate name');
    names.add(unique);

    if (!TYPES.includes(line.type) && !own(systems, line.type)) err(label + ': unknown type "' + line.type + '"');
    if (own(SUBS, line.type) && !own(layers, line.type) && !SUBS[line.type].includes(line.sub)) err(label + ': ' + line.type + ' needs sub ' + SUBS[line.type].map(s => '"' + s + '"').join(' or '));
    if (line.type === 'uc') {
      const b = line.building;
      if (!b || !hex(b.color) || !text(b.kind) || !text(b.short) || !BECOMES.includes(b.becomes))
        err(label + ': an unfinished line needs building with color (a hex colour such as #22d3ee), kind, short and becomes (' + BECOMES.join(', ') + ')');
    }

    if (line.recent !== undefined && typeof line.recent !== 'boolean') err(label + ': recent is not true or false');
    if (line.shares !== undefined) {
      if (!Array.isArray(line.shares) || !line.shares.every(text)) err(label + ': shares is not a list of line names');
      else for (const name of line.shares) {
        if (name === line.name || !(country.lines || []).some(other => other && other.name === name))
          err(label + ': shares unknown line "' + name + '"');
      }
    }

    const hasPoints = line.points !== undefined, hasPath = line.path !== undefined;
    if (hasPoints === hasPath) return err(label + ': needs exactly one of points and path');
    let readable = true;    // false when a route field is the wrong kind of value, so stopsOf can't be used
    if (hasPoints) {
      if (!Array.isArray(line.points)) return err(label + ': points is not a list');
      if (line.points.length < 2) err(label + ': points needs at least two entries');
      line.points.forEach(p => { if (typeof p !== 'string') coord(label + ' point', p); });
    } else {
      const raw = line.path, pieces = typeof raw === 'string' ? [raw] : raw;
      if (!Array.isArray(pieces) || !pieces.length) { err(label + ': path is not text or a list of text and track numbers'); readable = false; }
      else {
        const mine = new Set();    // the shared tracks this line has used so far
        pieces.forEach((piece, i) => {
          const at = label + (pieces.length > 1 ? ' path piece ' + (i + 1) : ' path');
          if (typeof piece === 'string') return route(at, piece);
          if (typeof piece !== 'number') { readable = false; return err(at + ' is not text or a track number'); }
          if (!Number.isInteger(piece) || piece < 0 || piece >= tracks.length) { readable = false; return err(at + ': there is no track ' + piece); }
          if (mine.has(piece)) err(at + ': uses track ' + piece + ' twice');
          mine.add(piece); used.add(piece);
          if (typeof tracks[piece] !== 'string') readable = false;    // already reported with the track
        });
      }
      if (line.stops !== undefined && !Array.isArray(line.stops)) { err(label + ': stops is not a list'); readable = false; }
      else for (const s of line.stops || []) {
        const ok = typeof s === 'string' || (Array.isArray(s) && s.length === 3 && typeof s[0] === 'string');
        if (!ok) { err(label + ': each of stops must be a place key or [key, lon, lat]'); readable = false; }
      }
    }
    if (readable) for (const k of R.stopsOf(line)) if (!own(places, k)) err(label + ': unknown place "' + k + '"');
    if (readable && hasPath) {
      const pieces = R.piecesOf(line, country);
      const shared = (Array.isArray(line.shares) ? line.shares : []).flatMap(name => {
        const other = (country.lines || []).find(candidate => candidate && candidate.name === name);
        if (!other || other.path === undefined) return [];
        // The other line's own errors are reported with it. Here its unreadable entries are left out.
        return R.piecesOf({ path: [other.path].flat().filter(p => typeof p === 'string' || typeof tracks[p] === 'string') }, country);
      });
      const routes = [...pieces, ...shared];
      if (pieces.every(piece => piece.every(p => lonLat(p[0], p[1])))) for (const stop of line.stops || []) {
        const k = Array.isArray(stop) ? stop[0] : stop, at = own(places, k) ? R.stopAt(stop, places) : null;
        if (!at) continue;
        if (!lonLat(at[0], at[1])) { err(label + ': stop "' + k + '" has a longitude or latitude out of range'); continue; }
        const away = Math.min(...routes.map(piece => nearest(at, piece).metres));
        if (away > STOP_METRES) err(label + ': stop "' + k + '" is ' + Math.round(away) + ' m from the line (the most is ' + STOP_METRES + ' m); give its own position as [key, lon, lat]');
      }
    }
  });

  tracks.forEach((_, i) => { if (!used.has(i)) err('track ' + i + ' is not used by any line'); });

  const areaNames = areaList.map(a => a.name), regionIds = regions.map(r => r.id);
  for (const [key, rows] of Object.entries(country.figures || {})) {
    const ok = key === 'all' || regionIds.includes(key) || (key.startsWith('p-') && areaNames.includes(key.slice(2))) || (key.startsWith('c-') && own(systems, key.slice(2)));
    if (!ok) err('figure key "' + key + '" is not all, a region id, p-<area name> or c-<system key>');
    const row = r => Array.isArray(r) && r.length === 3 && text(r[0]) && text(r[2]) && (['pink', 'sky'].includes(r[1]) || own(systems, r[1]));
    if (!Array.isArray(rows) || !rows.every(row)) err('figures "' + key + '": expected a list of [value, colour, text], with pink, sky or a system key as the colour');
  }

  // Text that needs a translation in every language the map lists. Each entry: [table, English text, what it is].
  const needs = [];
  const need = (table, t, what) => { if (text(t)) needs.push([table, t, what]); };
  // A map with English station names asks for no station names. City names are still translated.
  const needPlace = t => { if (country.stationNames !== 'en') need('places', t, 'place'); };
  for (const p of Object.values(places)) needPlace(p && p[2]);
  for (const [, s] of systemList) { need('systems', s.name, 'system'); need('places', s.city, 'place'); }
  for (const x of insets) need('ui', x.name, 'inset name');
  for (const x of country.landOverlays ?? []) need('ui', x.name, 'land overlay name');
  for (const [, l] of lines) {
    need('lines', l.name, 'line'); need('notes', l.note, 'note');
    if (l.building) { need('ui', l.building.kind, 'kind'); need('short', l.building.short, 'short label'); }
  }
  for (const a of areaList) need('areas', a.name, 'area');
  for (const f of Object.values(country.figures || {})) for (const row of Array.isArray(f) ? f : []) need('figures', row && row[2], 'figure text');
  for (const r of regions) need('ui', r.name, 'region');
  for (const l of Object.values(layers)) if (object(l)) { need('ui', l.name, 'layer name'); need('ui', l.kind, 'layer kind'); }
  if (country.areas) { need('ui', country.areas.label, 'areas label'); need('ui', country.areas.aria, 'areas aria'); }
  need('ui', country.title, 'title'); need('ui', country.subtitle, 'subtitle'); need('ui', country.asOf, 'asOf');

  for (const [lang, t] of Object.entries(texts || {})) {
    const seen = new Set();
    for (const [table, english, what] of needs) {
      if (own(t[table], english) && text(t[table][english]) || seen.has(table + '\n' + english)) continue;
      seen.add(table + '\n' + english);
      warnings.push(lang + ': no translation of ' + what + ' "' + english + '"');
    }
    for (const part of ['about', 'sources', 'footer']) if (text(country[part]) && !text(t[part])) warnings.push(lang + ': no ' + part + ' text');
  }
  return { errors, warnings };
}

// Checks the shared language files. Returns {errors, warnings}.
// records: {languageId: record}. maps: the list in js/maps.js.
export function checkLanguages(records, maps) {
  const errors = [], warnings = [];
  const isLocale = x => { try { return text(x) && Intl.getCanonicalLocales(x).length === 1; } catch { return false; } };
  for (const [id, r] of Object.entries(records)) {
    const err = m => errors.push('lang/' + id + '.js: ' + m);
    if (!text(r.html)) err('html is missing or not text');
    if (!isLocale(r.locale)) err('locale is missing or not a valid language tag');
    for (const k of ['value', 'lineCount', 'systemCount']) if (typeof r[k] !== 'function') err(k + ' is missing or not a function');
  }
  // English needs no translations. The others should have every map's name, and the shared text that any of them has.
  const translated = Object.entries(records).filter(([id]) => id !== 'en'), mapNames = new Set(maps.map(m => m.name)), shortNames = new Set(maps.map(m => m.short).filter(text));
  const shared = new Set(translated.flatMap(([, r]) => Object.keys(r.ui || {})).filter(k => !mapNames.has(k) && !shortNames.has(k)));
  for (const [id, r] of translated) {
    const lacks = k => !(own(r.ui, k) && text(r.ui[k]));
    for (const k of mapNames) if (lacks(k)) warnings.push('lang/' + id + '.js: no translation of map name "' + k + '"');
    for (const k of shortNames) if (lacks(k)) warnings.push('lang/' + id + '.js: no translation of map short name "' + k + '"');
    for (const k of shared) if (lacks(k)) warnings.push('lang/' + id + '.js: no translation of "' + k + '"');
  }
  return { errors, warnings };
}

// ---- command line ----

// Runs a script of the site in the shared context. Returns an error message or null.
function load(file, registered) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) return file + ': file is missing';
  try { run(full, file); } catch (e) { return file + ': ' + (e && e.message || e); }
  return registered() ? null : file + ': loaded but did not register anything';
}

export function loadMap(map) {
  const error = load(map.folder + '/map.js', () => R.get(map.id));
  if (error || !map.routeFile) return error;
  return load(map.routeFile, () => R.hasRoutes(map.id));
}

function main() {
  const errors = [], info = [], warned = new Map();
  const report = (prefix, list) => list.forEach(m => console.log(prefix + m));

  const tried = new Set();
  const loadLanguage = id => {
    if (!tried.has(id)) { tried.add(id); const e = load('lang/' + id + '.js', () => R.language(id)); if (e) errors.push(e); }
    return R.language(id);
  };
  const records = Object.fromEntries(R.languages.map(l => [l.id, loadLanguage(l.id)]).filter(([, r]) => r));
  const shared = checkLanguages(records, R.maps);
  errors.push(...shared.errors);
  report('warning: ', shared.warnings);

  for (const map of R.maps) {
    const e = loadMap(map);
    if (e) { errors.push(e); continue; }
    const texts = {};
    for (const lang of map.languages) {
      if (!R.languages.some(l => l.id === lang)) { errors.push(map.id + ': lists language "' + lang + '", which is not in the language list'); continue; }
      const f = load(map.folder + '/' + lang + '.js', () => R.text(map.id, lang));
      if (f) { errors.push(f); continue; }
      const shared = loadLanguage(lang);
      texts[lang] = { ...R.text(map.id, lang), ui: { ...(shared && shared.ui), ...R.text(map.id, lang).ui } };
    }
    for (const l of R.languages) if (l.id !== 'en' && !map.languages.includes(l.id)) info.push(map.id + ': no ' + l.id + ' text yet (shown in English)');
    const r = checkMap(R.get(map.id), map.id, texts);
    errors.push(...r.errors.map(m => map.id + ': ' + m));
    for (const lang of Object.keys(texts)) warned.set(map.id + ' ' + lang, 0);
    for (const w of r.warnings) { const k = map.id + ' ' + w.split(':')[0]; warned.set(k, (warned.get(k) || 0) + 1); }
    report('warning: ' + map.id + ': ', r.warnings);
  }

  report('info: ', info);
  report('error: ', errors);
  for (const [k, n] of warned) console.log(k + ': ' + n + ' missing translation' + (n === 1 ? '' : 's'));
  console.log(errors.length ? errors.length + ' error' + (errors.length === 1 ? '' : 's') : 'no errors');
  process.exitCode = errors.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
