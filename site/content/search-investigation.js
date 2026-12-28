// A deterministic, serial model of two search requests. No Swift runtime or network.
export function searchInvestigation({scenario,policy,order}){
  if(!['different','repeat'].includes(scenario)||!['unguarded','query','generation'].includes(policy)||!['forward','reverse'].includes(order))throw new RangeError('Invalid investigation');
  const requests={A:{id:1,query:'coffee',payload:'A · older snapshot'},B:{id:2,query:scenario==='repeat'?'coffee':'train',payload:'B · newer snapshot'}};
  let displayed=null,stalePublished=false;
  const trace=[`Start A · "${requests.A.query}" · request 1`,`Start B · "${requests.B.query}" · request 2`];
  for(const key of order==='forward'?['A','B']:['B','A']){
    const r=requests[key];
    const accepted=policy==='unguarded'||(policy==='query'?r.query===requests.B.query:r.id===requests.B.id);
    if(accepted){displayed=key;if(key!=='B')stalePublished=true;}
    trace.push(`Complete ${key} · ${accepted?'display '+r.payload:'ignore stale request'}`);
  }
  const finalMatches=displayed==='B';
  return {displayed,trace,finalMatches,stalePublished,contractMet:finalMatches&&!stalePublished};
}
const hypotheses={freshness:'An older response can overwrite the latest result',isolation:'Serial UI updates guarantee the newest result',backend:'The server must have returned the wrong query'};
const labels={different:'Different queries',repeat:'Same query, two requests'};
const opts=(values,placeholder)=>'<option value="">'+placeholder+'</option>'+Object.entries(values).map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
const valid=(value,values)=>Object.hasOwn(values,value);
const policies={unguarded:'Accept every completion',query:'Accept matching query text',generation:'Accept latest request ID'};
const orders={forward:'A completes, then B',reverse:'B completes, then A'};
const predictions={A:'A · older snapshot',B:'B · newer snapshot'};
// Resume from persisted controls and matching reflection, never from an inferred score.
export function investigationResume(stored){
  if(!stored||!valid(stored.scenario,labels))return null;
  const hasHypothesis=valid(stored.hypothesis,hypotheses);
  if(!hasHypothesis){
    const prior=stored.prior;
    return stored.scenario==='repeat'&&prior&&valid(prior.hypothesis,hypotheses)&&
      valid(prior.policy,policies)&&prior.order==='reverse'&&valid(prior.prediction,predictions)&&
      typeof prior.reflection==='string'&&prior.reflection.trim()?'Choose a hypothesis':null;
  }
  const policy=stored.scenario==='different'?'unguarded':stored.policy;
  if(stored.ran!==true||!valid(policy,policies)||!valid(stored.order,orders)||!valid(stored.prediction,predictions))return 'Predict and run';
  const reflection=stored.savedReflection;
  const matches=reflection&&reflection.hypothesis===stored.hypothesis&&reflection.policy===policy&&
    reflection.order===stored.order&&reflection.prediction===stored.prediction&&
    typeof reflection.reflection==='string'&&reflection.reflection.trim();
  if(!matches)return 'Reflect on trace';
  if(stored.scenario==='repeat')return 'Revisit transfer';
  return stored.order==='reverse'?'Try repeat query':'Test reverse order';
}
// A reflection is attached to its actual run only after the complete snapshot is persisted.
export function saveInvestigationReflection(state,draft,persist){
  const reflection=draft.trim();
  if(!reflection||!state.ran)return null;
  const next={...state,reflection,savedReflection:{
    hypothesis:state.hypothesis,policy:state.policy,order:state.order,prediction:state.prediction,reflection}};
  try{return persist(next)===true?next:null;}catch{return null;}
}
// Destructive stage changes are transactional: do not discard a trace or
// reflection until the entire replacement snapshot has been accepted.
const initialInvestigation=()=>({scenario:'different',hypothesis:'',policy:'unguarded',order:'',prediction:'',ran:false,reflection:'',savedReflection:null,first:null,prior:null});
export function transitionInvestigation(state,action,persist){
  let next;
  if(action==='reset')next=initialInvestigation();
  else if(action==='transfer'&&investigationResume(state)==='Try repeat query'){
    next={...initialInvestigation(),scenario:'repeat',policy:'query',prior:{...state.savedReflection}};
  }else return null;
  try{return persist(next)===true?next:null;}catch{return null;}
}
// The simulation is a rehearsal for the actual Swift package, not native test evidence.
export const nativeSearchChallenge=Object.freeze({
  command:'cd swift-labs && swift test --filter ReceiptSearchTests',
  starter:'swift-labs/Sources/AcademyCore/ReceiptSearch.swift',
  tests:'swift-labs/Tests/AcademyCoreTests/ReceiptSearchTests.swift',
  guide:'docs/RECEIPT_SEARCH.md'
});
const nativeLink=path=>'https://github.com/irshadpc/ios-engineering-academy/blob/main/'+path;
export function mountSearchInvestigation(host,stored,onSave){
  let state=initialInvestigation();
  if(stored&&typeof stored==='object'){
    const scenario=valid(stored.scenario,labels)?stored.scenario:'different';
    state={scenario,hypothesis:valid(stored.hypothesis,hypotheses)?stored.hypothesis:'',policy:scenario==='repeat'&&valid(stored.policy,policies)?stored.policy:'unguarded',order:valid(stored.order,orders)?stored.order:'',prediction:valid(stored.prediction,predictions)?stored.prediction:'',ran:stored.ran===true,reflection:typeof stored.reflection==='string'?stored.reflection.slice(0,1200):''};
    if(!state.hypothesis||!state.order||!state.prediction)state.ran=false;
    const readAttempt=a=>a&&valid(a.hypothesis,hypotheses)&&valid(a.policy,policies)&&valid(a.order,orders)&&valid(a.prediction,predictions)?{hypothesis:a.hypothesis,policy:a.policy,order:a.order,prediction:a.prediction}:null;
    state.first=readAttempt(stored.first);
    // Legacy visits stored only the reflection for the current experiment.
    const readReflection=a=>{
      const attempt=readAttempt(a);
      return attempt&&typeof a.reflection==='string'&&a.reflection.trim()
        ? {...attempt,reflection:a.reflection.slice(0,1200)} : null;
    };
    state.savedReflection=readReflection(stored.savedReflection)||(state.ran?readReflection(state):null);
    if(scenario==='repeat'&&stored.prior&&typeof stored.prior.reflection==='string'){
      const attempt=readAttempt(stored.prior);
      if(attempt)state.prior={...attempt,reflection:stored.prior.reflection.slice(0,1200)};
    }
  }
  host.innerHTML=`<section class="lab investigation" aria-labelledby="investigation-title">
    <p class="investigation-kicker">Production investigation · conceptual model</p>
    <h2 id="investigation-title">Why did the search results go backwards?</h2>
    <p>In a receipt search screen, a newer request finishes first. Moments later, the visible results change to an older snapshot. Your job is to isolate the smallest reproducible cause.</p>
    <div class="investigation-context"><div><strong>Expected</strong><span>Once B starts, A must never publish; B may publish.</span></div><div><strong>Observed</strong><span>Older snapshot appears after a newer one.</span></div></div>
    <p id="investigation-stage" class="investigation-stage"></p>
    <p id="investigation-prior" class="muted" hidden></p>
    <p id="investigation-saved" class="muted" hidden></p>
    <form id="investigation-form">
      <label for="investigation-hypothesis">1. Choose an explanation to test</label><select required id="investigation-hypothesis" name="hypothesis">${opts(hypotheses,'Choose a hypothesis')}</select>
      <div id="investigation-policy-row" hidden><label for="investigation-policy">Which acceptance rule?</label><select id="investigation-policy" name="policy">${opts(policies,'Choose a rule')}</select></div>
      <label for="investigation-order">2. Choose a controlled completion order</label><select required id="investigation-order" name="order">${opts(orders,'Choose the experiment')}</select>
      <label for="investigation-prediction">3. Predict the final visible snapshot</label><select required id="investigation-prediction" name="prediction">${opts(predictions,'Choose a prediction')}</select>
      <div class="investigation-actions"><button type="submit" class="action-primary">Run experiment</button><button type="button" id="investigation-reset">Reset investigation</button></div>
    </form>
    <p id="investigation-action-status" role="status" aria-atomic="true"></p>
    <div id="investigation-output" hidden>
      <h3>Observed trace</h3><ol id="investigation-trace"></ol>
      <p id="investigation-observation" class="feedback"></p>
      <p id="investigation-explanation"></p>
      <label for="investigation-reflection">4. Revise your explanation and next action</label>
      <textarea id="investigation-reflection" maxlength="1200" placeholder="What did the trace disprove? Which test would you add?"></textarea>
      <div class="investigation-actions"><button type="button" id="investigation-save">Save reflection</button><button type="button" id="investigation-transfer" hidden>Try the same query twice</button></div>
      <p id="investigation-save-status" role="status"></p>
      <section class="investigation-native" aria-labelledby="investigation-native-title">
        <h3 id="investigation-native-title">Take this experiment into Swift</h3>
        <p>In a local checkout of the academy, use a Swift toolchain that supports the package. No iOS simulator or network is needed for these tests.</p>
        <p><a href="${nativeLink(nativeSearchChallenge.starter)}">Open the Swift starter</a> · <a href="${nativeLink(nativeSearchChallenge.tests)}">Inspect the deterministic tests</a></p>
        <p>From the repository root, run:</p>
        <pre><code>${nativeSearchChallenge.command.replaceAll('&','&amp;')}</code></pre>
        <p>Expect the unfinished starter to fail freshness assertions. Predict which assertions fail for different queries and repeated queries. Record the release order, failing assertion and visible snapshot before changing the coordinator; rerun the same tests after your change.</p>
        <p><a href="${nativeLink(nativeSearchChallenge.guide)}">Review the challenge guide after your first attempt</a></p>
        <p>Record the actual Swift version, command, before/after assertions and next risk in your test evidence. The browser trace alone is not a Swift test result.</p>
      </section>
      <p>In the mutation lab, compare the final-only assertion with a trace assertion. Then use the native forward-completion test to check the intermediate state in Swift.</p>
      <p class="investigation-next"><a href="#testing/practice">Continue to assertion and mutation testing</a> · <a href="#testing/demonstrate">Record your own Swift test evidence</a></p>
      <small>Escalation: share the two synthetic request IDs, start/completion order, expected/actual snapshot and a failing test. Do not share customer data. In production, keep a rollback path; cancellation may reduce work but does not prove freshness.</small>
    </div>
    <p id="investigation-status" role="status" aria-atomic="true"></p>
    <small>This is a browser simulation; serial state updates do not imply freshness. No network, Swift execution, or measured learner competence.</small>
  </section>`;
  const find=id=>host.querySelector('#investigation-'+id), form=find('form'),fields=form.elements;
  const persist=()=>onSave({...state});
  function showSaved(){
    const saved=state.savedReflection, label=find('saved');
    label.hidden=!saved;
    label.textContent=saved
      ? 'Last saved reflection · '+policies[saved.policy]+' · '+orders[saved.order]+' · predicted '+saved.prediction+': '+saved.reflection
      : '';
  }
  function reveal(){
    const model=searchInvestigation(state);
    find('trace').replaceChildren(...model.trace.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
    find('observation').textContent=`Final snapshot: expected B · observed ${model.displayed} · ${model.finalMatches?'matches':'differs'}. Stale publication: ${model.stalePublished?'yes':'no'} · freshness contract ${model.contractMet?'met':'violated'}.`;
    const explanation=state.order==='forward'?(model.stalePublished?'A briefly publishes while B is pending, then B replaces it. Checking only the final snapshot misses this stale publication; assert the intermediate state too.':'A is ignored while B is pending. The final snapshot alone cannot distinguish this from a stale flash; assert that no A snapshot was published.'):state.policy==='generation'?'The request ID distinguishes starts even when query text repeats. The older completion is ignored.':state.scenario==='repeat'&&state.policy==='query'?'Matching text cannot distinguish two requests for the same query. A stale completion passes that check.':'The delayed A completion overwrites B even though the simulated writes are serial. Isolation and freshness are different contracts.';
    const hypothesis=state.hypothesis==='freshness'?'The trace tests the overwrite hypothesis.':state.hypothesis==='isolation'?'Serial application alone does not establish recency.':'This fixture returns the intended payload for each request; it does not require a server error.';
    find('explanation').textContent=hypothesis+' '+explanation;
    find('status').textContent=(state.prediction===model.displayed?'Prediction matched. ':'Prediction differed. ')+`Final snapshot ${model.displayed}.`;
    find('output').hidden=false;
    if(state.first){
      const firstResult=searchInvestigation({...state.first,scenario:state.scenario});
      find('status').textContent+=` First run: predicted ${state.first.prediction}, observed ${firstResult.displayed}.`;
    }
    find('reflection').value=state.reflection;
    find('transfer').hidden=state.scenario!=='different'||!state.reflection.trim()||state.order!=='reverse';
  }
  function render(){
    find('stage').textContent=state.scenario==='repeat'?'Transfer · A and B both search for “coffee”, but B is a newer request.':'Reproduce · A searches “coffee”; B searches “train”. A starts before B.';
    find('prior').hidden=!state.prior;
    if(state.prior)find('prior').textContent='Previous experiment reflection: '+state.prior.reflection;
    showSaved();
    fields.hypothesis.value=state.hypothesis;fields.policy.value=state.policy;fields.order.value=state.order;fields.prediction.value=state.prediction;
    find('policy-row').hidden=state.scenario!=='repeat';
    find('output').hidden=true;find('status').textContent='';find('save-status').textContent='';find('action-status').textContent='';
    if(state.ran)reveal();
  }
  for(const name of ['hypothesis','policy','order','prediction'])fields[name].addEventListener('change',()=>{
    state[name]=fields[name].value;state.ran=false;state.reflection='';
    if(name!=='prediction'){state.prediction='';fields.prediction.value='';}
    find('output').hidden=true;find('status').textContent='';find('action-status').textContent='';persist();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!valid(state.hypothesis,hypotheses)||!valid(state.order,orders)||!valid(state.prediction,predictions)||!valid(state.policy,policies))return;
    state.ran=true;if(!state.first)state.first={hypothesis:state.hypothesis,policy:state.policy,order:state.order,prediction:state.prediction};persist();reveal();
  });
  find('save').addEventListener('click',()=>{
    const text=find('reflection').value.trim();
    if(!text){find('save-status').textContent='Write your revised explanation and next action first.';return;}
    const saved=saveInvestigationReflection(state,text,onSave);
    if(!saved){
      find('save-status').textContent='Could not save reflection. Your draft is still here; copy it somewhere safe or retry before leaving.';
      find('transfer').hidden=true;
      return;
    }
    state=saved;showSaved();
    find('save-status').textContent='Reflection saved locally, not graded evidence.';
    find('transfer').hidden=state.scenario!=='different'||state.order!=='reverse';
  });
  find('transfer').addEventListener('click',()=>{
    const next=transitionInvestigation(state,'transfer',onSave);
    if(!next){find('save-status').textContent='Could not start the transfer. Your saved reflection and trace are still here. Retry when browser storage is available.';return;}
    state=next;render();fields.hypothesis.focus();
  });
  find('reset').addEventListener('click',()=>{
    const next=transitionInvestigation(state,'reset',onSave);
    if(!next){find('action-status').textContent='Could not reset the investigation. Your current experiment is still here. Retry when browser storage is available.';return;}
    state=next;render();fields.hypothesis.focus();
  });
  render();
}
