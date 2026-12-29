// Conceptual replay of the single-use gates in GroupRaceTests.
export function raceSteps(first,policy){
  if(!['A','B'].includes(first)||!['check','ignore'].includes(policy))throw new RangeError('Unknown race input');
  const other=first==='A'?'B':'A';
  const result=[
    first+' finishes. The parent selects '+first+' and calls cancelAll(). The screen still shows Loading.',
    other+' reaches its checkpoint. '+(policy==='check'?'It sees cancellation and skips decoding.':'It ignores cancellation and starts decoding.')
  ];
  if(policy==='ignore')result.push(other+' finishes decoding. The parent discards this second result.');
  result.push(other+' exits. The group returns '+first+'. The screen now shows '+first+'.');
  return result;
}

export function mountGroupRace(host){
  host.innerHTML=`<section class="balance-case" aria-label="Receipt race">
    <h3>Why is the receipt still loading?</h3>
    <p>Two mirrors serve the same receipt. One already replied. Should the team retry the request or inspect the slower child?</p>
    <p>Conceptual Swift replay · The app starts A then B. It keeps the first reply from <code>group.next()</code>, calls <code>cancelAll()</code> and displays the selected reply after <code>withTaskGroup</code> returns. The second child is paused before decoding.</p>
    <label for="race-first">First reply</label>
    <select id="race-first"><option>B</option><option>A</option></select>
    <label for="race-policy">Slower child at the checkpoint</label>
    <select id="race-policy"><option value="ignore">Ignore cancellation</option><option value="check">Check and stop if cancelled</option></select>
    <p>Record what you expected and what you observed. Pick one setting to change that could disprove your explanation.</p>
    <label for="race-guess">When will the screen update?</label>
    <select id="race-guess"><option value="">Predict before running</option><option value="first">At the first reply</option><option value="cancel">At cancelAll()</option><option value="exit">After both children exit</option></select>
    <button type="button" disabled>Release first reply</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="race-review" hidden>
      <h4>Prove the event order</h4>
      <p>Switch only the cancellation check. Record which work disappears and which reply reaches the screen. Revise your explanation and choose the next test.</p>
      <p>Build two child tasks with a gate before the slower decode. Record events in an actor. Return the first reply without explicitly awaiting the second result. Assert that the second child exits before the caller displays anything. Avoid sleeps.</p>
      <p>Compare with <code>GroupRaceTests</code> by running <code>swift test --filter GroupRaceTests</code> in swift-labs. The fake explicitly opens its gate. Cancellation alone does not resume a checked continuation.</p>
      <p>Transfer to a callback that never arrives. How would you guarantee one completion on cancellation? Weigh duplicate traffic against latency. Disable the second read if load spikes, and share the synthetic event trace with the transport owner if cleanup stalls.</p>
      <a href="https://developer.apple.com/documentation/swift/taskgroup">Read Apple’s TaskGroup documentation</a>
    </div>
  </section>`;
  const [first,policy,guess]=host.querySelectorAll('select');
  const button=host.querySelector('button'),out=host.querySelector('[aria-live]'),review=host.querySelector('.race-review');
  let count=0;
  function reset(){
    count=0;
    out.replaceChildren();
    review.hidden=true;
    button.disabled=!guess.value;
    button.textContent='Release first reply';
  }
  first.onchange=policy.onchange=()=>{guess.value='';reset();};
  guess.onchange=reset;
  button.onclick=()=>{
    const steps=raceSteps(first.value,policy.value);
    if(count===steps.length){reset();guess.focus();return;}
    count++;
    const trace=document.createElement('ol');
    for(const step of steps.slice(0,count)){
      const item=document.createElement('li');
      item.textContent=step;
      trace.append(item);
    }
    const feedback={
      first:'Reconsider. Selecting a reply happens inside the group. The caller is still waiting.',
      cancel:'Reconsider. Cancellation requests a stop. It cannot force a child to exit.',
      exit:'Correct. The group must wait for every child to finish.'
    };
    out.replaceChildren(trace,feedback[guess.value]);
    review.hidden=count!==steps.length;
    button.textContent=review.hidden?'Next event':'Replay from start';
  };
  return ()=>{first.selectedIndex=policy.selectedIndex=guess.selectedIndex=0;reset();};
}
