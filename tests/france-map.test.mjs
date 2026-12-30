import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { plain } from '../tools/france/inventory.mjs';

const load = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const context = vm.createContext({ URLSearchParams });
vm.runInContext(['js/maps.js', 'lang/en.js', 'lang/zh.js', 'lang/ja.js', 'data/france/map.js', 'data/france/zh.js', 'data/france/ja.js'].map(load).join('\n') + '\nglobalThis.R = RailMaps;', context);
const { R } = context, map = R.get('france'), native = value => JSON.parse(JSON.stringify(value));
const nameOf = key => map.places[key][2], stopsOf = line => native(R.stopsOf(line)).map(nameOf);
const inside = ([x, y], ring) => ring.reduce((odd, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd; }, false);
const find = (type, text) => map.lines.filter(line => line.type === type && line.name.includes(text));
const serves = (type, text, stops, never = []) => {
  const lines = find(type, text);
  assert.ok(lines.length, `${type} ${text} is on the map`);
  const names = new Set(lines.flatMap(stopsOf).map(plain));
  for (const stop of stops) assert.ok([...names].some(name => name.includes(plain(stop))), `${text} calls at ${stop}`);
  for (const stop of never) assert.ok(![...names].some(name => name.includes(plain(stop))), `${text} does not call at ${stop}`);
};

test('France opens from its address without a preview label, in three languages', () => {
  const entry = native(R.maps.find(({ id }) => id === 'france'));
  assert.deepEqual(entry, { id: 'france', name: 'France', short: 'France', folder: 'data/france', languages: ['zh', 'ja'] });
  assert.equal(R.choose('?map=france').id, 'france');
  assert.ok(R.visibleMaps(R.maps, 'china').some(({ id }) => id === 'france'));
  assert.deepEqual(['zh', 'ja'].map(id => R.language(id).ui.France), ['法国', 'フランス']);
  assert.doesNotMatch(load('index.html'), /France \(preview\)/);
  for (const line of load('index.html').split('\n').filter(text => text.includes('South Africa and Australia'))) assert.match(line, /France/);
});

test('the text says that overseas territories are not covered, in three languages', () => {
  const [zh, ja] = ['zh', 'ja'].map(id => R.text('france', id));
  for (const part of ['about', 'sources']) {
    assert.match(map[part], /overseas territories are not covered/);
    assert.match(zh[part], /不包括法国海外领土/);
    assert.match(ja[part], /海外領土は(対象外です|含みません)/);
  }
  assert.match(load('tools/france/coverage.md'), /overseas territories are not covered/);
});

test('nine neighbours are named, each on its own land, and no track or station lies in Monaco', () => {
  const lands = native(map.landOverlays).map(({ name, at, ring }) => ({ name, at, ring: native(R.decodeBorder(ring, map.outlineUnit)) }));
  assert.deepEqual(lands.map(({ name }) => name).sort(), ['Andorra', 'Belgium', 'Germany', 'Italy', 'Luxembourg', 'Monaco', 'Spain', 'Switzerland', 'United Kingdom']);
  for (const { name, at, ring } of lands) {
    assert.ok(inside(at, ring), name + ' has its label on its land');
    for (const id of ['zh', 'ja']) assert.notEqual(R.text('france', id).ui[name] ?? name, name, `${name} has a name in ${id}`);
  }
  const monaco = lands.find(({ name }) => name === 'Monaco').ring;
  assert.ok(!Object.values(map.places).some(([x, y]) => inside([x, y], monaco)));
  const riviera = find('cr', 'Nice').filter(line => stopsOf(line).some(name => /Menton/.test(name)));
  assert.ok(riviera.length);
  for (const line of riviera) {
    const pieces = native(R.piecesOf(line, map));
    assert.ok(!pieces.flat().some(point => inside(point, monaco)), line.name + ' leaves out its track in Monaco');
    assert.ok(pieces.some(own => own.some(([x]) => x < 7.41)) && pieces.some(own => own.some(([x]) => x > 7.45)), line.name + ' is on both sides of Monaco');
  }
});

test('lines of the design that are easy to get wrong', () => {
  serves('hsr', 'TGV INOUI Paris – Marseille', ['Paris Gare de Lyon', 'Avignon TGV', 'Aix-en-Provence TGV', 'Marseille'], ['Dijon', 'Tarascon']);
  serves('cr', 'K7 Paris – Lyon Part Dieu', ['Laroche', 'Montbard', 'Dijon', 'Mâcon'], ['Le Creusot']);
  serves('icr', 'Intercités de nuit Paris – Gap – Briançon', ['Paris Austerlitz', 'Crest', 'Gap', 'Briançon']);
  serves('cr', 'P14 Villefranche', ['Villefranche', 'Font-Romeu', 'Bolquère', 'Latour-de-Carol']);
  serves('suburban-paris', 'RER C', ['Versailles', 'Pontoise', 'Dourdan', 'Saint-Martin-d’Étampes'.replace('’', "'")]);
  serves('metro-paris', 'M14', ['Saint-Denis - Pleyel', 'Châtelet', 'Aéroport d’Orly'.replace('’', "'")]);
  serves('metro-paris', 'M7', ["Mairie d'Ivry", 'Villejuif', 'La Courneuve']);
  serves('tram-mulhouse', 'Tram-train', ['Gare Centrale', 'Lutterbach', 'Thann']);
  serves('cr', 'CFC Bastia – Corte – Ajaccio', ['Bastia', 'Ponte-Leccia', 'Corte', 'Ajaccio']);
  serves('cr', 'Lille Flandres – Courtrai', ['Lille-Flandres', 'Tourcoing'], ['Courtrai', 'Mouscron']);
  serves('tram-basel', '3', ['Gare de Saint-Louis', 'Soleil'], ['Barfüsserplatz', 'Burgfelderhof']);
  serves('tram-geneva', '17', ['Parc Montessuit', 'Perrier-Aubrac'], ['Moillesulaz, douane', 'Peillonnex']);
  serves('tram-lyon', 'T5', ['Eurexpo', 'ZAC du Chêne', 'Parc du Chêne', 'Grange Blanche']);
});

test('stations are in France, on their lines, and spelled as in France', () => {
  for (const [x, y, name] of Object.values(map.places)) {
    assert.ok(x > -5.2 && x < 9.6 && y > 41.3 && y < 51.1, name + ' is in mainland France or Corsica');
    assert.doesNotMatch(name, /^\p{Ll}{3}|Hall \d|^\s|\s$|\s\s/u);
  }
  for (const line of map.lines) assert.ok(R.stopsOf(line).length > 0, line.name + ' has stops');
  for (const line of map.lines.filter(({ type }) => type === 'cr')) assert.doesNotMatch(line.name, /Tgv|Lcdf| FT\b| En | Sur | Les Bains/);
});

test('the README and the coverage report give the map’s own counts', () => {
  const lines = map.lines.length, stations = Object.keys(map.places).length.toLocaleString('en-US');
  assert.ok(load('README.md').replace(/\s+/g, ' ').includes(`${lines} lines and ${stations} stations and stops`));
  const report = load('tools/france/coverage.md'), rows = [...report.matchAll(/^\| [^|]+ \| ([\d,]+) \| ([\d,]+) \| ([\d.]+)% \| ([\d,]+) \|$/gm)].map(row => row.slice(1).map(text => +text.replace(/,/g, '')));
  assert.equal(rows.length, 6);
  assert.equal(rows.reduce((sum, row) => sum + row[3], 0), lines);
  for (const [eligible, represented] of rows) assert.ok(represented >= eligible * .95);
  assert.ok(report.includes(`${stations} stations and stops`));
  assert.doesNotMatch(report, /not drawn\*\*/);
});

test('TGVs to Lyon take the high-speed line and slow trains the old one by Dijon', () => {
  const passes = (line, [x, y]) => native(R.piecesOf(line, map)).some(points => { const track = R.makeTrack(points); return track.even(4000).some(([lon, lat]) => Math.hypot((lon - x) * .69, lat - y) < .02); });
  const [tgv] = find('hsr', 'OUIGO Paris – Lyon'), [slow] = find('cr', 'K7 Paris – Lyon Part Dieu'), creusot = [4.499, 46.765], dijon = [5.027, 47.323];
  assert.deepEqual([passes(tgv, creusot), passes(tgv, dijon), passes(slow, creusot), passes(slow, dijon)], [true, false, false, true]);
});
