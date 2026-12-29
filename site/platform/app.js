import {lessonArt} from '../content/lesson-art.js';
import {topics} from '../content/swift-revision.js';
import {renderRevision,savedRevision} from './revision.js';
import {mountPerformanceEvidence} from '../content/performance-evidence.js';
import {mountSecurity} from '../content/security-lab.js';
import {mountSearchInvestigation,investigationResume} from '../content/search-investigation.js';
import {mountSendable} from '../content/sendable-practice.js';
import {interviewRoute,renderInterview} from './interview.js';
import {interviewLenses,interviewGuides} from '../content/interview-guides.js';
import {mountWalkthrough} from '../content/concurrency-walkthrough.js';
import {selectedIncident,renderIncidents} from './incident-studio.js';
import {withHistoryPractice} from '../content/history-practice.js';
import {mountBoundary} from '../content/boundary-lab.js';
import {mountFrame} from '../content/frame-lab.js';
import {mountDraftApproval} from '../content/draft-approval.js';
import {mountTesting} from '../content/testing-lab.js';
import {mountOutbox} from '../content/outbox-lab.js';
import {mountGroupRace} from '../content/group-practice.js';
import {mountHTTP} from '../content/http-lab.js';
import {practiceReview,reviewRoute,renderReview} from './review.js';
import {mountSpinner} from '../content/spinner-practice.js';
import {reviewItems} from '../content/review-items.js';
import {searchCurriculum,searchQuestions,searchTerms,searchRevisionTopics,sectionLabel,lessonRoute,lessonHref,lessonSections,labHref} from './search.js';
import {mountAccess} from '../content/access-practice.js';
import {iosTerms} from '../content/ios-terms.js';
import {iosLabs} from '../content/ios-labs.js';
import {mountIdentity} from '../content/identity-lab.js';
import {mountActor} from '../content/actor-lab.js';
import {mountInterop} from '../content/interop-practice.js';
import {renderHome} from './home.js';
import {selectedProject,renderProjects} from './projects.js';
import {renderPlayground} from './playground.js';
import {mountContinuation} from '../content/continuation-practice.js';
import {mountCopyOnWrite} from './copy-on-write.js';
import {mountOwnership} from './ownership.js';
import {setupReadingMap,setupStudio,markRoute,segmentLesson} from './studio.js';
import {nextReview,prerequisites,grade,replay,recordLessonEvidence} from './engine.js';
import {attachCapturePractice} from "../content/capture-practice.js";
attachCapturePractice(topics);
const $=id=>document.getElementById(id), main=$('main');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
topics.find(topic=>topic.id==='access').mountPractice=mountAccess;
let data,state={};try{state=JSON.parse(localStorage.getItem('uea-ios-v1')||'{}');if(!state||Array.isArray(state)||typeof state!=='object')state={};}catch{};
function save(snapshot=state){try{localStorage.setItem('uea-ios-v1',JSON.stringify(snapshot));return true;}catch{return false;}}
function set(id,patch){state[id]={...state[id],...patch};save();}
topics.find(topic=>topic.id==='objc').mountPractice=mountInterop;
const section=(title,body)=>`<h2>${esc(title)}</h2><p>${esc(body)}</p>`;
const link=l=>`<a href="#${esc(l.id)}">${esc(l.title)}</a>`;
for(const topic of topics)if(['task','main'].includes(topic.id))topic.mountPractice=mountSpinner;
const list=items=>`<ul>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
for(const topic of topics)if(['group','cancel'].includes(topic.id))topic.mountPractice=mountGroupRace;
function quiz(q,key){return `<section class="lab"><h2>${esc(q.question)}</h2><div id="choices">${q.options.map((x,i)=>`<button class="choice" data-choice="${i}">${esc(x)}</button>`).join('')}</div><p id="feedback" role="status" class="feedback" hidden></p></section>`;}
function attachQuiz(q,key){main.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{const correct=grade(q,Number(b.dataset.choice));const f=$('feedback');f.hidden=false;f.textContent=(correct?'Correct. ':'Not yet. ')+q.feedback;const old=state[key]||{};set(key,{attempts:(old.attempts||0)+1,review:key.startsWith("diagnostic:")?nextReview(old.review,correct):practiceReview(old.review,correct)});});}
topics.find(topic=>topic.id==='continuation').mountPractice=mountContinuation;
function nav(){
  const q=$('search').value.trim(), current=lessonRoute(location.hash).id, nav=$('nav');
  if(q){
    const results=searchCurriculum(data,iosLabs,q);
    const questions=searchQuestions(data,q);
    const terms=searchTerms(data,iosTerms,q);
    const revision=searchRevisionTopics(topics,q);
    const count=results.labs.length+results.lessons.length+results.planned.length+questions.length+terms.length+revision.length;
    $('search-status').textContent=count?count+' matching item'+(count===1?'':'s'):'No matching lessons, labs, revision topics, terms or questions. Try another term.';
    const group=(label,items,render)=>items.length?`<section class="search-group" aria-label="${label}"><h3>${label}</h3>${items.map(render).join('')}</section>`:'';
    nav.innerHTML=group('Interactive labs',results.labs,l=>`<a href="${esc(labHref(l))}">${esc(l.title)}</a>`)+group('Lessons',results.lessons,l=>`<a href="#${esc(l.id)}">${esc(l.title)}</a>`)+group('Swift and iOS terms',terms,t=>`<a class="search-term" href="#${esc(t.lesson)}/${esc(t.section)}"><strong>${esc(t.term)}</strong><span>${esc(t.definition)}</span><small>${esc(t.title)} · ${esc(sectionLabel(t.section))}</small></a>`)+group('Knowledge checks',questions,q=>`<a class="search-question" href="${esc(lessonHref(q.lesson,'analyze'))}"><span>${esc(q.question)}</span><small>${esc(q.title)} · Analyze</small></a>`)+
      group('Swift revision',revision,t=>`<a class="search-revision" href="#swift/${esc(t.id)}"><strong>${esc(t.title)}</strong><small>${esc(t.track)}</small></a>`)+
      group('Planned topics',results.planned,t=>`<p class="muted"><small>${esc(t.title)} · planned</small></p>`);
    return;
  }
  $('search-status').textContent='';
  nav.innerHTML='<a href="#home">Overview</a><a href="#diagnostic">Diagnostic</a><a href="#review">Review queue</a><a href="#projects">Projects</a><a href="#incidents">Incident studio</a>'+data.modules.map(m=>{
    const topics=m.topics;
    return `<details ${topics.some(t=>t.lesson===current)?'open':''}><summary>${m.id} · ${esc(m.title)}</summary>${topics.map(t=>t.lesson?`<a ${current===t.lesson?'aria-current="page"':''} href="#${esc(t.lesson)}">${esc(t.title)} ${state[t.lesson]?.evidence?'✓':''}</a>`:`<p class="muted"><small>${esc(t.title)} · planned</small></p>`).join('')}</details>`;
  }).join('');
}
for(const topic of topics)if(['sendable','swift6'].includes(topic.id))topic.mountPractice=mountSendable;
function home(){
  const next=investigationResume(state.searchInvestigation);
  const investigation=iosLabs.find(l=>l.directory?.group==='investigation'&&data.lessons.some(lesson=>lesson.id===l.lesson));
  renderHome(main,data,state,$('role').value,esc,iosLabs,next&&investigation?{href:labHref(investigation),label:'Resume investigation',detail:next}:null,savedRevision(topics));
}
topics.find(topic=>topic.id==='reentry').mountPractice=mountDraftApproval;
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
    <details class="reading-map">
      <summary>In this lesson</summary>
      <div class="artboard">${lessonArt(l.id)}</div>
      <nav aria-label="Jump to a heading"></nav>
    </details>
    <div class="reading-copy">
    ${l.id==='actors'?'<div id="refresh-flow"></div>':''}
    ${l.id==='testing'?'<div id="search-investigation"></div>':''}
    <h2>Learning outcomes</h2>${list(l.objectives)}${section('Definition',l.definition)}${section('First principles',l.firstPrinciples)}
    <h2>Mental model</h2><div class="diagram" aria-label="Conceptual flow">${l.mentalModel.map((n,i)=>`${i?'<span class="arrow" aria-hidden="true">→</span>':''}<div class="node">${esc(n)}</div>`).join('')}</div>
    ${section('Internal mechanism',l.mechanism)}
    </div>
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
    ${l.id==='performance'?'<div id="performance-evidence"></div>':''}
    <label for="evidence">Your attempt / evidence (test output or commit link, no sensitive data)</label><textarea id="evidence">${esc(state[l.id]?.evidence||'')}</textarea><button id="record">Record evidence</button><p id="recordStatus" role="status"></p>
    <h2>Primary references</h2>${l.references.map(r=>`<p><a href="${esc(r)}" rel="noopener noreferrer">${esc(r)}</a></p>`).join('')}
  </section>`;
  setupReadingMap(main);
  if(l.id==='actors')mountWalkthrough($('refresh-flow'));
  if(l.id==='testing')mountSearchInvestigation($('search-investigation'),state.searchInvestigation,draft=>{if(!save({...state,searchInvestigation:draft}))return false;state.searchInvestigation=draft;return true;});
  if(l.id==='performance')mountPerformanceEvidence($('performance-evidence'));
  attachQuiz(l,l.id);
  $('record').onclick=()=>{
    const result=recordLessonEvidence(state,l.id,$('evidence').value,save);
    $('recordStatus').textContent=result==='saved'?'Saved locally. Independent assessment still required.':
      result==='empty'?'Record a concrete attempt first.':'Could not save in this browser. Your draft is still here; copy it somewhere safe or retry before leaving.';
    if(result==='saved')nav();
  };
  lab(l);
}
function lab(l){const host=$('interactive');if(l.lab==='ownership'){mountOwnership(host);return;}if(l.lab==='identity'){mountIdentity(host);return;}if(l.lab==='reentrancy'){mountActor(host);return;}if(l.lab==='http-recovery'){mountHTTP(host);return;}if(l.lab==='outbox-crash'){mountOutbox(host);return;}if(l.lab==='testing-schedule'){mountTesting(host);return;}if(l.lab==='boundary'){mountBoundary(host);return;}if(l.lab==='security'){mountSecurity(host);return;}if(l.id==='values'){const cow=document.createElement('div');host.before(cow);mountCopyOnWrite(cow);}if(l.lab==='money'||l.lab==='actor'||l.lab==='retry'){host.innerHTML='<section class="lab"><h2>Interactive lab · replay and conflict</h2><p>Apply A +100, B −30. Choose whether to replay A or send a conflicting payload. Predict the outcome before running.</p><label for="scenario">Scenario</label><select id="scenario"><option value="same">Identical replay</option><option value="conflict">Conflicting payload</option></select><button id="run">Run model</button><p id="result" role="status"></p><small>JavaScript illustration with safe integers, not execution of Swift or a real payment.</small></section>'; $('run').onclick=()=>{const r=replay([{id:'A',amount:100},{id:'B',amount:-30},{id:'A',amount:$('scenario').value==='same'?100:200}]);$('result').textContent=`Balance ${r.balance}; ${r.error||'replay ignored'}`;};}else if(l.lab==='frame'){mountFrame(host);}else{host.innerHTML='<section class="lab"><h2>Prediction exercise</h2><p>Use the mental model in Understand to predict the effect of the failure scenario. Record the expected result, reproduce it in Swift or Xcode, then compare with your observation. This is a guided worksheet, not an executed native lab.</p></section>';}}
function playground(){renderPlayground(main,data,iosLabs,esc);}

const incidentAttempts=new Map();
let activeLesson=null, sectionController=null;
function rememberSection(id,section){state.lastLesson=id;state.lastSection=section;save();}
function render(){nav();const {id,section:currentSection}=lessonRoute(location.hash);const l=data.lessons.find(l=>l.id===id);const project=selectedProject(data.projects,location.hash);const review=reviewRoute(location.hash,data.lessons);const incident=selectedIncident(data.incidents,location.hash);const interview=interviewRoute(data,state,location.hash);markRoute(project?'projects':review?'review':incident||interview?'interview':id,!!l);if(l){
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
}activeLesson=null;sectionController=null;if(id==='swift'||id.startsWith('swift/')){
  markRoute('home',true);
  renderRevision(main,withHistoryPractice(topics),id.slice(6),esc);
  return;
}if(id==='playground'){playground();return;}if(interview){renderInterview(main,data,state,interview,interviewLenses,interviewGuides,esc,save,href=>location.hash=href);return;}if(review){renderReview(main,data,state,review.selected,reviewItems,esc,save);}else if(id==='diagnostic'){const candidate=data.lessons.find(l=>!state['diagnostic:'+l.id]?.attempts);main.innerHTML='<h1>Diagnostic</h1><p>One item per pilot lesson. These checks identify starting points, not professional competence.</p>'+ (candidate?quiz(candidate,'diagnostic:'+candidate.id)+'<button id="next">Next question</button>':data.lessons.map(l=>`<p>${link(l)} — ${state['diagnostic:'+l.id]?.review?.correct?'revisit through coding evidence':'priority remediation'}</p>`).join(''));if(candidate){attachQuiz(candidate,'diagnostic:'+candidate.id);$('next').onclick=()=>{if(state['diagnostic:'+candidate.id]?.attempts)render();else $('next').textContent='Answer first';};}}else if(project){renderProjects(main,data,state,project,esc,save);}else if(incident){renderIncidents(main,data,incident,incidentAttempts,esc);}else home();}
try{const r=await fetch('./content/ios.json');if(!r.ok)throw Error(r.status);data=await r.json();$('role').innerHTML=data.roles.map(r=>`<option value="${esc(r.id)}">${esc(r.title)}</option>`).join('');$('role').value=state.role||data.roles[0].id;$('role').onchange=()=>{state.role=$('role').value;save();render();};$('search').oninput=nav;setupStudio(hash=>{if(location.hash!==hash)history.pushState(null,'',hash);render();main.focus({preventScroll:true});window.scrollTo(0,0);});document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();});addEventListener('hashchange',()=>{render();main.focus({preventScroll:true});window.scrollTo(0,0);});render();}catch(e){main.textContent='Curriculum could not load. Serve the site over HTTP and reload.';}
