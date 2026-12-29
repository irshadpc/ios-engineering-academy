// Serial event orders. A second resume is simulated only, never invoked.
const orders={
  timeout:['register','timeout','success'],
  success:['register','success','timeout'],
  early:['cancel','register','success'],
  duplicate:['register','success','success'],
  quiet:['register','cancel']
};
export function replayBridge(order,policy){
  if(!Object.hasOwn(orders,order)||!['forward','gate'].includes(policy))throw new RangeError('Unknown callback fixture');
  const events=[];
  let installed=false,early=false,result=null;
  for(const event of orders[order]){
    if(event==='register'){
      installed=true;
      events.push('Register continuation');
      if(!early)continue;
    }else if(!installed){
      early=policy==='gate';
      events.push(early?'Remember cancellation':'Drop cancellation before registration');
      continue;
    }
    const signal=early?'cancel':event;
    early=false;
    if(result!==null){
      if(policy==='forward'){
        events.push(signal+' · second resume attempted');
        return {events,result:'trap'};
      }
      events.push(signal+' · ignored after completion');
      continue;
    }
    result=signal;
    events.push(signal+' · resume once');
  }
  return {events,result};
}

export function mountContinuation(host){
  host.innerHTML=`<section class="balance-case" aria-label="Balance callback replay">
    <h3>Why did checkout crash after a timeout?</h3>
    <p>A balance request timed out, then the SDK delivered ₹80. Should you retry the read or fix the callback bridge?</p>
    <p>Conceptual Swift replay · Events arrive one at a time. A checked continuation lets a callback wake the waiting task. Cancellation here is an explicit signal from the adapter.</p>
    <label for="bridge-order">Event order</label>
    <select id="bridge-order"><option value="timeout">Timeout then success</option><option value="success">Success then timeout</option><option value="early">Cancel before setup, then success</option><option value="duplicate">Success twice</option><option value="quiet">Cancel with no SDK reply</option></select>
    <label for="bridge-rule">Bridge policy</label>
    <select id="bridge-rule"><option value="forward">Forward every event after setup</option><option value="gate">Keep the first event, even before setup</option></select>
    <p>Write down what you expected, what the callback log proves and one change that could disprove your explanation.</p>
    <label for="bridge-prediction">Predict the outcome</label>
    <select id="bridge-prediction"><option value="">Choose one</option><option value="timeout">Timeout error</option><option value="success">Balance ₹80</option><option value="cancel">Cancellation error</option><option value="trap">Double resume trap</option></select>
    <button type="button" disabled>Replay callbacks</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="completion-review" hidden>
      <h4>Build a one-shot bridge</h4>
      <p>Change only the policy. Compare the traces, then cancel before setup. Which event could be lost? Record the result and your revised explanation.</p>
      <p>In Swift, serialize registration and completion on one actor. Remember early cancellation. Clear the stored continuation before resuming it. Assert one resume and no retained waiter. Compare with <code>swift test --filter CallbackGateTests</code> inside swift-labs.</p>
      <p>Now let the SDK call from two queues. Where will you serialize access? A task cancellation handler must deliver cancellation to the gate. If no event arrives, a waiter can remain suspended. Plan a deadline and cleanup, then share a synthetic event log with the SDK owner if duplicate callbacks persist.</p>
    </div>
  </section>`;
  const [order,rule,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),out=host.querySelector('[aria-live]'),review=host.querySelector('.completion-review');
  function clear(){
    run.disabled=!guess.value;
    out.replaceChildren();
    review.hidden=true;
  }
  order.onchange=rule.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const {events,result}=replayBridge(order.value,rule.value);
    const reason={
      trap:'A second resume would trap, even for identical values. The replay stops before that call.',
      timeout:'Timeout won. A late balance cannot replace that error.',
      success:order.value==='early'?'The bridge dropped cancellation and accepted ₹80. The caller wanted to stop.':'The first success delivered ₹80. Later callbacks found the gate closed.',
      cancel:'The bridge resumed with cancellation. No SDK response was required.'
    };
    const trace=document.createElement('ol');
    for(const event of events){
      const item=document.createElement('li');
      item.textContent=event;
      trace.append(item);
    }
    out.replaceChildren(trace,(result===guess.value?'Correct. ':'Reconsider. ')+reason[result]);
    review.hidden=false;
  };
  return ()=>{order.selectedIndex=rule.selectedIndex=guess.selectedIndex=0;clear();};
}
