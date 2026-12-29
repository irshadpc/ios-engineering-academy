import test from 'node:test';
import assert from 'node:assert/strict';
import {replayBridge} from '../site/content/continuation-practice.js';

test('a gated callback resumes exactly once for every fixture',()=>{
  for(const [order,result] of Object.entries({timeout:'timeout',success:'success',early:'cancel',duplicate:'success',quiet:'cancel'})){
    const trace=replayBridge(order,'gate');
    assert.equal(trace.result,result);
    assert.equal(trace.events.filter(e=>e.includes('resume once')).length,1);
  }
});
test('forwarding drops early cancellation and traps on repeated terminal events',()=>{
  for(const order of ['success','duplicate','timeout'])assert.equal(replayBridge(order,'forward').result,'trap');
  assert.equal(replayBridge('early','forward').result,'success');
  assert.equal(replayBridge('quiet','forward').result,'cancel');
  assert.throws(()=>replayBridge('unknown','forward'),RangeError);
});
