import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readRetryOutcome,retryChallenge} from '../site/content/read-retry-lab.js';
const cases={
  success:[[2,1,'response'],[2,1,'response']],
  twice:[[2,1,'timeout'],[2,1,'timeout']],
  status:[[1,0,'http503'],[1,0,'http503']],
  terminal:[[1,0,'transportCancelled'],[1,0,'transportCancelled']],
  entry:[[2,1,'response'],[0,0,'taskCancelled']],
  first:[[1,0,'response'],[1,0,'taskCancelled']],
  wait:[[2,1,'response'],[1,1,'taskCancelled']],
  second:[[2,1,'response'],[2,1,'taskCancelled']]
};
test('read retry model: exact calls, waits and outcome at each boundary',()=>{
  for(const [scenario,expected] of Object.entries(cases))for(const [i,policy] of ['unchecked','checked'].entries()){
    const m=readRetryOutcome(scenario,policy);
    assert.deepEqual([m.calls,m.waits,m.outcome],expected[i],scenario+' '+policy);
    assert.equal(m.trace.filter(s=>s.startsWith('GET')).length,m.calls);
    assert.equal(m.trace.filter(s=>s.startsWith('Wait')).length,m.waits);
    assert.ok(m.calls<=2);
  }
  assert.throws(()=>readRetryOutcome('invalid','checked'),RangeError);
  assert.throws(()=>readRetryOutcome('success','invalid'),RangeError);
});
test('native handoff covers the actual retry cancellation suite',()=>{
  for(const path of [retryChallenge.starter,retryChallenge.tests,retryChallenge.guide])assert.ok(readFileSync(path,'utf8').length);
  assert.match(readFileSync(retryChallenge.tests,'utf8'),/testCancellationDuringWaitPreventsRetryEvenIfWaitReturns/);
  assert.match(readFileSync(retryChallenge.tests,'utf8'),/testCancellationDuringSecondAttemptDiscardsLateSuccessOrTimeout/);
});
