// Synthetic passcode-protected device and a pre-existing generic password item.
// Models accessibility only; it is not Keychain execution or a security proof.
export function securityOutcome(state,policy,session){
  if(!['boot','unlocked','relocked'].includes(state)||!['unlocked','after-first'].includes(policy)||!['active','revoked'].includes(session))throw new RangeError('Unknown security experiment');
  const accessible=state==='unlocked'||state==='relocked'&&policy==='after-first';
  const trace=[
    state==='boot'?'Device: restarted, no first unlock yet':state==='unlocked'?'Device: currently unlocked':'Device: relocked after first unlock',
    'Storage policy: '+(policy==='unlocked'?'WhenUnlocked':'AfterFirstUnlock'),
    accessible?'Keychain model: item accessible':'Keychain model: item temporarily inaccessible'
  ];
  if(!accessible){trace.push('Client: defer read; no request sent and no fallback storage');return {accessible,requests:0,outcome:'deferred',trace};}
  trace.push('Client: one synthetic read request');
  trace.push(session==='active'?'Server: session and read permission valid':'Server: revoked session rejected');
  return {accessible,requests:1,outcome:session==='active'?'read':'denied',trace};
}
export function mountSecurity(host){
  host.innerHTML=`<section class="lab security-lab" aria-labelledby="security-lab-title">
    <h2 id="security-lab-title">Receipt sync stops when the phone locks</h2>
    <p>A read-only receipt refresh is scheduled while a passcode-protected iPhone is locked. The token item exists. Expected: no secret is copied to weaker storage, and a revoked session never authorizes a read. Is the problem local accessibility or server permission? Change one input to separate the two.</p>
    <form>
      <label for="security-device">Device state</label><select id="security-device" name="state"><option value="relocked">Relocked after first unlock</option><option value="boot">Restarted, not yet unlocked</option><option value="unlocked">Currently unlocked</option></select>
      <label for="security-policy">Existing item accessibility</label><select id="security-policy" name="policy"><option value="unlocked">WhenUnlocked</option><option value="after-first">AfterFirstUnlock</option></select>
      <label for="security-session">Server session (synthetic)</label><select id="security-session" name="session"><option value="active">Valid read permission</option><option value="revoked">Revoked session</option></select>
      <label for="security-prediction">Predict the visible result</label><select id="security-prediction" name="prediction" required><option value="">Choose result</option><option value="deferred">Defer: no request</option><option value="denied">Server rejects request</option><option value="read">Receipt read succeeds</option></select>
      <div class="security-actions"><button type="submit">Run lock-state experiment</button><button type="reset">Reset lock-state experiment</button></div>
    </form>
    <p id="security-result" role="status" aria-atomic="true">Choose a prediction, then run the experiment.</p>
    <div id="security-output" hidden>
      <h3>Boundary trace</h3><ol id="security-trace"></ol><p id="security-counts"></p>
      <p>Record expected and observed request counts and the first boundary that rejects the read. Keep device state fixed and change only session validity; then test before first unlock. A readable item is not evidence of permission. For a foreground-only secret, prefer the narrower availability that meets the requirements; do not expand access just to make a test pass.</p>
      <h3>Native Swift challenge</h3>
      <p>Use the <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/docs/SECURE_RECEIPT.md">secure receipt refresh guide</a> and <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/swift-labs/Sources/AcademyCore/SecureReceiptRefresh.swift">Swift starter</a>. Predict the result and request count, then run <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/swift-labs/Tests/AcademyCoreTests/SecureReceiptRefreshTests.swift">native XCTest cases</a> against injected fixtures. No actual Keychain or network access occurs.</p>
      <h3>Independent device verification</h3>
      <p>Use an isolated test service and dummy item on an authorized passcode-protected test iPhone. Capture only device state, configured accessibility and OSStatus; never log values or production identifiers. Compare after reboot, unlock and relock, then verify revocation with an authorized synthetic backend. Stop and escalate unexplained read access with the minimal reproduction. Record actual observations in <a href="#security/demonstrate">Demonstrate</a>.</p>
      <p>Check Apple’s <a href="https://developer.apple.com/documentation/security/ksecattraccessiblewhenunlocked">WhenUnlocked</a> and <a href="https://developer.apple.com/documentation/security/ksecattraccessibleafterfirstunlock">AfterFirstUnlock</a> documentation. Do not change a real item's policy without threat review, migration and rollback planning.</p>
    </div>
    <small>Conceptual JavaScript model. Assumes an existing item, correct entitlements, no additional access-control constraints, one attempted client read and a synthetic server decision. It does not model background execution availability, exact OSStatus, backup migration, biometrics or actual Keychain access.</small>
  </section>`;
  const form=host.querySelector('form'),{state,policy,session,prediction}=form.elements;
  const output=host.querySelector('#security-output'),trace=host.querySelector('#security-trace'),result=host.querySelector('#security-result');
  function clear(){output.hidden=true;trace.replaceChildren();result.textContent='Choose a prediction, then run the experiment.';}
  function change(){prediction.value='';clear();}
  for(const field of [state,policy,session])field.addEventListener('change',change);
  prediction.addEventListener('change',clear);form.addEventListener('reset',clear);
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!prediction.value)return;
    const m=securityOutcome(state.value,policy.value,session.value);
    trace.replaceChildren();for(const step of m.trace){const li=document.createElement('li');li.textContent=step;trace.append(li);}
    host.querySelector('#security-counts').textContent='Network requests: '+m.requests;
    const explanations={deferred:'The local item is not accessible under this device state and policy. Defer without copying secrets.',denied:'Local accessibility succeeded, but server authorization failed.',read:'Both modeled boundaries permit this read; this is not proof that a different action is authorized.'};
    result.textContent=(prediction.value===m.outcome?'Prediction matched. ':'Prediction differed. ')+explanations[m.outcome];output.hidden=false;
  });
}
