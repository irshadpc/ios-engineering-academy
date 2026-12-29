// Synthetic local policy: any edit invalidates approval, even an undo.
const changes={none:[],change:['Noor'],undo:['Noor','Mira']};
export function draftTrace(edit,policy){
  if(!Object.hasOwn(changes,edit)||!['name','revision'].includes(policy))throw new RangeError('Unknown approval scenario');
  const original={name:'Mira',revision:1};
  let current=original;
  const steps=['Check Mira · v1, then suspend'];
  for(const name of changes[edit]){
    current={name,revision:current.revision+1};
    steps.push('Edit to '+name+' · v'+current.revision);
  }
  const applied=current[policy]===original[policy];
  const stale=applied&&current.revision!==original.revision;
  steps.push('Resume with approval for v1');
  steps.push(current.name+' · v'+current.revision+' · '+(applied?'Approved':'Review again'));
  return {steps,applied,stale};
}

export function mountDraftApproval(host){
  host.innerHTML=`<section class="balance-case" aria-label="Draft approval">
    <h3>Can Undo bring an approval back?</h3>
    <p>The editor shows Approved after a payee edit and an undo. This app requires fresh review after every edit. Should you trust the matching name?</p>
    <p>Conceptual Swift replay · An actor sends draft v1 for a local check. While it waits, each edit creates a new revision. The check always returns yes for v1. No money moves.</p>
    <label for="draft-edit">While the actor waits</label>
    <select id="draft-edit"><option value="undo">Mira → Noor → Mira</option><option value="change">Mira → Noor</option><option value="none">Keep Mira unchanged</option></select>
    <label for="draft-policy">Apply the reply if this matches</label>
    <select id="draft-policy"><option value="name">Payee name</option><option value="revision">Draft revision</option></select>
    <p>Record the required status, the observed symptom and one change that could disprove your diagnosis.</p>
    <label for="draft-guess">Predict what the code displays</label>
    <select id="draft-guess"><option value="">Choose a prediction</option><option value="yes">Approved</option><option value="no">Review again</option></select>
    <button type="button" disabled>Resume approval</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="draft-review" hidden>
      <h4>Test the suspension point</h4>
      <p>Change only the comparison. Record both final revisions and statuses. Which trace contradicts your explanation? Try the unchanged draft as a control.</p>
      <p>Write an actor with an async validation closure. Inside the fake validator, await the edits before returning true. Check and apply in one actor turn. Compare with <code>swift test --filter DraftApprovalTests</code> in swift-labs.</p>
      <p>Transfer to two devices. Can a local counter identify the same revision after a restart? Design a server check using a draft ID and version. If stale approvals appear, disable reuse and require fresh review. Escalate with synthetic IDs and event order.</p>
      <a href="https://developer.apple.com/videos/play/wwdc2021/10133/">Apple · Protect mutable state with Swift actors</a>
    </div>
  </section>`;
  const [edit,policy,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),out=host.querySelector('[aria-live]'),review=host.querySelector('.draft-review');
  function clear(){
    out.replaceChildren();
    review.hidden=true;
    run.disabled=!guess.value;
  }
  edit.onchange=policy.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const {steps,applied,stale}=draftTrace(edit.value,policy.value);
    const trace=document.createElement('ol');
    for(const line of steps){
      const item=document.createElement('li');
      item.textContent=line;
      trace.append(item);
    }
    const reason=stale?'Policy violation. The name matches again, but v1 never authorized v3. Actor isolation allowed edits during suspension.':
      applied?'No edit intervened. The approval still belongs to this revision.':
      policy.value==='name'?'The changed name blocks this reply. Undo the edit to test whether that comparison is sufficient.':
      'The revision changed during suspension. Rejecting the old reply preserves the review requirement.';
    out.replaceChildren(trace,(applied===(guess.value==='yes')?'Correct prediction. ':'Reconsider. ')+reason);
    review.hidden=false;
  };
  return ()=>{edit.selectedIndex=policy.selectedIndex=guess.selectedIndex=0;clear();};
}
