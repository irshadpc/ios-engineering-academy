import {frameBudget} from '../platform/engine.js';
import {mountFrameTrace} from './frame-trace.js';

// Deliberately serial, synthetic workload: no measurement or scheduling claims.
export function frameOutcome(hz,app,other){
  if(![60,120].includes(hz)||![app,other].every(n=>Number.isFinite(n)&&n>=0&&n<=100))throw new RangeError('Choose a supported interval and durations from 0 to 100 ms');
  const total=app+other,{budget,over}=frameBudget(hz,total);
  return {budget,total,app,other,over,remaining:budget-total,scale:Math.max(budget,total)};
}
export function mountFrame(host){
  host.innerHTML=`<section class="lab frame-lab" aria-labelledby="frame-title">
    <h2 id="frame-title">Will the frame fit?</h2>
    <p>Compare a simplified serial workload against one nominal display interval. Predict whether application work plus other illustrative work fits.</p>
    <form>
      <label for="frame-hz">Nominal refresh rate</label><select id="frame-hz" name="hz"><option value="60">60 Hz</option><option value="120">120 Hz</option></select>
      <label for="frame-app">Application work (ms)</label><input id="frame-app" name="app" type="number" min="0" max="100" step="0.1" value="12" required>
      <label for="frame-other">Other work allowance (ms)</label><input id="frame-other" name="other" type="number" min="0" max="100" step="0.1" value="3" required>
      <label for="frame-prediction">Predict the total</label><select id="frame-prediction" name="prediction" required><option value="">Choose a prediction</option><option value="fits">Fits nominal interval</option><option value="over">Exceeds nominal interval</option></select>
      <div class="http-actions"><button type="submit">Compare frame budget</button><button type="reset">Reset</button></div>
    </form>
    <div id="frame-output" hidden>
      <h3>Interval versus workload</h3>
      <div class="frame-comparison" aria-hidden="true">
        <div class="frame-line"><span>Nominal interval</span><div class="frame-track"><div class="frame-limit"></div></div></div>
        <div class="frame-line"><span>Illustrative work</span><div class="frame-track"><div class="frame-app"></div><div class="frame-other"></div></div></div>
        <div class="frame-legend"><span>Application (blue)</span><span>Other work (gray)</span></div>
      </div>
      <dl class="frame-metrics"><div><dt>Nominal interval</dt><dd id="frame-budget"></dd></div><div><dt>Application work</dt><dd id="frame-app-time"></dd></div><div><dt>Other allowance</dt><dd id="frame-other-time"></dd></div><div><dt>Total workload</dt><dd id="frame-total"></dd></div><div><dt id="frame-margin-label"></dt><dd id="frame-margin"></dd></div></dl>
    </div>
    <p id="frame-result" role="status" aria-atomic="true"></p>
    <small>Conceptual arithmetic, not measured device performance. Real work may overlap and the display rate may vary; fitting this nominal interval does not guarantee a frame arrives on time. Measure actual work on a representative device.</small>
  </section>`;
  const form=host.querySelector('form'),{hz,app,other,prediction}=form.elements;
  const output=host.querySelector('#frame-output'),result=host.querySelector('#frame-result');
  const set=(id,value)=>host.querySelector('#'+id).textContent=value;
  const ms=n=>n.toFixed(2)+' ms';
  function clear(){output.hidden=true;result.textContent='';}
  function change(){prediction.value='';clear();}
  for(const field of [hz,app,other])field.addEventListener('input',change);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{event.preventDefault();hz.value='60';app.value='12';other.value='3';change();});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.checkValidity())return;
    const model=frameOutcome(Number(hz.value),app.valueAsNumber,other.valueAsNumber);
    for(const [selector,value] of [['.frame-limit',model.budget],['.frame-app',model.app],['.frame-other',model.other]])host.querySelector(selector).style.width=(100*value/model.scale)+'%';
    set('frame-budget',ms(model.budget));set('frame-app-time',ms(model.app));set('frame-other-time',ms(model.other));set('frame-total',ms(model.total));
    set('frame-margin-label',model.over?'Over by':'Nominal slack');set('frame-margin',ms(Math.abs(model.remaining)));
    const expected=model.over?'over':'fits';
    result.textContent=(prediction.value===expected?'Correct. ':'Not quite. ')+(model.over?'Total exceeds the nominal interval. Reduce serial work or reassess the deadline.':'Total fits the nominal interval in this model, not a guarantee of on-time rendering.');
    output.hidden=false;
  });
  change();
  const transfer=document.createElement('div');host.append(transfer);mountFrameTrace(transfer);
}
