import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {securityOutcome,mountSecurity} from '../site/content/security-lab.js';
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

test('security feedback is a persistent live region outside the hidden solution trace',()=>{
  const field={addEventListener(){}};
  const form={elements:{state:field,policy:field,session:field,prediction:field},addEventListener(){}};
  const host={innerHTML:'',querySelector(selector){return selector==='form'?form:{}}};
  mountSecurity(host);
  const status=host.innerHTML.indexOf('id="security-result" role="status" aria-atomic="true"');
  const hidden=host.innerHTML.indexOf('id="security-output" hidden');
  assert(status>=0 && hidden>status,'feedback must exist before the hidden trace, so it can be announced');
});

test('native security handoff is gated by the attempted trace and points at existing starter and tests',()=>{
  const field={addEventListener(){}};
  const form={elements:{state:field,policy:field,session:field,prediction:field},addEventListener(){}};
  const host={innerHTML:'',querySelector(selector){return selector==='form'?form:{}}};
  mountSecurity(host);
  const hidden=host.innerHTML.indexOf('id="security-output" hidden');
  for(const path of ['docs/SECURE_RECEIPT.md','swift-labs/Sources/AcademyCore/SecureReceiptRefresh.swift','swift-labs/Tests/AcademyCoreTests/SecureReceiptRefreshTests.swift']){
    const link='https://github.com/irshadpc/ios-engineering-academy/blob/main/'+path;
    assert(host.innerHTML.indexOf(link)>hidden);
    assert(fs.existsSync(new URL('../'+path,import.meta.url)));
  }
  assert(!host.innerHTML.includes('/solutions/'));
});
