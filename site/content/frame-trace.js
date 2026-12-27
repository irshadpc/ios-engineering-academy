// Six synthetic serial-work samples per variant; NOT measured hitches or FPS.
export const frameTraceProfiles=Object.freeze({
  steady:Object.freeze([12,12,12,12,12,12]),
  burst:Object.freeze([8,8,8,8,8,32])
});
export function summarizeFrameTrace(hz,samples){
  if(![60,120].includes(hz)||!Array.isArray(samples)||!samples.length||!samples.every(n=>Number.isFinite(n)&&n>=0&&n<=100))throw new RangeError('Invalid synthetic trace');
  const interval=1000/hz;
  const overIndices=samples.flatMap((n,i)=>n>interval?[i+1]:[]);
  return {interval,count:samples.length,mean:samples.reduce((s,n)=>s+n,0)/samples.length,maximum:Math.max(...samples),overCount:overIndices.length,overIndices};
}
export function compareFrameTraces(hz){
  const steady=summarizeFrameTrace(hz,frameTraceProfiles.steady),burst=summarizeFrameTrace(hz,frameTraceProfiles.burst);
  const winner=steady.overCount===burst.overCount?'same':steady.overCount>burst.overCount?'steady':'burst';
  return {steady,burst,winner};
}
export function mountFrameTrace(host){
  host.innerHTML=`<section class="card frame-trace-lab" aria-labelledby="frame-trace-title">
    <h2 id="frame-trace-title">Two averages, different scrolling symptoms</h2>
    <p>A receipt list feels uneven after a change, even though the average work time is unchanged. Does average alone explain the regression? Predict which synthetic trace contains more samples above one nominal interval.</p>
    <dl class="frame-trace-input"><div><dt>Steady · six samples (ms)</dt><dd>${frameTraceProfiles.steady.join(', ')}</dd></div><div><dt>Burst · six samples (ms)</dt><dd>${frameTraceProfiles.burst.join(', ')}</dd></div></dl>
    <form>
      <label for="trace-hz">Nominal refresh rate</label><select id="trace-hz" name="hz" aria-describedby="trace-threshold"><option value="60">60 Hz</option><option value="120">120 Hz</option></select>
      <p id="trace-threshold"></p>
      <label for="trace-prediction">Which has more above-interval samples?</label><select id="trace-prediction" name="prediction" aria-describedby="trace-threshold" required><option value="">Choose prediction</option><option value="steady">Steady</option><option value="burst">Burst</option><option value="same">Same count</option></select>
      <div class="http-actions"><button type="submit">Compare trace samples</button><button type="reset">Reset trace</button></div>
    </form>
    <p id="trace-status" role="status" aria-atomic="true">Choose a prediction, then compare.</p>
    <div id="trace-output" hidden>
      <p id="trace-interval"></p>
      <div class="frame-trace-grid" id="trace-metrics"></div>
      <p>Record the expected and observed counts and the exact sample positions. Change only the nominal rate to 120 Hz (or back to 60 Hz), predict again, then explain why the ordering changes. Which explanation does that falsify?</p>
      <h3>Native Swift challenge</h3>
      <p>Change the constraint: each sample now has its own interval. Use the <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/docs/FRAME_TRACE.md">variable-interval challenge guide</a>, <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/swift-labs/Sources/AcademyCore/FrameTrace.swift">Swift starter</a> and <a href="https://github.com/irshadpc/ios-engineering-academy/blob/main/swift-labs/Tests/AcademyCoreTests/FrameTraceTests.swift">native XCTest cases</a>. Predict the result before running; compare exact positions, including equality and invalid input. No device measurement is performed.</p>
      <p><strong>Independent transfer.</strong> Replace one 32 ms burst with 12 ms; predict how the mean and above-interval count change before calculating. On an authorized test device, capture a real scrolling trace using Apple’s <a href="https://developer.apple.com/documentation/xcode/improving-app-responsiveness/">Animation Hitches profiling guidance</a>, compare identical inputs, device, OS and build configuration, and inspect the work associated with a delayed update. Report trace evidence and the smallest next experiment in <a href="#performance/demonstrate">Demonstrate</a>. Do not infer actual dropped frames from this arithmetic alone.</p>
      <p>For a production rollout, compare observed hitch metrics across representative devices and refresh conditions. Agree on a rollback threshold before a change; if evidence is missing, share a minimal reproducible scrolling case and sanitized trace.</p>
    </div>
    <small>Synthetic nominal interval comparison, not a measured benchmark. Real deadlines and scheduling may differ; six samples are not enough to estimate production tail percentiles.</small>
  </section>`;
  const form=host.querySelector('form'),{hz,prediction}=form.elements;
  const output=host.querySelector('#trace-output'),status=host.querySelector('#trace-status'),metrics=host.querySelector('#trace-metrics');
  function clear(){output.hidden=true;metrics.replaceChildren();status.textContent='Choose a prediction, then compare.';}
  function updateThreshold(){
    const rate=Number(hz.value);
    host.querySelector('#trace-threshold').textContent='Compare each sample with '+(1000/rate).toFixed(2)+' ms (1000 ÷ '+rate+').';
  }
  function changeRate(){prediction.value='';updateThreshold();clear();}
  hz.addEventListener('change',changeRate);
  prediction.addEventListener('change',clear);
  form.addEventListener('reset',event=>{event.preventDefault();hz.value='60';changeRate();});
  updateThreshold();
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!prediction.value)return;
    const {steady,burst,winner}=compareFrameTraces(Number(hz.value));
    metrics.replaceChildren();
    host.querySelector('#trace-interval').textContent='Nominal interval: '+steady.interval.toFixed(2)+' ms';
    for(const [label,model,samples] of [['Steady',steady,frameTraceProfiles.steady],['Burst',burst,frameTraceProfiles.burst]]){
      const card=document.createElement('section');card.className='frame-trace-card';
      const heading=document.createElement('h3');heading.textContent=label;card.append(heading);
      const summary=document.createElement('p');summary.className='frame-trace-summary';summary.textContent=`Mean ${model.mean.toFixed(1)} ms · Max ${model.maximum} ms · ${model.overCount} of ${model.count} above`;card.append(summary);
      const list=document.createElement('ol');
      samples.forEach((value,i)=>{const li=document.createElement('li');li.textContent=value+' ms · '+(model.overIndices.includes(i+1)?'Above interval':'Within interval');list.append(li);});
      card.append(list);metrics.append(card);
    }
    status.textContent=(prediction.value===winner?'Prediction matched. ':'Prediction differed. ')+(winner==='burst'?'Burst has more above-interval samples, even with the same mean.':'Steady has more above-interval samples at this rate, even though Burst has the largest individual sample.');
    output.hidden=false;
  });
}
