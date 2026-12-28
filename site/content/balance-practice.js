const fixtures=new Map([
  ['missing',{label:'Success · nil',amount:null,reason:'The request ended. There is no figure to display, so stop the spinner and show Unavailable.'}],
  ['zero',{label:'Success · 0',amount:0,reason:'Optional binding succeeds for zero. A confirmed empty balance is a real amount.'}],
  ['debit',{label:'Success · −25',amount:-25,reason:'The amount exists. A positive-only check would hide an overdraft.'}],
  ['failure',{label:'Transport failure',failed:true,reason:'The request failed before returning a balance. Offer a retry instead of claiming the account is empty.'}]
]);
const predictions=['Loading','Unavailable','₹0','−₹25','Retry'];

export function balanceTrace(event,guess){
  const reply=fixtures.get(event);
  if(!reply||!predictions.includes(guess))throw new RangeError('Choose a reply and a prediction');
  const amount=reply.amount;
  const result=reply.failed?'Retry':amount===null?'Unavailable':
    (amount<0?'−':'')+'₹'+Math.abs(amount);
  return {states:['Loading',result],correct:guess===result,reason:reply.reason};
}

export function mountBalance(host){
  host.innerHTML=`<section class="balance-case" aria-labelledby="balance-title">
    <h3 id="balance-title">When should the spinner stop?</h3>
    <p>Conceptual Swift model · whole rupees</p>
    <p>A fake request is paused. The old tile showed ₹0 immediately. Write down what you actually know and which reply could disprove the assumption that a missing amount means zero.</p>
    <label for="balance-event">Choose a reply</label>
    <select id="balance-event">${[...fixtures].map(([key,f])=>`<option value="${key}">${f.label}</option>`).join('')}</select>
    <label for="balance-guess">Predict the final tile</label>
    <select id="balance-guess"><option value="">Choose a prediction</option>${predictions.map(value=>`<option>${value}</option>`).join('')}</select>
    <button type="button" disabled>Release reply</button>
    <div class="balance-trace" aria-live="polite" aria-atomic="true">
      <div><small>Before reply</small><strong>Loading</strong></div>
      <div><small>After reply</small><strong id="balance-result">Waiting</strong></div>
      <p></p>
    </div>
    <div hidden class="balance-review">
      <p>Repeat with a different reply. Record both transitions. Would a single Int? tell you whether the bank is still responding?</p>
      <p>Write a switch over the request state. Inside success, use guard let to unwrap the amount. Check your version against the native examples.</p>
      <code>swift test --package-path swift-labs --filter OptionalBalanceTests</code>
      <a href="https://github.com/irshadpc/ios-engineering-academy/blob/aa7e217a126ab5b499cf8a52e4e91d6b69c16e79/swift-labs/Tests/AcademyCoreTests/OptionalBalanceTests.swift">Compare the XCTest cases ↗</a>
      <p>Transfer to a refresh with ₹80 cached. Decide when to show a timestamp or hide a stale figure. Test a timeout and explain why a cached amount cannot authorize a payment.</p>
    </div>
  </section>`;
  const [event,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),result=host.querySelector('#balance-result');
  const feedback=host.querySelector('.balance-trace p'),review=host.querySelector('.balance-review');
  function clear(){
    result.textContent='Waiting';
    feedback.textContent='';
    review.hidden=true;
    run.disabled=!guess.value;
  }
  event.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const trace=balanceTrace(event.value,guess.value);
    result.textContent=trace.states[1];
    feedback.textContent=(trace.correct?'Correct. ':'Reconsider. ')+trace.reason;
    review.hidden=false;
  };
  return ()=>{event.selectedIndex=0;guess.value='';clear();};
}
