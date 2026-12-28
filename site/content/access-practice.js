const cases={
  read:['wallet.balance','100','The getter is public. Reading the value requires no mutation.'],
  write:['wallet.balance = 60','Build fails','The setter is private. A mutable wallet variable cannot widen access to its members.'],
  pending:['wallet.pending','Build fails','The pending property defaults to internal. The app imports a different module, even when both targets live in one project.'],
  debit:['wallet.debit(40)','60','The public method runs inside Wallet. Its guard accepts 40 and the method can use the private setter.'],
  over:['wallet.debit(120)','100','The call compiles. The guard rejects 120 at runtime, returns false and leaves 100 available.']
};
export function checkAccess(operation,guess){
  if(!Object.hasOwn(cases,operation)||!['100','60','Build fails'].includes(guess))throw new RangeError('Choose an operation and prediction');
  const [,outcome,reason]=cases[operation];
  return {outcome,reason,matched:guess===outcome};
}
export function mountAccess(host){
  host.innerHTML=`<section aria-label="Wallet client" class="balance-case">
    <h3>Why did the app stop building?</h3>
    <p>Moving Wallet into WalletKit broke an assignment in the app. Should you expose the setter? The app needs to display the balance and request a debit without bypassing validation.</p>
    <p>Conceptual Swift replay · Each run starts with a fresh <code>var wallet = Wallet()</code>. The public type has a public initializer and these members.</p>
    <ul><li><code>public private(set) var balance = 100</code></li><li><code>var pending = 0</code></li><li><code>public mutating func debit(_ amount: Int) -&gt; Bool</code> accepts positive amounts up to the balance.</li></ul>
    <label for="wallet-operation">App code after importing WalletKit</label>
    <select id="wallet-operation">${Object.entries(cases).map(([key,[line]])=>`<option value="${key}">${line}</option>`).join('')}</select>
    <p>Write your expected behavior and one change that could disprove your diagnosis. Which part needs compiler evidence?</p>
    <label for="wallet-guess">Predict the final balance or build result</label>
    <select id="wallet-guess"><option value="">Choose one</option><option>100</option><option>60</option><option>Build fails</option></select>
    <button type="button" disabled>Check client</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="wallet-review" hidden>
      <h4>Prove it with two modules</h4>
      <p>Try both debit amounts. Compare them with direct assignment. Implement Wallet from the signatures above before inspecting the fixture. From the repository root run <code>bash tests/check_access.sh</code>.</p>
      <p>Record one diagnostic and one runtime assertion from swift-labs/AccessLab. Revise your explanation. What would change if the caller moved into WalletKit in a separate file? Which checks should still fail?</p>
      <p>Transfer to a shared wallet. Two requests each read 100 before either debits 80. Explain why a private setter cannot coordinate them. Where must the system authorize and commit each debit? If stuck, share the two synthetic source files and compiler version with the framework owner.</p>
    </div>
  </section>`;
  const [operation,guess]=host.querySelectorAll('select');
  const run=host.querySelector('button'),out=host.querySelector('[aria-live]'),review=host.querySelector('.wallet-review');
  operation.value='write';
  function clear(){
    out.replaceChildren();
    review.hidden=true;
    run.disabled=!guess.value;
  }
  operation.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  run.onclick=()=>{
    const {matched,outcome,reason}=checkAccess(operation.value,guess.value);
    const label=document.createElement('strong');
    label.textContent=(matched?'Correct. ':'Reconsider. ')+(outcome==='Build fails'?'Build fails.':'Build passes. Balance '+outcome+'.');
    out.replaceChildren(label,' '+reason);
    review.hidden=false;
  };
  return ()=>{operation.value='write';guess.value='';clear();};
}
