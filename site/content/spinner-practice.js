// Conceptual schedule mirrored in SpinnerOwnershipTests.
export function spinnerTrace(first,cleanup){
  if(!['old','new'].includes(first)||!['always','owner'].includes(cleanup))throw new RangeError('Unknown refresh fixture');
  let loading=true,receipt=null;
  return (first==='old'?['A','B']:['B','A']).map(id=>{
    if(id==='B')receipt=42;
    if(id==='B'||cleanup==='always')loading=false;
    return {id,loading,receipt};
  });
}

export function mountSpinner(host){
  host.innerHTML=`<section class="balance-case" aria-label="Spinner ownership">
    <h3>Why did the spinner vanish before the receipt arrived?</h3>
    <p>Request A starts. Closing the screen cancels A. Reopening starts B on the same @MainActor model. A still returns, but a guard discards its receipt. Should you inspect the data guard or the cleanup?</p>
    <p>Conceptual Swift replay · B owns the spinner. Only B may publish receipt 42. A defer block runs when each task leaves its scope, including an early return.</p>
    <label for="spin-order">First task to finish</label>
    <select id="spin-order"><option value="old">Cancelled A</option><option value="new">Current B</option></select>
    <label for="spin-cleanup">When should defer hide the spinner?</label>
    <select id="spin-cleanup"><option value="always">On every exit</option><option value="owner">Only for the active request ID</option></select>
    <p>Write the expected and observed screen states. Which single change could disprove your explanation?</p>
    <label for="spin-guess">Predict the screen after the first exit</label>
    <select id="spin-guess"><option value="">Choose a prediction</option><option value="loading">Loading</option><option value="blank">Blank</option><option value="ready">Receipt 42</option></select>
    <button type="button" disabled>Finish first task</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="spin-review" hidden>
      <h4>Catch the missing frame</h4>
      <p>Keep A first and change only the cleanup. Record both intermediate states. Why would an assertion on receipt 42 alone pass twice? Revise your explanation and choose a regression test.</p>
      <p>Build a screen model with a stored Task handle. Suspend both reads with fakes. Cancel A, release A and assert the spinner before releasing B. Then compare with <code>swift test --filter SpinnerOwnershipTests</code> in swift-labs.</p>
      <p>Transfer to two independent panels. Would one global request ID still work? Decide which panel owns each task. If a loader stalls, share synthetic request IDs and the start, cancel and exit sequence. Keep durable payment submission independent of screen dismissal.</p>
      <a href="https://developer.apple.com/documentation/swift/task">Apple · Task lifetime and cancellation</a>
    </div>
  </section>`;
  const [first,cleanup,guess]=host.querySelectorAll('select');
  const button=host.querySelector('button'),out=host.querySelector('[aria-live]'),review=host.querySelector('.spin-review');
  let count=0;
  function reset(){
    count=0;
    out.replaceChildren();
    review.hidden=true;
    button.disabled=!guess.value;
    button.textContent='Finish first task';
  }
  first.onchange=cleanup.onchange=()=>{guess.value='';reset();};
  guess.onchange=reset;
  button.onclick=()=>{
    if(count===2){guess.value='';reset();guess.focus();return;}
    const steps=spinnerTrace(first.value,cleanup.value);
    const state=s=>s.loading?'loading':s.receipt===null?'blank':'ready';
    const labels={loading:'Loading',blank:'Blank',ready:'Receipt 42'};
    const why={
      loading:'A exits without touching the spinner because B owns it.',
      blank:'A discards its data but still hides B’s spinner. Main actor isolation serializes both writes without checking ownership.',
      ready:'B finishes before A. This order can hide a cleanup bug. Try A first.'
    };
    const trace=document.createElement('ol');
    for(const step of steps.slice(0,++count)){
      const row=document.createElement('li');
      row.textContent=step.id+' exits → '+labels[state(step)];
      trace.append(row);
    }
    const actual=state(steps[0]);
    out.replaceChildren(trace,(actual===guess.value?'Correct. ':'Reconsider. ')+why[actual]);
    review.hidden=count!==2;
    button.textContent=count===1?'Finish remaining task':'Reset replay';
  };
  return ()=>{first.selectedIndex=cleanup.selectedIndex=guess.selectedIndex=0;reset();};
}
