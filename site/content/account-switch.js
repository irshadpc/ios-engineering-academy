// A conceptual event trace. All events are serialized, even in the broken policy.
export function accountTrace(route,order,policy){
  if(!['A','B'].includes(route)||!['old','new'].includes(order)||!['none','account','request'].includes(policy))
    throw new RangeError('Invalid account experiment');
  const old={account:'A',id:1,amount:80};
  const active=route==='A'?{account:'A',id:3,amount:25}:{account:'B',id:2,amount:0};
  let amount=null;
  const steps=[{event:'Selected '+route+' #'+active.id,amount}];
  for(const reply of order==='old'?[old,active]:[active,old]){
    const applied=policy==='none'||(reply.account===active.account&&(policy==='account'||reply.id===active.id));
    if(applied)amount=reply.amount;
    steps.push({event:reply.account+' #'+reply.id+' returns ₹'+reply.amount,amount,applied});
  }
  return steps;
}

export function mountAccount(host){
  host.innerHTML=`<section class="balance-case" aria-label="Account switch experiment">
    <h3>Whose balance is visible after await?</h3>
    <p>Conceptual replay · A #1 will return ₹80. Switch to B #2 with ₹0. If you return to A, B is cancelled without a reply and A #3 returns ₹25. The tile clears on each switch.</p>
    <p>Write the expected tile after each reply. What single change would expose an old result even when the final amount looks right?</p>
    <label for="switch-route">Account path</label>
    <select id="switch-route"><option value="B">A → B</option><option value="A">A → B → A</option></select>
    <label for="switch-order">First reply</label>
    <select id="switch-order"><option value="new">Newest request</option><option value="old">A #1</option></select>
    <label for="switch-policy">Before updating the tile</label>
    <select id="switch-policy"><option value="none">Accept every reply</option><option value="account">Match account</option><option value="request">Match account and ID</option></select>
    <label for="switch-guess">Will A #1 ever appear on the new tile?</label>
    <select id="switch-guess"><option value="">Predict first</option><option value="yes">Yes</option><option value="no">No</option></select>
    <button type="button" disabled>Replay replies</button>
    <div aria-live="polite" aria-atomic="true"><ol></ol><p></p></div>
    <div class="balance-review" hidden>
      <p>Keep the account check and switch back to A. Now change only the identity check. Record the first differing row and revise your rule for publishing results.</p>
      <p>On the main actor, check the active request immediately before assigning the tile. Apply the same guard to errors and loading flags. Cancellation can save work, but a late reply may still arrive.</p>
      <code>swift test --package-path swift-labs --filter AccountSwitchTests</code>
      <p>In the native fake, try removing the ID comparison. Which assertion fails? If an old balance crosses accounts, hide the tile and escalate with synthetic IDs, reply order and expected versus actual rows.</p>
      <a href="#swift/optional">Compare missing and zero balances →</a>
    </div>
  </section>`;
  const [route,order,policy,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),list=host.querySelector('ol');
  const message=host.querySelector('[aria-live] p'),review=host.querySelector('.balance-review');
  function clear(){
    list.replaceChildren();
    message.textContent='';
    review.hidden=true;
    run.disabled=!guess.value;
  }
  route.onchange=order.onchange=policy.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const steps=accountTrace(route.value,order.value,policy.value);
    list.replaceChildren(...steps.map(step=>{
      const row=document.createElement('li');
      const action=step.applied===undefined?'':step.applied?' · applied':' · ignored';
      row.textContent=step.event+action+' → '+route.value+' shows '+(step.amount===null?'Loading':'₹'+step.amount);
      return row;
    }));
    const stale=steps.some(step=>step.amount===80);
    message.textContent=(stale===(guess.value==='yes')?'Correct. ':'Reconsider. ')+
      (stale?(route.value==='B'?'A’s balance crossed into B. Serial UI updates still allow a stale write.':'A #1 and A #3 share an account but represent different visits.')+
        (order.value==='old'?' The last row hides the earlier mistake.':' The late reply overwrote the new amount.'):
        policy.value==='account'?'The account changed, so this check rejected A #1. Try returning to A.':'The active request ID excluded A #1, regardless of completion order.');
    review.hidden=false;
  };
  return ()=>{for(const field of [route,order,policy,guess])field.selectedIndex=0;clear();};
}
