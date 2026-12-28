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

export function refundTrace(separate,prediction){
  if(typeof separate!=='boolean'||!['Mira','Noor'].includes(prediction))throw new RangeError('Choose a payee and prediction');
  const signed={cents:1250,payee:{name:'Mira'}};
  const draft={cents:1300,payee:separate?{...signed.payee}:signed.payee};
  draft.payee.name='Noor';
  return {signed:[signed.cents,signed.payee.name],draft:[draft.cents,draft.payee.name],
    shared:signed.payee===draft.payee,matched:signed.payee.name===prediction};
}

function mountRefund(panel){
  panel.innerHTML=`<h4>Transfer · Can a refund rename the signed payee?</h4>
    <p>Start fresh. The signed payment is 1250 cents for Mira. A refund draft creates a new Payment for 1300 cents and reuses the original Payee class instance. The draft then renames its payee to Noor.</p>
    <label><input type="checkbox"> Give the draft a separate Payee before renaming</label>
    <p>Predict the name on the signed payment. Then change just the checkbox and run again.</p>
    <div class="snapshot-actions"><button type="button">Predict Mira</button><button type="button">Predict Noor</button></div>
    <p aria-live="polite" aria-atomic="true"></p>
    <table hidden><caption>Last run per setup · cents and name</caption>
      <thead><tr><th scope="col">Payee</th><th scope="col">Signed</th><th scope="col">Draft</th></tr></thead>
      <tbody><tr hidden><th scope="row">Reused</th><td></td><td></td></tr>
      <tr hidden><th scope="row">Separate</th><td></td><td></td></tr></tbody>
    </table>
    <p hidden>Only the name crossed the boundary. For a historical export, capture the required fields as immutable values at signing. What would you store if a live contact also needs to reflect later edits? Record both traces and a test that would catch a regression.</p>`;
  const toggle=panel.querySelector('input'),feedback=panel.querySelector('[aria-live]');
  const table=panel.querySelector('table'),rows=[...table.tBodies[0].rows],reflect=panel.lastElementChild;
  toggle.onchange=()=>{feedback.textContent='';};
  panel.querySelectorAll('button').forEach((button,index)=>button.onclick=()=>{
    const r=refundTrace(toggle.checked,['Mira','Noor'][index]);
    const row=rows[Number(toggle.checked)];
    row.cells[1].textContent=r.signed.join(' · ');
    row.cells[2].textContent=r.draft.join(' · ');
    table.hidden=row.hidden=false;
    reflect.hidden=rows.some(item=>item.hidden);
    feedback.textContent=(r.matched?'Correct. ':'Reconsider. ')+(r.shared?
      'The new Payment still points to the same Payee. Both names read Noor even though the amounts differ.':
      'The two Payee instances started with equal names. Only the draft changed to Noor. The signed name remains Mira.');
  });
  return ()=>{
    toggle.checked=false;
    feedback.textContent='';
    reflect.hidden=table.hidden=true;
    for(const row of rows)row.hidden=true;
  };
}

export function mountSnapshot(host){
  host.innerHTML=`<h3>Can an edit change a signed export?</h3>
    <p>Conceptual Swift model · amounts in cents</p>
    <p>A signed array contains one Receipt struct holding a Payment class instance worth 1250. Copy the array to a draft and append a 500 row. The draft now has two rows. Only the original row belongs in the export.</p>
    <label for="snapshot-change">Change the first draft row</label>
    <select id="snapshot-change"><option value="edit">Edit cents to 1300</option><option value="replace">New Payment (1300)</option></select>
    <p>Before running, write what must stay fixed and which observation would disprove your explanation. Predict the signed amount.</p>
    <div class="snapshot-actions"><button type="button">Predict 1250</button><button type="button">Predict 1300</button></div>
    <p class="amount-result" aria-live="polite" aria-atomic="true"></p>
    <div class="snapshot-native" hidden>
      <p>Change only the operation and predict again. Compare both traces. Which reference must a durable export avoid sharing?</p>
      <section class="refund-case" aria-label="Refund experiment"></section>
      <h4>Verify with native Swift</h4>
      <p>From the repository root, run this focused test suite. It should pass even with the unrelated starter tasks unfinished.</p>
      <code>swift test --package-path swift-labs --filter CopyOnWriteTests</code>
      <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/swift-labs/Tests/AcademyCoreTests/CopyOnWriteTests.swift">Inspect the XCTest cases ↗</a>
      <a href="#values/practice">Open the array practice lab →</a>
    </div>`;
  const select=host.querySelector('select'),trace=host.querySelector('.amount-result'),native=host.querySelector('.snapshot-native');
  const resetRefund=mountRefund(native.querySelector(".refund-case"));
  function clear(){
    resetRefund();
    trace.textContent='';
    native.hidden=true;
  }
  select.onchange=clear;
  host.querySelectorAll(':scope > .snapshot-actions button').forEach((button,index)=>button.onclick=()=>{
    const r=receiptTrace(select.value,[1250,1300][index]);
    trace.textContent=(r.matched?'Correct. ':'Reconsider. ')+
      'Signed ['+r.signed.join(', ')+'] · Draft ['+r.draft.join(', ')+']. '+
      (r.shared?'Appending changed the row count but both first rows still reference one Payment. The edit reached the signed export.':
      'Replacing the draft reference left the signed row pointing to the original Payment. Other shared objects could still change.');
    native.hidden=false;
  });
  return ()=>{select.selectedIndex=0;clear();};
}
