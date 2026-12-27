// Deterministic local model: cancellation is a request, not a rollback.
export function cancellationOutcome(policy,timing){
  if(!['entry-only','commit-check'].includes(policy)||!['none','pending','after'].includes(timing))throw new RangeError('Unknown cancellation experiment');
  let balance=100;
  const trace=[];
  const step=(phase,detail)=>trace.push({phase,detail,balance});
  step('Enter','Task is not cancelled; 80 fits in 100.');
  step('Suspend','Side-effect-free validator waits at an explicit gate.');
  if(timing==='pending')step('Cancellation requested','Validator ignores cancellation and continues waiting.');
  step('Resume','Validator returns true.');
  const cancelled=timing==='pending'&&policy==='commit-check';
  if(cancelled)step('Cancellation observed','Fresh cancellation check throws before any debit.');
  else{
    step('Commit boundary',policy==='entry-only'?'No fresh cancellation check.':'Fresh cancellation check passes.');
    balance-=80;step('Debit','Fresh balance permits debit of 80.');
  }
  if(timing==='after')step('Cancellation requested after debit','Cancellation does not restore committed local state.');
  return {balance,outcome:cancelled?'cancelled':'committed',trace};
}
export const approvalChallenge=Object.freeze({
  command:'cd swift-labs && swift test --filter ApprovalBudgetTests',
  starter:'swift-labs/Sources/AcademyCore/ApprovalBudget.swift',
  tests:'swift-labs/Tests/AcademyCoreTests/ApprovalBudgetTests.swift',
  guide:'docs/ACTOR_APPROVAL.md'
});
const link=path=>'https://github.com/irshadpc/ios-engineering-academy/blob/main/'+path;
export function mountApprovalCancellation(host){
  host.innerHTML=`<section class="card cancellation-lab" aria-labelledby="cancellation-title">
    <h2 id="cancellation-title">A cancelled approval still debits the budget</h2>
    <p>One request for 80 units starts with a local budget of 100. The validator waits at a gate and eventually returns true, even if cancellation is requested. Expected when cancelled before the commit check: no debit. Is checking cancellation at entry enough?</p>
    <form>
      <p><label for="cancellation-policy">Implementation under test</label><select id="cancellation-policy" name="policy"><option value="entry-only">Check at entry only</option><option value="commit-check">Check at entry and after validation</option></select></p>
      <p><label for="cancellation-timing">Change only cancellation timing</label><select id="cancellation-timing" name="timing"><option value="pending">While validator is suspended</option><option value="none">No cancellation</option><option value="after">After debit</option></select></p>
      <p><label for="cancellation-prediction">Predict the observed outcome</label><select id="cancellation-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="committed">Debit commits; 20 remains</option><option value="cancelled">Cancellation error; 100 remains</option></select></p>
      <button type="submit">Run cancellation experiment</button> <button type="reset">Reset cancellation experiment</button>
    </form>
    <div id="cancellation-output" hidden>
      <h3>Observed commit trace</h3><ol id="cancellation-trace"></ol>
      <p>Final budget: <strong id="cancellation-balance"></strong></p>
      <p id="cancellation-result" role="status"></p>
      <p>Record the expected and observed budget, the step where the two diverged, and a revised explanation. Keep timing fixed and change only the check; then repeat with cancellation after debit. Which result would disprove your explanation?</p>
      <h3>Reproduce in Swift</h3>
      <p><a href="${link(approvalChallenge.starter)}">Open the Swift starter</a> · <a href="${link(approvalChallenge.tests)}">Inspect the native tests</a></p>
      <pre><code>${approvalChallenge.command.replaceAll('&','&amp;')}</code></pre>
      <p>Expect intentional starter failures. Find the test that cancels while the validator is suspended; record the assertion and gate sequence. Attempt your own repair before <a href="${link(approvalChallenge.guide)}">reviewing the guide</a>. If the test hangs, share the smallest gate sequence and Swift version, not production data. Record actual evidence in <a href="#actors/demonstrate">Demonstrate</a>.</p>
    </div>
    <small>Conceptual JavaScript model, not a Swift task scheduler or real authorization. Cancellation is cooperative; a request arriving after a check can still allow a debit. A remote write needs independent reconciliation, not an assumed rollback.</small>
  </section>`;
  const form=host.querySelector('form'),{policy,timing,prediction}=form.elements;
  const output=host.querySelector('#cancellation-output'),result=host.querySelector('#cancellation-result'),trace=host.querySelector('#cancellation-trace');
  function clear(){output.hidden=true;result.textContent='';trace.replaceChildren();}
  function change(){prediction.value='';clear();}
  for(const control of [policy,timing])control.addEventListener('change',change);
  prediction.addEventListener('change',clear);form.addEventListener('reset',clear);
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const model=cancellationOutcome(policy.value,timing.value);
    trace.replaceChildren();
    for(const step of model.trace){
      const li=document.createElement('li');
      const title=document.createElement('strong');title.textContent=step.phase;
      li.append(title,document.createTextNode(' — '+step.detail+' Balance '+step.balance+'.'));trace.append(li);
    }
    host.querySelector('#cancellation-balance').textContent=String(model.balance);
    const explanation=timing.value==='after'?'Both policies leave the debit committed: cancellation is not rollback.':model.outcome==='cancelled'?'The post-validation check observes cancellation before mutation.':timing.value==='pending'?'Entry-only checking missed a cancellation requested during suspension.':'No cancellation was requested; both policies allow this debit.';
    result.textContent=(prediction.value===model.outcome?'Prediction matched. ':'Prediction differed. ')+explanation;
    output.hidden=false;
  });
  return ()=>{form.reset();clear();};
}
