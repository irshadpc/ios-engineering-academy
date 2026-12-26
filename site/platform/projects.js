import {defenseMarkup,mountDefense} from './defense.js';
import {lessonHref} from './search.js';

export function selectedProject(projects,hash){
  if(hash==='#projects')return projects[0];
  return projects.find(p=>hash==='#projects/'+p.id);
}
export function projectNote(state,id){
  return typeof state.projectNotes?.[id]==='string'?state.projectNotes[id]:'';
}
export function withProjectNote(state,id,note){
  const old=state.projectNotes;
  return {...(old&&typeof old==='object'&&!Array.isArray(old)?old:{}),[id]:note.slice(0,3000)};
}
export function projectMarkup(data,state,p,esc){
  return `<div class="project-studio">
    <h1>Project studio</h1><p>Build PocketLedger in four milestones. Choose a milestone to see its build plan, acceptance checks and evidence.</p>
    <nav class="project-picker" aria-label="Project milestones">${data.projects.map(item=>`<a href="#projects/${esc(item.id)}" ${item.id===p.id?'aria-current="page"':''}><strong>${esc(item.title)}</strong><span>${esc(item.execution)}</span></a>`).join('')}</nav>
    <div class="project-layout">
      <article class="card project-plan">
        <h2>${esc(p.title)}</h2>${p.defenseRubric?'<button type="button" id="open-defense">Prepare defense ↓</button>':''}<h3>Build plan</h3>
        <ol class="project-steps">${p.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        <h3>Acceptance checks</h3><ul>${p.criteria.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
        <h3>Verification</h3><pre tabindex="0" aria-label="Verification instructions"><code>${esc(p.command)}</code></pre>
      </article>
      <section class="card project-evidence" aria-labelledby="project-evidence-title">
        <h2 id="project-evidence-title">Portfolio evidence</h2><p>${esc(p.evidence)}</p>
        <label for="project-note">Evidence draft</label>
        <p id="project-note-help">Record artifact references, decisions or outstanding checks. Do not include credentials or sensitive data. Save before switching milestones. Drafts stay on this browser only; they are not verified evidence or lesson progress.</p>
        <textarea id="project-note" maxlength="3000" rows="5" aria-describedby="project-note-help">${esc(projectNote(state,p.id))}</textarea>
        <button id="save-project-note">Save draft</button><p role="status" id="project-note-status"></p>
        <h3>Relevant lessons</h3><ul class="project-lessons">${p.lessons.map(id=>data.lessons.find(l=>l.id===id)).filter(Boolean).map(l=>`<li><a href="${esc(lessonHref(l.id,'understand'))}">${esc(l.title)}</a></li>`).join('')}</ul>
      </section>
    </div>
    ${p.defenseRubric?defenseMarkup(p.defenseRubric,state,esc):''}
  </div>`;
}
export function renderProjects(main,data,state,p,esc,onSave){
  main.innerHTML=projectMarkup(data,state,p,esc);
  if(p.defenseRubric){
    mountDefense(main,p.defenseRubric,state,onSave);
    main.querySelector('#open-defense').onclick=()=>main.querySelector('#defense-title').focus();
  }
  main.querySelector('#save-project-note').onclick=()=>{
    const note=main.querySelector('#project-note').value;
    state.projectNotes=withProjectNote(state,p.id,note);
    main.querySelector('#project-note-status').textContent=onSave()?'Draft saved on this browser.':'Kept for this session; browser storage unavailable.';
  };
}
