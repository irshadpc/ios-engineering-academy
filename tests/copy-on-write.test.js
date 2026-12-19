import test from 'node:test';
import assert from 'node:assert/strict';
import {copyOnWrite} from '../site/platform/copy-on-write.js';

for (const [target, original, copy, sharedAfter] of [
  ['copy', [1250,500], [1250,500,250], false],
  ['original', [1250,500,250], [1250,500], false],
  ['neither', [1250,500], [1250,500], true]
]) {
  test(`value independence: ${target}`, () => {
    const outcome = copyOnWrite(target);
    assert.deepEqual(outcome, {original, copy, sharedAfter});
    assert.equal(outcome.original === outcome.copy, sharedAfter);
  });
}
test('reject invalid target', () => assert.throws(() => copyOnWrite('both'), RangeError));
