import {mountApprovalCancellation} from './approval-cancellation-lab.js';
// A deterministic conceptual schedule, not the Swift runtime or a real payment system.
// Both tasks preflight and suspend before either resumes; both authorizations succeed.
export function actorOutcome(policy,first,scenario) {
  if(!['stale','recheck'].includes(policy))throw new RangeError('Unknown policy');
  if(!['A','B'].includes(first))throw new RangeError('Unknown resume order');
  if(!['compete','fit'].includes(scenario))throw new RangeError('Unknown scenario');
  const requests=scenario==='compete'?{A:60,B:80}:{A:40,B:50};
  let balance=100;
  const commits=[],trace=[];
  const preflight={};
  for(const id of ['A','B']){
    preflight[id]=balance>=requests[id];
    trace.push({id,phase:'Check → suspend',balance,detail:`Reads ${balance}; request ${requests[id]} passes. Suspends at validation.`});
  }
  for(const id of [first,first==='A'?'B':'A']){
    const seen=balance;
    // The repaired decision and debit share one non-suspending actor turn.
    const allowed=policy==='recheck'?seen>=requests[id]:preflight[id];
    if(allowed){balance-=requests[id];commits.push(id);}
    trace.push({id,phase:'Resume → '+(allowed?'commit':'reject'),balance,
      detail:policy==='recheck'
        ? (allowed?`Rechecks ${seen} ≥ ${requests[id]}; debits ${requests[id]}.`:`Rechecks ${seen} < ${requests[id]}; refuses debit.`)
        : `Uses pre-await approval; debits ${requests[id]} from current ${seen}.`});
  }
  const outcome=balance<0?'negative':commits.length===2?'both':commits[0];
  return {requests,balance,commits,trace,outcome};
}

export function mountActor(host){
  host.innerHTML=`<section class="lab actor-lab" aria-labelledby="actor-title">
    <h2 id="actor-title">Can an isolated actor overspend?</h2>
    <p>Two withdrawals read 100 units before either validation finishes. Both suspend; validation succeeds. Choose a resumption order and test whether the balance stays nonnegative.</p>
    <form>
      <label for="actor-scenario">Request amounts</label>
      <select id="actor-scenario" name="scenario">
        <option value="compete">A: 60 · B: 80 (compete)</option>
        <option value="fit">A: 40 · B: 50 (both fit)</option>
      </select>
      <div class="actor-start" aria-label="Initial model state">
        <strong>Balance <span>100</span></strong>
        <span id="actor-requests">A: 60 · B: 80</span>
      </div>
      <label for="actor-policy">After validation</label>
      <select id="actor-policy" name="policy">
        <option value="stale">Trust the pre-await check</option>
        <option value="recheck">Recheck and debit in one actor turn</option>
      </select>
      <label for="actor-order">Which task resumes first?</label>
      <select id="actor-order" name="order">
        <option value="B">B, then A</option>
        <option value="A">A, then B</option>
      </select>
      <label for="actor-prediction">Predict the outcome</label>
      <select id="actor-prediction" name="prediction" required>
        <option value="">Choose a prediction</option>
        <option value="negative">Both debit; negative balance</option>
        <option value="A">Only A debits</option>
        <option value="B">Only B debits</option>
        <option value="both">Both debit; nonnegative balance</option>
      </select>
      <div class="actor-actions">
        <button type="submit">Run schedule</button><button type="reset">Reset</button>
      </div>
    </form>
    <div id="actor-output" hidden>
      <h3>Actor turn trace</h3>
      <ol id="actor-trace"></ol>
      <p class="actor-final"><strong>Final balance <span id="actor-balance"></span></strong><span id="actor-invariant"></span></p>
    </div>
    <p id="actor-result" role="status" aria-atomic="true"></p>
    <small>Conceptual JavaScript model of one allowed interleaving, not a Swift scheduler or a payment implementation. Turns are sequential; <code>await</code> can suspend but need not. No FIFO guarantee. Rechecking the local invariant does not replace server authorization, idempotency or recovery.</small>
  </section>`;
  const form=host.querySelector('form');
  const {scenario,policy,order,prediction}=form.elements;
  const output=host.querySelector('#actor-output'),trace=host.querySelector('#actor-trace');
  const balance=host.querySelector('#actor-balance'),invariant=host.querySelector('#actor-invariant');
  const result=host.querySelector('#actor-result'),requests=host.querySelector('#actor-requests');
  const transfer=document.createElement('div');transfer.className='approval-transfer';transfer.hidden=true;host.append(transfer);
  const resetTransfer=mountApprovalCancellation(transfer);
  function clear(){output.hidden=true;trace.replaceChildren();result.textContent='';transfer.hidden=true;resetTransfer();}
  function refresh(){
    clear();prediction.value='';
    const amounts=actorOutcome(policy.value,order.value,scenario.value).requests;
    requests.textContent=`A: ${amounts.A} · B: ${amounts.B}`;
  }
  for(const field of [scenario,policy,order])field.addEventListener('change',refresh);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{
    event.preventDefault();scenario.value='compete';policy.value='stale';order.value='B';refresh();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const model=actorOutcome(policy.value,order.value,scenario.value);
    trace.replaceChildren();
    for(const step of model.trace){
      const li=document.createElement('li');
      const heading=document.createElement('strong');heading.textContent=`${step.id} · ${step.phase}`;
      const explanation=document.createElement('span');explanation.textContent=step.detail;
      const amount=document.createElement('span');amount.className='actor-trace-balance';amount.textContent=`Balance ${step.balance}`;
      li.append(heading,explanation,amount);trace.append(li);
    }
    balance.textContent=String(model.balance);
    invariant.textContent=model.balance<0?'Invariant broken':'Invariant holds';
    output.hidden=false;transfer.hidden=false;
    const message=model.balance<0?'Both decisions were based on the old balance. Sequential actor turns still overspent.':
      model.commits.length===1?`Task ${model.commits[0]} committed first; the other was refused by the fresh check.`:
      'Both requests fit. This schedule does not overspend; a passing case alone does not establish the invariant.';
    result.textContent=(model.outcome===prediction.value?'Correct. ':'Not quite. ')+message+` Final balance: ${model.balance}.`;
  });
  refresh();
}
