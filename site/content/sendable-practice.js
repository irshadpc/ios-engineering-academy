const captures={
  reference:'{ [draft] in draft.amount }',
  snapshot:'{ [amount = draft.amount] in amount }'
};
export function simulateCapturedAmount(capture){
  if(!Object.hasOwn(captures,capture))throw new RangeError('Choose a supported capture');
  const draft={amount:100};
  const read=capture==='snapshot'?(()=>{const amount=draft.amount;return ()=>amount;})():(()=>draft.amount);
  draft.amount=150;
  return read();
}
export function checkCapture(mode,capture){
  if(!['5','6'].includes(mode)||!Object.hasOwn(captures,capture))throw new RangeError('Choose mode and capture');
  if(capture==='snapshot')return {result:'clean',trace:'Export 100 · draft 150',observed:simulateCapturedAmount(capture),why:'The capture list reads an Int at construction. The export can keep the approved amount while editing continues.'};
  const strict=mode==='6';
  return {result:strict?'error':'warning',trace:'Reference fixture · type check only',observed:simulateCapturedAmount(capture),why:(strict?'Swift 6 rejects this capture.':'Complete checking warns in Swift 5 mode. A warning does not make sharing safe.')+' The capture list copies a reference to the same mutable Draft. A later edit could change what the export reads.'};
}

export function mountSendable(host){
  host.innerHTML=`<section class="balance-case" aria-label="Receipt capture experiment">
    <h3>Which amount will the receipt show?</h3>
    <p>A customer approves ₹100. While the export waits, the editor changes the draft to ₹150. One target warns about the capture and another fails to build. Should you change the language mode or the data you capture?</p>
    <p>Conceptual Swift replay · Draft is a mutable class. The exporter returns an @Sendable closure. Both builds use complete concurrency checks with the same Swift 6 toolchain.</p>
    <label for="send-mode">Swift language mode</label>
    <select id="send-mode"><option>6</option><option>5</option></select>
    <label for="send-capture">Capture list</label>
    <select id="send-capture"><option value="reference">Draft reference</option><option value="snapshot">Integer snapshot</option></select>
    <p><code class="send-code" style="white-space:normal;overflow-wrap:anywhere"></code></p>
    <p>Write down the amount you expect, what the build log proves and one change that could disprove your diagnosis.</p>
    <label for="send-guess">Predict the capture diagnostic</label>
    <select id="send-guess"><option value="">Choose a prediction</option><option value="clean">None</option><option value="warning">Warning</option><option value="error">Error</option></select>
    <button type="button" disabled>Check prediction</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="send-review" hidden>
      <h4>Verify it with swiftc</h4>
      <p>Change only the mode, then only the capture. Write a small exporter before opening the fixture. From the repository root run <code>bash tests/check_sendable.sh</code> with Swift 6.</p>
      <p>Record the diagnostic and both final amounts. Revise your explanation. Which assertion would catch a receipt that silently followed the edit?</p>
      <p>Now the worker needs the latest amount. Compare reading from an actor with exporting a snapshot. When must you check the approval version again? If targets disagree, share the synthetic fixture, compiler version and flags with the build owner. Keep the safe capture during rollback.</p>
      <a href="https://developer.apple.com/documentation/swift/sendable">Apple’s Sendable reference</a>
    </div>
  </section>`;
  const [mode,capture,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),out=host.querySelector('[aria-live]'),review=host.querySelector('.send-review');
  function clear(){
    host.querySelector('.send-code').textContent='return '+captures[capture.value];
    out.replaceChildren();
    review.hidden=true;
    run.disabled=!guess.value;
  }
  mode.onchange=capture.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const {result,trace,observed,why}=checkCapture(mode.value,capture.value);
    const title=document.createElement('strong'),evidence=document.createElement('p'),amount=document.createElement('p');
    title.textContent=(result===guess.value?'Correct. ':'Reconsider. ')+({clean:'No capture diagnostic',warning:'Warning',error:'Error'})[result];
    evidence.textContent=trace;
    amount.textContent='Conceptual replay after the edit · ₹'+observed;
    out.replaceChildren(title,evidence,amount,why);
    review.hidden=false;
  };
  clear();
  return ()=>{mode.selectedIndex=capture.selectedIndex=guess.selectedIndex=0;clear();};
}
