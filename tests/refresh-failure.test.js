import test from 'node:test';
import assert from 'node:assert/strict';
import {failureTrace} from '../site/content/refresh-failure.js';

for(const scope of ['inside','outside']){
  test('receipt failure caught '+scope+' the scope',()=>{
    const correct=scope==='inside'?'keep':'cancel';
    const expected=failureTrace(scope,correct);
    assert.match(expected.feedback,/^Correct/);
    assert.match(expected.steps[2],scope==='inside'?/₹80/:/after the child exits/);
    for(const guess of ['instant',scope==='inside'?'cancel':'keep']){
      const wrong=failureTrace(scope,guess);
      assert.match(wrong.feedback,/^Reconsider/);
      assert.deepEqual(wrong.steps,expected.steps);
    }
  });
}
test('invalid replay inputs cannot reveal a result',()=>{
  assert.throws(()=>failureTrace('inside',''),RangeError);
  assert.throws(()=>failureTrace('unknown','keep'),RangeError);
});
