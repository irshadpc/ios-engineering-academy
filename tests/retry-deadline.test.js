import test from 'node:test';
import assert from 'node:assert/strict';
import {deadlineOutcome} from '../site/content/retry-deadline.js';
test('absolute deadline accounts for prior request and wait; exact boundary expires',()=>{
  for(const [budget,calls,elapsed,outcome] of [[500,1,500,'expired'],[550,1,550,'expired'],[650,2,650,'expired'],[850,2,850,'expired'],[900,2,850,'response']]){
    const bounded=deadlineOutcome(budget,'absolute');
    assert.deepEqual([bounded.calls,bounded.elapsed,bounded.outcome],[calls,elapsed,outcome]);
    assert.ok(bounded.trace.every((s,i,a)=>i===0||s.at>=a[i-1].at));
    assert.equal(bounded.trace.at(-1).at,elapsed);
    const reset=deadlineOutcome(budget,'per-attempt');
    assert.deepEqual([reset.calls,reset.elapsed,reset.outcome],[2,850,'response']);
    assert.equal(reset.withinDeadline,850<budget);
  }
  assert.throws(()=>deadlineOutcome(0,'absolute'),RangeError);
  assert.throws(()=>deadlineOutcome(650,'other'),RangeError);
});
