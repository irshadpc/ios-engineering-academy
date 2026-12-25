import test from 'node:test';
import assert from 'node:assert/strict';
import {httpOutcome} from '../site/content/http-lab.js';
test('all twelve recovery cases preserve the same client timeout observation',()=>{
  for(const window of ['before','after'])for(const contract of ['enforced','unsupported'])for(const action of ['lookup','same','new']){
    const m=httpOutcome(window,contract,action);
    const expected=action==='lookup'?(window==='after'?1:0):window==='before'?1:action==='same'&&contract==='enforced'?1:2;
    assert.equal(m.effects,expected);
    assert.equal(m.trace.length,5);
    assert.equal(m.trace[2].event,'Transport timeout');
    assert.equal(m.trace[2].detail,'No receipt is available. The client cannot infer whether the server committed.');
    assert.equal(m.trace[3].event,action==='lookup'?'Look up K-17':action==='same'?'POST · K-17':'POST · K-18');
  }
});
test('same key only prevents duplicate when contract is enforced; different key commits again',()=>{
  assert.equal(httpOutcome('after','enforced','same').trace[4].event,'Deduplicate K-17');
  assert.equal(httpOutcome('after','unsupported','same').trace[4].event,'Commit K-17');
  assert.equal(httpOutcome('after','enforced','new').effects,2);
});
test('lookup returns authoritative settled status without a second effect',()=>{
  assert.equal(httpOutcome('after','enforced','lookup').status,'Confirmed original operation');
  assert.equal(httpOutcome('before','unsupported','lookup').status,'Not found in this settled model');
  assert.equal(httpOutcome('before','enforced','lookup').effects,0);
});
test('unknown inputs are rejected',()=>{
  assert.throws(()=>httpOutcome('unknown','enforced','lookup'),RangeError);
  assert.throws(()=>httpOutcome('after','unknown','lookup'),RangeError);
  assert.throws(()=>httpOutcome('after','enforced','unknown'),RangeError);
});
