import assert from 'node:assert/strict';
import test from 'node:test';
import { sources } from '../tools/france/fetch.mjs';

const OPEN = ['Public domain', 'ODbL 1.0', 'Licence Ouverte 1.0', 'Licence Ouverte 2.0'];

test('every France source is pinned, credited and free of keys', () => {
  assert.equal(new Set(sources.downloads.map(({ id }) => id)).size, sources.downloads.length);
  for (const source of sources.downloads) {
    assert.match(source.url, /^https:\/\//, source.id);
    assert.match(source.sha256, /^[0-9a-f]{64}$/, source.id);
    assert.match(source.updated, /^20\d\d-\d\d-\d\d$/, source.id);
    assert.ok(source.producer && source.licence, source.id);
    assert.doesNotMatch(JSON.stringify(source), /(?:api_?key|token)=/i, source.id);
  }
});

test('only openly licensed sources may feed the map', () => {
  for (const { id, use, licence } of sources.downloads) {
    if (use === 'evidence') assert.ok(!OPEN.includes(licence), id);
    else assert.ok(OPEN.includes(licence), id + ' ' + licence);
  }
  assert.equal(sources.downloads.find(({ id }) => id === '80921').use, 'evidence');
});
