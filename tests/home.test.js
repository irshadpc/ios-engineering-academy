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
