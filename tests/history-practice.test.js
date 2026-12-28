import test from 'node:test';
import assert from 'node:assert/strict';
import {topics} from '../site/content/swift-revision.js';
import {withHistoryPractice,historyTrace} from '../site/content/history-practice.js';

test('both history routes share one experiment without replacing other practice',()=>{
  const updated=withHistoryPractice(topics);
  assert.deepEqual(updated.filter((t,i)=>t!==topics[i]).map(t=>t.id),['errors','di']);
  assert.equal(typeof updated.find(t=>t.id==='di').mountPractice,'function');
});
test('mapped history distinguishes empty from failed reads and bounds retries',()=>{
  for(const [input,state,count] of [['empty','Empty',1],['denied','Sign in',1],['malformed','Format error',1],['recover','ID 17',2],['offline','Unavailable',2]]){
    const mapped=historyTrace(input,'mapped');
    assert.equal(mapped.state,state);
    assert.equal(mapped.events.length,count);
    const fallback=historyTrace(input,'fallback');
    assert.equal(fallback.state,'Empty');
    assert.deepEqual(fallback.events,mapped.events.slice(0,1));
  }
  assert.throws(()=>historyTrace('unknown','mapped'),RangeError);
});
