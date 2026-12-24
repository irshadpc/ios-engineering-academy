// Subject-independent learning shell. Existing learner records remain in the app.
export function setupStudio(){
  const root=document.documentElement,aside=document.getElementById('curriculum'),toggle=document.getElementById('curriculum-toggle');
  const setCollapsed=collapsed=>{aside.dataset.collapsed=String(collapsed);toggle.setAttribute('aria-expanded',String(!collapsed));toggle.textContent=collapsed?'Curriculum & search':'Hide curriculum';};
  const search=document.getElementById('search');
  const mobile=()=>matchMedia('(max-width:760px)').matches;
  toggle.onclick=()=>setCollapsed(aside.dataset.collapsed!=='true');
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){
      e.preventDefault();if(mobile())setCollapsed(false);search.focus();search.select();
    }
  });
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&search.value.trim()){
      const first=document.querySelector('#nav .search-group a');
      if(first){e.preventDefault();first.click();}
    }else if(e.key==='Escape'){
      e.preventDefault();
      if(search.value){search.value='';search.dispatchEvent(new Event('input'));}
      else if(mobile()){setCollapsed(true);toggle.focus();}
      else document.getElementById('main').focus();
    }
  });
  window.addEventListener('hashchange',()=>{if(matchMedia('(max-width:760px)').matches)setCollapsed(true);});
  aside.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]')&&matchMedia('(max-width:760px)').matches){setCollapsed(true);document.getElementById('main').focus();}});
  try{const saved=localStorage.getItem('uea-theme');if(saved==='dark'||saved==='light')root.dataset.theme=saved;}catch{}
  const theme=document.getElementById('theme');theme.onclick=()=>{const dark=root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;root.dataset.theme=dark?'light':'dark';try{localStorage.setItem('uea-theme',root.dataset.theme);}catch{}};
}
export function markRoute(id,isLesson){for(const a of document.querySelectorAll('.primary-nav a')){if(a.hash==='#'+(isLesson?'home':id))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
export function segmentLesson(main,lesson,lessons,esc,initial=0){
  const headings=['Learning outcomes','Worked example','Debug and failure analysis','Interview question'];
  const labels=['Understand','Practice','Analyze','Demonstrate'];
  const start=[...main.children].filter(n=>n.tagName==='H2'&&headings.includes(n.textContent));
  if(start.length!==4)return;
  const tabs=document.createElement('div');tabs.className='topic-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Lesson sections');main.insertBefore(tabs,start[0]);
  const sections=start.map((node,i)=>{const section=document.createElement('section');section.className='lesson-section';section.id='lesson-section-'+i;main.insertBefore(section,node);while(section.nextSibling&&section.nextSibling!==start[i+1])section.append(section.nextSibling);return section;});
  const buttons=labels.map((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-controls',sections[i].id);tabs.append(b);return b;});
  function show(i){sections.forEach((s,j)=>{s.hidden=i!==j;buttons[j].setAttribute('aria-pressed',String(i===j));});}buttons.forEach((b,i)=>b.onclick=()=>show(i));show(initial);
  const i=lessons.findIndex(l=>l.id===lesson.id);const footer=document.createElement('div');footer.className='lesson-stepper';footer.innerHTML=(i>0?`<a class="action-secondary" href="#${esc(lessons[i-1].id)}">← Previous lesson</a>`:'<a class="action-secondary" href="#home">Curriculum</a>')+(i<lessons.length-1?`<a class="action-secondary" href="#${esc(lessons[i+1].id)}">Next lesson →</a>`:'<a class="action-secondary" href="#projects">Project studio →</a>');main.append(footer);
}
