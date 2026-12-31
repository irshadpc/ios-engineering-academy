import test from 'node:test';
import assert from 'node:assert/strict';
import {exportReceipt} from '../site/content/capture-practice.js';

test('supported callback modes preserve one-shot delivery semantics',()=>{
  assert.deepEqual(exportReceipt('live',false),[150]);
  assert.deepEqual(exportReceipt('snapshot',false),[100]);
  assert.deepEqual(exportReceipt('inline',false),[100]);
  assert.deepEqual(exportReceipt('live',true),[]);
  assert.deepEqual(exportReceipt('snapshot',true),[]);
  assert.deepEqual(exportReceipt('inline',true),[100]);
});

test('unsupported modes and non-boolean cancellation are rejected instead of silently replayed',()=>{
  for(const mode of ['', 'later', 'async', null, undefined])
    assert.throws(()=>exportReceipt(mode,false),RangeError);
  for(const cancel of [0,1,'false',null,undefined])
    assert.throws(()=>exportReceipt('live',cancel),RangeError);
});
