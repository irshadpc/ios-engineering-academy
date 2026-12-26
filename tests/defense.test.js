import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defenseDraft,updateDefenseDraft,draftedDimensions,defenseMarkup,mountDefense} from '../site/platform/defense.js';
import {projectMarkup} from '../site/platform/projects.js';
const data=JSON.parse(readFileSync(new URL('../site/content/ios.json',import.meta.url),'utf8'));
const rubric=data.projects.find(p=>p.id==='p4').defenseRubric;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
test('five capstone dimensions are unique and confined to defense milestone',()=>{
  assert.deepEqual(rubric.map(r=>r.id),['correctness','failure','security','operability','clarity']);
  assert.ok(rubric.every(r=>r.title&&r.prompt));
  for(const p of data.projects)assert.equal(projectMarkup(data,{},p,esc).includes('id="defense-form"'),p.id==='p4');
});
test('drafts allow only rubric fields, bound text, ignore malformed and whitespace, preserve evidence',()=>{
  const state={values:{evidence:'actual test'},projectNotes:{p4:'old draft'},defenseDraft:{correctness:'x'.repeat(2000),failure:'  ',security:12,extra:'ignored'}};
  const d=defenseDraft(state,rubric);
  assert.deepEqual(Object.keys(d),rubric.map(r=>r.id));assert.equal(d.correctness.length,1800);assert.equal(d.security,'');
  assert.equal(draftedDimensions(d,rubric),1);assert.equal(state.defenseDraft.correctness.length,2000);
  assert.equal(state.values.evidence,'actual test');assert.equal(state.projectNotes.p4,'old draft');
  assert.deepEqual(updateDefenseDraft(rubric,null),Object.fromEntries(rubric.map(r=>[r.id,''])));
});
test('worksheet safely escapes text, labels inputs and explains manual gate without score',()=>{
  const html=defenseMarkup(rubric,{defenseDraft:{correctness:'</textarea><script>bad</script>'}},esc);
  assert.ok(html.includes('&lt;/textarea&gt;&lt;script&gt;'));assert.ok(!html.includes('<script>'));
  for(const r of rubric){assert.ok(html.includes(`for="defense-${r.id}"`));assert.ok(html.includes(`aria-describedby="defense-${r.id}-hint"`));}
  assert.ok(html.includes('1 of 5 dimensions drafted (not scored)'));assert.ok(html.includes('16/20 and no critical defect'));
});
test('typing does not persist; explicit save reports true storage outcome and keeps other evidence',()=>{
  const elements=Object.fromEntries(rubric.map(r=>[r.id,{value:''}]));
  const form={elements:{namedItem:id=>elements[id]}};
  const nodes={'#defense-form':form,'#defense-count':{},'#defense-save-status':{}};
  const state={values:{evidence:'independent'},projectNotes:{p4:'unstructured'}};let saves=0;
  mountDefense({querySelector:id=>nodes[id]},rubric,state,()=>{saves++;return false;});
  elements.correctness.value='ADR';form.oninput();assert.equal(saves,0);assert.equal(state.defenseDraft,undefined);
  assert.match(nodes['#defense-count'].textContent,/1 of 5/);assert.match(nodes['#defense-save-status'].textContent,/Unsaved/);
  let prevented=false;form.onsubmit({preventDefault(){prevented=true;}});assert.ok(prevented);assert.equal(saves,1);
  assert.equal(state.defenseDraft.correctness,'ADR');assert.match(nodes['#defense-save-status'].textContent,/unavailable/);
  assert.equal(state.values.evidence,'independent');assert.equal(state.projectNotes.p4,'unstructured');
});
