import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {homeSummary} from '../site/platform/home.js';
const data = JSON.parse(fs.readFileSync(new URL('../site/content/ios.json', import.meta.url)));
test('home defaults to first authored lesson without inventing evidence', () => {
  const s = homeSummary(data, {}, 'senior');
  assert.equal(s.resume.id, data.lessons[0].id);
  assert.equal(s.resumed, false);
  assert.equal(s.completed, 0);
  assert.equal(s.total, data.lessons.length);
  assert(s.modules.every(m => m.recorded === 0));
});
test('home honors last lesson, role and evidence without counting quizzes or planned topics', () => {
  const s = homeSummary(data, {lastLesson:'arc', arc:{evidence:'test log'}, values:{attempts:3}}, 'architect');
  assert.equal(s.resume.id,'arc');
  assert.equal(s.resumed,true);
  assert.equal(s.completed,1);
  assert.equal(s.role.id,'architect');
  assert.equal(s.modules.find(m=>m.id==='02').recorded,1);
  assert.equal(s.modules.find(m=>m.id==='01').recorded,0);
});
test('stale resume or role falls back to next unrecorded lesson', () => {
  const s=homeSummary(data,{lastLesson:'removed',values:{evidence:'test output'}},'removed');
  assert.equal(s.resume.id,'arc');
  assert.equal(s.resumed,false);
  assert.equal(s.role.id,data.roles[0].id);
});

test('module cards choose an authored preview and distinguish roadmap from evidence', () => {
  const state={http:{evidence:'verified attempt'},outbox:{attempts:1},values:{evidence:'local log'}};
  const s=homeSummary(data,state,'lead');
  const m=s.modules.find(m=>m.id==='05');
  assert.equal(m.authored,2);
  assert.equal(m.recorded,1);
  assert.deepEqual(m.availableTopics.map(t=>t.lesson),['http','outbox']);
  assert.equal(m.plannedTopics.length,2);
  assert.equal(m.previewLesson.id,'outbox');
  assert.deepEqual(m.previewLesson.mentalModel,data.lessons.find(l=>l.id==='outbox').mentalModel);
  assert.equal(s.modules.find(m=>m.id==='01').previewLesson.id,'values');
});
test('missing and planned lesson references never become actionable', () => {
  const sample=structuredClone(data);
  sample.modules[0].topics.push({title:'Stale route',lesson:'missing'});
  const s=homeSummary(sample,{missing:{evidence:'stale'}},'senior').modules[0];
  assert.equal(s.authored,1);
  assert.equal(s.recorded,0);
  assert(s.plannedTopics.some(t=>t.lesson==='missing'));
});

test('resume section is validated and scoped to an authored last lesson, not evidence',()=>{
  for(const section of ['understand','practice','analyze','demonstrate']){
    const s=homeSummary(data,{lastLesson:'arc',lastSection:section},'senior');
    assert.equal(s.resumeSection,section);
    assert.equal(s.completed,0);
  }
  for(const state of [{lastLesson:'arc'},{lastLesson:'arc',lastSection:'removed'},{lastLesson:'removed',lastSection:'practice'},{lastSection:'analyze'}]){
    assert.equal(homeSummary(data,state,'senior').resumeSection,'understand');
  }
});

test('new start follows selected role rather than an unfinished outside-path lesson',()=>{
  const s=homeSummary(data,{values:{evidence:'log'},arc:{evidence:'log'}},'architect');
  assert.equal(s.resume.id,'actors');
  assert.equal(s.pathTotal,data.lessons.filter(l=>data.roles.find(r=>r.id==='architect').focus.includes(l.module)).length);
  assert.equal(s.pathRecorded,2);
});

test('explicit out-of-path resume stays intact while offering next role lesson',()=>{
  const s=homeSummary(data,{lastLesson:'state',lastSection:'practice',values:{evidence:'log'},arc:{evidence:'log'}},'architect');
  assert.equal(s.resume.id,'state');
  assert.equal(s.resumeSection,'practice');
  assert.equal(s.outsidePath,true);
  assert.equal(s.nextRoleLesson.id,'actors');
});

test('completed role path offers review, not an unrelated lesson or mastery',()=>{
  const role=data.roles.find(r=>r.id==='architect');
  const state=Object.fromEntries(data.lessons.filter(l=>role.focus.includes(l.module)).map(l=>[l.id,{evidence:'local'}]));
  const s=homeSummary(data,state,'architect');
  assert.equal(s.pathRecorded,s.pathTotal);
  assert.equal(s.pathComplete,true);
  assert.equal(s.resume.id,'values');
  assert.equal(s.completed,s.pathTotal);
});
