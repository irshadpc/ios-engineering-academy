// Fictional profiling records, not observations from an iPhone.
// Compare a single controlled pair; a threshold crossing is a signal to confirm, not proof.
const baseline=Object.freeze({device:'Test iPhone A',os:'Same test OS',build:'Release',workload:'200 synthetic receipts',condition:'Normal thermal state',seconds:30,hitches:4});
const candidate=(changes)=>Object.freeze({...baseline,...changes});
export const tracePairs=Object.freeze({
  regression:candidate({hitches:9}),
  duration:candidate({seconds:60,hitches:8}),
  workload:candidate({workload:'800 synthetic receipts',hitches:9}),
  improvement:candidate({hitches:2})
});
const controls=['device','os','build','workload','condition','seconds'];
const labels={device:'Device',os:'OS',build:'Build mode',workload:'Workload',condition:'Thermal state',seconds:'Capture length',hitches:'Observed hitches (fixture)'};
export function inspectTracePair(key){
  if(!Object.hasOwn(tracePairs,key))throw new RangeError('Unknown trace pair');
  const after=tracePairs[key],differences=controls.filter(field=>baseline[field]!==after[field]);
  const delta=after.hitches-baseline.hitches;
  return {before:baseline,after,differences,delta,decision:differences.length?'rerun':delta>=3?'confirm-regression':'no-trigger'};
}
const feedback={
  rerun:'The comparison changes a control. Repeat with that control matched before applying the threshold; do not attribute the count difference to the code change.',
  'confirm-regression':'The matched fixture crosses the agreed threshold. Repeat the matched capture and inspect the trace before recommending rollback.',
  'no-trigger':'This matched pair does not cross the threshold. Repeat representative captures before declaring the change safe.'
};
export function mountPerformanceEvidence(host){
  host.innerHTML=`<section class="card performance-evidence" aria-labelledby="performance-evidence-title">
    <h2 id="performance-evidence-title">Would this trace justify a rollback?</h2>
    <p>A receipt-list release appears to hitch more often. Your team agreed to investigate an increase of at least 3 hitches in matched 30-second captures. Which evidence supports that signal?</p>
    <p><small>Fictional trace records. The threshold is an exercise rule, not an Apple metric or production benchmark.</small></p>
    <form>
      <label for="evidence-case">Trace pair</label>
      <select id="evidence-case" name="pair"><option value="regression">Pair A</option><option value="duration">Pair B</option><option value="workload">Pair C</option><option value="improvement">Pair D</option></select>
      <div class="performance-pair" id="performance-pair" aria-label="Before and after trace metadata"></div>
      <label for="evidence-prediction">Your decision</label>
      <select id="evidence-prediction" name="prediction" required><option value="">Choose a decision</option><option value="confirm-regression">Confirm threshold crossing</option><option value="rerun">Rerun with matched controls</option><option value="no-trigger">No threshold crossing</option></select>
      <div class="actions"><button type="submit">Inspect evidence</button><button type="reset">Reset comparison</button></div>
    </form>
    <p id="performance-evidence-status" role="status" aria-atomic="true">Choose a decision before checking.</p>
    <div id="performance-evidence-output" hidden>
      <p id="performance-evidence-detail"></p>
      <h3>Reflect and transfer</h3>
      <p>In your evidence field below, record your expected and observed decision, the differing control (if any), and the smallest repeat experiment that could disprove your explanation. Change only capture duration or workload in a fresh pair and predict again.</p>
      <p>For real evidence, attach a sanitized trace reference, device and OS, build, workload, duration, conditions, metric and sample count. Record variability across repeats and the next action; escalate missing instrumentation with a minimal reproduction. This exercise never records evidence automatically.</p>
    </div>
  </section>`;
  const form=host.querySelector('form'),{pair,prediction}=form.elements, cards=host.querySelector('#performance-pair');
  const status=host.querySelector('#performance-evidence-status'),output=host.querySelector('#performance-evidence-output'),detail=host.querySelector('#performance-evidence-detail');
  function clear(){output.hidden=true;detail.textContent='';status.textContent='Choose a decision before checking.';}
  function update(){
    const {before,after}=inspectTracePair(pair.value);
    // All displayed values are fixed fixture constants; no untrusted text is interpolated.
    cards.innerHTML=[['Before',before],['After',after]].map(([title,record])=>`<section class="performance-capture"><h3>${title}</h3><dl>${Object.entries(labels).map(([field,label])=>`<div><dt>${label}</dt><dd>${record[field]}${field==='seconds'?' s':''}</dd></div>`).join('')}</dl></section>`).join('');
    prediction.value='';clear();
  }
  pair.addEventListener('change',update);prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{event.preventDefault();pair.value='regression';update();});
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!form.checkValidity())return;
    const result=inspectTracePair(pair.value);
    status.textContent=(prediction.value===result.decision?'Decision matches. ':'Reconsider. ')+feedback[result.decision];
    detail.textContent='Count difference: '+(result.delta>0?'+':'')+result.delta+'. '+(result.differences.length?'Unmatched: '+result.differences.map(f=>labels[f]).join(', ')+'. Threshold not applicable.':'Listed controls match. Exercise threshold: +3 hitches per matched 30 seconds.');
    output.hidden=false;
  });
  update();
}
