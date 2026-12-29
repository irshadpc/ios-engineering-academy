import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {homeSummary,renderHome} from '../site/platform/home.js';
import {iosLabs} from '../site/content/ios-labs.js';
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

test('home directs to oldest valid due recall without inventing evidence or limiting to role',()=>{
  const state={lastLesson:'values',lastSection:'practice',
    arc:{review:{stage:1,due:100,correct:true}},
    state:{review:{stage:0,due:50,correct:false}},
    actors:{review:{stage:1,due:101,correct:true}},
    http:{review:{stage:1,due:-1,correct:true}},
    values:{evidence:'existing log'}};
  const summary=homeSummary(data,state,'architect',100);
  assert.equal(summary.dueReviewCount,2);
  assert.equal(summary.nextDueReview.id,'state'); // outside selected role, still due
  assert.equal(summary.resume.id,'values');
  assert.equal(summary.resumeSection,'practice');
  assert.equal(summary.completed,1);
  assert.equal(state.state.review.due,50);
});

test('home does not offer a recall when all valid reviews are upcoming or absent',()=>{
  const summary=homeSummary(data,{arc:{review:{stage:1,due:101,correct:true}},http:{review:{stage:0,due:0,correct:true}}},'senior',100);
  assert.equal(summary.dueReviewCount,0);
  assert.equal(summary.nextDueReview,undefined);
});

test('Security home card links to its actual registered practice and never activates planned topics',()=>{
  const element={addEventListener(){}};
  const host={innerHTML:'',querySelector(){return element;}};
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  renderHome(host,data,{},'lead',escape,iosLabs);
  const card=host.innerHTML.match(/<article class="card home-module" aria-labelledby="module-07-title">[\s\S]*?<\/article>/)?.[0];
  assert(card);
  assert.match(card, /class="module-lab-link" href="#security\/practice">Keychain/);
  assert.match(card, /0 of 1/);
  const roadmap=card.match(/<details class="module-roadmap">[\s\S]*?<\/details>/)?.[0];
  assert(roadmap);
  assert.doesNotMatch(roadmap, /<a\b/);
});


test('saved position stays resumable while recorded evidence unlocks a separate path continuation',()=>{
  const state={lastLesson:'arc',lastSection:'demonstrate',values:{evidence:'trace'},arc:{evidence:'trace'}};
  const summary=homeSummary(data,state,'architect');
  assert.equal(summary.resume.id,'arc');
  assert.equal(summary.resumeSection,'demonstrate');
  assert.equal(summary.pathContinuation.id,'actors');
  assert.equal(summary.pathRecorded,2);
  const host={innerHTML:'',querySelector(){return {addEventListener(){}};}};
  renderHome(host,data,state,'architect',String,iosLabs);
  assert.match(host.innerHTML,/class="action-primary" href="#arc\/demonstrate"/);
  assert.match(host.innerHTML,/class="action-secondary home-path-next" href="#actors"/);
  assert.match(host.innerHTML,/Next lesson without recorded evidence/);
  assert.deepEqual(state,{lastLesson:'arc',lastSection:'demonstrate',values:{evidence:'trace'},arc:{evidence:'trace'}});
});
test('continuation is absent for unfinished in-path resume, first visit or fully recorded path',()=>{
  assert.equal(homeSummary(data,{lastLesson:'arc',arc:{attempts:1}},'architect').pathContinuation,undefined);
  assert.equal(homeSummary(data,{},'architect').pathContinuation,undefined);
  const role=data.roles.find(r=>r.id==='architect');
  const recorded=Object.fromEntries(data.lessons.filter(l=>role.focus.includes(l.module)).map(l=>[l.id,{evidence:'trace'}]));
  assert.equal(homeSummary(data,{...recorded,lastLesson:'arc'},'architect').pathContinuation,undefined);
  const outside=homeSummary(data,{lastLesson:'state',values:{evidence:'trace'},arc:{evidence:'trace'}},'architect');
  assert.equal(outside.pathContinuation.id,'actors');
});

import {topics} from '../site/content/swift-revision.js';
import {revisionPosition} from '../site/platform/revision.js';

test('home revision position follows authored order without treating a visit as completion',()=>{
  for(const [index,topic] of topics.entries()){
    const pos=revisionPosition(topics,topic.id);
    assert.equal(pos.current,topic);
    assert.equal(pos.next,topics[index+1]);
    assert.equal(pos.number,index+1);
  }
  for(const stale of [null,'unknown','#swift/arc','<script>','toString']){
    assert.equal(revisionPosition(topics,stale),null);
  }
});

test('home keeps lesson and Swift resume independent across track boundaries',()=>{
  const host={innerHTML:'',querySelector(){return {addEventListener(){}};}};
  const state={lastLesson:'arc',lastSection:'practice'};
  renderHome(host,data,state,'lead',String,iosLabs,null,revisionPosition(topics,'objc'));
  assert.match(host.innerHTML,/href="#arc\/practice"/);
  assert.match(host.innerHTML,/href="#swift\/objc"/);
  assert.match(host.innerHTML,/href="#swift\/await"/);
  assert.deepEqual(state,{lastLesson:'arc',lastSection:'practice'});
  renderHome(host,data,state,'lead',String,iosLabs,null,revisionPosition(topics,'swift6'));
  assert.doesNotMatch(host.innerHTML,/home-revision-next/);
  assert.match(host.innerHTML,/href="#swift\/swift6"/);
});
