import test from 'node:test';
import assert from 'node:assert/strict';
import {checkCapture,simulateCapturedAmount} from '../site/content/sendable-practice.js';

test('the reference is only type checked and changes severity by language mode',()=>{
  for(const [mode,expected] of [['5','warning'],['6','error']]){
    const attempt=checkCapture(mode,'reference');
    assert.equal(attempt.result,expected);
    assert.match(attempt.trace,/type check only/);
    assert.equal(attempt.observed,150);
  }
});
test('the snapshot preserves the approved amount in both modes',()=>{
  for(const mode of ['5','6']){
    const attempt=checkCapture(mode,'snapshot');
    assert.equal(attempt.result,'clean');
    assert.equal(attempt.trace,'Export 100 · draft 150');
    assert.equal(attempt.observed,100);
  }
  assert.throws(()=>checkCapture('4','reference'),RangeError);
  assert.throws(()=>checkCapture('6','constructor'),RangeError);
});
test('controlled replay separates a copied reference from a captured scalar value',()=>{
  assert.equal(simulateCapturedAmount('reference'),150);
  assert.equal(simulateCapturedAmount('snapshot'),100);
  assert.throws(()=>simulateCapturedAmount('unknown'),RangeError);
});
