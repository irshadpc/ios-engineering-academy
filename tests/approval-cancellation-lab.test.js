import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cancellationOutcome,approvalChallenge} from '../site/content/approval-cancellation-lab.js';
test('cancellation at each boundary: entry-only vs fresh commit check',()=>{
  for(const policy of ['entry-only','commit-check']){
    for(const timing of ['none','pending','after']){
      const model=cancellationOutcome(policy,timing);
      const refused=policy==='commit-check'&&timing==='pending';
      assert.equal(model.balance,refused?100:20);
      assert.equal(model.outcome,refused?'cancelled':'committed');
      assert.equal(model.trace.filter(s=>s.phase==='Debit').length,refused?0:1);
      assert.equal(model.trace.at(-1).balance,model.balance);
      if(timing==='after')assert.equal(model.trace.at(-1).phase,'Cancellation requested after debit');
    }
  }
  assert.throws(()=>cancellationOutcome('unknown','none'),RangeError);
  assert.throws(()=>cancellationOutcome('commit-check','unknown'),RangeError);
});
test('native handoff references the real cancellation test and starter',()=>{
  for(const path of [approvalChallenge.starter,approvalChallenge.tests,approvalChallenge.guide])assert.ok(readFileSync(path,'utf8').length>0);
  assert.match(readFileSync(approvalChallenge.tests,'utf8'),/testCancellationWhileValidationSuspendedDoesNotDebit/);
  assert.equal(approvalChallenge.command,'cd swift-labs && swift test --filter ApprovalBudgetTests');
});
