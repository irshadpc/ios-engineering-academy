// Synthetic monotonic-clock schedule; no actual wait, network or Swift task.
export function deadlineOutcome(budget,policy){
  if(![500,550,650,850,900].includes(budget)||!['absolute','per-attempt'].includes(policy))throw new RangeError('Unknown deadline experiment');
  const trace=[{at:0,event:'Start first GET'},{at:400,event:'First GET times out'}];
  let calls=1,elapsed=400;
  const absolute=policy==='absolute';
  const finish=(outcome)=>({calls,elapsed,outcome,withinDeadline:outcome==='response'&&elapsed<budget,trace});
  if(absolute&&budget<=550){
    elapsed=budget;trace.push({at:elapsed,event:'Deadline reached during wait or at retry boundary; no second GET'});
    return finish('expired');
  }
  elapsed=550;calls++;trace.push({at:550,event:'Wait completed; start second GET'});
  if(absolute&&budget<=850){
    elapsed=budget;trace.push({at:elapsed,event:'Deadline reached; do not accept response'});
    return finish('expired');
  }
  elapsed=850;trace.push({at:850,event:'Second response accepted'});
  return finish('response');
}
const guide='https://github.com/irshadpc/ios-engineering-academy/blob/main/docs/RETRYING_BALANCE.md';
export function mountDeadline(host){
  host.innerHTML=`<section class="card deadline-lab" aria-labelledby="deadline-title">
    <h2 id="deadline-title">Two attempts still miss the screen deadline</h2>
    <p>Each GET has a 400 ms attempt limit. The first read times out at its limit, the retry wait is 150 ms and a second response takes 300 ms. The screen requires a result strictly before its deadline. Predict whether merely resetting the per-attempt timeout meets that contract.</p>
    <form>
      <label for="deadline-budget">Total budget (synthetic ms)</label><select id="deadline-budget" name="budget"><option>500</option><option>550</option><option selected>650</option><option>850</option><option>900</option></select>
      <label for="deadline-policy">Policy</label><select id="deadline-policy" name="policy"><option value="per-attempt">Reset timeout on each GET</option><option value="absolute">One absolute deadline</option></select>
      <label for="deadline-prediction">Predict client result</label><select id="deadline-prediction" name="prediction" required><option value="">Choose result</option><option value="late">Accept response too late</option><option value="skip">Expire without retry</option><option value="expire">Expire during retry</option><option value="on-time">Accept on time</option></select>
      <div class="read-retry-actions"><button type="submit">Run deadline experiment</button><button type="reset">Reset deadline experiment</button></div>
    </form>
    <div id="deadline-output" hidden>
      <h3>Clock trace</h3><ol id="deadline-trace"></ol><p id="deadline-counts"></p><p id="deadline-result" role="status"></p>
      <p>Record the expected and observed timestamp and GET count. Keep the same schedule and change only the policy. Then set the budget to exactly 550 or 850 ms. Explain the boundary, and design a fake-clock test for the independent task in the <a href="${guide}">native retry guide</a>. In a production rollout, compare deadline misses and request volume; disable the new policy if the evidence violates the agreed contract.</p>
    </div>
    <small>Conceptual ideal clock and cooperative delay/transport; no measured network performance. Real cancellation cannot guarantee a non-cooperative upstream stops. A deadline check must also guard state publication. This model treats equality as expired by its stated contract.</small>
  </section>`;
  const form=host.querySelector('form'),{budget,policy,prediction}=form.elements;
  const output=host.querySelector('#deadline-output'),trace=host.querySelector('#deadline-trace'),result=host.querySelector('#deadline-result');
  function clear(){output.hidden=true;trace.replaceChildren();result.textContent='';}
  function change(){prediction.value='';clear();}
  for(const field of [budget,policy])field.addEventListener('change',change);
  prediction.addEventListener('change',clear);form.addEventListener('reset',clear);
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!prediction.value)return;
    const m=deadlineOutcome(Number(budget.value),policy.value);
    const actual=m.outcome==='response'?(m.withinDeadline?'on-time':'late'):(m.calls===1?'skip':'expire');
    trace.replaceChildren();
    for(const step of m.trace){const li=document.createElement('li');li.textContent=step.at+' ms · '+step.event;trace.append(li);}
    host.querySelector('#deadline-counts').textContent='GETs: '+m.calls+' · Elapsed: '+m.elapsed+' ms';
    const feedback={late:'The individual limit misses time spent on earlier work.',skip:'No remaining time at the retry boundary.',expire:'The retry started but the absolute deadline prevented acceptance.', 'on-time':'The response arrived strictly before the deadline.'};
    result.textContent=(actual===prediction.value?'Prediction matched. ':'Prediction differed. ')+feedback[actual];output.hidden=false;
  });
  return ()=>{form.reset();clear();};
}
