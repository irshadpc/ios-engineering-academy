import test from 'node:test';
import assert from 'node:assert/strict';
import {compareFrameTraces,summarizeFrameTrace,frameTraceProfiles} from '../site/content/frame-trace.js';
test('same mean hides a burst, and changing only the nominal interval reverses the comparison',()=>{
  const a=compareFrameTraces(60),b=compareFrameTraces(120);
  assert.equal(a.steady.mean,12);assert.equal(a.burst.mean,12);
  assert.equal(a.steady.overCount,0);assert.equal(a.burst.overCount,1);
  assert.equal(a.winner,'burst');
  assert.equal(b.steady.overCount,6);assert.equal(b.burst.overCount,1);
  assert.equal(b.winner,'steady');
  assert.deepEqual(b.burst.overIndices,[6]);
  assert.equal(b.burst.maximum,32);
});
test('exact interval is not above it; order and burst evidence are retained',()=>{
  const interval=1000/60;
  const model=summarizeFrameTrace(60,[interval+0.1,0,interval,interval+1]);
  assert.deepEqual(model.overIndices,[1,4]);
  assert.equal(model.count,4);
  assert.equal(model.maximum,interval+1);
  assert.deepEqual(frameTraceProfiles.burst,[8,8,8,8,8,32]);
});
test('invalid or empty synthetic traces are rejected',()=>{
  for(const args of [[90,[1]],[60,[]],[60,[NaN]],[60,[Infinity]],[60,[-1]],[60,[101]],[60,['8']],[60,null]])assert.throws(()=>summarizeFrameTrace(...args),RangeError);
});
