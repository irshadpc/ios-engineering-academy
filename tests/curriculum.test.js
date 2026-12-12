import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateGraph } from '../site/platform/curriculum.js';
const data = JSON.parse(fs.readFileSync(new URL('../site/content/ios.json', import.meta.url)));
test('published prerequisite graph is acyclic', () => assert.doesNotThrow(() => validateGraph(data.lessons)));
test('rejects missing, duplicate and cyclic prerequisites', () => {
  const lesson = (id, prerequisites = []) => ({id, prerequisites});
  for (const invalid of [[lesson('a',['b'])], [lesson('a'),lesson('a')], [lesson('a',['a'])], [lesson('a',['b']),lesson('b',['a'])], [lesson('a'),lesson('b',['a','a'])]]) {
    assert.throws(() => validateGraph(invalid));
  }
  assert.doesNotThrow(() => validateGraph([lesson('a'),lesson('b',['a']),lesson('c',['a','b'])]));
});
