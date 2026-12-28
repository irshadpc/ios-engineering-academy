import test from 'node:test';
import assert from 'node:assert/strict';
import {accountTrace,mountAccount} from '../site/content/account-switch.js';
import {topics} from '../site/content/swift-revision.js';

test('switch clears the visible balance and old replies cannot end a newer load',()=>{
  assert.equal(topics.find(t=>t.id==='await').mountPractice,mountAccount);
  for(const route of ['B','A']){
    for(const order of ['old','new']){
      const expected=route==='A'?25:0;
      const trace=accountTrace(route,order,'request');
      assert.deepEqual(trace.map(step=>step.amount),[null,order==='old'?null:expected,expected]);
      assert.deepEqual(trace.slice(1).map(step=>step.applied),order==='old'?[false,true]:[true,false]);
    }
  }
});
test('checking only the account misses a return visit and final-only assertions miss transient leaks',()=>{
  assert.equal(accountTrace('B','new','none')[2].amount,80);
  assert.equal(accountTrace('B','new','account')[2].amount,0);
  assert.equal(accountTrace('A','new','account')[2].amount,80);
  assert.deepEqual(accountTrace('A','old','account').map(s=>s.amount),[null,80,25]);
  assert.throws(()=>accountTrace('A','old','unknown'),RangeError);
});
