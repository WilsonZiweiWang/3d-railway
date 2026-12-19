import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm';
const ctx = vm.createContext({ URLSearchParams });
vm.runInContext(fs.readFileSync(new URL('../js/maps.js', import.meta.url), 'utf8') + ';globalThis.R=RailMaps', ctx);
const R = ctx.R, plain = x => JSON.parse(JSON.stringify(x));
const two = [{ id: 'china' }, { id: 'japan' }];

test('choose picks a listed map', () => assert.equal(R.choose('?map=japan', two).id, 'japan'));
test('choose falls back to the first map', () => {
  for (const s of ['', '?map=', '?map=CHINA', '?map=__proto__', '?map=constructor', '?map=nowhere', '?x=1'])
    assert.equal(R.choose(s, two).id, 'china', s);
});
test('get ignores inherited names', () => assert.equal(R.get('constructor'), undefined));
test('chooseLanguage', () => {
  const l = [{ id: 'en' }, { id: 'zh' }, { id: 'ja' }];
  for (const [saved, browser, want] of [['ja', 'zh-CN', 'ja'], [null, 'zh-TW', 'zh'], [null, 'ja-JP', 'ja'], [null, 'JA', 'ja'],
    [null, 'fr-CA', 'en'], [null, '', 'en'], ['xx', 'ja', 'ja'], ['constructor', 'fr', 'en']])
    assert.equal(R.chooseLanguage(saved, browser, l), want, saved + '/' + browser);
});
test('filesFor asks only for files that exist', () => {
  const m = { id: 'china', folder: 'data/china', languages: ['zh'] };
  assert.deepEqual(plain(R.filesFor(m, 'zh')), ['lang/zh.js', 'data/china/zh.js']);
  assert.deepEqual(plain(R.filesFor(m, 'ja')), ['lang/ja.js']);
  assert.deepEqual(plain(R.filesFor(m, 'en')), []);
});
test('decodeBorder', () => assert.deepEqual(plain(R.decodeBorder('12044,2244,20,-20')), [[120.44, 22.44], [120.64, 22.24]]));
test('decodePath', () => assert.deepEqual(plain(R.decodePath('13976710,3568120,-10,5')), [[139.7671, 35.6812], [139.767, 35.68125]]));
test('track follows corners by length', () => {
  const t = R.makeTrack([[0, 0], [3, 0], [3, 1]]);
  assert.equal(t.length, 4); assert.deepEqual(plain(t.at(.75)), [3, 0]); assert.deepEqual(plain(t.at(9)), [3, 1]);
  assert.deepEqual(plain(t.even(4)), [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]]);
});
test('track gives the running length at each point', () => {
  assert.deepEqual(plain(R.makeTrack([[0, 0], [3, 0], [3, 1]]).lengths), [0, 3, 4]);
  assert.deepEqual(plain(R.makeTrack([[0, 0], [1, 0], [1, 1], [0, 1]], true).lengths), [0, 1, 2, 3, 4]);
});
test('closed track returns to the start', () => assert.equal(R.makeTrack([[0, 0], [1, 0], [1, 1], [0, 1]], true).length, 4));
test('repeated points never give NaN', () => {
  assert.deepEqual(plain(R.makeTrack([[2, 2], [2, 2]]).at(.5)), [2, 2]);
  assert.deepEqual(plain(R.makeTrack([[0, 0], [0, 0], [2, 0]]).at(.5)), [1, 0]);
});
test('stopsOf', () => {
  assert.deepEqual(plain(R.stopsOf({ points: ['a', [1, 2], 'b'] })), ['a', 'b']);
  assert.deepEqual(plain(R.stopsOf({ path: '1,2,3,4', stops: ['c'] })), ['c']);
  assert.deepEqual(plain(R.stopsOf({ path: '1,2,3,4' })), []);
});

// ---- check-data: checkMap ----
import { checkMap } from './check-data.mjs';
const words = () => ({ places: { A: '甲', B: '乙' }, lines: { L: '線' }, ui: { T: '題', S: '副', A: '現在' } });
const ok = () => ({ id: 't', title: 'T', subtitle: 'S', asOf: 'A', view: { origin: [0, 0], scale: [100, 100], whole: { at: [0, 0], distance: 500, tilt: .5 }, start: { height: 500, back: 300 } },
  regions: [], areas: { label: '', aria: '', list: [] }, land: [], borders: [], places: { a: [0, 0, 'A', 0], b: [1, 1, 'B', 1] }, systems: {},
  lines: [{ type: 'hsr', name: 'L', note: '', points: ['a', 'b'] }], figures: {}, about: '', sources: '' });
test('a valid country has no messages', () => assert.deepEqual(checkMap(ok(), 't', { zh: words(), ja: words() }), { errors: [], warnings: [] }));
const bad = (name, change) => test('rejects ' + name, () => { const c = ok(); change(c); assert.ok(checkMap(c, 't', {}).errors.length); });
const good = (name, change) => test('accepts ' + name, () => { const c = ok(); change(c); assert.deepEqual(checkMap(c, 't', {}), { errors: [], warnings: [] }); });
bad('wrong id', c => c.id = 'x');
bad('unknown type', c => c.lines[0].type = 'tram');
bad('unknown place', c => c.lines[0].points.push('zz'));
bad('unknown stop', c => { c.lines[0] = { type: 'hsr', name: 'L', note: '', path: '0,0,100,100', stops: ['zz'] }; });
bad('points and path together', c => c.lines[0].path = '0,0,1,1');
bad('neither points nor path', c => delete c.lines[0].points);
for (const p of ['', '0,0', '0,0,1', '0,0,x,1', '0,0,1.5,1', '0,0,0,0']) bad('path "' + p + '"', c => { c.lines[0] = { type: 'hsr', name: 'L', note: '', path: p }; });
bad('a single point', c => c.lines[0].points = ['a']);
bad('missing sub-type', c => c.lines[0].type = 'icr');
bad('bad sub-type', c => { c.lines[0].type = 'cr'; c.lines[0].sub = 's'; });
bad('unfinished line without details', c => c.lines[0].type = 'uc');
bad('unfinished line with half the details', c => { c.lines[0].type = 'uc'; c.lines[0].building = { color: '#fff', kind: 'HSR', short: 'X' }; });
bad('duplicate name', c => c.lines.push({ ...c.lines[0] }));
bad('unknown figure key', c => c.figures['c-zz'] = []);
bad('figure key for a missing area', c => c.figures['p-Nowhere'] = []);
bad('longitude out of range', c => c.places.a[0] = 181);
bad('latitude out of range', c => c.places.a[1] = -91);
bad('coordinate pair out of range', c => c.lines[0].points.push([0, 95]));
bad('path out of range', c => { c.lines[0] = { type: 'hsr', name: 'L', note: '', path: '18100000,0,100,100' }; });
bad('border out of range', c => c.land = ['0,0,100,100,0,9500000']);
bad('type that only inherits', c => c.lines[0].type = 'constructor');
good('a place with no name', c => { c.places.w = [0.5, 0.5, '']; c.places.v = [0.6, 0.6, '', 3]; });
bad('a named place without a rank', c => c.places.a = [0, 0, 'A']);
bad('a place with a rank that is not a number', c => c.places.a = [0, 0, 'A', 'x']);
bad('a place name that is not text', c => c.places.a = [0, 0, 5, 0]);
good('a real route with stops', c => { c.lines[0] = { type: 'icr', sub: 'i', name: 'L', note: '', path: '0,0,100000,100000', stops: ['a', 'b'] }; });
good('an unfinished line with details', c => { c.lines[0].type = 'uc'; c.lines[0].building = { color: '#fff', kind: 'High-speed rail', short: 'X', becomes: 'hsr' }; });
good('a metro line, figures and a loop', c => {
  c.systems.m = { city: 'A', name: 'M', color: '#fff', at: [0, 0], distance: 50 };
  c.lines[0] = { type: 'm', name: 'L', note: '', loop: true, points: ['a', [0.5, 0.5], 'b'] };
  c.figures = { all: [['1', 'pink', 'x']], 'c-m': [] };
});
for (const lang of ['zh', 'ja']) test('missing ' + lang + ' is a warning', () => { const x = { zh: words(), ja: words() }; delete x[lang].lines.L; const r = checkMap(ok(), 't', x); assert.equal(r.errors.length, 0); assert.equal(r.warnings.length, 1); });
test('every kind of untranslated text warns once per language', () => {
  const c = ok();
  Object.assign(c, { about: '<p>x</p>', sources: '<p>y</p>', regions: [{ id: 'r', name: 'R', at: [0, 0], distance: 1, tilt: 0 }],
    areas: { label: '', aria: '', list: [{ name: 'P', box: [0, 0, 1, 1], outlines: [] }] }, figures: { all: [['1', 'pink', 'F']] },
    systems: { m: { city: 'A', name: 'M', color: '#fff', at: [0, 0], distance: 50 } } });
  c.lines[0].note = 'N';
  c.lines.push({ type: 'uc', name: 'L2', note: '', points: ['a', 'b'], building: { color: '#fff', kind: 'K', short: 'S', becomes: 'hsr' } });
  const r = checkMap(c, 't', { zh: { ui: {} } });
  assert.equal(r.errors.length, 0);
  // places A, B; lines L, L2; note N; area P; system M; figure F; title, subtitle, asOf; region R; kind K; short S; about; sources
  assert.equal(r.warnings.length, 16);
  assert.equal(new Set(r.warnings).size, 16);
  assert.ok(r.warnings.every(w => w.startsWith('zh')));
});
test('the same text is reported once', () => {
  const c = ok(); c.places.c = [2, 2, 'A', 2];
  assert.equal(checkMap(c, 't', { zh: { ui: { T: 't', S: 's', A: 'a' }, places: { B: 'b' }, lines: { L: 'l' } } }).warnings.length, 1);
});
test('a system name may be translated in ui', () => {
  const c = ok(); c.systems.m = { city: 'A', name: 'M', color: '#fff', at: [0, 0], distance: 50 };
  const x = words(); x.ui.M = 'M-zh';
  assert.deepEqual(checkMap(c, 't', { zh: x }), { errors: [], warnings: [] });
});
test('a language that is not passed gives no warning', () => assert.deepEqual(checkMap(ok(), 't', {}), { errors: [], warnings: [] }));
