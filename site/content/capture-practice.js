// Single-threaded conceptual model of ExportCallbackTests.
export function exportReceipt(mode,cancel){
  if(!['live','snapshot','inline'].includes(mode)||typeof cancel!=='boolean')
    throw new RangeError('Choose a supported callback mode and a boolean cancellation state');
  let amount=100;
  const submitted=amount;
  const sent=[];
  function deliver(){
    const action=pending;
    pending=null;
    action?.();
  }
  let pending=mode==='snapshot'?()=>sent.push(submitted):()=>sent.push(amount);
  if(mode==='inline')deliver();
  amount=150;
  if(cancel)pending=null;
  deliver();
  deliver();
  return sent;
}

export function attachCapturePractice(topics){
  for(const topic of topics){
    if(['closure','escape'].includes(topic.id))topic.mountPractice=mountCapture;
  }
}
function mountCapture(host){
  host.innerHTML=`<section class="balance-case" aria-label="Receipt callback">
    <h3>Why did the receipt change?</h3>
    <p>You approved ₹100. The receipt shows ₹150. A draft edit happened while export was pending. Is the edit responsible?</p>
    <p>Conceptual Swift replay · One serial caller. Register at ₹100, edit to ₹150, then signal completion twice. Decide what should be sent. Write down one assumption and a single change that could disprove it.</p>
    <label for="cap-mode">When and what to read</label>
    <select id="cap-mode"><option value="live">Later · variable</option><option value="snapshot">Later · [amount]</option><option value="inline">Immediately · variable</option></select>
    <label for="cap-end">After editing</label>
    <select id="cap-end"><option value="finish">Finish</option><option value="cancel">Cancel before finish</option></select>
    <label for="cap-guess">Predict the receipts sent</label>
    <select id="cap-guess"><option value="">Choose one</option><option>₹100</option><option>₹150</option><option>None</option><option>Two receipts</option></select>
    <button type="button" disabled>Replay export</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <section class="capture-review" hidden>
      <h4>Reproduce it in Swift</h4>
      <p>Write a preview function that calls its parameter immediately. Then build a one-shot exporter with a stored @escaping callback. Try removing @escaping. Which assignment does the compiler reject?</p>
      <p>Compare your trace with <code>ExportCallbackTests</code> using <code>swift test --filter ExportCallbackTests</code> in swift-labs. Record the actual amount and call count. Revise your explanation and choose the next test.</p>
      <p>Now replace the integer with a mutable class. What must you copy to freeze the amount? For concurrent signals, explain how you would serialize access. If duplicates persist, pause automatic retries and share the synthetic event order and call counts with the export owner.</p>
    </section>
  </section>`;
  const [mode,end,guess]=host.querySelectorAll('select');
  const button=host.querySelector('button'),result=host.querySelector('[aria-live]'),review=host.querySelector('.capture-review');
  function clear(){
    result.replaceChildren();
    review.hidden=true;
    button.disabled=!guess.value;
  }
  mode.onchange=end.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  button.onclick=()=>{
    const cancel=end.value==='cancel',inline=mode.value==='inline';
    const [sent]=exportReceipt(mode.value,cancel);
    const actual=sent?'₹'+sent:'None';
    const reason=inline?'The immediate call finished before the edit. Later cancellation cannot undo delivery.':
      cancel?'Cancellation cleared the stored callback before delivery.':
      mode.value==='snapshot'?'[amount] bound the integer at registration.':'The stored closure read the variable after the edit.';
    const message=document.createElement('p');
    message.textContent=(guess.value===actual?'Correct. ':'Reconsider. ')+reason;
    const trace=document.createElement('ol');
    for(const event of [inline?'Sent ₹100 immediately':'Stored callback at ₹100','Edited draft to ₹150',cancel?'Cancelled pending work':'Kept current state','First finish · '+(!inline&&sent?actual:'no send'),'Second finish · no callback left']){
      const item=document.createElement('li');
      item.textContent=event;
      trace.append(item);
    }
    const summary=document.createElement('strong');
    summary.textContent='Receipts sent · '+actual;
    result.replaceChildren(summary,trace,message);
    if(!inline&&!cancel)result.append('First finish removes the callback before invoking it. A duplicate signal finds nothing to call.');
    review.hidden=false;
  };
  return ()=>{mode.selectedIndex=end.selectedIndex=guess.selectedIndex=0;clear();};
}
