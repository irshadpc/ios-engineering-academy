import test from 'node:test';
import assert from 'node:assert/strict';
import {actorOutcome} from '../site/content/actor-lab.js';

for(const first of ['A','B']){
  const second=first==='A'?'B':'A';
  test(`stale competing checks overspend, ${first} resumes first`,()=>{
    const r=actorOutcome('stale',first,'compete');
    assert.equal(r.balance,-40);
    assert.equal(r.outcome,'negative');
    assert.deepEqual(r.commits,[first,second]);
    assert.deepEqual(r.trace.map(x=>x.id),['A','B',first,second]);
    assert.deepEqual(r.trace.map(x=>x.balance),[100,100,100-r.requests[first],-40]);
    assert(r.trace.slice(0,2).every(x=>x.phase==='Check → suspend'));
  });
  test(`fresh check protects balance, ${first} resumes first`,()=>{
    const r=actorOutcome('recheck',first,'compete');
    assert.deepEqual(r.commits,[first]);
    assert.equal(r.outcome,first);
    assert.equal(r.balance,first==='A'?40:20);
    assert.equal(r.trace.at(-1).phase,'Resume → reject');
    assert(r.trace.every(x=>x.balance>=0));
  });
  for(const policy of ['stale','recheck']){
    test(`both requests fit with ${policy}, ${first} resumes first`,()=>{
      const r=actorOutcome(policy,first,'fit');
      assert.deepEqual(r.commits,[first,second]);
      assert.equal(r.balance,10);
      assert.equal(r.outcome,'both');
      assert(r.trace.every(x=>x.balance>=0));
    });
  }
}
test('schedule rejects invalid inputs; separate runs do not share state',()=>{
  for(const args of [['invalid','A','fit'],['stale','invalid','fit'],['stale','A','invalid']]){
    assert.throws(()=>actorOutcome(...args),RangeError);
  }
  const r=actorOutcome('stale','A','fit');
  r.requests.A=999;r.trace[0].balance=0;r.commits.length=0;
  const next=actorOutcome('stale','A','fit');
  assert.equal(next.requests.A,40);assert.equal(next.trace[0].balance,100);
  assert.deepEqual(next.commits,['A','B']);
});
