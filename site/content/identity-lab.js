// Conceptual reconciliation of two list updates, not an implementation of SwiftUI.
const receipts = Object.freeze([
  Object.freeze({id:'T-101',title:'Coffee'}),
  Object.freeze({id:'T-102',title:'Train'}),
  Object.freeze({id:'T-103',title:'Market'})
]);
const original=receipts.slice(0,2);

export function identityOutcome(strategy,operation) {
  if(!['stable','position','fresh'].includes(strategy)) throw new RangeError('Unknown identity strategy');
  if(!['reverse','insert'].includes(operation)) throw new RangeError('Unknown list update');
  const key=(receipt,index,update)=>strategy==='stable'?receipt.id:
    strategy==='position'?String(index):`generation ${update} · ${index}`;
  const before=original.map((receipt,i)=>({...receipt,key:key(receipt,i,0),draft:i===0}));
  const next=operation==='reverse'?[original[1],original[0]]:[receipts[2],...original];
  const drafts=new Map(before.map(row=>[row.key,row.draft]));
  const after=next.map((receipt,i)=>{
    const identity=key(receipt,i,1);
    return {...receipt,key:identity,draft:drafts.get(identity)===true};
  });
  return {before,after,owner:after.find(row=>row.draft)?.id??'none'};
}

export function mountIdentity(host){
  host.innerHTML=`<section class="lab identity-lab" aria-labelledby="identity-title">
    <h2 id="identity-title">Where does the row’s draft go?</h2>
    <p>Coffee has an unsaved note in row-local state. Change how rows are identified, then predict where the note will appear after a list update.</p>
    <form>
      <label for="identity-strategy">Row identity</label>
      <select id="identity-strategy" name="strategy">
        <option value="stable">Stable receipt ID</option>
        <option value="position">Array position (index)</option>
        <option value="fresh">New identity on every update</option>
      </select>
      <div class="identity-preview" aria-label="Original list">
        <h3>Before update</h3><ol id="identity-before"></ol>
      </div>
      <label for="identity-operation">List update</label>
      <select id="identity-operation" name="operation">
        <option value="reverse">Reverse order</option>
        <option value="insert">Insert Market at the start</option>
      </select>
      <label for="identity-prediction">Predict which row owns the note</label>
      <select id="identity-prediction" name="prediction" required>
        <option value="">Choose a prediction</option>
        <option value="T-101">Coffee</option>
        <option value="T-102">Train</option>
        <option value="T-103">Market</option>
        <option value="none">No row (note lost)</option>
      </select>
      <div class="identity-actions">
        <button type="submit">Apply update</button><button type="reset">Reset</button>
      </div>
    </form>
    <div class="identity-preview" id="identity-after-panel" hidden>
      <h3>After update</h3><ol id="identity-after"></ol>
    </div>
    <p id="identity-result" role="status" aria-atomic="true"></p>
    <small>Conceptual JavaScript model, not SwiftUI execution. Assumes a single list, unique keys, unchanged row structure and row-local <code>@State</code>. Shared or persisted drafts can have a different lifetime.</small>
  </section>`;
  const form=host.querySelector('form');
  const {strategy,operation,prediction}=form.elements;
  const before=host.querySelector('#identity-before'),after=host.querySelector('#identity-after');
  const panel=host.querySelector('#identity-after-panel'),result=host.querySelector('#identity-result');
  function renderRows(list,rows){
    list.replaceChildren();
    for(const row of rows){
      const item=document.createElement('li');
      const label=document.createElement('strong');label.textContent=row.title+' · '+row.id;
      const key=document.createElement('span');key.textContent='Key: '+row.key;
      const draft=document.createElement('span');draft.className='identity-draft';
      draft.textContent=row.draft?'Draft note':'No draft';
      item.append(label,key,draft);list.append(item);
    }
  }
  function clear(){
    panel.hidden=true;after.replaceChildren();result.textContent='';
  }
  function refresh(){
    clear();prediction.value='';
    renderRows(before,identityOutcome(strategy.value,operation.value).before);
    const market=prediction.querySelector('[value="T-103"]');
    market.disabled=operation.value!=='insert';
  }
  strategy.addEventListener('change',refresh);operation.addEventListener('change',refresh);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{
    event.preventDefault();strategy.value='stable';operation.value='reverse';refresh();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!prediction.value)return;
    const outcome=identityOutcome(strategy.value,operation.value);
    renderRows(after,outcome.after);panel.hidden=false;
    const owner=outcome.after.find(row=>row.draft);
    const message=strategy.value==='stable'?'The note follows Coffee because its ID stays the same.':
      strategy.value==='position'?`The note remains at key 0 and appears on ${owner.title}, the wrong receipt.`:
      'All keys changed. The former row identity ended, so its local note was lost in this model.';
    result.textContent=(outcome.owner===prediction.value?'Correct. ':'Not quite. ')+message;
  });
  refresh();
}
