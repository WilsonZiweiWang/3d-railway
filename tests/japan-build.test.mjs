import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mapSource, textSource } from '../tools/japan/build.mjs';

test('generated JavaScript safely serializes text deterministically', () => {
  const special = "Shin'ei </script> \\path\u2028\u2029";
  const map = { id: 'japan', title: special };
  const text = { places: { [special]: special } };
  const mapScript = mapSource(map), textScript = textSource('ja', text);

  assert.equal(mapSource(map), mapScript);
  assert.equal(textSource('ja', text), textScript);
  for (const script of [mapScript, textScript]) {
    assert.ok(!script.includes('</script>'));
    assert.ok(!/[\u2028\u2029]/.test(script));
    assert.ok(script.includes('\\u003c/script>'));
    assert.ok(script.includes('\\\\path\\u2028\\u2029'));
  }

  let addedMap, addedText;
  vm.runInNewContext(mapScript, { RailMaps: { add: value => { addedMap = value; } } });
  vm.runInNewContext(textScript, { RailMaps: { addText: (...args) => { addedText = args; } } });
  assert.equal(JSON.stringify(addedMap), JSON.stringify(map));
  assert.equal(JSON.stringify(addedText), JSON.stringify(['japan', 'ja', text]));
});
