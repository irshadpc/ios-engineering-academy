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

export function mountDispatch(host){
  host.innerHTML=`<section class="dispatch-case" aria-labelledby="dispatch-lab">
    <h3 id="dispatch-lab">Why did the exported receipt change?</h3>
    <p>The preview calls the formatter directly. The exporter passes the same value into a generic function. Predict the export before changing the protocol.</p>
    <label for="dispatch-contract">Where is label() declared?</label>
    <select id="dispatch-contract"><option value="extension">Extension only</option><option value="required">Protocol requirement</option></select>
    <label for="dispatch-custom">Receipt formatter</label>
    <select id="dispatch-custom"><option value="own">Defines label()</option><option value="default">Uses the default</option></select>
    <small>Conceptual replay · Swift source</small>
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
    </div>
  </section>`;
  const [contract,formatter]=host.querySelectorAll('select');
  const source=host.querySelector('pre code'),output=host.querySelector('.dispatch-output');
  const review=host.querySelector('.dispatch-review');
  function prepare(){
    const method='func label() -> String';
    source.textContent=[
      'protocol Format {',...(contract.value==='required'?['  '+method]:[]),'}',
      'extension Format {','  '+method+' { "Standard" }','}',
      'struct Receipt: Format {',...(formatter.value==='own'?['  '+method+' { "Business" }']:[]),'}',
      'func export<T: Format>(_ x: T) -> String {','  x.label()','}'
    ].join('\n');
    output.replaceChildren();
    review.hidden=true;
  }
  contract.onchange=formatter.onchange=prepare;
  const guesses=['Standard','Business'];
  host.querySelectorAll('button').forEach((button,index)=>button.onclick=()=>{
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
  });
  function reset(){contract.selectedIndex=formatter.selectedIndex=0;prepare();}
  reset();
  return reset;
}
