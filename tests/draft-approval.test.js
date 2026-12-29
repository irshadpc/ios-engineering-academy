import test from 'node:test';
import assert from 'node:assert/strict';
import {draftTrace} from '../site/content/draft-approval.js';

test('only name equality accepts the stale undo reply',()=>{
  for(const policy of ['name','revision']){
    assert.equal(draftTrace('none',policy).applied,true);
    assert.equal(draftTrace('change',policy).applied,false);
    const undo=draftTrace('undo',policy);
    assert.equal(undo.applied,policy==='name');
    assert.equal(undo.stale,policy==='name');
    assert.match(undo.steps.at(-1),/Mira · v3/);
  }
});
test('unknown controls cannot silently approve',()=>{
  assert.throws(()=>draftTrace('constructor','name'),RangeError);
  assert.throws(()=>draftTrace('undo','unknown'),RangeError);
});
