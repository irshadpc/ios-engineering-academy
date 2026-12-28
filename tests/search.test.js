import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchCurriculum,searchQuestions,searchTerms,lessonRoute,lessonHref,lessonSections,validSection,labHref} from '../site/platform/search.js';
import {iosTerms} from '../site/content/ios-terms.js';
import {iosLabs} from '../site/content/ios-labs.js';
const data=JSON.parse(fs.readFileSync(new URL('../site/content/ios.json',import.meta.url)));
test('search separates published copy-on-write lab and planned runtime topic',()=>{
  for(const query of [' COPY-ON-WRITE ','copy on write']){
    const results=searchCurriculum(data,iosLabs,query);
    assert(results.labs.some(l=>l.lesson==='values'&&l.title.startsWith('Copy-on-write')));
    assert(results.planned.some(t=>t.title.includes('exclusivity')));
  }
});
test('search recognizes multiple tokens, actual labs, and empty results',()=>{
  assert(searchCurriculum(data,iosLabs,'approval cancellation').labs.some(l=>l.lesson==='actors'));
  assert(searchCurriculum(data,iosLabs,'actor suspension').labs.some(l=>l.lesson==='actors'));
  assert(!searchCurriculum(data,iosLabs,'actor replay').labs.some(l=>l.lesson==='actors'));
  assert(searchCurriculum(data,iosLabs,'swiftui reorder').labs.some(l=>l.lesson==='state'));
  assert(searchCurriculum(data,iosLabs,'weak capture').labs.some(l=>l.lesson==='arc'));
  assert(searchCurriculum(data,iosLabs,'URLSession').lessons.some(l=>l.id==='http'));
  assert.deepEqual(searchCurriculum(data,iosLabs,'unknown xyz'),{lessons:[],labs:[],planned:[]});
  assert.deepEqual(searchCurriculum(data,iosLabs,' '),{lessons:[],labs:[],planned:[]});
  assert(!searchCurriculum(data,[{lesson:'missing',title:'x'}],'x').labs.length);
});
test('all lesson sections round-trip without breaking existing routes',()=>{
  for(const section of lessonSections) {
    assert.deepEqual(lessonRoute(lessonHref('values',section)),{id:'values',section});
  }
  assert.deepEqual(lessonRoute('#values/practice'),{id:'values',section:'practice'});
  assert.deepEqual(lessonRoute('#values'),{id:'values',section:'understand'});
  assert.deepEqual(lessonRoute('#values/understand'),{id:'values',section:'understand'});
  assert.deepEqual(lessonRoute('#review'),{id:'review',section:'understand'});
  assert.deepEqual(lessonRoute(''),{id:'home',section:'understand'});
  assert.deepEqual(lessonRoute('#values/unknown'),{id:'values/unknown',section:'understand'});
  assert.deepEqual(lessonRoute('#values/practice/extra'),{id:'values/practice/extra',section:'understand'});
  assert.equal(lessonHref('values','unknown'),'#values');
  assert.equal(validSection({section:'practice'}),'understand');
});
test('dedicated HTTP lab is discoverable using failure and operation terms',()=>{
  assert(searchCurriculum(data,iosLabs,'keychain reboot').labs.some(l=>l.lesson==='security'));
  assert(searchCurriculum(data,iosLabs,'total deadline').labs.some(l=>l.lesson==='http'));
  assert(searchCurriculum(data,iosLabs,'read retry cancellation').labs.some(l=>l.lesson==='http'));
  assert(searchCurriculum(data,iosLabs,'ambiguous timeout').labs.some(l=>l.lesson==='http'));
  assert(searchCurriculum(data,iosLabs,'status lookup').labs.some(l=>l.lesson==='http'));
});
test('dedicated outbox lab is discoverable using crash recovery terms',()=>{
  assert(searchCurriculum(data,iosLabs,'outbox crash recovery').labs.some(l=>l.lesson==='outbox'));
});

test('deterministic testing lab search points to controlled completion order',()=>{
  assert(searchCurriculum(data,iosLabs,'mutation testing completion order').labs.some(l=>l.lesson==='testing'));
});

test('boundary lab search discovers the offline fixture adapter',()=>{
  assert(searchCurriculum(data,iosLabs,'composition root offline fixture test').labs.some(l=>l.lesson==='boundaries'));
});

test('concept discovery finds visible lesson definitions and mechanisms before reading',()=>{
  for(const [phrase,id] of [
    ['unowned reference','arc'], ['exactly once network delivery','outbox'],
    ['device lock conditions','security'], ['main actor work','performance'],
    ['view description reconciliation','state'], ['operation suspends','actors']
  ]){
    assert(searchCurriculum(data,iosLabs,phrase).lessons.some(l=>l.id===id),phrase);
  }
});

test('lesson discovery ranks title matches first, preserves ties and does not index hidden assessment answers',()=>{
  const sample={lessons:[
    {id:'body',title:'First',objectives:[],definition:'Receipt identity'},
    {id:'title',title:'Receipt identity',objectives:[]},
    {id:'tie',title:'Receipt identity',objectives:[]},
    {id:'quiz-only',title:'Other',objectives:[],question:'Receipt identity',options:['Receipt identity'],feedback:'Receipt identity'}
  ],modules:[]};
  assert.deepEqual(searchCurriculum(sample,[],'receipt identity').lessons.map(l=>l.id),['title','tie','body']);
  assert.deepEqual(searchCurriculum(sample,[],'quiz only'),{lessons:[],labs:[],planned:[]});
});

test('problem-first receipt search investigation is discoverable at its actual Understand route',()=>{
  const result=searchCurriculum(data,iosLabs,'stale receipt search').labs;
  const investigation=result.find(l=>l.section==='understand');
  assert(investigation);
  assert.equal(labHref(investigation),'#testing');
  assert.equal(labHref(iosLabs.find(l=>l.lesson==='testing'&&!l.section)),'#testing/practice');
  assert.equal(labHref({lesson:'testing',section:'invalid'}),'#testing/practice');
});

test('custom receipt buffer is discoverable at existing values practice route',()=>{
  const lab=searchCurriculum(data,iosLabs,'receipt buffer storage identity').labs.find(l=>l.lesson==='values');
  assert.ok(lab);
  assert.equal(labHref(lab),'#values/practice');
});

test('synthetic frame trace is discoverable by average and tail samples',()=>{
  assert(searchCurriculum(data,iosLabs,'same mean trace samples').labs.some(l=>l.lesson==='performance'));
});

test('question search indexes prompts only and retains Analyze destination',()=>{
  const sample={lessons:[{id:'a',title:'Swift',question:'How does receipt identity work?',options:['private-solution'],feedback:'hidden-feedback',answer:0},{id:'b',question:'Other'}]};
  assert.deepEqual(searchQuestions(sample,'receipt identity'),[{lesson:'a',title:'Swift',question:'How does receipt identity work?'}]);
  assert.deepEqual(searchQuestions(sample,'private solution'),[]);
  assert.deepEqual(searchQuestions(sample,'hidden feedback'),[]);
  assert.deepEqual(searchQuestions(sample,' '),[]);
  assert.equal(lessonHref(searchQuestions(data,'strong controller closure controller')[0].lesson,'analyze'),'#arc/analyze');
});
test('profiling evidence is discoverable at Demonstrate without altering frame practice',()=>{
  const lab=searchCurriculum(data,iosLabs,'profiling evidence rollback').labs[0];
  assert.equal(labHref(lab),'#performance/demonstrate');
  assert.equal(labHref(iosLabs.find(x=>x.lesson==='performance'&&!x.section)),'#performance/practice');
});

test('glossary finds exact term before aliases and returns only authored destinations',()=>{
  for(const entry of iosTerms){
    const hit=searchTerms(data,iosTerms,entry.term)[0];
    assert.equal(hit.term,entry.term);
    assert.equal(hit.lesson,entry.lesson);
    assert.equal(hit.section,entry.section??'understand');
    assert(hit.definition.length>10);
    assert(data.lessons.find(l=>l.id===hit.lesson).references.length>0);
  }
  const unowned=searchTerms(data,iosTerms,'UNOWNED reference')[0];
  assert.equal(unowned.term,'Unowned reference');assert.equal(unowned.lesson,'arc');
  assert.equal(searchTerms(data,iosTerms,'cow')[0].section,'practice');
  assert.deepEqual(searchTerms(data,iosTerms,' '),[]);
  assert.deepEqual(searchTerms(data,iosTerms,'not a known term xyz'),[]);
  assert.deepEqual(searchTerms({lessons:[]},iosTerms,'invariant'),[]);
});
test('glossary excludes quiz, feedback, private fields and unindexed definition words',()=>{
  const terms=[{term:'A concept',aliases:'alias',lesson:'a',definition:'unindexed definition',answer:'secret',feedback:'hidden'}];
  const sample={lessons:[{id:'a',title:'Lesson',evidence:'private evidence'}]};
  assert.deepEqual(searchTerms(sample,terms,'secret'),[]);
  assert.deepEqual(searchTerms(sample,terms,'hidden'),[]);
  assert.deepEqual(searchTerms(sample,terms,'private evidence'),[]);
  assert.deepEqual(searchTerms(sample,terms,'unindexed definition'),[]);
  assert.deepEqual(Object.keys(searchTerms(sample,terms,'alias')[0]),['term','definition','lesson','title','section']);
});


test('acronym searches do not match interior fragments in unrelated words',()=>{
  const sample={lessons:[
    {id:'search',title:'Search response',question:'When does search run?',definition:'Condition'},
    {id:'arc',title:'ARC ownership',question:'What does ARC retain?'}
  ],modules:[{title:'Plan',topics:[{title:'Search suggestions'},{title:'ARC lifetimes'}]}]};
  const labs=[{lesson:'search',title:'Search investigation'},{lesson:'arc',title:'ARC ownership model'}];
  const terms=[{lesson:'search',term:'Search',definition:'Search'},{lesson:'arc',term:'Automatic reference counting',aliases:'ARC',definition:'Lifetime'}];
  const found=searchCurriculum(sample,labs,'arc');
  assert.deepEqual(found.lessons.map(l=>l.id),['arc']);
  assert.deepEqual(found.labs.map(l=>l.lesson),['arc']);
  assert.deepEqual(found.planned.map(t=>t.title),['ARC lifetimes']);
  assert.deepEqual(searchQuestions(sample,'arc').map(x=>x.lesson),['arc']);
  assert.deepEqual(searchTerms(sample,terms,'arc').map(x=>x.lesson),['arc']);
  assert.deepEqual(searchCurriculum(sample,labs,'dit').lessons,[]);
});
test('identifier and word-prefix queries preserve real Swift discovery',()=>{
  for(const q of ['URLSession','url session','url sess']){
    const result=searchCurriculum(data,iosLabs,q);
    assert(result.lessons.some(l=>l.id==='http'),q);
    assert(result.labs.some(l=>l.lesson==='http'),q);
  }
  assert(searchCurriculum(data,iosLabs,'reentr').lessons.some(l=>l.id==='actors'));
  assert(!searchCurriculum(data,iosLabs,'arc').labs.some(l=>l.title.startsWith('Stale receipt search')));
  assert.equal(searchTerms(data,iosTerms,'cow')[0].lesson,'values');
});
