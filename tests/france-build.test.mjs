import assert from 'node:assert/strict';
import test from 'node:test';
import { compileFrance, gate, polished, thinned } from '../tools/france/build.mjs';
import { branches, cityLines, corridors, missingFrom } from '../tools/france/inventory.mjs';
import { runsOf } from '../tools/france/trace.mjs';

// A nearly straight track of 41 points, 0.0005 degrees apart, with a branch at point 20.
const main = Array.from({ length: 41 }, (_, i) => [2 + i * .0005, 47 + (i % 2) * .000004]);
const branch = [...main.slice(0, 21), [2.0105, 47.0005], [2.011, 47.001]];

test('thinning leaves the same points on track that lines share, and keeps junctions and ends', () => {
  const [[a], [b], [back]] = thinned([[main], [branch], [main.toReversed()]], 3);
  assert.ok(a.length < 8, `${a.length} points are left of ${main.length}`);
  assert.deepEqual([a[0], a.at(-1)], [main[0], main.at(-1)]);
  const at = own => own.findIndex(p => p === main[20] || p.join() === main[20].join());
  assert.ok(at(a) > 0 && at(b) > 0, 'the junction is kept');
  assert.deepEqual(a.slice(0, at(a) + 1), b.slice(0, at(b) + 1));
  assert.deepEqual(back, a.toReversed());
});

test('thinning keeps a real bend', () => {
  const bend = [[2, 47], [2.001, 47], [2.002, 47.0005], [2.003, 47.0005]];
  assert.deepEqual(thinned([[bend]], 3), [[bend]]);
});

test('regional lines get the usual French spelling of their places', () => {
  for (const [raw, good] of Object.entries({
    'K2 Marseille – Aix En Provence – Gap – Briançon': 'K2 Marseille – Aix-en-Provence – Gap – Briançon',
    'C70+ Ca Tgv – Reims – Charleville – Sedan': 'C70+ Champagne-Ardenne TGV – Reims – Charleville – Sedan',
    'P20 Is – Tille – Dijon – Les Laumes': 'P20 Is-sur-Tille – Dijon – Les Laumes',
    'K61 Lille Flandres – Hirson – (Charleville – Mézières)': 'K61 Lille Flandres – Hirson – (Charleville-Mézières)',
    'P29 Besançon – Morteau – Lcdf': 'P29 Besançon – Morteau – La Chaux-de-Fonds',
    'K41 Lyon Part Dieu – Chambéry – Bourg St-Maurice FT': 'K41 Lyon Part Dieu – Chambéry – Bourg-Saint-Maurice',
    'K94+ Arras – Lille Europe – Boulogne – Rang-Du-Fliers Verton – Berck Tergv': 'K94+ Arras – Lille Europe – Boulogne – Rang-du-Fliers TERGV',
    'P73 Calais Ville – Rang-Du-Fliers – Verton – Berck': 'P73 Calais Ville – Rang-du-Fliers',
    'C23+ STRASBOURG – Sélestat Via MOLSHEIM': 'C23+ Strasbourg – Sélestat via Molsheim',
    'P20 Marvejols – La Bastide St Laurent L Bains': 'P20 Marvejols – La Bastide-Saint-Laurent-les-Bains',
    'C13 Annecy – St-Gervais Les Bains Le Fayet': 'C13 Annecy – Saint-Gervais-les-Bains-Le Fayet',
    'C3 Rennes – Montreuil-Sur-L\'Ille': 'C3 Rennes – Montreuil-sur-l\'Ille',
    'K8 Nantes – Les Sables D\'Olonne': 'K8 Nantes – Les Sables-d\'Olonne',
    'P9 Béziers – St Chély D\'Apcher': 'P9 Béziers – Saint-Chély-d\'Apcher',
    'P18 Nîmes-Avignon-Le Teil': 'P18 Nîmes – Avignon – Le Teil',
    'P10 Besançon V – Besançon Fc': 'P10 Besançon Viotte – Besançon Franche-Comté TGV',
    'P52 Saint-Gervais Les Bains – Chamonix – Vallorcine': 'P52 Saint-Gervais-les-Bains – Chamonix – Vallorcine',
    'C70 Reims – Champagne Ardenne Tgv': 'C70 Reims – Champagne-Ardenne TGV',
    'P53 Arras/Béthune – St-Pol-Sur-Ternoise – Étaples': 'P53 Arras / Béthune – Saint-Pol-sur-Ternoise – Étaples',
    'P51 Lens – Béthune – St-Pol-sur Ternoise': 'P51 Lens – Béthune – Saint-Pol-sur-Ternoise',
    'K7 Paris – Lyon P D': 'K7 Paris – Lyon Part Dieu',
    'P14 Villefranche Vernet Les Bains – Latour De Carol Enveitg': 'P14 Villefranche-Vernet-les-Bains – Latour-de-Carol-Enveitg',
    'C24+ Strasbourg – St Die des Vosges – Épinal': 'C24+ Strasbourg – Saint-Dié-des-Vosges – Épinal', 'C44 Nancy – Pont St Vincent': 'C44 Nancy – Pont-Saint-Vincent',
    'C16 Colomiers – St Cyprien Arènes': 'C16 Colomiers – Saint-Cyprien-Arènes',
    'D33 Bordeaux – Bergerac – Sarlat': 'D33 Bordeaux – Bergerac – Sarlat', 'K80 Beauce Express': 'K80 Beauce Express',
    'P9 Salbris – Romorantin – Valençay – Luçay le Mâle': 'P9 Salbris – Romorantin – Valençay – Luçay-le-Mâle',
    'P13 Paris – Chartres – Nogent le Rotrou': 'P13 Paris – Chartres – Nogent-le-Rotrou',
  })) assert.equal(polished(raw), good);
});

test('a train through Monaco or into Basel is cut at the border, with no stop abroad', () => {
  const inside = ([x]) => x < 7.41 || x > 7.44 && x < 7.55, exits = [{ node: 1, point: [7.41, 43.7] }], stop = (name, x, more = {}) => ({ id: name, name, point: [x, 43.7], ...more });
  const riviera = runsOf([stop('Nice', 7.26), stop("Cap-d'Ail", 7.4), stop('Monaco', 7.42), stop('Menton', 7.5)], inside, exits);
  assert.deepEqual(riviera.map(run => run.map(({ name, exits: abroad }) => name + (abroad ? '*' : ''))), [['Nice', "Cap-d'Ail", 'Monaco*'], ['Monaco*', 'Menton']]);
  const basel = runsOf([stop('Mulhouse', 7.34), stop('Basel SBB', 7.59, { abroad: true }), stop('Zürich', 8.5, { abroad: true })], inside, exits);
  assert.deepEqual(basel.map(run => run.map(({ name, exits: abroad }) => name + (abroad ? '*' : ''))), [['Mulhouse', 'Basel SBB*']]);
});

const passing = () => ({
  categories: Object.fromEntries(['highSpeed', 'intercity', 'regional', 'suburban', 'metro', 'tram'].map(key => [key, { eligible: 1000, represented: 950 }])),
  areas: Object.fromEntries(Array.from({ length: 13 }, (_, i) => ['Region ' + i, 1])), validation: [], missing: [], orphans: [],
});
test('the map is not published below 95%, without a required line, or with a stop that only undrawn patterns serve', () => {
  assert.deepEqual(gate(passing()), []);
  const low = passing(); low.categories.tram.represented = 949;
  assert.match(gate(low).join(), /^tram: 949 of 1000/);
  assert.match(gate({ ...passing(), missing: ['tram-nice L1'] }).join(), /Not drawn: tram-nice L1/);
  assert.match(gate({ ...passing(), orphans: ['Port (T1)'] }).join(), /served only by patterns that are not drawn: Port/);
  const empty = passing(); empty.areas['Region 3'] = 0;
  assert.match(gate(empty).join(), /Region 3 has no station/);
});

test('the inventory reports a corridor, a line or a branch that is not drawn', () => {
  const all = missingFrom([], []);
  assert.equal(all.length, corridors.length + cityLines.length + branches.length);
  const night = { category: 'intercity', stops: ['Briançon', 'Gap', 'Die', 'Crest', 'Paris Austerlitz'].map(name => ({ name, abroad: false })) };
  const row = 'Night trains: Paris Austerlitz – Crest – Die – Gap – Briançon';
  assert.ok(all.includes(row) && !missingFrom([night], []).includes(row));
  assert.ok(missingFrom([{ ...night, category: 'regional' }], []).includes(row));
});

test('the order of the input does not change the map', async () => {
  const codes = ['FR-ARA', 'FR-BFC', 'FR-BRE', 'FR-CVL', 'FR-20R', 'FR-GES', 'FR-HDF', 'FR-IDF', 'FR-NOR', 'FR-NAQ', 'FR-OCC', 'FR-PDL', 'FR-PAC'];
  const regions = Object.fromEntries(codes.map((code, i) => [code, { polygons: [[[[i, 45], [i + 1, 45], [i + 1, 46], [i, 46], [i, 45]]]] }]));
  const pattern = (id, category, name, from, to, more = {}) => ({ id, category, key: name, name, feed: '83582', operator: 'SNCF Voyageurs', trips: 9, profile: 'train', stops: [from, to].map(x => ({ id: 'S' + x, name: 'Gare ' + x, point: [x, 45.5] })), ...more });
  const patterns = [...codes.map((_, i) => pattern('r' + i, 'regional', 'K' + i + ' Est – Ouest', i + .2, i + .8)), pattern('t', 'highSpeed', 'TGV INOUI A – B', .2, 12.8), pattern('u', 'highSpeed', 'TGV INOUI A – B', 1.2, 12.8), pattern('m', 'metro', 'A', 1.2, 1.8, { system: 'lyon' })];
  const traced = patterns.map(({ stops }) => ({ parts: [[stops[0].point, stops[1].point]], stops: stops.map(({ id }) => id), reversals: [], legs: [], reason: null }));
  const files = async order => (await compileFrance({ patterns: order.map(i => patterns[i]), traced: order.map(i => traced[i]), excluded: {}, regions, inside: () => true, near: {} })).files;
  const one = await files([...patterns.keys()]), other = await files([...patterns.keys()].reverse());
  assert.ok(one['map.js'].includes('TGV INOUI A – B'));
  assert.deepEqual(other, one);
});
