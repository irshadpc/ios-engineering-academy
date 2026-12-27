import {mountReadRetry} from './read-retry-lab.js';
// Bounded, deterministic model: one original POST and one recovery action.
// No actual HTTP, payment API, network timing, or URLSession execution.
export function httpOutcome(window,contract,action){
  if(!['before','after'].includes(window))throw new RangeError('Unknown failure window');
  if(!['enforced','unsupported'].includes(contract))throw new RangeError('Unknown server contract');
  if(!['lookup','same','new'].includes(action))throw new RangeError('Unknown recovery action');
  const committed=window==='after';
  let effects=committed?1:0;
  const trace=[
    {side:'Client',event:'POST · K-17',detail:'Submit one payment intent with operation key K-17.'},
    {side:'Server (hidden from client)',event:committed?'Commit K-17':'No commit',detail:committed?'The ledger records one effect before the response is lost.':'The request ends without a ledger effect.'},
    {side:'Client',event:'Transport timeout',detail:'No receipt is available. The client cannot infer whether the server committed.'}
  ];
  let status;
  if(action==='lookup'){
    status=committed?'Confirmed original operation':'Not found in this settled model';
    trace.push({side:'Client → Server',event:'Look up K-17',detail:'Read authoritative operation status; do not submit another POST.'});
    trace.push({side:'Server',event:status,detail:committed?'The original receipt is returned.':'No original receipt exists in this model; no new effect was created.'});
  }else{
    const same=action==='same',key=same?'K-17':'K-18';
    trace.push({side:'Client → Server',event:'POST · '+key,detail:same?'Resubmit the identical payload with the original key.':'Submit the same intent with a different key.'});
    const replay=committed&&same&&contract==='enforced';
    if(!replay)effects++;
    status=replay?'Original receipt returned':same?'Receipt returned for K-17':'Receipt returned for K-18';
    trace.push({side:'Server',event:replay?'Deduplicate K-17':'Commit '+key,detail:replay?'The server returns the stored receipt without another ledger effect.':'The server records a ledger effect for this request.'});
  }
  return {effects,status,trace};
}
export function mountHTTP(host){
  host.innerHTML=`<section class="lab http-lab" aria-labelledby="http-title">
    <h2 id="http-title">Did the payment commit?</h2>
    <p>A fictional POST times out. Explore two server histories with the same client observation; choose one recovery action and predict the number of ledger effects.</p>
    <form>
      <label for="http-window">Failure window (simulation only)</label>
      <select id="http-window" name="window"><option value="after">Server commits, response lost</option><option value="before">Request ends before commit</option></select>
      <div class="http-observation"><strong>Client observation</strong><span>Transport timeout · No receipt</span></div>
      <label for="http-contract">Server deduplication contract</label>
      <select id="http-contract" name="contract"><option value="enforced">Atomic same-key deduplication</option><option value="unsupported">Key not enforced by server</option></select>
      <label for="http-action">Recovery action</label>
      <select id="http-action" name="action"><option value="lookup">Look up original operation status</option><option value="same">Retry identical payload, same key</option><option value="new">Retry same intent, new key</option></select>
      <label for="http-prediction">Predict total ledger effects</label>
      <select id="http-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="0">0 · No payment effect</option><option value="1">1 · One payment effect</option><option value="2">2 · Duplicate payment effects</option></select>
      <div class="http-actions"><button type="submit">Run recovery</button><button type="reset">Reset</button></div>
    </form>
    <div id="http-output" hidden>
      <h3>Request and recovery trace</h3><ol id="http-trace"></ol>
      <div class="http-outcome"><strong>Ledger effects <span id="http-effects"></span></strong><span id="http-client-status"></span><span id="http-invariant"></span></div>
    </div>
    <p id="http-result" role="status" aria-atomic="true"></p>
    <small>Conceptual model, not URLSession execution. Assumes one settled original request, a successful recovery exchange, authoritative status lookup, and (when selected) atomic deduplication scoped to identical payloads within the key lifetime. In production, a missing status may not exclude an in-flight commit; never guess. See <a href="https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2">HTTP retry semantics (RFC 9110 §9.2.2)</a>.</small>
  </section>`;
  const form=host.querySelector('form'),{window,contract,action,prediction}=form.elements;
  const output=host.querySelector('#http-output'),trace=host.querySelector('#http-trace'),result=host.querySelector('#http-result');
  const transfer=document.createElement('div');transfer.className='read-retry-transfer';transfer.hidden=true;host.append(transfer);
  const resetTransfer=mountReadRetry(transfer);
  function clear(){output.hidden=true;trace.replaceChildren();result.textContent='';transfer.hidden=true;resetTransfer();}
  function change(){prediction.value='';clear();}
  for(const field of [window,contract,action])field.addEventListener('change',change);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{event.preventDefault();window.value='after';contract.value='enforced';action.value='lookup';change();});
  form.addEventListener('submit',event=>{
    event.preventDefault();if(prediction.value==='')return;
    const model=httpOutcome(window.value,contract.value,action.value);
    trace.replaceChildren();
    for(const step of model.trace){
      const li=document.createElement('li'),heading=document.createElement('strong'),detail=document.createElement('span');
      heading.textContent=step.side+' · '+step.event;detail.textContent=step.detail;li.append(heading,detail);trace.append(li);
    }
    host.querySelector('#http-effects').textContent=String(model.effects);
    host.querySelector('#http-client-status').textContent=model.status;
    host.querySelector('#http-invariant').textContent=model.effects>1?'Duplicate effect: invariant broken':'No duplicate effect in this model';
    output.hidden=false;transfer.hidden=false;
    const lesson=model.effects>1?'The second POST creates a duplicate. A key is only effective when the server enforces the contract.':
      action.value==='lookup'?'Status lookup does not create another effect. A missing result still requires an appropriate recovery policy.':
      'This schedule produces one effect. One passing history does not prove that retry is safe under another server contract.';
    result.textContent=(Number(prediction.value)===model.effects?'Correct. ':'Not quite. ')+lesson+' Total effects: '+model.effects+'.';
  });
  change();
}
