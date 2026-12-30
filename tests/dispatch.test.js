import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchTrace,dispatchFeedback,mountDispatch} from '../site/content/dispatch.js';
import {topics} from '../site/content/swift-revision.js';

test('dispatch compares one formatter at three call sites and rejects missing predictions',()=>{
  assert.equal(topics.find(t=>t.id==='dispatch').mountPractice,mountDispatch);
  for(const [contract,custom,expected] of [
    ['extension',true,['Business','Standard','Standard']],
    ['required',true,['Business','Business','Business']],
    ['extension',false,['Standard','Standard','Standard']],
    ['required',false,['Standard','Standard','Standard']]
  ]){
    for(const guess of ['Standard','Business']){
      const trace=dispatchTrace(contract,custom,guess);
      assert.deepEqual(trace.calls,expected);
      assert.equal(trace.matched,guess===expected[1]);
    }
  }
  assert.throws(()=>dispatchTrace('extension',true,''),RangeError);
  assert.throws(()=>dispatchTrace('other',false,'Standard'),RangeError);
});

test('wrong protocol-dispatch predictions explain the call-site rule and offer a falsifiable next experiment',()=>{
  const wrong=dispatchFeedback('extension',true,'Business');
  assert.equal(wrong.expected,'Standard');
  assert.equal(wrong.matched,false);
  assert.match(wrong.reason,/generic or existential caller/);
  assert.match(wrong.nextExperiment,/Add label\(\) to the protocol requirements/);
  const right=dispatchFeedback('required',true,'Business');
  assert.equal(right.matched,true);
  assert.equal(right.expected,'Business');
  assert.match(right.nextExperiment,/Remove Receipt\.label\(\)/);
});
