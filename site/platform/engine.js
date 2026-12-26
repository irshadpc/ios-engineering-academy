export const DAY=86400000;
export function nextReview(previous, correct, now=Date.now()) { const stage=correct?Math.min((previous?.stage??0)+1,5):0; return {stage,due:now+[0,1,3,7,14,30][stage]*DAY,correct}; }
export function dueLessons(lessons,state,now=Date.now()){return lessons.filter(l=>state[l.id]?.review && state[l.id].review.due<=now);}
export function prerequisites(lesson,state){return lesson.prerequisites.filter(id=>!state[id]?.evidence);}
export function grade(question,index){return Number.isInteger(index)&&index===question.answer;}
export function replay(events){let balance=0;const seen=new Map();for(const e of events){if(!Number.isSafeInteger(e.amount))return {balance,error:'unsafe integer'};if(seen.has(e.id)){if(seen.get(e.id)!==e.amount)return {balance,error:'conflict'};continue;}const next=balance+e.amount;if(!Number.isSafeInteger(next))return {balance,error:'unsafe integer'};seen.set(e.id,e.amount);balance=next;}return {balance,error:null};}
export function frameBudget(hz,work){if(!Number.isFinite(hz)||!Number.isFinite(work)||!(hz>0)||!(work>=0))throw Error('invalid input');return {budget:1000/hz,over:work>1000/hz};}

// Evidence should count only once the browser has accepted the complete snapshot.
export function recordLessonEvidence(state,id,draft,persist){
  const evidence=draft.trim();
  if(!evidence)return 'empty';
  const record={...state[id],evidence};
  try {
    if(!persist({...state,[id]:record}))return 'unavailable';
  } catch {
    return 'unavailable';
  }
  state[id]=record;
  return 'saved';
}
