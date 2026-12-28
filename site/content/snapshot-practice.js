// A conceptual identity model. No Swift allocation or buffer behavior is inferred.
export function receiptTrace(operation,prediction){
  if(!['edit','replace'].includes(operation)||![1250,1300].includes(prediction))throw new RangeError('Choose an operation and amount');
  const signed=[{payment:{cents:1250}}];
  const draft=signed.map(row=>({...row}));
  draft.push({payment:{cents:500}});
  if(operation==='edit')draft[0].payment.cents=1300;
  else draft[0].payment={cents:1300};
  const amounts=rows=>rows.map(row=>row.payment.cents);
  return {signed:amounts(signed),draft:amounts(draft),shared:signed[0].payment===draft[0].payment,
    matched:signed[0].payment.cents===prediction};
}

export function mountSnapshot(host){
  host.innerHTML=`<h3>Can an edit change a signed export?</h3>
    <p>Conceptual Swift model · amounts in cents</p>
    <p>A signed array contains one Receipt struct holding a Payment class instance worth 1250. Copy the array to a draft and append a 500 row. The draft now has two rows. Only the original row belongs in the export.</p>
    <label for="snapshot-change">Change the first draft row</label>
    <select id="snapshot-change"><option value="edit">Edit cents to 1300</option><option value="replace">New Payment (1300)</option></select>
    <p>Before running, write what must stay fixed and which observation would disprove your explanation. Predict the signed amount.</p>
    <div class="snapshot-actions"><button type="button">Predict 1250</button><button type="button">Predict 1300</button></div>
    <p aria-live="polite" aria-atomic="true"></p>
    <div class="snapshot-native" hidden>
      <p>Change only the operation and predict again. Compare both traces. Which reference must a durable export avoid sharing?</p>
      <h4>Verify with native Swift</h4>
      <p>From the repository root, run this focused test suite. It should pass even with the unrelated starter tasks unfinished.</p>
      <code>swift test --package-path swift-labs --filter CopyOnWriteTests</code>
      <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/swift-labs/Tests/AcademyCoreTests/CopyOnWriteTests.swift">Inspect the XCTest cases ↗</a>
      <p>Transfer the test to a refund with a mutable payee. Record both amounts and the identity check, then explain how you would protect historical data if a later edit still leaks through.</p>
      <a href="#values/practice">Open the array practice lab →</a>
    </div>`;
  const select=host.querySelector('select'),trace=host.querySelector('[aria-live]'),native=host.querySelector('.snapshot-native');
  function clear(){
    trace.textContent='';
    native.hidden=true;
  }
  select.onchange=clear;
  host.querySelectorAll('button').forEach((button,index)=>button.onclick=()=>{
    const r=receiptTrace(select.value,[1250,1300][index]);
    trace.textContent=(r.matched?'Correct. ':'Reconsider. ')+
      'Signed ['+r.signed.join(', ')+'] · Draft ['+r.draft.join(', ')+']. '+
      (r.shared?'Appending changed the row count but both first rows still reference one Payment. The edit reached the signed export.':
      'Replacing the draft reference left the signed row pointing to the original Payment. Other shared objects could still change.');
    native.hidden=false;
  });
  return ()=>{select.selectedIndex=0;clear();};
}
