import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observationOutcome,observationChallenge,mountObservationTransfer} from '../site/content/observation-lab.js';

test('stopped and restarted live observers distinguish weak, active and identity checks',()=>{
  for(const scenario of ['stop','restart'])for(const policy of ['weak','active','identity']){
    const model=observationOutcome(scenario,policy);
    const accepted=policy==='weak'||(policy==='active'&&scenario==='restart');
    assert.equal(model.acceptedOld,accepted);
    assert.equal(model.contractMet,!accepted);
    assert.deepEqual(model.received,[...(scenario==='restart'?[2]:[]),...(accepted?[1]:[])]);
    assert.equal(model.observerCount,scenario==='restart'?1:0);
    assert.match(model.trace[0],/Capture/);
    assert.match(model.trace.at(-1),accepted?/accepted/:/ignored/);
  }
});
test('active flag is insufficient after a restart, even with weak capture',()=>{
  assert.equal(observationOutcome('stop','active').contractMet,true);
  assert.equal(observationOutcome('restart','active').contractMet,false);
  assert.equal(observationOutcome('restart','identity').contractMet,true);
});
test('invalid controls rejected and native bridge uses existing deterministic tests',()=>{
  assert.throws(()=>observationOutcome('unknown','weak'),RangeError);
  assert.throws(()=>observationOutcome('stop','unknown'),RangeError);
  assert.equal(observationChallenge.command,'cd swift-labs && swift test --filter ReceiptObservationTests');
  const suite=readFileSync(new URL('../'+observationChallenge.tests,import.meta.url),'utf8');
  assert.match(suite,/func testCapturedDeliveryAfterStopIsIgnoredWhileOwnerStillAlive/);
  assert.match(suite,/func testCapturedDeliveryFromOldSubscriptionIsIgnoredAfterRestart/);
  assert.match(readFileSync(new URL('../'+observationChallenge.starter,import.meta.url),'utf8'),/class ReceiptObserver/);
});

test('the progressive card keeps the workspace primary lab selector unique',()=>{
  const control={addEventListener(){}};
  const form={elements:{scenario:control,policy:control,prediction:control},addEventListener(){},reset(){}};
  const host={innerHTML:'',querySelector(selector){return selector==='form'?form:{};}};
  mountObservationTransfer(host);
  const section=host.innerHTML.match(/<section class="([^"]+)" aria-labelledby="observation-title">/);
  assert.ok(section,'continuation is a labelled section');
  const classes=section[1].split(/\s+/);
  assert.ok(classes.includes('observation-lab'));
  assert.ok(classes.includes('card'));
  assert.ok(!classes.includes('lab'),'only the primary experiment is a .lab route target');
});
