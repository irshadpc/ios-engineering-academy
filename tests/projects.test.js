import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectedProject,projectNote,withProjectNote,projectMarkup,renderProjects} from '../site/platform/projects.js';
const data=JSON.parse(readFileSync(new URL('../site/content/ios.json',import.meta.url),'utf8'));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
test('legacy project route and four exact milestone deep links',()=>{
  assert.equal(selectedProject(data.projects,'#projects').id,'p1');
  assert.deepEqual(data.projects.map(p=>p.id),['p1','p2','p3','p4']);
  for(const p of data.projects){
    assert.equal(selectedProject(data.projects,'#projects/'+p.id),p);
    assert.ok(p.steps.length>=3 && p.criteria.length>=4 && p.command && p.evidence && p.execution);
    assert.ok(p.lessons.every(id=>data.lessons.some(l=>l.id===id)));
  }
  for(const hash of ['#projects/unknown','#projects/p1/extra','#values','#projects/p10'])assert.equal(selectedProject(data.projects,hash),undefined);
});
test('drafts are bounded, scoped and separate from lesson evidence',()=>{
  const state={values:{evidence:'real test'},lastLesson:'values',projectNotes:{p1:'first'}};
  const notes=withProjectNote(state,'p2','second');
  assert.deepEqual(notes,{p1:'first',p2:'second'});
  assert.deepEqual(state.projectNotes,{p1:'first'});
  assert.equal(state.values.evidence,'real test');
  assert.equal(projectNote({...state,projectNotes:notes},'p2'),'second');
  assert.equal(projectNote({projectNotes:{p1:123}},'p1'),'');
  assert.deepEqual(withProjectNote({projectNotes:['bad']},'p4','x'.repeat(3001)),{p4:'x'.repeat(3000)});
});
test('selected view preserves acceptance checks, commands, evidence and escapes drafts',()=>{
  for(const p of data.projects){
    const html=projectMarkup(data,{projectNotes:{[p.id]:'</textarea><script>bad</script>'}},p,esc);
    for(const c of [...p.criteria,...p.steps,p.command,p.evidence])assert.ok(html.includes(esc(c)));
    for(const id of p.lessons)assert.ok(html.includes('href="#'+id+'"'));
    assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
    assert.ok(html.includes('&lt;/textarea&gt;&lt;script&gt;bad'));
    assert.ok(!html.includes('<script>'));
  }
});
test('save callback reports storage failure rather than falsely claiming persistence',()=>{
  const nodes={'#save-project-note':{},'#project-note':{value:'draft'},'#project-note-status':{}};
  const main={querySelector:key=>nodes[key]},state={};
  renderProjects(main,data,state,data.projects[0],esc,()=>false);
  nodes['#save-project-note'].onclick();
  assert.deepEqual(state.projectNotes,{p1:'draft'});
  assert.match(nodes['#project-note-status'].textContent,/unavailable/);
});
