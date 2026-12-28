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
    <div class="balance-trace first-load-trace" aria-live="polite" aria-atomic="true">
      <div><small>Before reply</small><strong>Loading</strong></div>
      <div><small>After reply</small><strong id="balance-result">Waiting</strong></div>
      <p></p>
    </div>
    <div hidden class="balance-review">
      <p>Repeat with a different reply. Record both transitions. Would a single Int? tell you whether the bank is still responding?</p>
      <p>Write a switch over the request state. Inside success, use guard let to unwrap the amount. Check your version against the native examples.</p>
      <code>swift test --package-path swift-labs --filter OptionalBalanceTests</code>
      <a href="https://github.com/irshadpc/ios-engineering-academy/blob/7dece3bb01db01889c8223006b251a896c4bbb18/swift-labs/Tests/AcademyCoreTests/OptionalBalanceTests.swift">Compare the XCTest cases ↗</a>
      <section aria-label="Cached balance experiment" class="refresh-case"></section>
    </div>
  </section>`;
  const [event,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),result=host.querySelector('#balance-result');
  const feedback=host.querySelector('.balance-trace p'),review=host.querySelector('.balance-review');
  const resetRefresh=mountRefresh(host.querySelector(".refresh-case"));
  function clear(){
    resetRefresh();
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

const tiles=new Map([
  ['cached','₹80 · 09:00 · Retry'],
  ['retry','Retry only'],
  ['zero','₹0 · confirmed'],
  ['unavailable','Unavailable']
]);

export function refreshTrace(age,event,guess){
  if(![3,4].includes(age)||!['timeout','zero','nil'].includes(event)||!tiles.has(guess))
    throw new RangeError('Choose a start time, reply and prediction');
  const minutes=age+1;
  const result=event==='zero'?'zero':event==='nil'?'unavailable':minutes<5?'cached':'retry';
  return {minutes,result,matched:guess===result};
}

function mountRefresh(panel){
  panel.innerHTML=`<h4>Can ₹80 expire during a refresh?</h4>
    <p>This simulated account last confirmed ₹80 at 09:00. Its display policy allows a timestamped fallback for less than five minutes after confirmation. A successful reply replaces the old figure, even if it contains nil.</p>
    <p>Each refresh takes one minute. Predict the tile at completion. Which two runs would expose a check made too early?</p>
    <label for="refresh-start">Refresh starts</label>
    <select id="refresh-start"><option value="4">09:04</option><option value="3">09:03</option></select>
    <label for="refresh-event">Refresh outcome</label>
    <select id="refresh-event"><option value="timeout">Timeout</option><option value="zero">Success · 0</option><option value="nil">Success · nil</option></select>
    <label for="refresh-guess">Tile after one minute</label>
    <select id="refresh-guess"><option value="">Predict the result</option>${[...tiles].map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select>
    <button type="button" disabled>Advance one minute</button>
    <div class="balance-trace" aria-live="polite" aria-atomic="true">
      <div><small></small><strong>₹80 · as of 09:00</strong></div>
      <div><small>After refresh</small><strong>Waiting</strong></div>
      <p></p>
    </div>
    <p hidden>Change only the start time and compare timeout traces. Record the last confirmation time, age and visible amount. Explain why retrying must not reset the timestamp. If the user changes accounts, what must be cleared even before expiry? A displayed amount never authorizes a payment.</p>`;
  const [start,event,guess]=panel.querySelectorAll('select');
  const run=panel.querySelector('button'),[before,after]=panel.querySelectorAll('small');
  const result=panel.querySelectorAll('strong')[1],feedback=panel.querySelector('.balance-trace p');
  function clear(){
    before.textContent='09:0'+start.value+' · Refreshing';
    after.textContent='After refresh';
    result.textContent='Waiting';
    feedback.textContent='';
    panel.lastElementChild.hidden=true;
    run.disabled=!guess.value;
  }
  start.onchange=event.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const trace=refreshTrace(Number(start.value),event.value,guess.value);
    after.textContent='09:0'+trace.minutes+' · '+event.selectedOptions[0].textContent;
    result.textContent=tiles.get(trace.result);
    feedback.textContent=(trace.matched?'Correct. ':'Reconsider. ')+({
      cached:'At four minutes the old amount is still eligible. The timeout did not confirm it again.',
      retry:'At five minutes the fallback expires. Checking only at the start would leave ₹80 visible too long.',
      zero:'Zero is a new confirmed amount. It replaces the old ₹80.',
      unavailable:'The server explicitly returned no figure. This policy clears the old amount on success.'
    })[trace.result];
    panel.lastElementChild.hidden=false;
  };
  function reset(){start.selectedIndex=event.selectedIndex=guess.selectedIndex=0;clear();}
  reset();
  return reset;
}
