import {lessonHref} from './search.js';

// Directory metadata belongs to the subject. Only actual authored, mounted lesson
// models are listed; multiple models inside a lesson share its Practice route.
export function playgroundGroups(data,labs){
  const groups=[
    {id:'dedicated',title:'Mechanism experiments',description:'Explore a specific mechanism, then compare your prediction with the model.',items:[]},
    {id:'shared',title:'Shared replay practice',description:'These lessons reuse the same conceptual transaction replay model. They are not dedicated network, persistence or testing simulators.',items:[]}
  ];
  const seen=new Set();
  for(const entry of labs){
    const d=entry.directory,lesson=data.lessons.find(l=>l.id===entry.lesson);
    const group=d&&groups.find(g=>g.id===d.group);
    if(!lesson||!group||lesson.lab!==d.lab||seen.has(lesson.id))continue;
    seen.add(lesson.id);
    group.items.push({id:lesson.id,title:lesson.title,href:lessonHref(lesson.id,'practice'),
      mechanism:d.mechanism,description:d.description,action:d.action});
  }
  return groups.filter(g=>g.items.length);
}

export function renderPlayground(main,data,labs,esc){
  const groups=playgroundGroups(data,labs);
  main.innerHTML=`<div class="practice-directory">
    <h1>Interactive playground</h1>
    <p class="directory-intro">Choose a mechanism to predict, run and explain. Browser models are conceptual, not Swift execution or device benchmarks.</p>
    ${groups.length?groups.map(group=>`<section class="directory-section" aria-labelledby="directory-${esc(group.id)}">
      <h2 id="directory-${esc(group.id)}">${esc(group.title)}</h2>
      <p class="directory-description">${esc(group.description)}</p>
      <div class="grid lab-directory">${group.items.map(item=>`<article class="card directory-card">
        <p class="directory-mechanism">${esc(item.mechanism)}</p>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.description)}</p>
        <a class="action-secondary" href="${esc(item.href)}">${esc(item.action)} →</a>
      </article>`).join('')}</div>
    </section>`).join(''):'<p class="card">No interactive labs are available yet.</p>'}
  </div>`;
}
