import test from 'node:test';
import assert from 'node:assert/strict';
import {checkAccess} from '../site/content/access-practice.js';
test('client distinguishes access diagnostics from rejected debits',()=>{
  for(const [key,expected] of Object.entries({read:'100',write:'Build fails',pending:'Build fails',debit:'60',over:'100'})){
    for(const guess of ['100','60','Build fails']){
      const result=checkAccess(key,guess);
      assert.equal(result.outcome,expected);
      assert.equal(result.matched,guess===expected);
      assert.ok(result.reason);
    }
  }
});
test('missing or invalid choices cannot count as attempts',()=>{
  assert.throws(()=>checkAccess('write',''),RangeError);
  assert.throws(()=>checkAccess('constructor','60'),RangeError);
});
