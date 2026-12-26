import test from 'node:test';
import assert from 'node:assert/strict';
import {recordLessonEvidence} from '../site/platform/engine.js';

test('failed evidence persistence leaves previous record and unrelated progress untouched; retry commits',()=>{
  const old={evidence:'previous trace',review:{stage:1,due:123,correct:true}};
  const state={values:old,role:'senior',lastLesson:'arc'};
  let snapshot;
  const fail=recordLessonEvidence(state,'values','  updated trace  ',candidate=>{snapshot=candidate;return false;});
  assert.equal(fail,'unavailable');
  assert.strictEqual(state.values,old);
  assert.equal(snapshot.values.evidence,'updated trace');
  assert.equal(snapshot.lastLesson,'arc');
  assert.equal(recordLessonEvidence(state,'values','  updated trace  ',()=>true),'saved');
  assert.deepEqual(state.values,{...old,evidence:'updated trace'});
  assert.equal(state.role,'senior');
});
test('empty draft and throwing storage do not create learner evidence',()=>{
  const state={};
  assert.equal(recordLessonEvidence(state,'arc','  ',()=>{assert.fail('empty must not persist');}),'empty');
  assert.equal(recordLessonEvidence(state,'arc','new trace',()=>{throw Error('quota');}),'unavailable');
  assert.deepEqual(state,{});
});
