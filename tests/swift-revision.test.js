import test from 'node:test';
import assert from 'node:assert/strict';
import {topics} from '../site/content/swift-revision.js';
import {checkChoice} from '../site/platform/revision.js';
test('revision paths contain distinct, stable topics',()=>{
  assert.equal(new Set(topics.map(t=>t.id)).size,26);
  assert.equal(topics.filter(t=>t.track==='Swift fundamentals').length,16);
  assert.equal(topics.filter(t=>t.track==='Modern concurrency').length,10);
  for(const t of topics){
    assert.match(t.id,/^[a-z0-9]+$/);
    assert.match(t.source,/^https:\/\/(docs.swift.org|developer.apple.com|www.swift.org)\//);
    assert.equal(new Set(t.choices).size,2);
    assert.ok(t.exercise&&t.question&&t.why);
  }
});
test('every decision supports retry and rejects absent answers',()=>{
  for(const t of topics){
    assert.throws(()=>checkChoice(t,-1),RangeError);
    assert.throws(()=>checkChoice(t,undefined),RangeError);
    assert.equal(checkChoice(t,1-t.answer).matched,false);
    assert.equal(checkChoice(t,t.answer).matched,true);
  }
});
test('dispatch, suspension, ordering and continuation keys',()=>{
  for(const [id,expected] of Object.entries({dispatch:'P',await:'It may suspend',group:'Completion order',continuation:'Exactly once on every path'})){
    const t=topics.find(t=>t.id===id);
    assert.equal(checkChoice(t,t.choices.indexOf(expected)).matched,true);
  }
});
