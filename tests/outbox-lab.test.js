import test from 'node:test';
import assert from 'node:assert/strict';
import {outboxOutcome} from '../site/content/outbox-lab.js';
test('eight crash schedules conserve unrelated pending intent and distinguish restart from recovery',()=>{
  for(const storage of ['durable','volatile'])for(const crash of ['before-save','before-send','before-ack','after-ack']){
    const model=outboxOutcome(storage,crash);
    const restart=crash==='after-ack'?'confirmed':crash==='before-save'||storage==='volatile'?'missing':'pending';
    assert.equal(model.restart,restart);
    assert.equal(model.final,restart==='pending'?'confirmed':restart);
    assert.equal(model.effects,crash==='after-ack'||crash==='before-ack'||restart==='pending'?1:0);
    assert.deepEqual(model.pending,['B-91']);
    assert.equal(model.needsReconciliation,storage==='volatile'&&crash==='before-ack');
    assert(model.trace.some(s=>s.step==='Process terminates'));
  }
});
test('durable restart after remote commit reuses receipt with no duplicate effect',()=>{
  const model=outboxOutcome('durable','before-ack');
  assert.equal(model.restart,'pending');assert.equal(model.final,'confirmed');assert.equal(model.effects,1);
  assert(model.trace.some(step=>step.step==='Retry A-17 · replay receipt'));
});
test('memory-only record can disappear despite server commit',()=>{
  const model=outboxOutcome('volatile','before-ack');
  assert.equal(model.restart,'missing');assert.equal(model.effects,1);assert.equal(model.needsReconciliation,true);
  assert(model.trace.some(step=>step.step==='No automatic retry'));
});
test('reject unknown policies and windows',()=>{
  assert.throws(()=>outboxOutcome('unknown','before-ack'),RangeError);
  assert.throws(()=>outboxOutcome('durable','unknown'),RangeError);
});
