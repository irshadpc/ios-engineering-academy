import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reviewGroups,practiceReview,answerReview,reviewRoute} from '../site/platform/review.js';
import {reviewItems} from '../site/content/review-items.js';
import {DAY} from '../site/platform/engine.js';
const {lessons}=JSON.parse(fs.readFileSync(new URL('../site/content/ios.json',import.meta.url)));
test('every authored lesson has a distinct alternate prompt with valid feedback',()=>{
  assert.deepEqual(Object.keys(reviewItems).sort(),lessons.map(l=>l.id).sort());
  for(const l of lessons){const item=reviewItems[l.id];assert.notEqual(item.question,l.question);assert.ok(item.options.length===3&&item.answer>=0&&item.answer<3&&item.feedback);}
});
test('queue partitions actual lesson schedules, orders oldest due first, and ignores diagnostics and drafts',()=>{
  const state={values:{review:{stage:1,due:100,correct:true}},arc:{review:{stage:0,due:50,correct:false}},actors:{review:{stage:2,due:101,correct:true}},http:{review:{stage:1,due:'bad'}},'diagnostic:state':{review:{stage:0,due:0}},projectNotes:{p1:'draft'}};
  const g=reviewGroups(lessons,state,100);
  assert.deepEqual(g.due.map(e=>e.lesson.id),['arc','values']);
  assert.deepEqual(g.upcoming.map(e=>e.lesson.id),['actors']);
  assert.equal(g.unstarted.length,8);
});
test('correct practice seeds but cannot inflate a valid review schedule; incorrect resets',()=>{
  const first=practiceReview(null,true,0);
  assert.deepEqual(first,{stage:1,due:DAY,correct:true});
  assert.equal(practiceReview(first,true,10),first);
  assert.equal(practiceReview(first,true,2*DAY),first);
  assert.deepEqual(practiceReview(first,false,10),{stage:0,due:10,correct:false});
});
test('due alternate records first response and preserves independently recorded evidence',()=>{
  const r={evidence:'test output',attempts:3,review:{stage:1,due:DAY,correct:true}};
  const item=reviewItems.values;
  assert.equal(answerReview(r,item,0,DAY-1),null);
  assert.equal(answerReview(r,item,-1,DAY),null);
  assert.equal(answerReview(r,item,0,DAY,0),null);
  const wrong=answerReview(r,item,1,DAY);
  assert.deepEqual(wrong.firstAlternate,{at:DAY,correct:false});
  assert.equal(wrong.review.due,DAY);assert.equal(wrong.review.stage,0);
  const corrected=answerReview(wrong,item,0,DAY+1);
  assert.deepEqual(corrected.firstAlternate,wrong.firstAlternate);
  assert.deepEqual(corrected.lastAlternate,{at:DAY+1,correct:true});
  assert.equal(corrected.alternateAttempts,2);assert.equal(corrected.review.due,2*DAY+1);
  assert.equal(corrected.evidence,r.evidence);assert.equal(corrected.attempts,3);
  assert.equal(answerReview(corrected,item,0,DAY+2),null);
  assert.deepEqual(r.review,{stage:1,due:DAY,correct:true});
});
test('review due stage advances only after scheduled interval and is capped',()=>{
  let r={review:{stage:1,due:0,correct:true}};
  for(const stage of [2,3,4,5,5]){const now=r.review.due;r=answerReview(r,reviewItems.values,0,now);assert.equal(r.review.stage,stage);assert.equal(r.review.due-now,[0,1,3,7,14,30][stage]*DAY);}
});
test('deep links accept only authored lesson IDs',()=>{
  assert.deepEqual(reviewRoute('#review',lessons),{selected:null});
  assert.deepEqual(reviewRoute('#review/arc',lessons),{selected:'arc'});
  for(const hash of ['#review/unknown','#review/arc/extra','#arc'])assert.equal(reviewRoute(hash,lessons),null);
});

test('invalid stored review dates or inconsistent correctness never masquerade as scheduled work',()=>{
  const item=reviewItems.values;
  for(const invalid of [
    {stage:1,due:8640000000000001,correct:true},
    {stage:0,due:-1,correct:false},
    {stage:1,due:0.5,correct:true},
    {stage:1,due:0,correct:false},
    {stage:0,due:0,correct:true},
    {stage:1,due:0,correct:'true'}
  ]){
    const record={evidence:'keep this',review:invalid};
    const groups=reviewGroups([{id:'values'}],{values:record},100);
    assert.equal(groups.unstarted.length,1);
    assert.equal(groups.due.length+groups.upcoming.length,0);
    assert.equal(answerReview(record,item,0,100),null);
    assert.deepEqual(practiceReview(invalid,true,100),{stage:1,due:100+DAY,correct:true});
    assert.equal(record.evidence,'keep this');
  }
});
