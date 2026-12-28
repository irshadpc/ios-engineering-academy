// Conceptual replay. Each completion runs serially, even under a broken policy.
export function accountTrace(route,order,policy,outcome='success'){
  if(!['A','B'].includes(route)||!['old','new'].includes(order)||
     !['none','account','request','successOnly'].includes(policy)||!['success','timeout','cancel'].includes(outcome))
    throw new RangeError('Invalid account experiment');
  const old={account:'A',id:1,amount:outcome==='success'?80:null,outcome};
  const active={account:route,id:route==='A'?3:2,amount:route==='A'?25:0,outcome:'success'};
  let amount=null,tile='Loading';
  const steps=[{event:'Selected '+route+' #'+active.id,amount,tile}];
  for(const reply of order==='old'?[old,active]:[active,old]){
    const sameAccount=reply.account===active.account;
    const matches=sameAccount&&reply.id===active.id;
    const applied=policy==='none'||matches||(policy==='account'&&sameAccount)||
      (policy==='successOnly'&&reply.outcome!=='success');
    if(applied){
      amount=reply.amount;
      tile=reply.outcome==='timeout'?'Retry':reply.outcome==='cancel'?'Idle':'₹'+amount;
    }
    const action=reply.outcome==='timeout'?'times out':reply.outcome==='cancel'?'observes cancellation':'returns ₹'+reply.amount;
    steps.push({event:reply.account+' #'+reply.id+' '+action,amount,tile,applied,id:reply.id});
  }
  return steps;
}

export function mountAccount(host){
  host.innerHTML=`<section class="balance-case" aria-label="Account switch experiment">
    <h3>Whose balance is visible after await?</h3>
    <p>Conceptual replay · A #1 is pending. Switch to B #2 with ₹0. If you return to A, B is cancelled without a reply and A #3 returns ₹25. The tile clears on each switch.</p>
    <p>Write the expected tile after each reply. What single change would expose an old result even when the final amount looks right?</p>
    <label for="switch-route">Account path</label>
    <select id="switch-route"><option value="B">A → B</option><option value="A">A → B → A</option></select>
    <label for="switch-outcome">How A #1 finishes</label>
    <select id="switch-outcome"><option value="success">Returns ₹80</option><option value="timeout">Timeout → Retry</option><option value="cancel">Cancellation → Idle</option></select>
    <p>In this model a timeout offers Retry and cancellation clears the tile to Idle. Decide whether the old task can still publish that change.</p>
    <label for="switch-order">First completion</label>
    <select id="switch-order"><option value="new">Newest request</option><option value="old">A #1</option></select>
    <label for="switch-policy">Before updating the tile</label>
    <select id="switch-policy"><option value="none">Accept every reply</option><option value="account">Match account</option><option value="successOnly">Check ID on success only</option><option value="request">Match account and ID</option></select>
    <label for="switch-guess">Will A #1 change the new tile at any point?</label>
    <select id="switch-guess"><option value="">Predict first</option><option value="yes">Yes</option><option value="no">No</option></select>
    <button type="button" disabled>Replay replies</button>
    <div aria-live="polite" aria-atomic="true"><ol></ol><p></p></div>
    <div class="balance-review" hidden>
      <p>Keep the account check and switch back to A. Now change only the identity check. Record the first differing row and revise your rule for publishing results.</p>
      <p>On the main actor, check the active request immediately before assigning the tile. Apply the same guard to errors and loading flags. Cancellation can save work, but a late reply may still arrive.</p>
      <p>Change only the outcome under the success-only check. Record the first unexpected tile. In Swift, cancel() requests cooperation. A task can still return a value or throw. Guard the catch and cleanup paths before touching shared UI.</p>
      <a href="#swift/cancel">Practise cooperative cancellation →</a>
      <code>swift test --package-path swift-labs --filter AccountSwitchTests</code>
      <p>In the native fake, try removing the ID comparison. Which assertion fails? If an old balance crosses accounts, hide the tile and escalate with synthetic IDs, reply order and expected versus actual rows.</p>
      <a href="#swift/optional">Compare missing and zero balances →</a>
    </div>
  </section>`;
  const [route,outcome,order,policy,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),list=host.querySelector('ol');
  const message=host.querySelector('[aria-live] p'),review=host.querySelector('.balance-review');
  function clear(){
    list.replaceChildren();
    message.textContent='';
    review.hidden=true;
    run.disabled=!guess.value;
  }
  route.onchange=outcome.onchange=order.onchange=policy.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const steps=accountTrace(route.value,order.value,policy.value,outcome.value);
    list.replaceChildren(...steps.map(step=>{
      const row=document.createElement('li');
      const action=step.applied===undefined?'':step.applied?' · applied':' · ignored';
      row.textContent=step.event+action+' → '+route.value+' shows '+step.tile;
      return row;
    }));
    const stale=steps.some(step=>step.id===1&&step.applied);
    const failure=outcome.value==='cancel'?'Old cleanup cleared the current tile.':
      outcome.value==='timeout'?'The timeout offered Retry for the wrong request.':
      route.value==='B'?'A’s balance crossed into B.':'A #1 and A #3 share an account but represent different visits.';
    const rejected=policy.value==='account'?'The account changed. Try returning to A.':
      policy.value==='successOnly'?'Success was guarded. Keep this policy and try a timeout.':
      'The ID check protected the active request, including its loading state.';
    message.textContent=(stale===(guess.value==='yes')?'Correct. ':'Reconsider. ')+
      (stale?failure+(order.value==='old'?' The last row hides the earlier mistake.':' The late completion replaced a valid amount.'):rejected);
    review.hidden=false;
  };
  return ()=>{for(const field of [route,outcome,order,policy,guess])field.selectedIndex=0;clear();};
}
