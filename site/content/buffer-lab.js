// Conceptual outer wrapper storage, not native Array allocations or addresses.
export function bufferOutcome(owners,operation,policy){
  if(!['shared','unique'].includes(owners)||!['append','replace','remove','invalid','empty'].includes(operation)||!['unchecked','always','guarded'].includes(policy))throw new RangeError('Unknown buffer experiment');
  const before=operation==='empty'?[]:[1250,500];
  const valid=!['invalid','empty'].includes(operation);
  const detached=policy==='always'||(policy==='guarded'&&owners==='shared'&&valid);
  const writer=operation==='append'?[...before,250]:operation==='replace'?[250,500]:operation==='remove'?[1250]:[...before];
  const snapshot=owners==='unique'?null:detached?[...before]:[...writer];
  const expectedDetach=owners==='shared'&&valid;
  const identityMet=detached===expectedDetach;
  const snapshotMet=snapshot===null||snapshot.length===before.length&&snapshot.every((n,i)=>n===before[i]);
  return {writer,snapshot,writerStorage:detached?'S2':'S1',detached,identityMet,snapshotMet,contractMet:identityMet&&snapshotMet,
    operationResult:operation==='invalid'?'Rejected invalid index':operation==='empty'?'Empty removal returned nil':'Mutation succeeded'};
}
export const bufferChallenge=Object.freeze({
  command:'cd swift-labs && swift test --filter ReceiptBufferTests',
  starter:'swift-labs/Sources/AcademyCore/ReceiptBuffer.swift',
  tests:'swift-labs/Tests/AcademyCoreTests/ReceiptBufferTests.swift',
  guide:'docs/COPY_ON_WRITE.md'
});
const link=path=>'https://github.com/irshadpc/ios-engineering-academy/blob/main/'+path;
export function mountBufferTransfer(host){
  host.innerHTML=`<section class="card buffer-lab" aria-labelledby="buffer-title">
    <h2 id="buffer-title">A saved receipt snapshot changes when you edit a copy</h2>
    <p>A custom Swift value wrapper owns a private reference storage. A writer and two saved snapshots initially point to S1. Expected: snapshots never change and a unique writer reuses its outer storage. Which mutation boundary makes that true?</p>
    <form>
      <p><label for="buffer-owners">Initial owners</label><select id="buffer-owners" name="owners"><option value="shared">Writer + two snapshots</option><option value="unique">Writer only</option></select></p>
      <p><label for="buffer-operation">Controlled operation</label><select id="buffer-operation" name="operation"><option value="append">Append 250</option><option value="replace">Replace first value with 250</option><option value="remove">Remove last value</option><option value="invalid">Replace at invalid index</option><option value="empty">Remove from initially empty buffer</option></select></p>
      <p><label for="buffer-policy">Implementation under test</label><select id="buffer-policy" name="policy"><option value="unchecked">Mutate shared storage directly</option><option value="always">Detach before every operation</option><option value="guarded">Validate, then detach only if shared</option></select></p>
      <p><label for="buffer-prediction">Predict the writer’s outer storage</label><select id="buffer-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="same">S1 · same identity</option><option value="detached">S2 · changed identity</option></select></p>
      <button type="submit">Run buffer experiment</button> <button type="reset">Reset buffer experiment</button>
    </form>
    <div id="buffer-output" hidden>
      <h3>Observed storage</h3>
      <p id="buffer-operation-result"></p>
      <dl class="buffer-owners"><div><dt>Writer</dt><dd id="buffer-writer"></dd></div><div><dt>Snapshots B and C</dt><dd id="buffer-snapshots"></dd></div></dl>
      <p id="buffer-summary"></p><p id="buffer-result" role="status"></p>
      <p>Record the writer identity, snapshot values and whether the wrapper preserved both contracts. Change only the owner count or operation; can the same check handle that case?</p>
      <h3>Try the actual Swift challenge</h3>
      <p><a href="${link(bufferChallenge.starter)}">Open the Swift starter</a> · <a href="${link(bufferChallenge.tests)}">Inspect the native tests</a></p>
      <pre><code>${bufferChallenge.command.replaceAll('&','&amp;')}</code></pre>
      <p>Expect intentional starter failures. Record shared and unique identity checks and before/after assertions, including invalid and empty operations. <a href="${link(bufferChallenge.guide)}">Review the guide after your first native attempt</a>. Record real evidence in <a href="#values/demonstrate">Demonstrate</a>.</p>
    </div>
    <small>Conceptual outer storage model. S1 and S2 are labels, not Swift object addresses, Array allocation counts, timing or concurrency guarantees.</small>
  </section>`;
  const form=host.querySelector('form'),{owners,operation,policy,prediction}=form.elements;
  const output=host.querySelector('#buffer-output'),result=host.querySelector('#buffer-result');
  function clear(){output.hidden=true;result.textContent='';}
  function change(){prediction.value='';clear();}
  for(const control of [owners,operation,policy])control.addEventListener('change',change);
  prediction.addEventListener('change',clear);form.addEventListener('reset',clear);
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const model=bufferOutcome(owners.value,operation.value,policy.value);
    host.querySelector('#buffer-operation-result').textContent=model.operationResult;
    host.querySelector('#buffer-writer').textContent=model.writerStorage+' · ['+model.writer.join(', ')+']';
    host.querySelector('#buffer-snapshots').textContent=model.snapshot===null?'No other owners':'S1 · ['+model.snapshot.join(', ')+']';
    host.querySelector('#buffer-summary').textContent='Snapshot independence: '+(model.snapshot===null?'not applicable':model.snapshotMet?'met':'violated')+' · identity policy: '+(model.identityMet?'met':'violated')+'.';
    const explanation=!model.snapshotMet?'Both snapshots now observe a writer-only mutation. Sharing must end before a valid mutation.':!model.identityMet?'Snapshot values are safe, but outer storage identity changed unnecessarily. Validate before detaching and reuse unique storage.':'The modeled wrapper preserves the required identity and snapshot behavior. Try changing only the owner count or operation.';
    result.textContent=(prediction.value===(model.detached?'detached':'same')?'Prediction matched. ':'Prediction differed. ')+explanation;
    output.hidden=false;
  });
  return ()=>{form.reset();clear();};
}
