import test from 'node:test';
import assert from 'node:assert/strict';
import {testingOutcome} from '../site/content/testing-lab.js';
test('all eighteen policy, schedule and assertion combinations',()=>{
  for(const policy of ['unguarded','generation'])for(const schedule of ['forward','reverse','both'])for(const oracle of ['nonempty','latest','freshness']){
    const model=testingOutcome(policy,schedule,oracle);
    assert.equal(model.cases.length,schedule==='both'?2:1);
    for(const c of model.cases){
      const stale=policy==='unguarded';
      const wrongFinal=stale&&c.order==='reverse';
      assert.equal(c.displayed,wrongFinal?'A':'B');
      assert.equal(c.finalMatches,!wrongFinal);
      assert.equal(c.stalePublished,stale);
      assert.equal(c.contractMet,!stale);
      assert.equal(c.passed,oracle==='nonempty'||(oracle==='latest'?!wrongFinal:!stale));
      assert.equal(c.trace.length,4);
      assert(c.trace[0].includes('Start A'));assert(c.trace[1].includes('Start B'));
    }
    assert.equal(model.contractMet,policy==='generation');
    assert.equal(model.passed,policy==='generation'||oracle==='nonempty'||(oracle==='latest'&&schedule==='forward'));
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

test('forward completion defeats final-only assertion but not a trace assertion',()=>{
  const finalOnly=testingOutcome('unguarded','forward','latest');
  assert.equal(finalOnly.passed,true);
  assert.equal(finalOnly.contractMet,false);
  const trace=testingOutcome('unguarded','forward','freshness');
  assert.equal(trace.passed,false);
  assert.equal(trace.cases[0].finalMatches,true);
  assert.equal(trace.cases[0].stalePublished,true);
  assert.match(trace.cases[0].trace[2],/display A/);
  const guarded=testingOutcome('generation','forward','freshness');
  assert.equal(guarded.passed,true);
  assert.match(guarded.cases[0].trace[2],/ignore stale/);
});
