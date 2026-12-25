import test from 'node:test';
import assert from 'node:assert/strict';
import {testingOutcome} from '../site/content/testing-lab.js';
test('all twelve policy, schedule and assertion combinations',()=>{
  for(const policy of ['unguarded','generation'])for(const schedule of ['forward','reverse','both'])for(const oracle of ['nonempty','latest']){
    const model=testingOutcome(policy,schedule,oracle);
    assert.equal(model.cases.length,schedule==='both'?2:1);
    for(const c of model.cases){
      const stale=policy==='unguarded'&&c.order==='reverse';
      assert.equal(c.displayed,stale?'A':'B');
      assert.equal(c.contractMet,!stale);
      assert.equal(c.passed,!stale||oracle==='nonempty');
      assert.equal(c.trace.length,4);
      assert(c.trace[0].includes('Start A'));assert(c.trace[1].includes('Start B'));
    }
    assert.equal(model.contractMet,policy==='generation'||schedule==='forward');
    assert.equal(model.passed,model.contractMet||oracle==='nonempty');
  }
});
test('weak assertion passes a mutated implementation even with both schedules',()=>{
  const weak=testingOutcome('unguarded','both','nonempty');
  assert.equal(weak.passed,true);assert.equal(weak.contractMet,false);
  const strong=testingOutcome('unguarded','both','latest');
  assert.equal(strong.passed,false);assert.deepEqual(strong.cases.map(c=>c.passed),[true,false]);
});
test('guarded implementation ignores late A with exact assertion',()=>{
  const model=testingOutcome('generation','reverse','latest');
  assert.equal(model.passed,true);assert.match(model.cases[0].trace.at(-1),/ignore stale response/);
});
test('invalid controls reject',()=>{
  assert.throws(()=>testingOutcome('unknown','both','latest'),RangeError);
  assert.throws(()=>testingOutcome('generation','unknown','latest'),RangeError);
  assert.throws(()=>testingOutcome('generation','both','unknown'),RangeError);
});
