// A single controlled schedule matching RefreshFailureTests.
export function failureTrace(scope, guess){
  if(!['inside','outside','balance'].includes(scope)||!['keep','cancel','instant'].includes(guess))
    throw new RangeError('Choose a scope and prediction');
  if(scope==='balance'){
    return {
      feedback:guess==='keep'?'Correct. The parent collects ₹80 before it reads the receipt error.':
        guess==='instant'?'Reconsider. A failed child does not interrupt the parent’s current await.':
        'Reconsider. The parent is still waiting for amount. It has not left the block.',
      steps:[
        'Receipts fail while the balance is pending. The parent is waiting at await amount. The receipt error belongs to count.',
        'Release the balance. The parent receives ₹80 without cancellation. Nothing has been displayed yet.',
        'Now try await count throws. The outer handler shows a refresh error. The completed balance cannot be cancelled retroactively.'
      ]
    };
  }
  const keep=scope==='inside';
  const correct=guess===(keep?'keep':'cancel');
  return {
    feedback:correct?'Correct. Follow the lifetime of amount.':
      guess==='instant'?'Reconsider. A cancellation request cannot make an unfinished child disappear.':
      keep?'Reconsider. The receipt error was caught while amount was still in scope.':
      'Reconsider. The error leaves the block that owns the pending balance.',
    steps:[
      'Balance is waiting. Receipts fail. The parent observes the error at try await count.',
      ...(keep?[
        'The handler runs inside the scope. It marks receipts unavailable. The balance is still pending.',
        'Release the balance. Awaiting amount yields ₹80. The screen can show a partial summary.'
      ]:[
        'Leaving the block requests cancellation of amount. The fake wakes up, checks cancellation and exits without a value.',
        'Only after the child exits does the outer handler run. The screen shows a refresh error.'
      ])
    ]
  };
}

export function mountFailure(root,save){
  root.innerHTML=`
    <summary>Why did the balance disappear when receipts failed?</summary>
    <p>Conceptual Swift experiment · The screen should still show a valid balance. Instead it shows a refresh error. The server log proves receipts failed. Does that prove the balance failed too?</p>
    <p>Hold the balance reply at ₹80. Fail receipts only after the balance read starts. Start with the outer handler. Change either the first value awaited or the handler location. Assume no external cancellation.</p>
    <label for="failure-scope">Which result should the parent read first?</label>
    <select id="failure-scope"><option value="outside">Receipts · outer catch</option><option value="balance">Balance · outer catch</option><option value="inside">Receipts · inner catch</option></select>
    <p>The server reports a receipt failure while the spinner is still visible. Predict whether the balance can finish. What log would distinguish a slow reply from a delay in reading the error?</p>
    <pre tabindex="0" aria-label="Swift scope sketch"><code></code></pre>
    <label for="failure-guess">What happens to the pending balance?</label>
    <select id="failure-guess"><option value="">Predict before running</option><option value="keep">Can still return ₹80</option><option value="instant">Failure interrupts the current await</option><option value="cancel">Cancelled and joined before catch</option></select>
    <button type="button" class="action-primary" disabled>Run failure</button>
    <p role="status"></p>
    <div hidden>
      <ol></ol>
      <details><summary>Compare the two outer handlers</summary>
        <p>Reset your prediction by changing the first read. Keep the fake receipt failure fixed. Record the first difference between the traces. Did the balance finish, and did the screen display it?</p>
        <p>Log the child failure, the parent receiving the balance and the parent catching the error separately. A gap between the first and last events alone cannot tell you which await was pending.</p>
        <p>Now let either request fail first. A fixed await order can delay either error. If you need completion order, investigate a <a href="#swift/group">throwing task group</a> and plan how to cancel and drain remaining work.</p>
      </details>
      <p>Joining means waiting for the child to finish. A slow child that ignores cancellation can delay the outer handler. The runtime still waits.</p>
      <p>Before opening the tests, sketch both scopes. Run <code>swift test --filter RefreshFailureTests</code> in swift-labs. Record cancelledAtExit at catch, revise your explanation and choose the next event to log. If results differ, share the two fake reads and toolchain version without account data.</p>
      <p>Transfer to a payment confirmation. If both fields must agree, would you still show a partial result? Explain when to revert to an all-or-nothing view. Never turn an unavailable count into zero.</p>
      <a href="https://github.com/swiftlang/swift-evolution/blob/main/proposals/0317-async-let.md">Swift async let scope rules</a>
    </div>`;
  const find=s=>root.querySelector(s);
  const scope=find('#failure-scope'),guess=find('#failure-guess'),run=find('button');
  const output=find('div'),status=find('[role=status]');
  function draw(reveal){
    const declarations='async let amount = balance()\nasync let count = receipts()';
    const reads=scope.value==='balance'?
      'let value = await amount\n  _ = try await count\n  show(value)':
      '_ = try await count\n  show(await amount)';
    find('pre code').textContent=scope.value==='inside'?
      declarations+'\ndo { _ = try await count }\ncatch { markUnavailable() }\nshow(await amount)':
      'do {\n  '+declarations.replace('\n','\n  ')+'\n  '+reads+'\n} catch { showError() }';
    run.disabled=!guess.value;
    status.textContent='';
    output.hidden=!reveal;
    find('ol').replaceChildren();
    if(!reveal)return;
    const result=failureTrace(scope.value,guess.value);
    status.textContent=result.feedback;
    for(const line of result.steps){
      const li=document.createElement('li');
      li.textContent=line;
      find('ol').append(li);
    }
  }
  scope.onchange=()=>{guess.value='';draw(false);save();};
  guess.onchange=()=>{draw(false);save();};
  run.onclick=()=>{draw(true);save();};
  draw(false);
  return {
    snapshot:()=>output.hidden?null:[scope.value,guess.value],
    restore(pair){
      if(!Array.isArray(pair))return;
      scope.value=pair[0];guess.value=pair[1];
      if(!scope.value||!guess.value){this.reset();return;}
      root.open=true;
      draw(true);
    },
    reset(){root.open=false;scope.selectedIndex=0;guess.value='';draw(false);}
  };
}
