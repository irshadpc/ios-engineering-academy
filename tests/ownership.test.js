import test from 'node:test';
import assert from 'node:assert/strict';
import {receiptOutcome} from '../site/platform/ownership.js';

for (const [capture, withQueue] of [
  ['strong', {aliveAfterDismissal: true, callback: 'refresh'}],
  ['weak', {aliveAfterDismissal: false, callback: 'skipped'}],
  ['none', {aliveAfterDismissal: false, callback: 'independent'}],
  ['unowned', {aliveAfterDismissal: false, callback: 'trap'}]
]) {
  test(`receipt screen: ${capture} capture, with and without a queued callback`, () => {
    assert.deepEqual(receiptOutcome(capture, true), withQueue);
    assert.deepEqual(receiptOutcome(capture, false),
      {aliveAfterDismissal: false, callback: 'none'});
  });
}
