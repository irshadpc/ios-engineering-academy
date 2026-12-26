import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {interviewRoles,interviewLessons,interviewRoute,interviewResponse,recordInterview,interviewMarkup,renderInterview} from '../site/platform/interview.js';
import {interviewLenses,interviewGuides} from '../site/content/interview-guides.js';
const data=JSON.parse(readFileSync(new URL('../site/content/ios.json',import.meta.url),'utf8'));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
test('role tracks follow existing role focus, all preserves every original prompt and guide',()=>{
  assert.deepEqual(interviewRoles(data).map(r=>r.id),['senior','architect','lead','all']);
  for(const role of interviewRoles(data)){
    const lessons=interviewLessons(data,role);assert.ok(lessons.length);assert.ok(interviewLenses[role.id]);
    assert.deepEqual(lessons,data.lessons.filter(l=>!role.focus||role.focus.includes(l.module)));
    for(const lesson of lessons){assert.equal(interviewRoute(data,{},`#interview/${role.id}/${lesson.id}`).lesson,lesson);assert.ok(interviewGuides[lesson.id].length>=2);}
  }
});
test('legacy route resumes first unanswered and invalid links cannot select out-of-track content',()=>{
  assert.equal(interviewRoute(data,{role:'architect'},'#interview').role.id,'architect');
  assert.equal(interviewRoute(data,{interviewResponses:{values:'first'}},'#interview').lesson.id,'arc');
  for(const hash of ['#interview/unknown','#interview/senior/lead','#interview/all/unknown','#interview/all/arc/extra','#values'])assert.equal(interviewRoute(data,{},hash),undefined);
});
test('only nonblank bounded first response is retained across tracks; no lesson evidence changed',()=>{
  const state={arc:{evidence:'actual artifact'},projectNotes:{p1:'draft'},interviewResponses:{values:'first'}};
  assert.equal(recordInterview(state,'arc','  '),false);assert.equal(recordInterview(state,'arc',' '+ 'x'.repeat(3001)),true);
  assert.equal(interviewResponse(state,'arc').length,3000);assert.equal(recordInterview(state,'arc','replacement'),false);
  assert.equal(state.arc.evidence,'actual artifact');assert.equal(state.projectNotes.p1,'draft');assert.equal(state.interviewResponses.values,'first');
  assert.equal(interviewResponse({interviewResponses:{arc:12}},'arc'),'');
  const role=interviewRoute(data,state,'#interview/all/arc');assert.equal(role.lesson.id,'arc');
});
test('comparison hidden until first response, escaped response and original question preserved',()=>{
  const selection=interviewRoute(data,{},'#interview/senior/arc');const initial=interviewMarkup(data,{},selection,interviewLenses,interviewGuides,esc);
  assert.ok(initial.includes(esc(selection.lesson.interview)));assert.ok(initial.includes('Record first response'));assert.ok(!initial.includes('Compare your response'));
  for(const guide of interviewGuides.arc)assert.ok(!initial.includes(esc(guide)));
  const after=interviewMarkup(data,{interviewResponses:{arc:'</textarea><script>oops</script>'}},selection,interviewLenses,interviewGuides,esc);
  assert.ok(after.includes('readonly'));assert.ok(after.includes('1 of 8 first responses recorded (not scored)'));assert.ok(after.includes('&lt;/textarea&gt;&lt;script&gt;'));assert.ok(!after.includes('<script>'));
  for(const guide of interviewGuides.arc)assert.ok(after.includes(esc(guide)));
});
test('submit validates before saving, redirects focus on storage failure, and retains original response',()=>{
  const nodes={'#interview-form':{},'#interview-response':{value:' '},'#interview-status':{},'#interview-question':{},'#interview-compare-title':{focus(){this.focused=true;}}};
  const state={},main={querySelector:id=>nodes[id]};let saves=0;
  renderInterview(main,data,state,interviewRoute(data,state,'#interview/all/arc'),interviewLenses,interviewGuides,esc,()=>{saves++;return false;},()=>{});
  nodes['#interview-form'].onsubmit({preventDefault(){}});assert.equal(saves,0);assert.match(nodes['#interview-status'].textContent,/Write a response/);
  nodes['#interview-response'].value='first';nodes['#interview-form'].onsubmit({preventDefault(){}});assert.equal(saves,1);assert.equal(state.interviewResponses.arc,'first');assert.match(nodes['#interview-status'].textContent,/unavailable/);assert.ok(nodes['#interview-compare-title'].focused);
});
