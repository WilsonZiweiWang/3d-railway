// Checks the map and language files listed in js/maps.js. Run with: node tests/check-data.mjs
// Errors (exit code 1): broken structure, unknown keys, bad routes, missing or broken files.
// Warnings: text with no translation in a language that the map lists.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({ URLSearchParams });
const run = (file, name) => vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: name });
run(path.join(root, 'js/maps.js'), 'js/maps.js');
vm.runInContext('globalThis.R = RailMaps', ctx);
const R = ctx.R;

const own = (o, k) => o != null && typeof o === 'object' && Object.hasOwn(o, k);
const TYPES = ['hsr', 'icr', 'cr', 'uc'], BECOMES = ['hsr', 'icr', 'cr'];
const SUBS = { icr: ['i', 's'], cr: ['f', 'c'] };
const text = x => typeof x === 'string' && x !== '';
const lonLat = (lon, lat) => Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 90;

// Returns {errors, warnings}. texts: {languageId: tables with the shared ui merged in} for the languages the map lists.
export function checkMap(country, id, texts) {
  const errors = [], warnings = [];
  const err = m => errors.push(m);
  const where = (label, a) => label + (a ? ' [' + a.join(', ') + ']' : '');
  const coord = (label, p) => { if (!Array.isArray(p) || !lonLat(p[0], p[1])) err(where(label + ': longitude or latitude is missing or out of range', p)); };
  // An encoded string (land, border or province outline): reports the first point out of range.
  const encoded = (label, s) => {
    if (typeof s !== 'string') return err(label + ': is not text');
    const pts = R.decodeBorder(s);
    if (!pts.length) err(label + ': has no points');
    else if (!pts.every(p => lonLat(p[0], p[1]))) err(label + ': a point is out of range or not a number');
  };

  if (country.id !== id) err('id "' + country.id + '" differs from the list entry "' + id + '"');

  const places = country.places || {}, systems = country.systems || {}, regions = country.regions || [];
  const areaList = (country.areas && country.areas.list) || [];

  coord('view.origin', country.view && country.view.origin);
  coord('view.whole.at', country.view && country.view.whole && country.view.whole.at);
  for (const [k, p] of Object.entries(places)) {
    // The page skips a place with an empty name, so only a named place needs a numeric rank.
    if (!Array.isArray(p) || typeof p[2] !== 'string' || (p[3] !== undefined && typeof p[3] !== 'number') || (p[2] !== '' && p[3] === undefined)) err('place ' + k + ': expected [lon, lat, name, rank] (rank may be left out when the name is empty)');
    else coord('place ' + k, p);
  }
  for (const [k, s] of Object.entries(systems)) coord('system ' + k + ' at', s.at);
  for (const r of regions) coord('region ' + r.id + ' at', r.at);
  for (const a of areaList) {
    if (a.labelAt) coord('area ' + a.name + ' labelAt', a.labelAt);
    (a.outlines || []).forEach((s, i) => encoded('area ' + a.name + ' outline ' + (i + 1), s));
  }
  (country.land || []).forEach((s, i) => encoded('land ' + (i + 1), s));
  (country.borders || []).forEach((s, i) => encoded('border ' + (i + 1), s));

  const names = new Set();
  (country.lines || []).forEach((line, i) => {
    const label = 'line ' + (i + 1) + (text(line.name) ? ' "' + line.name + '"' : '');
    if (names.has(line.name)) err(label + ': duplicate name');
    names.add(line.name);

    if (!TYPES.includes(line.type) && !own(systems, line.type)) err(label + ': unknown type "' + line.type + '"');
    if (own(SUBS, line.type) && !SUBS[line.type].includes(line.sub)) err(label + ': ' + line.type + ' needs sub ' + SUBS[line.type].map(s => '"' + s + '"').join(' or '));
    if (line.type === 'uc') {
      const b = line.building;
      if (!b || !text(b.color) || !text(b.kind) || !text(b.short) || !BECOMES.includes(b.becomes))
        err(label + ': an unfinished line needs building with color, kind, short and becomes (' + BECOMES.join(', ') + ')');
    }

    const hasPoints = line.points !== undefined, hasPath = line.path !== undefined;
    if (hasPoints === hasPath) return err(label + ': needs exactly one of points and path');
    let readable = true;    // false when a route field is the wrong kind of value, so stopsOf can't be used
    if (hasPoints) {
      if (!Array.isArray(line.points)) return err(label + ': points is not a list');
      if (line.points.length < 2) err(label + ': points needs at least two entries');
      line.points.forEach(p => { if (typeof p !== 'string') coord(label + ' point', p); });
    } else {
      const raw = line.path;
      if (typeof raw !== 'string') { err(label + ': path is not text'); readable = false; }
      else {
        const parts = raw.split(',');
        if (!parts.every(s => /^-?\d+$/.test(s))) err(label + ': path must be whole numbers separated by commas');
        else if (parts.length % 2) err(label + ': path has an odd count of numbers (' + parts.length + ')');
        else {
          const pts = R.decodePath(raw);
          if (new Set(pts.map(p => p.join(','))).size < 2) err(label + ': path needs at least two different points');
          else if (!pts.every(p => lonLat(p[0], p[1]))) err(label + ': a point of the path is out of range');
        }
      }
      if (line.stops !== undefined && !Array.isArray(line.stops)) { err(label + ': stops is not a list'); readable = false; }
    }
    if (readable) for (const k of R.stopsOf(line)) if (!own(places, k)) err(label + ': unknown place "' + k + '"');
  });

  const areaNames = areaList.map(a => a.name), regionIds = regions.map(r => r.id);
  for (const key of Object.keys(country.figures || {})) {
    const ok = key === 'all' || regionIds.includes(key) || (key.startsWith('p-') && areaNames.includes(key.slice(2))) || (key.startsWith('c-') && own(systems, key.slice(2)));
    if (!ok) err('figure key "' + key + '" is not all, a region id, p-<area name> or c-<system key>');
  }

  // Text that needs a translation in every language the map lists. Each entry: [table, English text, what it is].
  const needs = [];
  const need = (table, t, what) => { if (text(t)) needs.push([table, t, what]); };
  for (const p of Object.values(places)) need('places', p && p[2], 'place');
  for (const s of Object.values(systems)) { need('systems', s.name, 'system'); need('places', s.city, 'place'); }
  for (const l of country.lines || []) {
    need('lines', l.name, 'line'); need('notes', l.note, 'note');
    if (l.building) { need('ui', l.building.kind, 'kind'); need('short', l.building.short, 'short label'); }
  }
  for (const a of areaList) need('areas', a.name, 'area');
  for (const f of Object.values(country.figures || {})) for (const row of Array.isArray(f) ? f : []) need('figures', row[2], 'figure text');
  for (const r of regions) need('ui', r.name, 'region');
  need('ui', country.title, 'title'); need('ui', country.subtitle, 'subtitle'); need('ui', country.asOf, 'asOf');

  for (const [lang, t] of Object.entries(texts || {})) {
    const seen = new Set();
    for (const [table, english, what] of needs) {
      const found = own(t[table], english) && text(t[table][english]) || (table === 'systems' && own(t.ui, english) && text(t.ui[english]));
      if (found || seen.has(table + '\n' + english)) continue;
      seen.add(table + '\n' + english);
      warnings.push(lang + ': no translation of ' + what + ' "' + english + '"');
    }
    for (const part of ['about', 'sources']) if (text(country[part]) && !text(t[part])) warnings.push(lang + ': no ' + part + ' text');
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

function main() {
  const errors = [], info = [], warned = new Map();
  const report = (prefix, list) => list.forEach(m => console.log(prefix + m));

  const tried = new Set();
  const loadLanguage = id => {
    if (!tried.has(id)) { tried.add(id); const e = load('lang/' + id + '.js', () => R.language(id)); if (e) errors.push(e); }
    return R.language(id);
  };
  for (const l of R.languages) loadLanguage(l.id);

  for (const map of R.maps) {
    const e = load(map.folder + '/map.js', () => R.get(map.id));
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
