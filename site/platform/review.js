import {grade,nextReview} from './engine.js';
import {lessonHref} from './search.js';

// Reject corrupt persisted schedules instead of hiding lessons in an impossible future.
const validReview=r=>r&&Number.isSafeInteger(r.due)&&r.due>=0&&r.due<=8640000000000000&&
  Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=5&&typeof r.correct==='boolean'&&r.correct===(r.stage>0);

// Practice seeds review, and errors return it to remediation. Repeated correct
// lesson answers cannot inflate a spaced-review stage before or after its due date.
export function practiceReview(previous,correct,now=Date.now()){
  return validReview(previous)&&correct?previous:nextReview(null,correct,now);
}
export function reviewGroups(lessons,state,now=Date.now()){
  const due=[],upcoming=[],unstarted=[];
  for(const lesson of lessons){
    const record=state[lesson.id]||{},review=record.review;
    if(!validReview(review)){unstarted.push({lesson,record});continue;}
    (review.due<=now?due:upcoming).push({lesson,record});
  }
  const order=(a,b)=>a.record.review.due-b.record.review.due;
  return {due:due.sort(order),upcoming:upcoming.sort(order),unstarted};
}
// Returns null on early, invalid or stale submissions, never overwriting evidence.
export function answerReview(record,item,index,now=Date.now(),expectedDue=record?.review?.due){
  if(!validReview(record?.review)||record.review.due>now||record.review.due!==expectedDue||
    !Number.isInteger(index)||index<0||index>=item.options.length)return null;
  const correct=grade(item,index), response={at:now,correct};
  return {...record,review:nextReview(record.review,correct,now),
    firstAlternate:record.firstAlternate||response,lastAlternate:response,
    alternateAttempts:(Number.isSafeInteger(record.alternateAttempts)&&record.alternateAttempts>=0?record.alternateAttempts:0)+1};
}
export function reviewRoute(hash,lessons){
  if(hash==='#review')return {selected:null};
  const lesson=lessons.find(l=>hash==='#review/'+l.id);
  return lesson?{selected:lesson.id}:null;
}
const date=ms=>new Date(ms).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const lessonLink=(l,section,esc,label)=>`<a class="action-secondary" href="${esc(lessonHref(l.id,section))}">${esc(label)}</a>`;
function rows(entries,kind,esc){
  return entries.length?`<ul class="review-list">${entries.map(({lesson:l,record:r})=>`<li>
    <div><strong>${esc(l.title)}</strong><span>${kind==='due'?(r.review.correct?'Scheduled review due':'Remediation due'):kind==='upcoming'?'Due '+esc(date(r.review.due)):'Answer the lesson check to schedule review'}</span></div>
    ${kind==='due'?`<a class="action-primary" href="#review/${esc(l.id)}">Recall</a>`:lessonLink(l,'analyze',esc,kind==='upcoming'?'Study':'Start check')}
    </li>`).join('')}</ul>`:'<p class="muted">None</p>';
}
export function renderReview(main,data,state,selected,items,esc,save,now=Date.now()){
  const groups=reviewGroups(data.lessons,state,now);
  const entry=groups.due.find(e=>e.lesson.id===selected), item=entry&&items[selected];
  if(selected){
    const lesson=data.lessons.find(l=>l.id===selected);
    main.innerHTML=`<div class="review-studio"><h1>Review queue</h1><a class="review-back" href="#review">← All reviews</a>
      <section class="card recall-card"><h2>${esc(lesson.title)}</h2>
      ${item?`<p class="muted">Alternate prompt · ${entry.record.firstAlternate?'Repeated recall':'First recorded alternate attempt'}</p>
        <form id="recall-form"><fieldset><legend>${esc(item.question)}</legend>
        ${item.options.map((o,i)=>`<label class="recall-option"><input type="radio" name="recall" value="${i}" required><span>${esc(o)}</span></label>`).join('')}
        </fieldset><button type="submit">Check answer</button></form>
        <div id="recall-feedback" role="status" aria-atomic="true"></div><div id="recall-next" hidden>${lessonLink(lesson,'understand',esc,'Revisit lesson')} <a class="action-primary" href="#review">Back to queue</a></div>`
        :`<p>This review is not due. Return to the queue or study the lesson without advancing its schedule.</p>${lessonLink(lesson,'analyze',esc,'Study lesson')}`}</section></div>`;
    if(!item)return;
    const form=main.querySelector('#recall-form'), feedback=main.querySelector('#recall-feedback');
    let answered=false;
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(answered)return;
      const value=new FormData(form).get('recall');
      if(value===null)return;
      const record=answerReview(state[selected],item,Number(value),Date.now(),entry.record.review.due);
      if(!record){feedback.textContent='This review is no longer due. Return to the queue.';main.querySelector('#recall-next').hidden=false;return;}
      answered=true;state[selected]=record;const saved=save();
      for(const control of form.elements)control.disabled=true;
      feedback.textContent=(record.lastAlternate.correct?'Correct. ':'Not yet. ')+item.feedback+' '+(record.lastAlternate.correct?'Next review: '+date(record.review.due)+'.':'Review remains due for remediation.')+(saved?'':' Browser storage unavailable; this result is kept for this session.');
      main.querySelector('#recall-next').hidden=false;
    });
    return;
  }
  main.innerHTML=`<div class="review-studio"><h1>Review queue</h1><p>Recall without notes. Correct due reviews extend the interval; errors return to remediation. Responses are formative, not proof of mastery.</p>
    <div class="review-summary" aria-label="Review status"><div><strong>${groups.due.length}</strong><span>Due now</span></div><div><strong>${groups.upcoming.length}</strong><span>Scheduled</span></div><div><strong>${groups.unstarted.length}</strong><span>Not started</span></div></div>
    <div class="review-layout"><section class="card review-due"><h2>Due now</h2>
    ${groups.due.length?rows(groups.due,'due',esc):'<p>No reviews due. Start a lesson check or come back when a review is scheduled.</p>'}</section>
    <div><section class="card"><h2>Scheduled</h2>${rows(groups.upcoming,'upcoming',esc)}</section>
    <section class="card"><h2>Not started</h2>${rows(groups.unstarted,'unstarted',esc)}</section></div></div>
    <p class="muted">Intervals: 1, 3, 7, 14 and 30 days. Alternate prompts may repeat; only the first recorded alternate response is retained separately. Lesson evidence is unchanged.</p></div>`;
}
