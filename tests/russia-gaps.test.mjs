import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { gaps, validateGaps, renderGaps } from '../tools/russia/gaps.mjs';
import { expected, omissions } from '../tools/russia/tables.mjs';

const languages = ['en', 'zh', 'ja'];

test('the gap register is valid', () => assert.deepEqual(validateGaps(gaps), []));

test('invalid gap rows are reported', () => {
  const [first] = gaps;
  const errors = change => validateGaps([{ ...first, ...change }]).length;
  assert.equal(errors({}), 0);
  assert.equal(validateGaps([first, first]).length, 1);
  for (const field of ['label', 'reason']) for (const lang of languages)
    assert.equal(errors({ [field]: { ...first[field], [lang]: ' ' } }), 1);
  assert.equal(errors({ category: 'freight' }), 1);
  assert.equal(errors({ category: 'constructor' }), 1);
  assert.equal(errors({ disposition: 'fine' }), 1);
  for (const url of ['http://example.org/', 'javascript:alert(1)', 'example.org', undefined])
    assert.equal(errors({ url }), 1);
});

test('audit omissions come only from the register', () => {
  const audited = gaps.filter(gap => ['system', 'construction'].includes(gap.category));
  assert.deepEqual(Object.keys(omissions), audited.map(gap => gap.id));
  assert.equal(audited.filter(gap => gap.category === 'system').length, 73);
  assert.equal(audited.filter(gap => gap.category === 'construction').length, 2);
  for (const { id, category } of audited) assert.equal(expected.find(row => row.id === id).kind, category);
});

test('named findings are listed with the right status', () => {
  const named = {
    'border-gaps-moscow-makhachkala': ['outside-scope', /Kaysatskaya.*Elton.*Verkhny Baskunchak/],
    'moscow-saint-petersburg-61': ['represented', /61\/62/],
    'aurora-745-749': ['represented', /745\/746.*749\/750/],
    'moscow-chelyabinsk-391': ['represented', /391\/392/],
    'vorkuta-labytnangi-643': ['represented', /643/],
    'moscow-adler-83': ['represented', /83\/84/],
    'moscow-makhachkala-85': ['represented', /85\/86/],
    'samara-adler-337': ['represented', /337\/338/],
    'khabarovsk-neryungri-325': ['represented', /325\/326/],
    'samara-novy-urengoy-143': ['represented', /143\/144/],
    'kazan-adler-385': ['represented', /385\/386/],
    'kazan-tram-1': ['unresolved', /Kazan/],
    'Tram · Irkutsk remaining branches': ['unresolved', /Irkutsk/],
    'Saint Petersburg tram 22': ['outside-scope', /22/],
    'sapsan-763': ['outside-scope', /763\/764/],
    'international-track': ['outside-scope', /Minsk.*Vitebsk.*Ulaanbaatar.*Dushanbe/],
    'timetable-variants': ['outside-scope', /627/],
    'novocherkassk-trams': ['outside-scope', /1 and 3/],
    'pyatigorsk-tram-6': ['outside-scope', /6/],
    'volchansk-trams': ['outside-scope', /Volchansk/],
    'park-pobedy': ['outside-scope', /Park Pobedy/],
    'subjects-without-stations': ['unresolved', /Kurgan/],
    'selikhin': ['unresolved', /Selikhin/],
    'dyuanka': ['unresolved', /Dyuanka/],
    'polar-halts': ['unresolved', /165.*177/],
  };
  for (const [id, [disposition, text]] of Object.entries(named)) {
    const gap = gaps.find(row => row.id === id);
    assert(gap, id);
    assert.equal(gap.disposition, disposition, id);
    assert.match(gap.label.en + ' ' + gap.reason.en, text, id);
  }
});

test('lines without their own OpenStreetMap route name the trains whose track they follow', () => {
  const { composed } = JSON.parse(readFileSync(new URL('../tools/russia/routes.json', import.meta.url)));
  const rows = { 'composed-khabarovsk-neryungri': 'khabarovsk-neryungri-325',
    'composed-samara-novy-urengoy': 'samara-novy-urengoy-143', 'composed-kazan-adler': 'kazan-adler-385' };
  assert.deepEqual(Object.keys(composed).sort(), Object.keys(rows).sort());
  for (const [route, id] of Object.entries(rows)) {
    const { reason, url } = gaps.find(gap => gap.id === id);
    // Some donor trains are not on this map, so the text may not say that they are.
    const donors = { 'composed-khabarovsk-neryungri': ['375Э', '081Э', '002Э'],
      'composed-samara-novy-urengoy': ['462С', '332Й'], 'composed-kazan-adler': ['023Г', '497Г', '117Й'] }[route];
    assert.equal(donors.length, composed[route].donors.length);
    for (const lang of languages) {
      assert.deepEqual(reason[lang].match(/\d{3}[А-Я]/g), donors, id);
      assert.doesNotMatch(reason[lang], /mapped|已收录|掲載/);
    }
    assert(composed[route].evidence.includes(url), id);
  }
});

test('gap text is escaped', () => {
  const html = renderGaps([{ ...gaps[0], label: { en: '<b>&"', zh: 'x', ja: 'x' } }], 'en');
  assert(html.includes('&lt;b&gt;&amp;&quot;'));
  assert(!html.includes('<b>'));
});

test('published Sources lists the same gaps in every language', () => {
  let map; const texts = {};
  for (const file of ['map', 'zh', 'ja'])
    runInNewContext(readFileSync(new URL('../data/russia/' + file + '.js', import.meta.url), 'utf8'),
      { RailMaps: { add: data => { map = data; }, addText: (id, lang, text) => { texts[lang] = text; } } });
  const sources = { en: map.sources, zh: texts.zh.sources, ja: texts.ja.sources };
  const wanted = {
    en: ['This map covers 22 main intercity corridors. Other passenger rail coverage varies. Known gaps are listed below.', '29 December 2026', '1 December 2026'],
    zh: ['本图收录 22 条主要城际铁路走廊，其他客运铁路的覆盖程度不一。已知缺漏列于下方。', '2026年12月29日', '2026年12月1日'],
    ja: ['この地図は主要な都市間路線22区間を収録しています。その他の旅客鉄道の掲載範囲は一様ではありません。既知の未掲載項目は以下のとおりです。', '2026年12月29日', '2026年12月1日'],
  };
  const ids = gaps.map(gap => gap.id.replaceAll('&', '&amp;').replaceAll('"', '&quot;'));
  for (const lang of languages) {
    assert.deepEqual([...sources[lang].matchAll(/data-gap="([^"]*)"/g)].map(m => m[1]), ids, lang);
    for (const phrase of wanted[lang]) assert(sources[lang].includes(phrase), lang + ' ' + phrase);
    assert(sources[lang].startsWith('<p>' + wanted[lang][0]), lang);
    assert(sources[lang].includes('© OpenStreetMap contributors (ODbL 1.0)'), lang);
  }
});
