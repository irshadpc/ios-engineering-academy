import {searchCurriculum,lessonRoute,lessonHref,lessonSections} from './search.js';
import {iosLabs} from '../content/ios-labs.js';
import {mountIdentity} from '../content/identity-lab.js';
import {mountActor} from '../content/actor-lab.js';
import {renderHome} from './home.js';
import {mountCopyOnWrite} from './copy-on-write.js';
import {mountOwnership} from './ownership.js';
import {setupStudio,markRoute,segmentLesson} from './studio.js';
import {nextReview,dueLessons,prerequisites,grade,replay,frameBudget} from './engine.js';
const $=id=>document.getElementById(id), main=$('main');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data,state={};try{state=JSON.parse(localStorage.getItem('uea-ios-v1')||'{}');if(!state||Array.isArray(state)||typeof state!=='object')state={};}catch{};
function save(){try{localStorage.setItem('uea-ios-v1',JSON.stringify(state));}catch{}}
function set(id,patch){state[id]={...state[id],...patch};save();}
const section=(title,body)=>`<h2>${esc(title)}</h2><p>${esc(body)}</p>`;
const link=l=>`<a href="#${esc(l.id)}">${esc(l.title)}</a>`;
const list=items=>`<ul>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
function quiz(q,key){return `<section class="lab"><h2>${esc(q.question)}</h2><div id="choices">${q.options.map((x,i)=>`<button class="choice" data-choice="${i}">${esc(x)}</button>`).join('')}</div><p id="feedback" role="status" class="feedback" hidden></p></section>`;}
function attachQuiz(q,key){main.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{const correct=grade(q,Number(b.dataset.choice));const f=$('feedback');f.hidden=false;f.textContent=(correct?'Correct. ':'Not yet. ')+q.feedback;const old=state[key]||{};set(key,{attempts:(old.attempts||0)+1,review:nextReview(old.review,correct)});});}
function nav(){
  const q=$('search').value.trim(), current=lessonRoute(location.hash).id, nav=$('nav');
  if(q){
    const results=searchCurriculum(data,iosLabs,q);
    const count=results.labs.length+results.lessons.length+results.planned.length;
    $('search-status').textContent=count?count+' matching item'+(count===1?'':'s'):'No matching lessons or labs. Try another term.';
    const group=(label,items,render)=>items.length?`<section class="search-group" aria-label="${label}"><h3>${label}</h3>${items.map(render).join('')}</section>`:'';
    nav.innerHTML=group('Interactive labs',results.labs,l=>`<a href="#${esc(l.lesson)}/practice">${esc(l.title)}</a>`)+group('Lessons',results.lessons,l=>`<a href="#${esc(l.id)}">${esc(l.title)}</a>`)+group('Planned topics',results.planned,t=>`<p class="muted"><small>${esc(t.title)} · planned</small></p>`);
    return;
  }
  $('search-status').textContent='';
  nav.innerHTML='<a href="#home">Overview</a><a href="#diagnostic">Diagnostic</a><a href="#review">Review queue</a><a href="#projects">Projects</a><a href="#incidents">Incident studio</a>'+data.modules.map(m=>{
    const topics=m.topics;
    return `<details ${topics.some(t=>t.lesson===current)?'open':''}><summary>${m.id} · ${esc(m.title)}</summary>${topics.map(t=>t.lesson?`<a ${current===t.lesson?'aria-current="page"':''} href="#${esc(t.lesson)}">${esc(t.title)} ${state[t.lesson]?.evidence?'✓':''}</a>`:`<p class="muted"><small>${esc(t.title)} · planned</small></p>`).join('')}</details>`;
  }).join('');
}
function home(){renderHome(main,data,state,$('role').value,esc,iosLabs);}
function lesson(l){
  const missing=prerequisites(l,state);
  const module=data.modules.find(m=>m.id===l.module);
  const position=data.lessons.findIndex(item=>item.id===l.id)+1;
  main.innerHTML=`<div class="lesson-header">
    <p class="eyebrow">Module ${esc(l.module)} · ${esc(module?.title||'')}</p>
    <h1>${esc(l.title)}</h1>
    <p class="lesson-meta">Lesson ${position} of ${data.lessons.length} · ${esc(l.status)}</p>
    ${missing.length?`<p class="feedback">Recommended prerequisites: ${missing.map(id=>link(data.lessons.find(l=>l.id===id))).join(', ')}</p>`:''}
  </div>
  <section class="lesson-section lesson-reading" id="lesson-section-0">
    <h2>Learning outcomes</h2>${list(l.objectives)}${section('Definition',l.definition)}${section('First principles',l.firstPrinciples)}
    <h2>Mental model</h2><div class="diagram" aria-label="Conceptual flow">${l.mentalModel.map((n,i)=>`${i?'<span class="arrow" aria-hidden="true">→</span>':''}<div class="node">${esc(n)}</div>`).join('')}</div>
    ${section('Internal mechanism',l.mechanism)}
  </section>
  <section class="lesson-section practice-section" id="lesson-section-1" hidden>
    <div class="practice-grid">
      <div class="practice-example"><h2>Worked example</h2><pre tabindex="0" aria-label="Swift worked example"><code>${esc(l.workedExample)}</code></pre></div>
      <div class="practice-labs" role="region" aria-label="Practice models"><div id="interactive"></div></div>
      <div class="practice-coding">${section('Guided coding',l.guided)}${section('Independent coding',l.independent)}</div>
    </div>
  </section>
  <section class="lesson-section analysis-section" id="lesson-section-2" hidden>
    <div class="analysis-grid">
      <div class="analysis-reading">${section('Debug and failure analysis',l.failure)}${section('Edge cases',l.edgeCases)}${section('Performance',l.performance)}${section('Security',l.security)}${section('Trade-offs',l.tradeoffs)}${section('Production application',l.production)}${section('Common misconception',l.misconception)}</div>
      <div class="analysis-check" role="region" aria-label="Knowledge check">${quiz(l,l.id)}</div>
    </div>
  </section>
  <section class="lesson-section lesson-reading" id="lesson-section-3" hidden>
    ${section('Interview question',l.interview)}${section('Evidence challenge',l.challenge)}
    <label for="evidence">Your attempt / evidence (test output or commit link, no sensitive data)</label><textarea id="evidence">${esc(state[l.id]?.evidence||'')}</textarea><button id="record">Record evidence</button><p id="recordStatus" role="status"></p>
    <h2>Primary references</h2>${l.references.map(r=>`<p><a href="${esc(r)}" rel="noopener noreferrer">${esc(r)}</a></p>`).join('')}
  </section>`;
  attachQuiz(l,l.id);
  $('record').onclick=()=>{const e=$('evidence').value.trim();if(!e){$('recordStatus').textContent='Record a concrete attempt first.';return;}set(l.id,{evidence:e});$('recordStatus').textContent='Saved locally. Independent assessment still required.';nav();};
  lab(l);
}
function lab(l){const host=$('interactive');if(l.lab==='ownership'){mountOwnership(host);return;}if(l.lab==='identity'){mountIdentity(host);return;}if(l.lab==='reentrancy'){mountActor(host);return;}if(l.id==='values'){const cow=document.createElement('div');host.before(cow);mountCopyOnWrite(cow);}if(l.lab==='money'||l.lab==='actor'||l.lab==='retry'){host.innerHTML='<section class="lab"><h2>Interactive lab · replay and conflict</h2><p>Apply A +100, B −30. Choose whether to replay A or send a conflicting payload. Predict the outcome before running.</p><label for="scenario">Scenario</label><select id="scenario"><option value="same">Identical replay</option><option value="conflict">Conflicting payload</option></select><button id="run">Run model</button><p id="result" role="status"></p><small>JavaScript illustration with safe integers, not execution of Swift or a real payment.</small></section>'; $('run').onclick=()=>{const r=replay([{id:'A',amount:100},{id:'B',amount:-30},{id:'A',amount:$('scenario').value==='same'?100:200}]);$('result').textContent=`Balance ${r.balance}; ${r.error||'replay ignored'}`;};}else if(l.lab==='frame'){host.innerHTML='<section class="lab"><h2>Frame budget model</h2><label for="hz">Refresh rate (Hz)</label><select id="hz"><option>60</option><option>120</option></select><label for="work">Illustrative work duration (ms)</label><input id="work" type="number" value="12" min="0"><button id="run">Compare</button><p id="result" role="status"></p><small>Arithmetic illustration, not measured frame performance.</small></section>';$('run').onclick=()=>{try{const r=frameBudget(+$('hz').value,+$('work').value);$('result').textContent=`Interval ${r.budget.toFixed(2)} ms; ${r.over?'work exceeds interval':'work fits nominal interval'}`;}catch{$('result').textContent='Enter nonnegative duration.';}};}else{host.innerHTML='<section class="lab"><h2>Prediction exercise</h2><p>Use the mental model in Understand to predict the effect of the failure scenario. Record the expected result, reproduce it in Swift or Xcode, then compare with your observation. This is a guided worksheet, not an executed native lab.</p></section>';}}
function playground(){const live=data.lessons.filter(l=>['money','actor','retry','frame','ownership','identity','reentrancy'].includes(l.lab));main.innerHTML=`<p class="eyebrow">Practice / Playground</p><h1>Interactive playground</h1><p>Predict, run, then explain. These browser models are conceptual, not Swift execution or device benchmarks. Several pilot lessons share the replay model.</p><div class="grid lab-directory">${live.map(l=>`<article class="card"><p class="eyebrow">Module ${esc(l.module)} · ${l.id==='values'?'Copy-on-write and replay':l.lab==='ownership'?'Ownership model':l.lab==='frame'?'Frame interval':l.lab==='identity'?'Row identity model':l.lab==='reentrancy'?'Actor suspension schedule':'Replay model'}</p><h2>${esc(l.title)}</h2><p>${l.id==='values'?'Predict what happens when one of two Swift array values changes.':l.lab==='ownership'?'Predict what survives when a receipt screen is dismissed.':l.lab==='frame'?'Compare illustrative work with the nominal display interval.':l.lab==='identity'?'Predict where an unsaved note goes when receipt rows are reordered or inserted.':l.lab==='reentrancy'?'Predict competing withdrawals across a suspension, then recheck the invariant.':'Compare identical replays and conflicting payloads.'}</p><a class="action-secondary" href="${esc(['identity','reentrancy'].includes(l.lab)?lessonHref(l.id,'practice'):'#'+l.id)}">${l.lab==='identity'?'Open identity lab →':l.lab==='reentrancy'?'Open actor lab →':'Open lesson and select Practice →'}</a></article>`).join('')}</div>`;}
function interview(){main.innerHTML=`<p class="eyebrow">Practice / Interview</p><h1>Interview preparation</h1><p>Answer without notes, then consult the lesson and record evidence. These prompts are not a scored mock interview.</p><div class="grid">${data.lessons.map(l=>`<article class="card"><p class="eyebrow">Module ${esc(l.module)}</p><h2>${esc(l.title)}</h2><p>${esc(l.interview)}</p><a class="action-secondary" href="#${esc(l.id)}">Study the concept →</a></article>`).join('')}</div>`;}
let activeLesson=null, sectionController=null;
function rememberSection(id,section){state.lastLesson=id;state.lastSection=section;save();}
function render(){nav();const {id,section:currentSection}=lessonRoute(location.hash);const l=data.lessons.find(l=>l.id===id);markRoute(id,!!l);if(l){
  rememberSection(id,currentSection);
  // The same lesson retains mounted lab, quiz and unsaved evidence while its route changes.
  if(activeLesson===id&&sectionController){sectionController.select(currentSection);return;}
  lesson(l);activeLesson=id;
  sectionController=segmentLesson(main,l,data.lessons,esc,lessonSections.indexOf(currentSection),section=>{
    const href=lessonHref(id,section);
    if(location.hash!==href)history.pushState(null,'',href);
    rememberSection(id,section);
  });
  return;
}activeLesson=null;sectionController=null;if(id==='playground'){playground();return;}if(id==='interview'){interview();return;}if(id==='review'){const due=dueLessons(data.lessons,state);main.innerHTML=`<h1>Review queue</h1><p>Correct responses advance the interval: 1, 3, 7, 14, 30 days. Incorrect responses are due immediately.</p>${due.length?due.map(l=>`<p>${link(l)}</p>`).join(''):'<p>No reviews due. Try the diagnostic or a lesson.</p>'}`;}else if(id==='diagnostic'){const candidate=data.lessons.find(l=>!state['diagnostic:'+l.id]?.attempts);main.innerHTML='<h1>Diagnostic</h1><p>One item per pilot lesson. These checks identify starting points, not professional competence.</p>'+ (candidate?quiz(candidate,'diagnostic:'+candidate.id)+'<button id="next">Next question</button>':data.lessons.map(l=>`<p>${link(l)} — ${state['diagnostic:'+l.id]?.review?.correct?'revisit through coding evidence':'priority remediation'}</p>`).join(''));if(candidate){attachQuiz(candidate,'diagnostic:'+candidate.id);$('next').onclick=()=>{if(state['diagnostic:'+candidate.id]?.attempts)render();else $('next').textContent='Answer first';};}}else if(id==='projects'){main.innerHTML='<h1>Project studio</h1>'+data.projects.map(p=>`<article class="card"><h2>${esc(p.title)}</h2>${list(p.criteria)}<pre><code>${esc(p.command)}</code></pre><p>Portfolio: ${esc(p.evidence)}</p>${p.lessons.map(id=>`<p>${link(data.lessons.find(l=>l.id===id))}</p>`).join('')}</article>`).join('');}else if(id==='incidents'){main.innerHTML='<h1>Incident studio</h1><p>Choose containment before permanent repair. Scenarios are fictional.</p>'+data.incidents.map((i,n)=>`<article class="card"><h2>${esc(i.title)}</h2><p>${esc(i.symptom)}</p><p>${esc(i.question)}</p>${i.options.map((o,j)=>`<button class="choice" data-incident="${n}" data-answer="${j}">${esc(o)}</button>`).join('')}<p id="incident-${n}" role="status"></p></article>`).join('');main.querySelectorAll('[data-incident]').forEach(b=>b.onclick=()=>{const i=data.incidents[+b.dataset.incident];$('incident-'+b.dataset.incident).textContent=(+b.dataset.answer===i.answer?'Correct. ':'Reconsider. ')+i.feedback;});}else home();}
try{const r=await fetch('./content/ios.json');if(!r.ok)throw Error(r.status);data=await r.json();$('role').innerHTML=data.roles.map(r=>`<option value="${esc(r.id)}">${esc(r.title)}</option>`).join('');$('role').value=state.role||data.roles[0].id;$('role').onchange=()=>{state.role=$('role').value;save();render();};$('search').oninput=nav;setupStudio();$('nav').addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.hash===location.hash&&data.lessons.some(l=>l.id===lessonRoute(a.hash).id)){e.preventDefault();render();main.focus({preventScroll:true});window.scrollTo(0,0);}});document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();});addEventListener('hashchange',()=>{render();main.focus({preventScroll:true});window.scrollTo(0,0);});render();}catch(e){main.textContent='Curriculum could not load. Serve the site over HTTP and reload.';}
