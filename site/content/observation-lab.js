// Serial, conceptual captured-delivery model. The observer remains alive in both cases.
export function observationOutcome(scenario,policy){
  if(!['stop','restart'].includes(scenario)||!['weak','active','identity'].includes(policy))throw new RangeError('Unknown observation experiment');
  const trace=['Capture receipt 1 under subscription A','Stop A · unregister handler'];
  const captured='A',active=scenario==='restart'?'B':null;
  const received=[];
  if(active){trace.push('Start B · deliver receipt 2');received.push(2);}
  const acceptedOld=policy==='weak'||(policy==='active'?active!==null:active===captured);
  if(acceptedOld)received.push(1);
  trace.push('Release captured A callback · '+(acceptedOld?'accepted':'ignored'));
  return {received,trace,acceptedOld,contractMet:!acceptedOld,observerCount:active?1:0};
}
export const observationChallenge=Object.freeze({
  command:'cd swift-labs && swift test --filter ReceiptObservationTests',
  starter:'swift-labs/Sources/AcademyCore/ReceiptObservation.swift',
  tests:'swift-labs/Tests/AcademyCoreTests/ReceiptObservationTests.swift',
  guide:'docs/ARC_OBSERVATION.md'
});
const link=path=>'https://github.com/irshadpc/ios-engineering-academy/blob/main/'+path;
export function mountObservationTransfer(host){
  host.innerHTML=`<section class="card observation-lab" aria-labelledby="observation-title">
    <h2 id="observation-title">A stopped observer receives an old event</h2>
    <p>A receipt screen stays alive but stops observing. The event source captured receipt 1 before stop. Expected: that old callback must not change the screen. Observed: an old receipt sometimes appears. Does a non-owning callback also guarantee freshness?</p>
    <form>
      <p><label for="observation-scenario">Choose a controlled experiment</label><select id="observation-scenario" name="scenario"><option value="stop">Stop A, then release its captured event</option><option value="restart">Stop A, start B, then release A’s event</option></select></p>
      <p><label for="observation-policy">Choose the callback check</label><select id="observation-policy" name="policy"><option value="weak">Weak owner only</option><option value="active">Weak owner + any active subscription</option><option value="identity">Weak owner + captured subscription identity</option></select></p>
      <p><label for="observation-prediction">Predict receipt 1 delivery</label><select id="observation-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="accepted">Old receipt accepted</option><option value="ignored">Old receipt ignored</option></select></p>
      <button type="submit">Run delivery experiment</button> <button type="reset">Reset delivery experiment</button>
    </form>
    <div id="observation-output" hidden>
      <h3>Observed delivery trace</h3><ol id="observation-trace"></ol>
      <p id="observation-summary"></p>
      <p role="status" id="observation-result"></p>
      <p>Record your predicted and observed receipt IDs, which check was insufficient, and the smallest change that would disprove your explanation. Change only the subscription scenario or check and rerun.</p>
      <h3>Try the actual Swift challenge</h3>
      <p><a href="${link(observationChallenge.starter)}">Open the Swift starter</a> · <a href="${link(observationChallenge.tests)}">Inspect the native tests</a></p>
      <pre><code>${observationChallenge.command.replaceAll('&','&amp;')}</code></pre>
      <p>Expect intentional starter failures. Record the weak probe, subscriber count, and failing/passing receipt sequence for stop and restart. <a href="${link(observationChallenge.guide)}">Review the guide after your first native attempt</a>. Record real test evidence in <a href="#arc/demonstrate">Demonstrate</a>.</p>
    </div>
    <small>Conceptual serial delivery model; the owner remains alive. No Swift execution, threads, production notification semantics or measured learner evidence.</small>
  </section>`;
  const form=host.querySelector('form'),{scenario,policy,prediction}=form.elements;
  const output=host.querySelector('#observation-output'),result=host.querySelector('#observation-result');
  function clear(){output.hidden=true;result.textContent='';}
  function change(){prediction.value='';clear();}
  function reset(){form.reset();clear();}
  for(const control of [scenario,policy])control.addEventListener('change',change);
  prediction.addEventListener('change',clear);form.addEventListener('reset',clear);
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const model=observationOutcome(scenario.value,policy.value);
    host.querySelector('#observation-trace').replaceChildren(...model.trace.map(step=>{const li=document.createElement('li');li.textContent=step;return li;}));
    host.querySelector('#observation-summary').textContent='Received: ['+model.received.join(', ')+'] · active subscriptions: '+model.observerCount+' · freshness '+(model.contractMet?'met':'violated')+'.';
    const detail=model.acceptedOld?(policy.value==='weak'?'Weak capture checks owner lifetime, not subscription freshness.':'An active flag is true again after restart; it cannot distinguish A from B.'):
      (policy.value==='active'?'The active flag works when stopped; try restart without changing the check.':'The old subscription does not match the current one; its captured callback cannot publish.');
    result.textContent=(prediction.value===(model.acceptedOld?'accepted':'ignored')?'Prediction matched. ':'Prediction differed. ')+detail;
    output.hidden=false;
  });
  return reset;
}
