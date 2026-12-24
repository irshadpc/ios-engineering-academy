import test from 'node:test';
import assert from 'node:assert/strict';
import {identityOutcome} from '../site/content/identity-lab.js';

const expectedOrder={reverse:['T-102','T-101'],insert:['T-103','T-101','T-102']};
for(const operation of Object.keys(expectedOrder)){
  test(`stable receipt keys preserve Coffee draft through ${operation}`,()=>{
    const {before,after,owner}=identityOutcome('stable',operation);
    assert.deepEqual(before.map(r=>r.id),['T-101','T-102']);
    assert.deepEqual(before.map(r=>r.draft),[true,false]);
    assert.deepEqual(after.map(r=>r.id),expectedOrder[operation]);
    assert.deepEqual(after.map(r=>r.key),expectedOrder[operation]);
    assert.equal(owner,'T-101');
    assert.equal(after.filter(r=>r.draft).length,1);
  });
  test(`positional keys misassociate draft through ${operation}`,()=>{
    const {after,owner}=identityOutcome('position',operation);
    assert.equal(owner,expectedOrder[operation][0]);
    assert.deepEqual(after.map(r=>r.key),after.map((_,i)=>String(i)));
    assert.equal(after.filter(r=>r.draft).length,1);
  });
  test(`fresh keys abandon old state through ${operation}`,()=>{
    const {before,after,owner}=identityOutcome('fresh',operation);
    assert.equal(owner,'none');
    assert(after.every(r=>!r.draft && before.every(b=>b.key!==r.key)));
    assert.equal(new Set(after.map(r=>r.key)).size,after.length);
  });
}
test('models are independent and reject unsupported inputs',()=>{
  const first=identityOutcome('stable','reverse');
  first.before[0].draft=false;first.after[0].id='invalid';
  assert.equal(identityOutcome('stable','reverse').owner,'T-101');
  assert.deepEqual(identityOutcome('stable','reverse').after.map(r=>r.id),expectedOrder.reverse);
  assert.throws(()=>identityOutcome('unknown','reverse'),RangeError);
  assert.throws(()=>identityOutcome('stable','unknown'),RangeError);
});
