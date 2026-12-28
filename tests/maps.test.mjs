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
test('previewSwitch', () => {
  const list = [{ id: 'china' }, { id: 'russia', preview: true }];
  assert.deepEqual(plain(R.visibleMaps(list, 'china')), list.slice(0, 1));
  assert.equal(R.choose('?map=russia&lang=ja', list).id, 'russia');
  assert.deepEqual(plain(R.visibleMaps(list, 'russia')), list);
  assert.equal(R.choose('?map=unknown', list).id, 'china');
  const listed = [list[0], { ...list[1], listed: true }];
  assert.deepEqual(plain(R.visibleMaps(listed, 'china')), listed);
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
test('decodeBorder takes a finer unit', () => assert.deepEqual(plain(R.decodeBorder('139767,35681,10,-1', 1000)), [[139.767, 35.681], [139.777, 35.68]]));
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
test('piecesOf', () => {
  assert.equal(R.piecesOf({ points: ['a'] }), null);
  assert.equal(R.piecesOf({ path: '0,0,1,1' }).length, 1);
  assert.equal(R.piecesOf({ path: ['0,0,1,1', '5,5,1,1'] }).length, 2);
});
test('piecesOf resolves shared tracks', () => {
  const m = { tracks: ['0,0,1000,0', '1000,0,1000,0'] };
  assert.equal(R.piecesOf({ path: [0, '5000,0,1,1', 1] }, m).length, 3);
  assert.deepEqual(plain(R.piecesOf({ path: [1] }, m)), [[[0.01, 0], [0.02, 0]]]);
  assert.deepEqual(plain(R.trackIndexes({ path: [0, 'x', 1] })), [0, 1]);
  assert.deepEqual(plain(R.trackIndexes({ path: '0,0,1,1' })), []);
  assert.deepEqual(plain(R.trackIndexes({ points: ['a'] })), []);
});
test('linesOnTrack keeps to one type', () => {
  const m = { tracks: ['0,0,1,1'], lines: [{ type: 'hsr', path: [0] }, { type: 'cr', path: [0] }, { type: 'cr', path: [0] }] };
  assert.deepEqual(plain(R.linesOnTrack(m, 'cr', 0)), [1, 2]);
});
test('stops can carry their own position', () => {
  const l = { path: '0,0,1,1', stops: ['a', ['b', 3, 4]] }, places = { a: [1, 2, 'A', 3], b: [9, 9, 'B', 3] };
  assert.deepEqual(plain(R.stopsOf(l)), ['a', 'b']);
  assert.deepEqual(l.stops.map(s => plain(R.stopAt(s, places))), [[1, 2], [3, 4]]);
});
test('boxesTouch', () => {
  const a = [0, 0, 10, 10];
  for (const [name, b, margin, touch] of [
    ['overlapping', [5, 5, 15, 15], 0, true],
    ['one inside the other', [4, 4, 5, 5], 0, true],
    ['touching at an edge', [10, 0, 20, 10], 0, true],
    ['a flat box across', [-5, 3, 15, 3], 0, true],
    ['apart in x', [12, 0, 20, 10], 0, false],
    ['apart in z', [0, 12, 10, 20], 0, false],
    ['apart, but within the margin', [12, 12, 20, 20], 3, true],
    ['apart by more than the margin', [12, 0, 20, 10], 1, false]
  ]) { assert.equal(R.boxesTouch(a, b, margin), touch, name); assert.equal(R.boxesTouch(b, a, margin), touch, name + ', swapped'); }
  assert.equal(R.boxesTouch(a, [12, 0, 20, 10]), false, 'no margin by default');
});
test('isRecent', () => {
  assert.equal(R.isRecent({ note: 'Opened 2026.' }), true);
  assert.equal(R.isRecent({ note: 'Opened 2024.' }), false);
  assert.equal(R.isRecent({ note: 'Suspended since 2025.', recent: false }), false);
  assert.equal(R.isRecent({ note: '', recent: true }), true);
});
test('mapLink and languageIn', () => {
  assert.equal(R.mapLink('japan'), '?map=japan');
  assert.equal(R.mapLink('japan', 'ja'), '?map=japan&lang=ja');
  assert.equal(R.languageIn('?map=japan&lang=ja'), 'ja');
  assert.equal(R.languageIn('?map=japan'), null);
});

// ---- check-data: checkMap ----
import { checkMap, checkLanguages, loadMap } from './check-data.mjs';
const words = () => ({ places: { A: '甲', B: '乙' }, lines: { L: '線' }, ui: { T: '題', S: '副', A: '現在' } });
const ok = () => ({ id: 't', title: 'T', subtitle: 'S', asOf: 'A', view: { origin: [0, 0], scale: [100, 100], grid: [0, 0], whole: { at: [0, 0], distance: 500, tilt: .5 }, start: { height: 500, back: 300 } },
  regions: [], areas: { label: '', aria: '', list: [] }, land: [], borders: [], places: { a: [0, 0, 'A', 0], b: [1, 1, 'B', 1] }, systems: {},
  lines: [{ type: 'hsr', name: 'L', note: '', points: ['a', 'b'] }], figures: {}, about: '', sources: '' });
const route = { path: '0,0,50000,40000,50000,60000', stops: ['a', 'b'] };
test('addRoutes replaces only the matched line geometry and registers against this map', () => {
  const c = ok();
  c.lines[0].points = ['a', [0.5, 0.5], 'b'];
  c.lines.push({ type: 'hsr', name: 'Other', note: 'Original', points: ['b', 'a'] });
  R.add(c);
  assert.equal(R.hasRoutes('t'), false);
  R.addRoutes('t', { L: route });
  assert.equal(R.hasRoutes('t'), true);
  assert.deepEqual(R.get('t').lines, [
    { type: 'hsr', name: 'L', note: '', ...route },
    { type: 'hsr', name: 'Other', note: 'Original', points: ['b', 'a'] }
  ]);
  R.add(ok());
  assert.equal(R.hasRoutes('t'), false);
});
test('addRoutes requires a registered map and rejects unknown lines without partial changes', () => {
  assert.throws(() => R.addRoutes('missing', { L: route }), /missing/);
  R.add(ok());
  assert.throws(() => R.addRoutes('t', { L: route, Other: route }), /Other/);
  assert.deepEqual(R.get('t'), ok());
  assert.equal(R.hasRoutes('t'), false);
});
test('addRoutes rejects invalid guide coordinates even when the override stops match', () => {
  const c = ok();
  c.lines[0].points = ['a', [999, 0], 'b'];
  R.add(c);
  assert.throws(() => R.addRoutes('t', { L: route }), /"L".*point/i);
  assert.deepEqual(c.lines[0].points, ['a', [999, 0], 'b']);
  assert.equal(R.hasRoutes('t'), false);
});
test('addRoutes rejects malformed paths and missing or changed stops', () => {
  R.add(ok());
  for (const bad of [null, [], { L: null }, { L: { path: route.path } }, { L: { stops: [] } },
    ...['', '0,0,1', '0,0,x,1', '0,0,0,0', '18000000,0,1,1', [], [route.path, '0,0']].map(path => ({ L: { ...route, path } })),
    ...['a', ['a', 'z'], ['a'], ['b', 'a']].map(stops => ({ L: { ...route, stops } }))])
    assert.throws(() => R.addRoutes('t', bad), /route|path|stop/i);
  assert.equal(R.hasRoutes('t'), false);
  assert.deepEqual(R.get('t'), ok());
});
test('check-data loads China routes after the map and detects a script that did not register routes', () => {
  const map = R.choose('?map=china');
  assert.equal(map.routeFile, 'data/china/routes.js');
  assert.equal(loadMap(map), null);
  assert.match(loadMap({ ...map, routeFile: 'data/china/zh.js' }), /zh\.js: .*did not register/);
});
test('a valid country has no messages', () => assert.deepEqual(checkMap(ok(), 't', { zh: words(), ja: words() }), { errors: [], warnings: [] }));
// message: what one of the errors must say.
const bad = (name, change, message = /./) => test('rejects ' + name, () => { const c = ok(); change(c); assert.match(checkMap(c, 't', {}).errors.join('\n'), message); });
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
bad('duplicate name in two layers', c => c.lines.push({ ...c.lines[0], type: 'cr', sub: 'c' }));
const inSystems = (...types) => c => { for (const k of ['x', 'y']) c.systems[k] = { city: 'City ' + k, name: k, color: '#fff', at: [0, 0], distance: 100 }; c.lines = types.map(type => ({ ...c.lines[0], type })); };
good('one name for lines of two systems', inSystems('x', 'y'));
bad('duplicate name in one system', inSystems('x', 'x'), /duplicate name/);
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
good('pieces, named layers and a system to be', c => {
  c.layers = { cr: { name: 'JR lines', kind: 'JR line' } };
  c.lines[0] = { type: 'cr', name: 'L', note: '', path: ['0,0,1000,0', '5000,0,1000,0'], stops: ['a'] };
  c.lines.push({ type: 'uc', name: 'M', note: '', points: ['a', 'b'], building: { color: '#fff', kind: 'Metro', short: 'X', becomes: 'met' } });
});
bad('an empty list of pieces', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: [] }, /path/);
bad('a broken second piece', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: ['0,0,1,1', '0,0'] }, /path/);
bad('a stop far from its line', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: '0,0,1000,0', stops: ['b'] }, /stop "b" is .* from the line/);
good('a far place with its own stop position', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: '0,0,1000,0', stops: [['b', 0.005, 0]] });
good('a stop on a shared route', c => {
  c.places.b = [0.055, 0, 'B', 1];
  c.lines = [
    { type: 'hsr', name: 'L', note: '', path: '0,0,1000,0', stops: [['b', 0.055, 0]], shares: ['Shared'] },
    { type: 'hsr', name: 'Shared', note: '', path: '5500,0,1000,0', stops: [] },
  ];
});
bad('a shared route that does not exist', c => c.lines[0].shares = ['Missing'], /shares unknown line/);
bad('a stop position out of range', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: '0,0,1000,0', stops: [['b', 200, 0]] }, /stop "b"/);
bad('a stop position with an unknown place', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: '0,0,1000,0', stops: [['zz', 0.005, 0]] }, /unknown place "zz"/);
bad('a stop that is not a key or a position', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: '0,0,1000,0', stops: [5] }, /stops/);
bad('a recent that is not true or false', c => c.lines[0].recent = 'yes', /recent/);
good('recent as true or false', c => { c.lines[0].recent = true; });
bad('a layer without a name', c => c.layers = { cr: { kind: 'x' } }, /layers/);
bad('layers that is not an object', c => c.layers = null, /layers/);
bad('a path piece that is not text', c => c.lines[0] = { type: 'hsr', name: 'L', note: '', path: [5], stops: ['a'] }, /path/);
bad('a layer for a type that has no sub', c => c.layers = { hsr: { name: 'x', kind: 'y' } }, /layers/);
bad('outlineUnit that is not a whole number', c => c.outlineUnit = 0.5, /outlineUnit/);
good('a finer outlineUnit', c => { c.outlineUnit = 1000; c.land = ['139767,35681,10,-1']; });
bad('an outline out of range at a finer unit', c => { c.outlineUnit = 1000; c.land = ['139767,35681,100000,-1']; }, /land 1/);
bad('view.detail of zero', c => c.view.detail = 0, /view\.detail/);
good('view.detail and view.near', c => { c.view.detail = 0.5; c.view.near = { r1: 3000, r2: 400, r3: 100, dots: Infinity }; });
bad('a view.near that is not a number', c => c.view.near = { r3: 'x' }, /view\.near/);
bad('a footer that is not text', c => c.footer = 5, /footer/);
good('a footer', c => c.footer = '<p>x</p>');
good('a metro line, figures and a loop', c => {
  c.systems.m = { city: 'A', name: 'M', color: '#fff', at: [0, 0], distance: 50 };
  c.lines[0] = { type: 'm', name: 'L', note: '', loop: true, points: ['a', [0.5, 0.5], 'b'] };
  c.figures = { all: [['1', 'pink', 'x']], 'c-m': [] };
});
for (const lang of ['zh', 'ja']) test('missing ' + lang + ' is a warning', () => { const x = { zh: words(), ja: words() }; delete x[lang].lines.L; const r = checkMap(ok(), 't', x); assert.equal(r.errors.length, 0); assert.equal(r.warnings.length, 1); });
test('every kind of untranslated text warns once per language', () => {
  const c = ok();
  Object.assign(c, { about: '<p>x</p>', sources: '<p>y</p>', regions: [{ id: 'r', name: 'R', at: [0, 0], distance: 1, tilt: 0 }],
    areas: { label: 'AL', aria: 'AA', list: [{ name: 'P', box: [0, 0, 1, 1], outlines: ['0,0,100,100'] }] }, figures: { all: [['1', 'pink', 'F']] },
    systems: { m: { city: 'A', name: 'M', color: '#fff', at: [0, 0], distance: 50 } } });
  c.lines[0].note = 'N';
  c.lines.push({ type: 'uc', name: 'L2', note: '', points: ['a', 'b'], building: { color: '#fff', kind: 'K', short: 'S', becomes: 'hsr' } });
  const r = checkMap(c, 't', { zh: { ui: {} } });
  assert.equal(r.errors.length, 0);
  // places A, B; lines L, L2; note N; area P; system M; figure F; title, subtitle, asOf; region R; kind K; short S; areas label and aria; about; sources
  assert.equal(r.warnings.length, 18);
  assert.equal(new Set(r.warnings).size, 18);
  assert.ok(r.warnings.every(w => w.startsWith('zh')));
});
test('the same text is reported once', () => {
  const c = ok(); c.places.c = [2, 2, 'A', 2];
  assert.equal(checkMap(c, 't', { zh: { ui: { T: 't', S: 's', A: 'a' }, places: { B: 'b' }, lines: { L: 'l' } } }).warnings.length, 1);
});
test('a system name must be translated in systems, not only in ui', () => {
  const c = ok(); c.systems.m = { city: 'A', name: 'M', color: '#fff', at: [0, 0], distance: 50 };
  const x = words(); x.ui.M = 'M-zh';
  assert.deepEqual(checkMap(c, 't', { zh: x }), { errors: [], warnings: ['zh: no translation of system "M"'] });
  x.systems = { M: 'M-zh' };
  assert.deepEqual(checkMap(c, 't', { zh: x }), { errors: [], warnings: [] });
});
test('a footer, layer names and a short name are translated', () => {
  const c = ok(); c.footer = '<p>f</p>'; c.layers = { cr: { name: 'JR lines', kind: 'JR line' } };
  const r = checkMap(c, 't', { zh: words() });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, ['zh: no translation of layer name "JR lines"', 'zh: no translation of layer kind "JR line"', 'zh: no footer text']);
});
test('a language that is not passed gives no warning', () => assert.deepEqual(checkMap(ok(), 't', {}), { errors: [], warnings: [] }));

// Values that would stop the page or draw nothing.
for (const key of ['origin', 'scale', 'grid']) {
  bad('a view without ' + key, c => delete c.view[key], new RegExp('view\\.' + key));
  bad('a view.' + key + ' that is not finite', c => c.view[key] = [0, NaN], new RegExp('view\\.' + key));
}
for (const [part, key] of [['whole', 'at'], ['whole', 'distance'], ['whole', 'tilt'], ['start', 'height'], ['start', 'back']]) {
  const says = new RegExp('view\\.' + part + '\\.' + key);
  bad('a view without ' + part + '.' + key, c => delete c.view[part][key], says);
  bad('a view.' + part + '.' + key + ' that is not finite', c => c.view[part][key] = key === 'at' ? [0, Infinity] : Infinity, says);
}
bad('no view', c => delete c.view, /view\.origin/);
bad('no title', c => delete c.title, /title/);
bad('no lines', c => delete c.lines, /no lines/);
bad('an empty list of lines', c => c.lines = [], /no lines/);
bad('a line without a name', c => delete c.lines[0].name, /line 1: has no name/);
bad('a null line', c => c.lines.push(null), /line 2/);
bad('a place rank that is not finite', c => c.places.a = [0, 0, 'A', NaN], /place a/);
const region = () => ({ id: 'r', name: 'R', at: [0, 0], distance: 1, tilt: 0 });
good('a full region', c => c.regions = [region()]);
for (const key of ['at', 'distance', 'tilt', 'name']) bad('a region without ' + key, c => { c.regions = [region()]; delete c.regions[0][key]; }, /region r/);
const system = () => ({ city: 'A', name: 'M', color: '#ffc44d', at: [0, 0], distance: 50 });
good('a full system', c => c.systems.m = system());
for (const key of ['city', 'name', 'at', 'distance', 'color']) bad('a system without ' + key, c => { c.systems.m = system(); delete c.systems.m[key]; }, /system m/);
for (const color of ['red', '#ff', '#ggg', 'ffc44d']) bad('system colour ' + color, c => c.systems.m = { ...system(), color }, /system m: color/);
bad('a null system', c => c.systems.m = null, /system m/);
const area = () => ({ name: 'P', box: [0, 0, 1, 1], outlines: ['0,0,100,0,0,100'] });
good('a full area', c => c.areas.list = [area()]);
for (const key of ['name', 'box', 'outlines']) bad('an area without ' + key, c => { c.areas.list = [area()]; delete c.areas.list[0][key]; }, /area/);
bad('an area with an unfinished box', c => c.areas.list = [{ ...area(), box: [0, 0, 1] }], /area P: box/);
bad('an area with no outline in the list', c => c.areas.list = [{ ...area(), outlines: [] }], /area P: .*outlines/);
bad('building.color that is not a hex colour', c => { c.lines[0].type = 'uc'; c.lines[0].building = { color: 'red', kind: 'K', short: 'S', becomes: 'hsr' }; }, /color/);
good('figures in pink, sky and a system colour', c => { c.systems.m = system(); c.figures.all = [['1', 'pink', 'x'], ['2', 'sky', 'x'], ['3', 'm', 'x']]; });
for (const [name, value] of [['an unknown colour', [['1', 'green', 'x']]], ['an inherited name as colour', [['1', 'constructor', 'x']]], ['a row without a text', [['1', 'pink']]],
  ['a row that is not a list', ['1 km']], ['a single row instead of a list of rows', ['1', 'pink', 'x']], ['a number as value', [[1, 'pink', 'x']]], ['null', null]])
  bad('figures with ' + name, c => c.figures.all = value, /figures "all"/);

// Shared tracks, insets and English station names.
good('shared tracks, insets and English station names', c => {
  c.tracks = ['0,0,1000,0'];
  c.lines[0] = { type: 'cr', sub: 'f', name: 'L', note: '', path: [0], stops: ['a'] };
  c.insets = [{ name: 'Alaska', box: [-120, 12, -105, 29] }];
  c.stationNames = 'en';
});
const onTrack = path => ({ type: 'hsr', name: 'L', note: '', path });
good('a stop on a shared track of its line', c => { c.tracks = ['5500,0,1000,0']; c.lines[0] = { ...onTrack(['0,0,1000,0', 0]), stops: [['b', 0.06, 0]] }; });
bad('a stop far from a shared track', c => { c.tracks = ['0,0,1000,0']; c.lines[0] = { ...onTrack([0]), stops: ['b'] }; }, /stop "b" is .* from the line/);
good('a stop on a shared track of a shared route', c => {
  c.tracks = ['5500,0,1000,0'];
  c.lines = [{ ...onTrack('0,0,1000,0'), stops: [['b', 0.06, 0]], shares: ['M'] }, { ...onTrack([0]), name: 'M' }];
});
bad('a track index past the end', c => { c.tracks = ['0,0,1,1']; c.lines[0] = onTrack([3]); }, /track 3/);
bad('a track index that is not whole', c => { c.tracks = ['0,0,1,1']; c.lines[0] = onTrack([0, 0.5]); }, /track 0\.5/);
bad('a track number without tracks, in a shared route', c => { c.lines = [{ ...onTrack('0,0,1,1'), shares: ['M'] }, { ...onTrack([2]), name: 'M' }]; }, /track 2/);
bad('a track nobody uses', c => c.tracks = ['0,0,1,1'], /track 0 is not used/);
bad('the same track twice in one line', c => { c.tracks = ['0,0,1,1']; c.lines[0] = onTrack([0, 0]); }, /twice/);
bad('tracks that are not a list', c => c.tracks = '0,0,1,1', /tracks is not a list/);
bad('a broken track', c => { c.tracks = ['0,0']; c.lines[0] = onTrack([0]); }, /track 0 needs/);
bad('a track that is not text', c => { c.tracks = [5]; c.lines[0] = { ...onTrack([0]), stops: ['a'] }; }, /track 0 is not text/);
bad('an inset box the wrong way round', c => c.insets = [{ name: 'A', box: [10, 0, 0, 5] }], /insets/);
bad('an inset without a name', c => c.insets = [{ box: [0, 0, 1, 1] }], /insets 1: name/);
bad('insets that are not a list', c => c.insets = {}, /insets/);
bad('a null inset', c => c.insets = [null], /insets 1/);
bad('stationNames other than en', c => c.stationNames = 'zh', /stationNames/);
test('English station names need no translation, and everything else still does', () => {
  const c = ok(); c.stationNames = 'en'; c.insets = [{ name: 'Alaska', box: [0, 0, 1, 1] }];
  assert.deepEqual(checkMap(c, 't', { zh: { ui: { T: 't', S: 's', A: 'a' } } }).warnings,
    ['zh: no translation of inset name "Alaska"', 'zh: no translation of line "L"']);
});
test('English station names still need a translation of each system city', () => {
  const c = ok(); c.stationNames = 'en'; c.systems.m = { city: 'C', name: 'M', color: '#fff', at: [0, 0], distance: 50 };
  const zh = { ui: { T: 't', S: 's', A: 'a' }, lines: { L: 'l' }, systems: { M: 'm' } };
  assert.deepEqual(checkMap(c, 't', { zh }), { errors: [], warnings: ['zh: no translation of place "C"'] });
  zh.places = { C: 'c' };
  assert.deepEqual(checkMap(c, 't', { zh }), { errors: [], warnings: [] });
});

// ---- check-data: checkLanguages ----
const record = ui => ({ html: 'zh-Hans', locale: 'zh-Hans-CN', value: t => t, lineCount: n => n + '', systemCount: n => n + '', ui });
const records = () => ({ en: { ...record({}), html: 'en', locale: 'en' }, zh: record({ T: '題', Tee: '短', Map: '地図' }), ja: record({ T: '題', Tee: '短', Map: '地図' }) });
const listed = [{ id: 't', name: 'T', short: 'Tee' }];
test('valid languages have no messages', () => assert.deepEqual(checkLanguages(records(), listed), { errors: [], warnings: [] }));
for (const key of ['html', 'locale', 'value', 'lineCount', 'systemCount']) test('rejects a language without ' + key, () => {
  const r = records(); delete r.ja[key];
  const { errors } = checkLanguages(r, listed);
  assert.equal(errors.length, 1); assert.match(errors[0], new RegExp('lang/ja\\.js: .*' + key));
});
test('English is checked too', () => { const r = records(); delete r.en.value; assert.equal(checkLanguages(r, listed).errors.length, 1); });
for (const locale of ['', 'x', 'zh_CN', 5]) test('rejects locale ' + JSON.stringify(locale), () => { const r = records(); r.zh.locale = locale; assert.equal(checkLanguages(r, listed).errors.length, 1); });
test('a map name missing from a language is one warning', () => {
  const r = records(); delete r.ja.ui.T;
  assert.deepEqual(checkLanguages(r, listed), { errors: [], warnings: ['lang/ja.js: no translation of map name "T"'] });
});
test('a short name missing from a language is one warning', () => {
  const r = records(); delete r.ja.ui.Tee;
  assert.deepEqual(checkLanguages(r, listed), { errors: [], warnings: ['lang/ja.js: no translation of map short name "Tee"'] });
});
test('shared text that another language has is one warning', () => {
  const r = records(); delete r.zh.ui.Map;
  assert.deepEqual(checkLanguages(r, listed), { errors: [], warnings: ['lang/zh.js: no translation of "Map"'] });
});
test('a language without ui warns for each text', () => { const r = records(); delete r.ja.ui; assert.equal(checkLanguages(r, listed).warnings.length, 3); });
test('Japanese counts cities, not systems', () => {
  const c = vm.createContext({ URLSearchParams });
  for (const f of ['js/maps.js', 'lang/ja.js']) vm.runInContext(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8') + (f === 'js/maps.js' ? ';globalThis.R = RailMaps' : ''), c);
  assert.equal(c.R.language('ja').systemCount(74, 51), '51都市');
});
