// A fictional offline test harness: no live network calls or credentials.
// The use case depends on a balance-reading port; outcomes are synthetic.
export function boundaryOutcome(wiring,fixture){
  if(!['concrete','injected'].includes(wiring)||!['success','denied','timeout'].includes(fixture))throw new RangeError('Unknown wiring or fixture');
  const injected=wiring==='injected';
  const outcome=!injected?'blocked':fixture==='success'?'balance':fixture;
  const trace=[
    {step:'View → load balance',detail:'The view requests the same use case in every scenario.'},
    {step:'Balance use case',detail:injected?'Depends on the BalanceReading port.':'Constructs a concrete transport internally.'},
    {step:injected?'Composition root → fixture adapter':'Concrete transport → external service',detail:injected?'The test composition supplies a deterministic fixture.':'This offline harness cannot replace the internally constructed client; it stops without making a request.'},
    {step:'Observable result',detail:outcome==='blocked'?'Test blocked; selected fixture was not exercised.':outcome==='balance'?'Synthetic balance: 12500 minor units.':outcome==='denied'?'Authorization denied; no balance returned.':'Transport timeout; no balance returned.'}
  ];
  return {outcome,fixtureUsed:injected,trace};
}
export function mountBoundary(host){
  host.innerHTML=`<section class="lab boundary-lab" aria-labelledby="boundary-title">
    <h2 id="boundary-title">Can you test without a server?</h2>
    <p>Load a fictional balance in an offline test harness. Change who constructs the client and choose a fixture. Predict the observable result.</p>
    <form>
      <label for="boundary-wiring">Dependency construction</label><select id="boundary-wiring" name="wiring"><option value="concrete">Use case constructs concrete client</option><option value="injected">Composition root injects port</option></select>
      <label for="boundary-fixture">Fixture selected by the test</label><select id="boundary-fixture" name="fixture"><option value="success">Success · synthetic balance</option><option value="denied">Authorization denied</option><option value="timeout">Transport timeout</option></select>
      <label for="boundary-prediction">Predict the result</label><select id="boundary-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="blocked">Test blocked; no fixture exercised</option><option value="balance">Balance returned</option><option value="denied">Authorization denied</option><option value="timeout">Transport timeout</option></select>
      <div class="http-actions"><button type="submit">Run offline test</button><button type="reset">Reset</button></div>
    </form>
    <div id="boundary-output" hidden><h3>Dependency path</h3><ol id="boundary-trace"></ol><div class="http-outcome"><strong id="boundary-observation"></strong><span id="boundary-fixture-status"></span></div></div>
    <p id="boundary-result" role="status" aria-atomic="true"></p>
    <small>Conceptual dependency model, not Swift execution or a real network test. This particular harness has no transport interception seam. Injection enables deterministic fixtures, but a separate integration test must still validate the real adapter, authorization and error mapping.</small>
  </section>`;
  const form=host.querySelector('form'),{wiring,fixture,prediction}=form.elements;
  const output=host.querySelector('#boundary-output'),trace=host.querySelector('#boundary-trace'),result=host.querySelector('#boundary-result');
  function clear(){output.hidden=true;trace.replaceChildren();result.textContent='';}
  function change(){prediction.value='';clear();}
  for(const field of [wiring,fixture])field.addEventListener('change',change);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{event.preventDefault();wiring.value='concrete';fixture.value='success';change();});
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const model=boundaryOutcome(wiring.value,fixture.value);
    trace.replaceChildren();
    for(const step of model.trace){
      const li=document.createElement('li'),heading=document.createElement('strong'),detail=document.createElement('span');heading.textContent=step.step;detail.textContent=step.detail;li.append(heading,detail);trace.append(li);
    }
    host.querySelector('#boundary-observation').textContent={blocked:'Blocked · no test result',balance:'Balance · 12500 minor units',denied:'Error · authorization denied',timeout:'Error · transport timeout'}[model.outcome];
    host.querySelector('#boundary-fixture-status').textContent=model.fixtureUsed?'Fixture exercised · no network required':'Fixture not exercised · no network called';
    output.hidden=false;
    result.textContent=(prediction.value===model.outcome?'Correct. ':'Not quite. ')+(model.fixtureUsed?'The injected port lets the use case exercise this fixture without transport construction. Verify the same contract with the real adapter separately.':'The selected fixture never reaches the use case. Move construction to the composition root and inject the port.');
  });
  change();
}
