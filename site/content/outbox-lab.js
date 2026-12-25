// One fictional intent A and an unrelated durable intent B. A controlled crash
// destroys volatile state only; the server contract atomically deduplicates A.
export function outboxOutcome(storage,crash){
  if(!['durable','volatile'].includes(storage))throw new RangeError('Unknown storage policy');
  if(!['before-save','before-send','before-ack','after-ack'].includes(crash))throw new RangeError('Unknown crash window');
  const durable=storage==='durable',saved=crash!=='before-save',committed=['before-ack','after-ack'].includes(crash),acked=crash==='after-ack';
  const trace=[{step:'Create intent A',detail:'Allocate stable key A-17. Unrelated durable intent B-91 is already pending.'}];
  if(saved)trace.push({step:durable?'Persist pending A-17':'Queue A-17 in memory',detail:durable?'Atomically record the local intent and pending operation.':'The UI may know the intent, but the pending record is not durable.'});
  if(committed)trace.push({step:'Server commits A-17',detail:'The ledger records one effect and associates a receipt with the key.'});
  if(acked)trace.push({step:'Persist receipt for A-17',detail:'Atomically confirm A and remove its pending record; B remains pending.'});
  trace.push({step:'Process terminates',detail:'All volatile state is lost. Previously committed local and server records survive in this model.'});
  const restart=acked?'confirmed':saved&&durable?'pending':'missing';
  let effects=committed?1:0;
  trace.push({step:'Restart · '+restart,detail:restart==='confirmed'?'Read the committed local receipt.':restart==='pending'?'Read the durable operation A-17; its outcome may be unknown.':'No recoverable A record exists on this client.'});
  if(restart==='pending'){
    if(!committed)effects++;
    trace.push({step:committed?'Retry A-17 · replay receipt':'Retry A-17 · commit',detail:committed?'Server returns its existing receipt without a duplicate effect.':'Server commits the original intent once.'});
    trace.push({step:'Persist receipt',detail:'Confirm A and remove only its pending record.'});
  }else trace.push({step:'No automatic retry',detail:restart==='confirmed'?'Already confirmed.':'No retained record from which to recover the original identity.'});
  const final=restart==='pending'?'confirmed':restart;
  return {restart,final,effects,pending:['B-91'],trace,needsReconciliation:final==='missing'&&effects===1};
}
export function mountOutbox(host){
  host.innerHTML=`<section class="lab outbox-lab" aria-labelledby="outbox-title">
    <h2 id="outbox-title">What survives a crash?</h2>
    <p>Send a fictional intent A while B is already pending. Choose where the process terminates and whether A was recorded durably. Predict what the client recovers on restart.</p>
    <form>
      <label for="outbox-storage">A's pending record</label><select id="outbox-storage" name="storage"><option value="durable">Durable atomic intent + outbox</option><option value="volatile">Memory-only queue (unsafe)</option></select>
      <label for="outbox-crash">Crash window</label><select id="outbox-crash" name="crash"><option value="before-ack">After server commit, before local ACK</option><option value="before-send">After queueing, before sending</option><option value="before-save">Before queueing the intent</option><option value="after-ack">After local receipt is committed</option></select>
      <div class="http-observation"><strong>Unrelated intent B-91</strong><span>Durable · pending throughout</span></div>
      <label for="outbox-prediction">Predict A's local record immediately after restart</label>
      <select id="outbox-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="pending">Pending / outcome unknown</option><option value="confirmed">Confirmed receipt</option><option value="missing">Missing local record</option></select>
      <div class="http-actions"><button type="submit">Crash and recover</button><button type="reset">Reset</button></div>
    </form>
    <div id="outbox-output" hidden>
      <h3>Crash and recovery trace</h3><ol id="outbox-trace"></ol>
      <div class="http-outcome"><strong>On restart: <span id="outbox-restart"></span></strong><span id="outbox-final"></span><span id="outbox-effects"></span><span id="outbox-pending"></span></div>
    </div>
    <p id="outbox-result" role="status" aria-atomic="true"></p>
    <small>Conceptual state model, not actual disk persistence, process termination or native Swift. Assumes transactional local records, durable receipt commits, atomic server key enforcement, and one successful retry when A survives. A missing record is not proof of server failure. B is not sent in this scenario. See <a href="https://www.sqlite.org/atomiccommit.html">SQLite atomic commit</a> for storage assumptions.</small>
  </section>`;
  const form=host.querySelector('form'),{storage,crash,prediction}=form.elements;
  const output=host.querySelector('#outbox-output'),trace=host.querySelector('#outbox-trace'),result=host.querySelector('#outbox-result');
  function clear(){output.hidden=true;trace.replaceChildren();result.textContent='';}
  function change(){prediction.value='';clear();}
  for(const field of [storage,crash])field.addEventListener('change',change);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{event.preventDefault();storage.value='durable';crash.value='before-ack';change();});
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const model=outboxOutcome(storage.value,crash.value);
    trace.replaceChildren();
    for(const step of model.trace){
      const li=document.createElement('li'),heading=document.createElement('strong'),detail=document.createElement('span');
      heading.textContent=step.step;detail.textContent=step.detail;li.append(heading,detail);trace.append(li);
    }
    host.querySelector('#outbox-restart').textContent=model.restart;
    host.querySelector('#outbox-final').textContent='After recovery: '+model.final;
    host.querySelector('#outbox-effects').textContent='Server effects for A: '+model.effects;
    host.querySelector('#outbox-pending').textContent='Still pending: '+model.pending.join(', ');
    output.hidden=false;
    const lesson=model.needsReconciliation?'The server committed A but the client lost its identity. Reconcile through authoritative records; do not blindly create a new intent.':
      model.restart==='pending'?'A survives with its original identity. A same-key retry returns a receipt without duplicating the effect.':
      model.restart==='confirmed'?'The local receipt survives; no retry is required.':
      'No server effect exists in this model, but the unrecorded intent cannot be recovered automatically.';
    result.textContent=(prediction.value===model.restart?'Correct. ':'Not quite. ')+lesson;
  });
  change();
}
