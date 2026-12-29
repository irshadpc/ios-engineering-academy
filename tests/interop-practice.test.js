import test from 'node:test';
import assert from 'node:assert/strict';
import {predictBridge} from '../site/content/interop-practice.js';
test('bridge separates export, typed client and runtime outcomes',()=>{
  const expected={struct:'Swift export fails',stale:'Client compile fails',valid:'Shows 50%',range:'Shows Invalid'};
  for(const [fixture,value] of Object.entries(expected)){
    for(const guess of Object.values(expected)){
      const result=predictBridge(fixture,guess);
      assert.equal(result.correct,guess===value);
      assert.equal(result.outcome,value);
      assert.ok(result.why);
    }
  }
});
test('an absent prediction or unknown fixture is never evidence',()=>{
  assert.throws(()=>predictBridge('valid',''),RangeError);
  assert.throws(()=>predictBridge('constructor','Shows Invalid'),RangeError);
});
