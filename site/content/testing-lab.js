// A controlled completion schedule with a deliberately mutated implementation.
// The contract is latest request wins, regardless of completion order.
export function testingOutcome(policy,schedule,oracle){
  if(!['unguarded','generation'].includes(policy))throw new RangeError('Unknown policy');
  if(!['forward','reverse','both'].includes(schedule))throw new RangeError('Unknown schedule');
  if(!['nonempty','latest','freshness'].includes(oracle))throw new RangeError('Unknown assertion');
  const cases=(schedule==='both'?['forward','reverse']:[schedule]).map(order=>{
    let displayed=null,stalePublished=false;
    const trace=['Start A · generation 1','Start B · generation 2'];
    for(const response of order==='forward'?['A','B']:['B','A']){
      const accepted=policy==='unguarded'||response==='B';
      if(accepted){displayed=response;if(response==='A')stalePublished=true;}
      trace.push('Complete '+response+' · '+(accepted?'display '+response:'ignore stale response; display '+(displayed??'empty')));
    }
    const finalMatches=displayed==='B';
    const contractMet=finalMatches&&!stalePublished;
    const passed=oracle==='nonempty'?displayed!==null:oracle==='latest'?finalMatches:contractMet;
    return {order,trace,displayed,finalMatches,stalePublished,contractMet,passed};
  });
  return {cases,passed:cases.every(c=>c.passed),contractMet:cases.every(c=>c.contractMet)};
}

export function mountTesting(host){
  host.innerHTML=`<section class="lab testing-lab" aria-labelledby="testing-title">
    <h2 id="testing-title">Can your test catch stale data?</h2>
    <p>A receipt list flashes old results while a newer refresh is pending, then ends correctly. A and B start in that order; after B starts, only B may publish. Can a passing test miss the flash? Choose the smallest controlled schedule and predict whether its assertion will catch the bug.</p>
    <form>
      <label for="testing-policy">Implementation under test</label><select id="testing-policy" name="policy"><option value="unguarded">Accept every completion (bug)</option><option value="generation">Guard latest request generation</option></select>
      <label for="testing-schedule">Controlled completion order</label><select id="testing-schedule" name="schedule"><option value="both">Both orders (two cases)</option><option value="forward">A then B</option><option value="reverse">B then A</option></select>
      <label for="testing-oracle">Test assertion</label><select id="testing-oracle" name="oracle"><option value="nonempty">Display is not empty</option><option value="latest">Final display equals B</option><option value="freshness">Final B and no stale publication</option></select>
      <label for="testing-prediction">Predict the suite result</label><select id="testing-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="pass">All cases pass</option><option value="fail">At least one case fails</option></select>
      <div class="http-actions"><button type="submit">Run test suite</button><button type="reset">Reset</button></div>
    </form>
    <div id="testing-output" hidden><h3>Controlled test results</h3><div id="testing-cases"></div></div>
    <p id="testing-result" role="status" aria-atomic="true"></p>
    <small>Conceptual browser model, not native Swift or a measured concurrency trace. Only these two completion orders are covered, not all interleavings, cancellation or errors.</small>
  </section>`;
  const form=host.querySelector('form'),{policy,schedule,oracle,prediction}=form.elements;
  const output=host.querySelector('#testing-output'),cases=host.querySelector('#testing-cases'),result=host.querySelector('#testing-result');
  function clear(){output.hidden=true;cases.replaceChildren();result.textContent='';}
  function change(){prediction.value='';clear();}
  for(const field of [policy,schedule,oracle])field.addEventListener('change',change);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{event.preventDefault();policy.value='unguarded';schedule.value='both';oracle.value='nonempty';change();});
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const model=testingOutcome(policy.value,schedule.value,oracle.value);
    cases.replaceChildren();
    for(const c of model.cases){
      const card=document.createElement('section'),title=document.createElement('h4'),status=document.createElement('p'),trace=document.createElement('ol');
      card.className='testing-case';title.textContent=c.order==='forward'?'A → B':'B → A';
      status.className='testing-observation';status.textContent=(c.passed?'PASS':'FAIL')+' · Final '+c.displayed+' ('+(c.finalMatches?'matches':'differs')+') · Stale publication: '+(c.stalePublished?'yes':'no')+' · Freshness '+(c.contractMet?'met':'violated');
      for(const step of c.trace){const li=document.createElement('li');li.textContent=step;trace.append(li);}
      card.append(title,status,trace);cases.append(card);
    }
    output.hidden=false;
    const verdict=model.passed?'pass':'fail';
    const explanation=model.passed&&!model.contractMet?(oracle.value==='latest'
      ?'The final snapshot matches B, but A was published after B started. The final-only assertion misses the broken contract. Change only the assertion to cover the trace and rerun this order.'
      :'The suite passes despite stale data. The nonempty assertion misses the broken contract. Change only the assertion and rerun the same order.'):
      !model.passed?(oracle.value==='freshness'
      ?'The assertion catches stale publication, even if final B is correct. Switch to the generation guard and rerun both orders.'
      :'The final-state assertion exposes the stale final response. Try forward order to test whether it can also catch a flash.'):
      'All selected schedules satisfy the freshness contract. Use both orders and the no-stale-publication assertion to challenge the implementation; record the trace, not just a passing count.';
    result.textContent=(prediction.value===verdict?'Correct. ':'Not quite. ')+(model.passed?'Suite passes. ':'Suite fails. ')+explanation;
  });
  change();
}
