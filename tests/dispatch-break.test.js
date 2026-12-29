import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchBreakTrace,dispatchTrace} from '../site/content/dispatch.js';

test('extension-only member remains concrete-only after its default is removed',()=>{
  const result=dispatchBreakTrace('extension',true,'direct-only');
  assert.deepEqual(result.calls,[true,false,false]);
  assert.equal(result.matched,true);
});

test('a protocol requirement preserves generic and existential dispatch without a default',()=>{
  const result=dispatchBreakTrace('required',true,'all');
  assert.deepEqual(result.calls,[true,true,true]);
  assert.equal(result.matched,true);
});

test('a conformer without an implementation fails conformance before dispatch',()=>{
  const result=dispatchBreakTrace('required',false,'conformance-error');
  assert.deepEqual(result.calls,[false,false,false]);
  assert.equal(result.expected,'conformance-error');
  assert.equal(result.matched,true);
});

test('wrong compile prediction is rejected with explanatory mismatch, not treated as success',()=>{
  const result=dispatchBreakTrace('extension',true,'all');
  assert.equal(result.expected,'direct-only');
  assert.equal(result.matched,false);
});

test('invalid break-test choices fail fast',()=>{
  assert.throws(()=>dispatchBreakTrace('other',true,'all'),RangeError);
  assert.throws(()=>dispatchBreakTrace('required',true,'unknown'),RangeError);
});

test('original dispatch prediction remains unchanged',()=>{
  assert.deepEqual(dispatchTrace('extension',true,'Standard').calls,['Business','Standard','Standard']);
  assert.deepEqual(dispatchTrace('required',true,'Business').calls,['Business','Business','Business']);
});


test('a required member without a conformer witness is a conformance error before dispatch',()=>{
  const result=dispatchBreakTrace('required',false,'conformance-error');
  assert.deepEqual(result.calls,[false,false,false]);
  assert.equal(result.expected,'conformance-error');
  assert.equal(result.matched,true);
});

test('the invalid conformance cannot be mislabeled as a valid no-call prediction',()=>{
  const result=dispatchBreakTrace('required',false,'none');
  assert.equal(result.expected,'conformance-error');
  assert.equal(result.matched,false);
});
