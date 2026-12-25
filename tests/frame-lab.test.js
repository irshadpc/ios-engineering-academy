import test from 'node:test';
import assert from 'node:assert/strict';
import {frameOutcome} from '../site/content/frame-lab.js';
test('same workload fits 60 Hz but exceeds 120 Hz',()=>{
  const a=frameOutcome(60,12,3),b=frameOutcome(120,12,3);
  assert.equal(a.total,15);assert.equal(a.over,false);assert(a.remaining>0);
  assert.equal(b.total,15);assert.equal(b.over,true);assert(b.remaining<0);
});
test('other work can change the verdict even if app alone fits',()=>{
  assert.equal(frameOutcome(60,12,0).over,false);
  assert.equal(frameOutcome(60,12,5).over,true);
});
test('zero, fractional boundary and bounded maximum durations',()=>{
  assert.equal(frameOutcome(120,0,0).remaining,1000/120);
  assert.equal(frameOutcome(120,8.3,0).over,false);
  assert.equal(frameOutcome(120,8.4,0).over,true);
  assert.equal(frameOutcome(60,16.6,0).over,false);
  assert.equal(frameOutcome(60,16.7,0).over,true);
  const max=frameOutcome(120,100,100);assert.equal(max.scale,200);assert.equal(max.total,200);
});
test('reject invalid numeric inputs and refresh rates',()=>{
  for(const args of [[90,1,1],[60,-1,0],[60,0,101],[60,NaN,0],[60,0,Infinity],[60,'12',0]])assert.throws(()=>frameOutcome(...args),RangeError);
});
