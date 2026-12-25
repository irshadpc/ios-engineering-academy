// Structured fictional decisions, held in memory only; never learner evidence.
export function selectedIncident(incidents,hash){
  if(hash==='#incidents')return incidents[0];
  return incidents.find(i=>hash==='#incidents/'+i.id);
}
export function incidentDecision(incident,previous,stage,choice){
  const prompt=stage===0?incident:stage===1?incident.followup:null;
  if(!prompt||!Number.isInteger(choice)||choice<0||choice>=prompt.options.length||
     previous.length!==stage)return previous;
  return [...previous,choice];
}
export function incidentMarkup(data,incident,attempt,esc){
  const n=data.incidents.indexOf(incident);
  const decision=(stage,prompt)=>{
    const chosen=attempt[stage],answered=chosen!==undefined;
    return `<section class="incident-decision" aria-labelledby="incident-question-${stage}">
      <h3 id="incident-question-${stage}">${esc(prompt.question)}</h3>
      <div class="incident-options">${prompt.options.map((option,k)=>`<button type="button" class="choice" data-incident="${n}" data-stage="${stage}" data-answer="${k}" aria-pressed="${chosen===k}" ${answered?'aria-disabled="true"':''}>${esc(option)}</button>`).join('')}</div>
      <p class="incident-feedback" id="${stage===0?'incident-'+n:'incident-followup'}" role="status" tabindex="-1" ${answered?'':'hidden'}>${answered?esc((chosen===prompt.answer?'Correct. ':'Reconsider. ')+prompt.feedback):''}</p>
    </section>`;
  };
  return `<div class="incident-studio">
    <h1>Incident studio</h1><p>Choose a response, then defend the evidence that would support repair. Fictional practice only; decisions reset on reload and never count as verified evidence.</p>
    <nav class="project-picker incident-picker" aria-label="Incident scenarios">${data.incidents.map(i=>`<a href="#incidents/${esc(i.id)}" ${i.id===incident.id?'aria-current="page"':''}><strong>${esc(i.title)}</strong><span>${esc(i.role)}</span></a>`).join('')}</nav>
    <div class="incident-layout">
      <article class="card incident-brief"><h2>${esc(incident.title)}</h2><p class="incident-role">${esc(incident.role)}</p><h3>Observation</h3><p>${esc(incident.symptom)}</p><p>${esc(incident.context)}</p><h3>Relevant lessons</h3><ul>${incident.lessons.map(id=>data.lessons.find(l=>l.id===id)).filter(Boolean).map(l=>`<li><a href="#${esc(l.id)}">${esc(l.title)}</a></li>`).join('')}</ul></article>
      <article class="card incident-workspace"><div class="incident-header"><h2>Decision practice</h2><button type="button" id="incident-reset">Reset case</button></div>
        ${decision(0,incident)}
        ${attempt.length>=1?decision(1,incident.followup):''}
        ${attempt.length===2?`<section class="incident-defense"><h3>Defend your response</h3><p>${esc(incident.defense)}</p><p>Take your reasoning to the architecture defense milestone; these choices are formative and do not grade your explanation.</p><a class="action-secondary" href="#projects/p4">Architecture defense →</a></section>`:''}
      </article>
    </div></div>`;
}
export function renderIncidents(main,data,incident,attempts,esc){
  const redraw=focus=>{
    const attempt=attempts.get(incident.id)??[];
    main.innerHTML=incidentMarkup(data,incident,attempt,esc);
    main.querySelectorAll('[data-stage]').forEach(button=>button.onclick=()=>{
      const stage=Number(button.dataset.stage),choice=Number(button.dataset.answer);
      const next=incidentDecision(incident,attempt,stage,choice);
      if(next===attempt)return;
      attempts.set(incident.id,next);
      redraw(stage===0?'#incident-'+data.incidents.indexOf(incident):'#incident-followup');
    });
    main.querySelector('#incident-reset').onclick=()=>{attempts.delete(incident.id);redraw('[data-stage="0"]');};
    if(focus)main.querySelector(focus)?.focus();
  };
  redraw();
}
