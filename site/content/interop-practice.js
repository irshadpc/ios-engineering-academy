const variants={
  struct:['Swift export fails','Reading is a Swift struct. The @objc method cannot take it directly, so there is no usable new header for this build.'],
  stale:['Client compile fails','The generated header declares labelForPercent:. The typed Objective-C call still asks for progress:. Compare the selector including its colon.'],
  valid:['Shows 50%','The integer crosses the boundary. Swift constructs Reading internally and returns a string the client can display.'],
  range:['Shows Invalid','101 is a valid integer. Only the formatter knows it is outside the allowed progress range.']
};
export function predictBridge(variant,guess){
  if(!Object.hasOwn(variants,variant)||!Object.values(variants).some(([value])=>value===guess))
    throw new RangeError('Choose a fixture and a prediction');
  const [outcome,why]=variants[variant];
  return {outcome,why,correct:guess===outcome};
}

export function mountInterop(host){
  host.innerHTML=`<section class="balance-case" aria-label="Receipt bridge">
    <h3>The checkout screen lost its progress label</h3>
    <p>After a Swift migration, an Objective-C client fails to build. Should you change the Swift parameter or the client call?</p>
    <p>Conceptual replay · The client imports ReceiptKit-Swift.h. The Swift NSObject subclass exports a class method as <code>labelForPercent:</code>. It formats 0 through 100 and returns “Invalid” outside that range.</p>
    <label for="bridge-case">Choose a build</label>
    <select id="bridge-case">
      <option value="stale">Int · old selector · 50</option>
      <option value="valid">Int · current selector · 50</option>
      <option value="struct">Reading struct · current · 50</option>
      <option value="range">Int · current selector · 101</option>
    </select>
    <p>Objective-C call</p><code class="bridge-call" style="overflow-wrap:anywhere;white-space:normal"></code>
    <p>Write down what you expected, what you observed and the smallest change that could disprove your diagnosis.</p>
    <label for="bridge-guess">Predict the first failure or output</label>
    <select id="bridge-guess"><option value="">Choose a prediction</option>${Object.values(variants).map(([label])=>`<option>${label}</option>`).join('')}</select>
    <button type="button" disabled>Trace build</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="bridge-review" hidden>
      <h4>Try the real client on macOS</h4>
      <p>First write a small adapter with an integer parameter and an explicit Objective-C selector. Keep Reading inside Swift. Then run <code>bash tests/check_interop.sh</code> from the repository root with Xcode tools.</p>
      <p>Compare the printed header declaration with the call in swift-labs/Interop/Client.m. Record one compiler diagnostic and the successful output. Which observation changed your explanation? Select the next build to isolate one variable.</p>
      <p>Transfer to a shipped framework. An older app still calls progress:. Would you retain a forwarding method or require a coordinated upgrade? If the old client fails, restore the compatible build and share the two signatures, synthetic input and toolchain version with the framework owner. A working selector alone says nothing about UI thread safety.</p>
    </div>
  </section>`;
  const [fixture,guess]=host.querySelectorAll('select');
  const button=host.querySelector('button'),output=host.querySelector('[aria-live]'),review=host.querySelector('.bridge-review');
  function reset(){
    host.querySelector('.bridge-call').textContent='[ACAReceipt '+(fixture.value==='stale'?'progress':'labelForPercent')+':'+(fixture.value==='range'?101:50)+']';
    output.replaceChildren();
    review.hidden=true;
    button.disabled=!guess.value;
  }
  fixture.onchange=()=>{guess.value='';reset();};
  guess.onchange=reset;
  button.onclick=()=>{
    const {outcome,why,correct}=predictBridge(fixture.value,guess.value);
    const heading=document.createElement('strong');
    heading.textContent=(correct?'Correct. ':'Reconsider. ')+outcome+'.';
    output.replaceChildren(heading,' '+why);
    review.hidden=false;
  };
  reset();
  return ()=>{fixture.selectedIndex=guess.selectedIndex=0;reset();};
}
