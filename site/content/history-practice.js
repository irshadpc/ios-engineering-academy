// Synthetic transaction IDs. No network or account data.
export function historyTrace(input,policy){
  const sequences={
    recover:['timeout','[17]'], offline:['timeout','timeout'],
    malformed:['["bad"]'], empty:['[]'], denied:['unauthorized']
  };
  if(!Object.hasOwn(sequences,input)||!['fallback','mapped'].includes(policy))throw new RangeError('Invalid history experiment');
  const events=[];
  for(const response of sequences[input]){
    events.push('Read '+(events.length+1)+' · '+response);
    if(response==='[]')return {events,state:'Empty',reason:'A valid array contained zero IDs.'};
    if(response==='[17]')return {events,state:'ID 17',reason:'The second read succeeded. The first timeout gave no transaction count.'};
    if(policy==='fallback')return {events,state:'Empty',reason:'try? lost the error and ?? [] supplied an empty array. No successful read established that history was empty.'};
    if(response==='unauthorized')return {events,state:'Sign in',reason:'The session expired. Repeating the same credentials cannot renew it.'};
    if(response==='["bad"]')return {events,state:'Format error',reason:'The decoder expected integer IDs. Retrying identical bytes cannot repair the type mismatch.'};
    if(events.length===2)return {events,state:'Unavailable',reason:'Both reads timed out. Stop at the retry limit and offer a manual refresh.'};
  }
}

export function withHistoryPractice(topics){
  return topics.map(t=>['di','errors'].includes(t.id)?{...t,mountPractice:mountHistory}:t);
}
function mountHistory(host){
  host.innerHTML=`<section class="balance-case" aria-label="History experiment">
    <h3>Did every transaction disappear?</h3>
    <p>After a timeout the screen says “No transactions”. You must decide whether to show an empty list or offer recovery. What did the server actually confirm?</p>
    <p>Conceptual replay · Inject a fake read that returns JSON integer IDs or throws. Write down the expected screen, the observed symptom and one change that would disprove your explanation.</p>
    <label for="hist-input">Fake responses in order</label>
    <select id="hist-input"><option value="recover">Timeout, then [17]</option><option value="offline">Two timeouts</option><option value="malformed">["bad"]</option><option value="empty">[]</option><option value="denied">Expired session</option></select>
    <label for="hist-policy">Service implementation</label>
    <select id="hist-policy"><option value="fallback">try? read() ?? []</option><option value="mapped">Catch errors · retry timeout once</option></select>
    <label for="hist-guess">Predict the final screen</label>
    <select id="hist-guess"><option value="">Choose a prediction</option><option>Empty</option><option>ID 17</option><option>Unavailable</option><option>Format error</option><option>Sign in</option></select>
    <button type="button" disabled>Run history read</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="history-review" hidden>
      <h4>Test the boundary in Swift</h4>
      <p>Change only the service. Compare the two traces. Now inject a throwing closure into a service initializer. Decode [Int] with JSONDecoder, catch known failures separately and let unknown errors propagate. Write a test for both the screen and the number of reads before opening the fixture.</p>
      <p>Run <code>swift test --filter HistoryServiceTests</code> inside swift-labs. Record the first event that contradicted your guess, revise your explanation and name your next test.</p>
      <p>Transfer to a payment submission. A timeout leaves the outcome unknown. How would you reconcile it before resending? If the format changed, pause the new parser rollout and share synthetic JSON, expected types and the failing test with the API owner.</p>
    </div>
  </section>`;
  const [input,policy,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),out=host.querySelector('[aria-live]'),review=host.querySelector('.history-review');
  function clear(){
    run.disabled=!guess.value;
    out.replaceChildren();
    review.hidden=true;
  }
  input.onchange=policy.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const {events,state,reason}=historyTrace(input.value,policy.value);
    const trace=document.createElement('ol');
    for(const event of ['Loading',...events,'Screen · '+state]){
      const row=document.createElement('li');
      row.textContent=event;
      trace.append(row);
    }
    out.replaceChildren(trace,(guess.value===state?'Correct. ':'Reconsider. ')+reason);
    review.hidden=false;
  };
  return ()=>{input.selectedIndex=policy.selectedIndex=guess.selectedIndex=0;clear();};
}
