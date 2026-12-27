import test from 'node:test';
import assert from 'node:assert/strict';
import {securityOutcome} from '../site/content/security-lab.js';
test('keychain accessibility and server authorization are independent boundaries',()=>{
  for(const state of ['boot','unlocked','relocked'])for(const policy of ['unlocked','after-first'])for(const session of ['active','revoked']){
    const m=securityOutcome(state,policy,session);
    const accessible=state==='unlocked'||state==='relocked'&&policy==='after-first';
    assert.equal(m.accessible,accessible);
    assert.equal(m.requests,accessible?1:0);
    assert.equal(m.outcome,!accessible?'deferred':session==='revoked'?'denied':'read');
    assert.equal(m.trace.some(s=>s.startsWith('Server:')),accessible);
  }
  assert.equal(securityOutcome('boot','after-first','active').outcome,'deferred');
  assert.equal(securityOutcome('relocked','after-first','revoked').outcome,'denied');
  assert.throws(()=>securityOutcome('other','unlocked','active'),RangeError);
  assert.throws(()=>securityOutcome('boot','other','active'),RangeError);
  assert.throws(()=>securityOutcome('boot','unlocked','other'),RangeError);
});
