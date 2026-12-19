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
