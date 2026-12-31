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

import {searchRevisionTopics} from '../site/platform/search.js';

test('all revision titles lead with their own route and expose only navigation fields',()=>{
  for(const {id,title,track} of topics){
    assert.deepEqual(searchRevisionTopics(topics,title)[0],{id,title,track});
  }
  for(const q of ['protocol disp','task group','@main actor','nonescaping','objectivec','copy on write']){
    assert.equal(searchRevisionTopics(topics,q).length,1,q);
  }
});

test('revision discovery ignores punctuation, track labels, assessment and draft text',()=>{
  const sample={id:'private',title:'Counters',track:'fundamentals',question:'secret',choices:['secret'],answer:'secret',why:'secret',exercise:'secret',draft:'secret'};
  for(const q of ['','?!','private','fundamentals','secret','counter secret']){
    assert.deepEqual(searchRevisionTopics([sample],q),[]);
  }
});

import {systemCases} from '../site/content/swift-system-cases.js';

test('each revision route has a distinct symptom, design, in-flight example and reproducible check',()=>{
  assert.deepEqual(Object.keys(systemCases).sort(),topics.map(t=>t.id).sort());
  for(const topic of topics){
    assert.equal(topic.system.length,4);
    assert.ok(topic.system.every(text=>typeof text==='string'&&text.trim()));
  }
  for(let field=0;field<4;field++){
    assert.equal(new Set(topics.map(t=>t.system[field])).size,topics.length);
  }
  assert.deepEqual(searchRevisionTopics(topics,'obsolete check'),[]);
});

import {receiptTrace,mountSnapshot} from '../site/content/snapshot-practice.js';

test('nested payment identity after append, with both predictions and fresh fixtures on retry',()=>{
  assert.deepEqual(topics.filter(t=>t.mountPractice===mountSnapshot).map(t=>t.id),['value','cow']);
  for(const amount of [1250,1300]){
    assert.deepEqual(receiptTrace('edit',amount),{signed:[1300],draft:[1300,500],shared:true,matched:amount===1300});
    assert.deepEqual(receiptTrace('replace',amount),{signed:[1250],draft:[1300,500],shared:false,matched:amount===1250});
  }
  assert.throws(()=>receiptTrace('append',1250),RangeError);
  assert.throws(()=>receiptTrace('edit',undefined),RangeError);
});

import {refundTrace} from '../site/content/snapshot-practice.js';

test('replacing a payment isolates its amount but a reused payee can still change',()=>{
  for(const prediction of ['Mira','Noor']){
    for(const separate of [true,false]){
      const expected=separate?'Mira':'Noor';
      assert.deepEqual(refundTrace(separate,prediction),{
        signed:[1250,expected],draft:[1300,'Noor'],shared:!separate,matched:prediction===expected
      });
    }
  }
  assert.throws(()=>refundTrace(false,''),RangeError);
  assert.throws(()=>refundTrace('false','Mira'),RangeError);
});

import {balanceTrace,mountBalance} from '../site/content/balance-practice.js';

test('optional binding preserves zero and overdrafts without inventing a balance',()=>{
  assert.equal(topics.find(t=>t.id==='optional').mountPractice,mountBalance);
  for(const [event,result] of Object.entries({missing:'Unavailable',zero:'₹0',debit:'−₹25',failure:'Retry'})){
    for(const guess of ['Loading','Unavailable','₹0','−₹25','Retry']){
      const trace=balanceTrace(event,guess);
      assert.deepEqual(trace.states,['Loading',result]);
      assert.equal(trace.correct,result===guess);
      assert.ok(trace.reason.length);
    }
  }
  assert.throws(()=>balanceTrace('pending','₹0'),RangeError);
  assert.throws(()=>balanceTrace('missing',''),RangeError);
});

import {refreshTrace} from '../site/content/balance-practice.js';

test('a cache can expire while refreshing and a successful reply supersedes it',()=>{
  for(const [age,event,expected] of [
    [3,'timeout','cached'],[4,'timeout','retry'],
    [3,'zero','zero'],[4,'zero','zero'],[3,'nil','unavailable'],[4,'nil','unavailable']
  ]){
    for(const guess of ['cached','retry','zero','unavailable']){
      const trace=refreshTrace(age,event,guess);
      assert.equal(trace.result,expected);
      assert.equal(trace.matched,guess===expected);
      assert.equal(trace.minutes,age+1);
    }
  }
  assert.throws(()=>refreshTrace(3,'other','cached'),RangeError);
  assert.throws(()=>refreshTrace(-1,'timeout','cached'),RangeError);
  assert.throws(()=>refreshTrace(4,'timeout',''),RangeError);
});

test('associated-type exercise separates prediction from compiler evidence and transfer',()=>{
  const topic=topics.find(t=>t.id==='associated');
  assert.ok(topic.exercise.includes('Before hints, predict'));
  assert.ok(topic.exercise.includes('swift test --filter AssociatedTypeEqualityTests'));
  assert.ok(topic.exercise.includes('intentional mismatch'));
  assert.ok(topic.exercise.includes('compile-time rejection'));
  assert.ok(topic.exercise.includes('change the writer'));
});

test('error-handling exercise requires typed recovery evidence and transfer',()=>{
  const topic=topics.find(t=>t.id==='errors');
  assert.ok(topic.exercise.includes('Before hints, predict'));
  assert.ok(topic.exercise.includes('invalidField'));
  assert.ok(topic.exercise.includes('try?'));
  assert.ok(topic.exercise.includes('propagate'));
  assert.ok(topic.exercise.includes('connectivity failures'));
});
