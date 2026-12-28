const key='uea-ios-swift-revision-v1';
export function revisionPosition(topics,id){
  const i=topics.findIndex(topic=>topic.id===id);
  return i<0?null:{current:topics[i],next:topics[i+1],number:i+1,total:topics.length};
}
export function savedRevision(topics){
  try{return revisionPosition(topics,localStorage.getItem(key));}catch{return null;}
}
export function checkChoice(topic,index){
  if(!Number.isInteger(index)||index<0||index>=topic.choices.length)throw new RangeError('Invalid option');
  return {matched:topic.answer===index,explanation:topic.why};
}
export function renderRevision(main,topics,id,esc){
  const topic=revisionPosition(topics,id)?.current||savedRevision(topics)?.current||topics[0];
  const index=topics.indexOf(topic);
  const [symptom,design,impact,check]=topic.system;
  const link=(t,label)=>t?'<a href="#swift/'+esc(t.id)+'">'+esc(label)+'</a>':'';
  main.innerHTML=`<div class="revision">
    <a href="#home">← Curriculum</a><h1>Swift revision</h1>
    <div class="revision-layout">
      <nav aria-label="Swift topics">
        <label for="revision-topic">Choose a topic</label>
        <select id="revision-topic">${[...new Set(topics.map(t=>t.track))].map(track=>`<optgroup label="${esc(track)}">${topics.filter(t=>t.track===track).map(t=>`<option value="${esc(t.id)}" ${t===topic?'selected':''}>${esc(t.title)}</option>`).join('')}</optgroup>`).join('')}</select>
        <div class="revision-tracks">${[...new Set(topics.map(t=>t.track))].map(track=>`<h2>${esc(track)}</h2>${topics.filter(t=>t.track===track).map(t=>link(t,t.title)).join('')}`).join('')}</div>
      </nav>
      <section aria-labelledby="revision-title" class="card">
        <small>${esc(topic.track)} · Topic ${index+1} of ${topics.length}</small>
        <h2 id="revision-title">${esc(topic.title)}</h2>
        <p class="system-symptom">${esc(symptom)}</p>
        <p>${esc(topic.question)}</p>
        <p class="system-prompt">Predict what changes while the work is in progress. Choose an answer to see the system example.</p>
        <div class="revision-options">${topic.choices.map(c=>`<button type="button">${esc(c)}</button>`).join('')}</div>
        <p role="status" aria-atomic="true"></p>
        <div class="revision-detail" hidden>
          <section class="system-example" aria-labelledby="system-title">
            <h3 id="system-title">In a real system</h3>
            <dl>
              <dt>Where to use it</dt><dd>${esc(design)}</dd>
              <dt>While work is in progress</dt><dd>${esc(impact)}</dd>
            </dl>
            <details>
              <summary>How to verify it</summary>
              <p>${esc(check)}</p>
              <p>Record the event order and expected versus actual outcome. What would change your explanation? If stuck, share a minimal fake and a redacted trace with the component owner.</p>
            </details>
          </section>
          <div class="revision-practice"></div>
          <h3>Try it in Swift</h3><p>${esc(topic.exercise)}</p>
          <p>Record your prediction, the actual output or diagnostic, and what you would change next.</p>
          <a href="${esc(topic.source)}">Read the source ↗</a>
          <button type="button">Try again</button>
        </div>
        <nav aria-label="Move between topics">${link(topics[index-1],'← Previous')}${link(topics[index+1],'Next topic →')}</nav>
      </section>
    </div></div>`;
  const find=s=>main.querySelector(s);
  find('#revision-topic').onchange=e=>{location.hash='swift/'+e.target.value;};
  find('.revision-tracks a[href="#swift/'+topic.id+'"]').setAttribute('aria-current','page');
  const detail=find('.revision-detail'),status=find('.revision [role=status]');
  const resetPractice=topic.mountPractice?.(find('.revision-practice'));
  const buttons=[...main.querySelectorAll('.revision-options button')];
  buttons.forEach((button,i)=>button.onclick=()=>{
    const result=checkChoice(topic,i);
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    status.textContent=(result.matched?'Correct. ':'Reconsider. ')+result.explanation;
    detail.hidden=false;
  });
  find('.revision-detail > button').onclick=()=>{
    resetPractice?.();
    detail.hidden=true;status.textContent='';
    find('.system-example details').open=false;
    buttons.forEach(b=>b.removeAttribute('aria-pressed'));buttons[0].focus();
  };
  try{localStorage.setItem(key,topic.id);}catch{}
}
