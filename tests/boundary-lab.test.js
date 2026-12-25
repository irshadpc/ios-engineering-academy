import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryOutcome} from '../site/content/boundary-lab.js';
test('concrete construction blocks all fixtures in this offline harness',()=>{
  for(const fixture of ['success','denied','timeout']){
    const model=boundaryOutcome('concrete',fixture);
    assert.equal(model.outcome,'blocked');assert.equal(model.fixtureUsed,false);
    assert.equal(model.trace.length,4);
    assert.match(model.trace[2].detail,/stops without making a request/);
  }
});
test('injected port reaches each deterministic fixture including denied and timeout',()=>{
  for(const [fixture,expected] of [['success','balance'],['denied','denied'],['timeout','timeout']]){
    const model=boundaryOutcome('injected',fixture);
    assert.equal(model.outcome,expected);assert.equal(model.fixtureUsed,true);
    assert.equal(model.trace.length,4);assert.match(model.trace[2].step,/fixture adapter/);
    assert.match(model.trace[3].detail,fixture==='success'?/12500 minor units/:/no balance returned/);
  }
});
test('reject invalid configuration',()=>{
  assert.throws(()=>boundaryOutcome('unknown','success'),RangeError);
  assert.throws(()=>boundaryOutcome('injected','unknown'),RangeError);
});
