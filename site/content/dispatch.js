// Scope: one unconstrained protocol extension and a direct struct conformance.
export function dispatchTrace(contract,custom,guess){
  if(!['extension','required'].includes(contract)||typeof custom!=='boolean'||!['Standard','Business'].includes(guess))
    throw new RangeError('Choose a contract, formatter and prediction');
  const direct=custom?'Business':'Standard';
  const constrained=contract==='required'?direct:'Standard';
  return {calls:[direct,constrained,constrained],expected:constrained,matched:guess===constrained};
}

export function dispatchFeedback(contract,custom,guess){
  const trace=dispatchTrace(contract,custom,guess);
  const reason=!custom
    ? 'No concrete method exists, so the extension default supplies direct, generic and existential calls.'
    : contract==='required'
      ? 'label() is a protocol requirement. The conformance witness supplies the custom implementation to generic and existential callers.'
      : 'label() exists only in the extension. A generic or existential caller knows Format, not the concrete Receipt member, so it uses the extension implementation.';
  const nextExperiment=contract==='extension'&&custom
    ? 'Add label() to the protocol requirements, rebuild, and compare all three call sites.'
    : contract==='required'&&custom
      ? 'Remove Receipt.label(), rebuild, and compare the default witness at all three call sites.'
      : 'Add a custom Receipt.label(), then compare direct, generic and existential calls.';
  return {...trace,reason,nextExperiment};
}

// Compile-time counterfactual after removing the shared extension default.
// This is a rule-based teaching model; the Swift package remains the authority.
export function dispatchBreakTrace(contract,custom,guess){
  if(!['extension','required'].includes(contract)||typeof custom!=='boolean'||!['direct-only','all','none','conformance-error'].includes(guess))
    throw new RangeError('Choose a contract, implementation and compile prediction');
  const direct=custom;
  const generic=contract==='required'&&custom;
  const existential=contract==='required'&&custom;
  const calls=[direct,generic,existential];
  const expected=contract==='required'&&!custom?'conformance-error':direct&&!generic?'direct-only':direct?'all':'none';
  return {calls,expected,matched:guess===expected};
}

export function mountDispatch(host){
  host.innerHTML=`<section class="dispatch-case" aria-labelledby="dispatch-lab">
    <h3 id="dispatch-lab">Why did the exported receipt change?</h3>
    <p>The preview calls the formatter directly. The exporter passes the same value into a generic function. Predict the export before changing the protocol.</p>
    <label for="dispatch-contract">Where is label() declared?</label>
    <select id="dispatch-contract"><option value="extension">Extension only</option><option value="required">Protocol requirement</option></select>
    <label for="dispatch-custom">Receipt formatter</label>
    <select id="dispatch-custom"><option value="own">Defines label()</option><option value="default">Uses the default</option></select>
    <small>Conceptual replay · compare with the Swift tests below</small>
    <pre><code></code></pre>
    <p>What does export(Receipt()) return?</p>
    <div class="snapshot-actions"><button type="button">Predict Standard</button><button type="button">Predict Business</button></div>
    <div class="dispatch-output" aria-live="polite" aria-atomic="true"></div>
    <div hidden class="dispatch-review">
      <p>Change only the declaration. Record which calls changed and explain why. Now remove the struct method. Does a requirement alone guarantee a custom label?</p>
      <p>Run the same comparisons from the repository root.</p>
      <code>swift test --package-path swift-labs --filter ProtocolDispatchTests</code>
      <p>For a required tax disclosure, decide whether a default is safe. If every formatter must make a choice, remove the default and build all conformers before release. Keep the previous exporter available until sample outputs agree.</p>
      <a href="#swift/generic">Review generic type constraints →</a>
      <section class="dispatch-break" aria-labelledby="dispatch-break-title">
        <h4 id="dispatch-break-title">Break the contract · remove the default implementation</h4>
        <p>Assume the extension body is deleted. Predict which call sites still compile for this Receipt. This is a compile-time thought experiment, not a compiler run.</p>
        <div class="snapshot-actions"><button type="button" data-break="direct-only">Only direct call</button><button type="button" data-break="all">All three calls</button><button type="button" data-break="none">None</button><button type="button" data-break="conformance-error">Conformance fails</button></div>
        <p class="dispatch-break-output" role="status" aria-live="polite"></p>
        <button type="button" class="dispatch-break-reset">Try the break test again</button>
      </section>
    </div>
  </section>`;
  const [contract,formatter]=host.querySelectorAll('select');
  const source=host.querySelector('pre code'),output=host.querySelector('.dispatch-output');
  const review=host.querySelector('.dispatch-review');
  const breakOutput=host.querySelector('.dispatch-break-output');
  function prepare(){
    const method='func label() -> String';
    source.textContent=[
      'protocol Format {',...(contract.value==='required'?['  '+method]:[]),'}',
      'extension Format {','  '+method+' { "Standard" }','}',
      'struct Receipt: Format {',...(formatter.value==='own'?['  '+method+' { "Business" }']:[]),'}',
      'func export<T: Format>(_ x: T) -> String {','  x.label()','}'
    ].join('\n');
    output.replaceChildren();review.hidden=true;breakOutput.textContent='';
  }
  contract.onchange=formatter.onchange=prepare;
  const guesses=['Standard','Business'];
  host.querySelectorAll('.snapshot-actions button:not([data-break])').forEach((button,index)=>button.onclick=()=>{
    const custom=formatter.value==='own';
    const result=dispatchFeedback(contract.value,custom,guesses[index]);
    const feedback=document.createElement('p');
    feedback.textContent=(result.matched?'Correct. ':'Reconsider. ')+
      'Expected export result: '+result.expected+'. '+result.reason;
    const rows=document.createElement('dl');
    ['Direct · Receipt().label()','Generic · export(Receipt())','Existential · (Receipt() as any Format).label()'].forEach((title,i)=>{
      const name=document.createElement('dt'),value=document.createElement('dd');
      name.textContent=title;
      value.textContent=result.calls[i];
      rows.append(name,value);
    });
    const experiment=document.createElement('p');
    experiment.textContent='Next falsifiable experiment: '+result.nextExperiment;
    output.replaceChildren(feedback,rows,experiment);
    review.hidden=false;
    host.querySelectorAll('[data-break]').forEach(b=>b.disabled=false);
  });
  host.querySelectorAll('[data-break]').forEach(button=>button.onclick=()=>{
    const result=dispatchBreakTrace(contract.value,formatter.value==='own',button.dataset.break);
    const explanation=result.expected==='all'
      ?'The requirement remains in the protocol. Receipt supplies its witness, so the generic and existential calls remain valid.'
      :result.expected==='direct-only'
        ?'The protocol does not require label(). Receipt can call its own method, but a generic constraint and existential value of Format do not promise that member.'
        :result.expected==='conformance-error'
        ?'The protocol still requires label(), but Receipt provides no witness and the default was removed. The conformance itself is invalid, so there is no well-formed program in which to compare direct, generic or existential calls.'
        :'Receipt has no implementation, and the deleted extension no longer supplies one. None of these call sites can use label().';
    breakOutput.textContent=(result.matched?'Correct. ':'Not quite. ')+explanation;
  });
  host.querySelector('.dispatch-break-reset').onclick=()=>{breakOutput.textContent='';host.querySelectorAll('[data-break]').forEach(b=>b.disabled=false);};
  function reset(){contract.selectedIndex=formatter.selectedIndex=0;prepare();}
  reset();
  return reset;
}
