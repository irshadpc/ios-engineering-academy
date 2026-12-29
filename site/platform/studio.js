import {lessonSections,sectionLabel} from './search.js';
// Commit unmodified curriculum link activation as a single transition.
// Modified clicks keep native browser behavior (e.g. open in another tab).
export function activateCurriculumLink(event,navigate){
  if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return false;
  const link=event.target.closest('a[href^="#"]');
  if(!link||!link.hash||link.target&&link.target!=='_self'||link.hasAttribute('download'))return false;
  event.preventDefault();
  navigate(link.hash);
  return true;
}
// -1 represents the search field. Keep normal Tab order and do not wrap.
export function searchFocusIndex(count,current,key){
  if(count===0)return -1;
  if(key==='ArrowDown')return Math.min(current+1,count-1);
  if(key==='ArrowUp')return Math.max(current-1,-1);
  return current;
}
// Subject-independent learning shell. Existing learner records remain in the app.
export function setupStudio(navigate){
  const root=document.documentElement,aside=document.getElementById('curriculum'),toggle=document.getElementById('curriculum-toggle');
  const sheet=document.getElementById('curriculum-sheet'),sheetContent=document.getElementById('curriculum-sheet-content');
  const body=document.getElementById('curriculum-body'),search=document.getElementById('search'),main=document.getElementById('main');
  const media=matchMedia('(max-width:760px)');
  // Move the same controls between sidebar and native modal; do not duplicate IDs or learner state.
  let returnFocus=toggle, returnScroll={x:0,y:0};
  const restoreScroll=()=>window.scrollTo({left:returnScroll.x,top:returnScroll.y,behavior:'instant'});
  function closeSheet(focus=returnFocus,preserveScroll=true){
    if(!sheet.open)return;
    sheet.close();root.classList.remove('curriculum-open');toggle.setAttribute('aria-expanded','false');
    focus?.focus({preventScroll:true});
    if(preserveScroll)restoreScroll();else window.scrollTo(0,0);
  }
  function openSheet(){
    if(!media.matches)return;
    adapt(); // A keyboard action may arrive before the media-query change event.
    if(!sheet.open){
      const active=document.activeElement;
      returnFocus=active && active!==document.body && !sheet.contains(active)?active:toggle;
      returnScroll={x:window.scrollX,y:window.scrollY};
      root.classList.add('curriculum-open');sheet.showModal();toggle.setAttribute('aria-expanded','true');
    }
    search.focus({preventScroll:true});
    restoreScroll();
  }
  function adapt(){
    const active=document.activeElement;
    if(media.matches){
      if(body.parentElement!==sheetContent){sheetContent.append(body);if(body.contains(active))toggle.focus({preventScroll:true});}
    }else{
      const restore=sheet.open?(body.contains(active)?active:search):(active===toggle?search:null);
      closeSheet(null);
      if(body.parentElement!==aside)aside.append(body);
      restore?.focus({preventScroll:true});
    }
  }
  adapt();
  // Resize may be delivered before MediaQueryList.change. Reconcile against the
  // current media state on either event; adapt is idempotent once controls move.
  window.addEventListener('resize',adapt);
  media.addEventListener('change',adapt);
  toggle.addEventListener('click',openSheet);
  document.getElementById('curriculum-close').addEventListener('click',()=>closeSheet());
  sheet.addEventListener('cancel',e=>{e.preventDefault();closeSheet();});
  // Keep the document's actual scroll container intact. Only allow pan/wheel inside the sheet's scroll region.
  for(const type of ['wheel','touchmove'])document.addEventListener(type,e=>{
    if(sheet.open&&!sheetContent.contains(e.target))e.preventDefault();
  },{passive:false});
  // Native dialog provides modal focus containment and background inertness.
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){
      e.preventDefault();if(media.matches)openSheet();else adapt();search.focus({preventScroll:true});search.select();
    }
  });
  const results=()=>[...body.querySelectorAll('#nav .search-group a')];
  const plainKey=e=>!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.isComposing&&!e.defaultPrevented;
  search.addEventListener('keydown',e=>{
    if(plainKey(e)&&e.key==='ArrowDown'&&search.value.trim()){
      const links=results();
      if(links.length){e.preventDefault();links[searchFocusIndex(links.length,-1,e.key)].focus();}
    }else if(e.key==='Enter'&&search.value.trim()){
      const first=document.querySelector('#nav .search-group a');
      if(first){e.preventDefault();first.click();}
    }else if(e.key==='Escape'){
      e.preventDefault();
      if(search.value){search.value='';search.dispatchEvent(new Event('input'));}
      else if(media.matches)closeSheet();
      else main.focus();
    }
  });
  body.addEventListener('keydown',e=>{
    if(!plainKey(e)||!['ArrowDown','ArrowUp'].includes(e.key))return;
    const links=results(),current=links.indexOf(e.target);
    if(current<0)return;
    e.preventDefault();
    const next=searchFocusIndex(links.length,current,e.key);
    (next===-1?search:links[next]).focus();
  });
  window.addEventListener('hashchange',()=>closeSheet(main,false));
  // Close and navigate synchronously; a late native hashchange must not close
  // a newly opened search sheet or replace its focused result.
  body.addEventListener('click',e=>activateCurriculumLink(e,hash=>{
    closeSheet(main,false);
    navigate(hash);
  }));
  try{const saved=localStorage.getItem('uea-theme');if(saved==='dark'||saved==='light')root.dataset.theme=saved;}catch{}
  const theme=document.getElementById('theme');theme.onclick=()=>{const dark=root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;root.dataset.theme=dark?'light':'dark';try{localStorage.setItem('uea-theme',root.dataset.theme);}catch{}};
}
export function markRoute(id,isLesson){for(const a of document.querySelectorAll('.primary-nav a')){if(a.hash==='#'+(isLesson?'home':id))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
export function segmentLesson(main,lesson,lessons,esc,initial=0,onChange=()=>{}){
  const labels=lessonSections.map(sectionLabel);
  const sections=[...main.querySelectorAll(':scope > .lesson-section')];
  if(sections.length!==labels.length)return;
  const tabs=document.createElement('div');tabs.className='topic-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Lesson sections');main.insertBefore(tabs,sections[0]);
  const buttons=labels.map((label,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.id='lesson-tab-'+i;
    b.setAttribute('aria-controls',sections[i].id);sections[i].setAttribute('aria-labelledby',b.id);tabs.append(b);return b;
  });
  const topicStep=document.createElement('nav');topicStep.className='topic-stepper';topicStep.setAttribute('aria-label','Navigate lesson sections');
  const back=document.createElement('button'),next=document.createElement('button'),position=document.createElement('span');
  back.type=next.type='button';position.className='topic-position';topicStep.append(back,position,next);main.append(topicStep);
  let selected=initial;
  function show(i,moveFocus=false){
    selected=i;sections.forEach((s,j)=>{s.hidden=i!==j;buttons[j].setAttribute('aria-pressed',String(i===j));});
    back.disabled=i===0;next.disabled=i===labels.length-1;
    back.textContent=i>0?'← '+labels[i-1]:'← Back';
    next.textContent=i<labels.length-1?labels[i+1]+' →':'Next →';
    position.textContent='Section '+(i+1)+' of '+labels.length;
    if(moveFocus){buttons[i].focus({preventScroll:true});tabs.scrollIntoView({block:'start',behavior:'instant'});}
  }
  function choose(i,moveFocus=false){if(i===selected)return;show(i,moveFocus);onChange(lessonSections[i]);}
  back.onclick=()=>{if(selected>0)choose(selected-1,true);};next.onclick=()=>{if(selected<labels.length-1)choose(selected+1,true);};
  buttons.forEach((b,i)=>{b.onclick=()=>choose(i);});show(initial);
  const i=lessons.findIndex(l=>l.id===lesson.id);const footer=document.createElement('nav');footer.className='lesson-stepper';footer.setAttribute('aria-label','Navigate lessons');
  const destination=(href,label,title)=>`<a class="action-secondary" href="#${esc(href)}"><span>${esc(label)}</span><strong>${esc(title)}</strong></a>`;
  footer.innerHTML=(i>0?destination(lessons[i-1].id,'← Previous lesson',lessons[i-1].title):destination('home','← Curriculum','All modules'))+(i<lessons.length-1?destination(lessons[i+1].id,'Next lesson →',lessons[i+1].title):destination('projects','Project studio →','Apply your learning'));main.append(footer);
  return {select:section=>show(lessonSections.indexOf(section))};
}

// In-page jumps keep the section hash and the learner's mounted experiment intact.
export function setupReadingMap(main){
  const map=main.querySelector('.reading-map');
  const nav=map.querySelector('nav');
  const wide=window.matchMedia('(min-width:1100px)');
  map.open=wide.matches;
  main.querySelectorAll('.reading-copy > h2').forEach((heading,i)=>{
    const button=document.createElement('button');
    const index=document.createElement('span');
    index.setAttribute('aria-hidden','true');
    index.textContent=String(i+1).padStart(2,'0');
    button.type='button';
    button.append(index,heading.textContent);
    button.onclick=()=>{
      if(!wide.matches)map.open=false;
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start',behavior:'instant'});
    };
    nav.append(button);
  });
}
