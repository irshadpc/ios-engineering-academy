import {lessonHref} from './search.js';
const MAX_RESPONSE=3000;
export function interviewRoles(data){
  return [...data.roles,{id:'all',title:'All topics',focus:null}];
}
export function interviewLessons(data,role){
  return data.lessons.filter(l=>role.focus===null||role.focus.includes(l.module));
}
export function interviewResponse(state,id){
  const value=state.interviewResponses?.[id];
  return typeof value==='string'?value.slice(0,MAX_RESPONSE):'';
}
export function interviewRoute(data,state,hash){
  const roles=interviewRoles(data),parts=hash.split('/');
  if(parts[0]!=='#interview'||parts.length>3)return undefined;
  const role=parts.length===1?(roles.find(r=>r.id===state.role)||roles[0]):roles.find(r=>r.id===parts[1]);
  if(!role)return undefined;
  const lessons=interviewLessons(data,role);
  const lesson=parts.length===3?lessons.find(l=>l.id===parts[2]):lessons.find(l=>!interviewResponse(state,l.id).trim())||lessons[0];
  return lesson?{role,lessons,lesson}:undefined;
}
export function recordInterview(state,id,response){
  if(typeof response!=='string'||!response.trim()||interviewResponse(state,id).trim())return false;
  const old=state.interviewResponses;
  state.interviewResponses={...(old&&typeof old==='object'&&!Array.isArray(old)?old:{}),[id]:response.trim().slice(0,MAX_RESPONSE)};
  return true;
}
export function interviewMarkup(data,state,selection,lenses,guides,esc){
  const {role,lessons,lesson}=selection,index=lessons.indexOf(lesson),response=interviewResponse(state,lesson.id),recorded=!!response.trim();
  const href=l=>'#interview/'+esc(role.id)+'/'+esc(l.id);
  const count=lessons.filter(l=>interviewResponse(state,l.id).trim()).length;
  return `<div class="interview-studio"><h1>Interview preparation</h1><p>Practice one question at a time. Record your first response before seeing the comparison prompts. Responses stay local; this is not a scored mock interview or verified evidence.</p>
    <nav class="project-picker interview-roles" aria-label="Interview tracks">${interviewRoles(data).map(r=>`<a href="#interview/${esc(r.id)}" ${r.id===role.id?'aria-current="page"':''}><strong>${esc(r.title)}</strong></a>`).join('')}</nav>
    <div class="interview-layout"><section class="card interview-context" aria-labelledby="interview-track"><h2 id="interview-track">${esc(role.title)}</h2><p>${esc(lenses[role.id])}</p><p class="interview-count">${count} of ${lessons.length} first responses recorded (not scored)</p><label for="interview-question">Choose question</label><select id="interview-question">${lessons.map(l=>`<option value="${href(l)}" ${l.id===lesson.id?'selected':''}>${esc(l.title)}</option>`).join('')}</select><p><a class="action-secondary" href="#incidents">Practice a production incident →</a></p></section>
    <article class="card interview-question"><p class="muted">Question ${index+1} of ${lessons.length}</p><h2>${esc(lesson.title)}</h2><p class="interview-prompt">${esc(lesson.interview)}</p>
    <form id="interview-form"><label for="interview-response">First response</label><p id="interview-help">${recorded?'Your first response is locked for comparison.':'Answer without notes; submit to preserve your first response across tracks. Do not include sensitive information.'}</p><textarea id="interview-response" maxlength="${MAX_RESPONSE}" rows="6" aria-describedby="interview-help" ${recorded?'readonly':''}>${esc(response)}</textarea>${recorded?'':'<button type="submit" id="record-interview">Record first response</button>'}<p id="interview-status" role="status"></p></form>
    ${recorded?`<section class="interview-comparison" aria-labelledby="interview-compare-title"><h3 id="interview-compare-title" tabindex="-1">Compare your response</h3><p>Use these prompts to identify gaps, then consult the lesson. They are not a model answer or an assessment result.</p><ul>${(guides[lesson.id]??[]).map(g=>`<li>${esc(g)}</li>`).join('')}</ul></section>`:''}
    <p><a class="action-secondary" href="${esc(lessonHref(lesson.id,'understand'))}">${recorded?'Study the concept':'Skip practice and study the concept'} →</a></p>
    <nav class="interview-stepper" aria-label="Adjacent interview questions">${index>0?`<a class="action-secondary" href="${href(lessons[index-1])}">← Previous question</a>`:''}${index<lessons.length-1?`<a class="action-secondary" href="${href(lessons[index+1])}">Next question →</a>`:''}</nav></article></div></div>`;
}
export function renderInterview(main,data,state,selection,lenses,guides,esc,onSave,navigate){
  main.innerHTML=interviewMarkup(data,state,selection,lenses,guides,esc);
  main.querySelector('#interview-question').onchange=e=>navigate(e.target.value);
  if(interviewResponse(state,selection.lesson.id).trim())return;
  main.querySelector('#interview-form').onsubmit=e=>{
    e.preventDefault();
    const response=main.querySelector('#interview-response').value;
    if(!recordInterview(state,selection.lesson.id,response)){
      main.querySelector('#interview-status').textContent='Write a response before recording.';return;
    }
    const saved=onSave();renderInterview(main,data,state,selection,lenses,guides,esc,onSave,navigate);
    main.querySelector('#interview-status').textContent=saved?'First response saved on this browser.':'Kept for this session; browser storage unavailable.';
    main.querySelector('#interview-compare-title').focus();
  };
}
