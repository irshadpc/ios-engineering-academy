import {mountDeadline} from './retry-deadline.js';
// Conceptual read-only retry model. Deterministic fixtures ignore task cancellation.
export function readRetryOutcome(scenario,policy){
  if(!['success','twice','status','terminal','entry','first','wait','second'].includes(scenario)||!['unchecked','checked'].includes(policy))throw new RangeError('Unknown read retry experiment');
  let calls=0,waits=0,cancelled=scenario==='entry';
  const trace=[];
  const finish=outcome=>({calls,waits,outcome,trace:[...trace,'Return: '+outcome]});
  const check=()=>{if(cancelled&&policy==='checked'){trace.push('Task cancellation observed');return true;}return false;};
  const call=(result,cancelDuring)=>{calls++;trace.push('GET balance, account A · attempt '+calls);if(cancelDuring){cancelled=true;trace.push('Cancellation requested during request; fixture still returns');}trace.push('Transport result: '+result);};
  if(cancelled)trace.push('Task cancelled before entry');
  if(check())return finish('taskCancelled');
  const first=scenario==='status'?'http503':scenario==='terminal'?'transportCancelled':scenario==='first'?'response':'timeout';
  call(first,scenario==='first');
  if(check())return finish('taskCancelled');
  if(first!=='timeout')return finish(first);
  waits++;trace.push('Wait using injected delay');
  if(scenario==='wait'){cancelled=true;trace.push('Cancellation requested during wait; fixture returns normally');}
  if(check())return finish('taskCancelled');
  const second=scenario==='twice'?'timeout':'response';
  call(second,scenario==='second');
  if(check())return finish('taskCancelled');
  return finish(second);
}
export const retryChallenge=Object.freeze({
  command:'cd swift-labs && swift test --filter RetryingBalanceTransportTests',
  starter:'swift-labs/Sources/AcademyCore/RetryingBalanceTransport.swift',
  tests:'swift-labs/Tests/AcademyCoreTests/RetryingBalanceTransportTests.swift',
  guide:'docs/RETRYING_BALANCE.md'
});
const labels={response:'HTTP 200 response',timeout:'Timeout error',http503:'HTTP 503 response',transportCancelled:'Transport cancellation error',taskCancelled:'Task cancellation error'};
const link=path=>'https://github.com/irshadpc/ios-engineering-academy/blob/main/'+path;
export function mountReadRetry(host){
  host.innerHTML=`<section class="card read-retry-lab" aria-labelledby="read-retry-title">
    <h2 id="read-retry-title">A dismissed balance screen issues another GET</h2>
    <p>A read-only balance fetch times out. The retry delay ignores task cancellation. Expected: once cancellation is observed, no second request or late value. In the first and second GET cancellation fixtures, the transport still returns a late success. Is an attempt limit enough? Hold the fixture fixed and change only the cancellation checks.</p>
    <form>
      <p><label for="read-retry-scenario">Controlled fixture</label><select id="read-retry-scenario" name="scenario"><option value="wait">Cancel during retry wait</option><option value="success">Timeout then success</option><option value="twice">Two timeouts</option><option value="status">HTTP 503 response</option><option value="terminal">Transport cancellation error</option><option value="entry">Cancelled before entry</option><option value="first">Cancel on first GET</option><option value="second">Cancel on second GET</option></select></p>
      <p><label for="read-retry-policy">Timeout-only retry (max 2 GETs)</label><select id="read-retry-policy" name="policy"><option value="unchecked">No task checks</option><option value="checked">Check cancellation</option></select></p>
      <p><label for="read-retry-calls">Predict GET count</label><select id="read-retry-calls" name="calls" required><option value="">Choose count</option><option>0</option><option>1</option><option>2</option></select></p>
      <p><label for="read-retry-prediction">Predict returned result</label><select id="read-retry-prediction" name="prediction" required><option value="">Choose result</option>${Object.entries(labels).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')}</select></p>
      <div class="read-retry-actions"><button type="submit">Run read retry experiment</button><button type="reset">Reset read retry experiment</button></div>
    </form>
    <div id="read-retry-output" hidden>
      <h3>Observed request trace</h3><ol id="read-retry-trace"></ol>
      <p id="read-retry-counts"></p><p id="read-retry-result" role="status"></p>
      <p>Record expected and observed calls, wait count and terminal result. Change only the cancellation policy, then transfer to a late response on the second GET. Distinguish transport errors from HTTP responses. Why would an additional retry layer violate the total attempt budget?</p>
      <h3>Reproduce with native Swift</h3>
      <p><a href="${link(retryChallenge.starter)}">Open Swift starter</a> · <a href="${link(retryChallenge.tests)}">Inspect native tests</a></p>
      <pre><code>${retryChallenge.command.replaceAll('&','&amp;')}</code></pre>
      <p>Expect intentional starter failures. Compare the fixture's calls and cancellation checkpoints to the trace, try your repair, then <a href="${link(retryChallenge.guide)}">review the guide</a>. If blocked, share only the synthetic gate sequence and Swift version. Record real evidence in <a href="#http/demonstrate">Demonstrate</a>.</p>
    </div>
    <small>Conceptual JavaScript model of a bounded read retry, not URLSession or timing. Checks are cooperative, not atomic with dispatch. HTTP 503 is passed through by this narrow policy; a separate status policy needs a deadline and server guidance. Never reuse this policy for a payment POST.</small>
  </section>`;
  const form=host.querySelector('form'),{scenario,policy,calls,prediction}=form.elements;
  const output=host.querySelector('#read-retry-output'),trace=host.querySelector('#read-retry-trace'),result=host.querySelector('#read-retry-result');
  const transfer=document.createElement('div');transfer.className='deadline-transfer';transfer.hidden=true;host.append(transfer);
  const resetDeadline=mountDeadline(transfer);
  function clear(){output.hidden=true;trace.replaceChildren();result.textContent='';transfer.hidden=true;resetDeadline();}
  function change(){calls.value='';prediction.value='';clear();}
  for(const f of [scenario,policy])f.addEventListener('change',change);
  for(const f of [calls,prediction])f.addEventListener('change',clear);
  form.addEventListener('reset',clear);
  form.addEventListener('submit',e=>{
    e.preventDefault();if(calls.value===''||!prediction.value)return;
    const m=readRetryOutcome(scenario.value,policy.value);trace.replaceChildren();
    for(const step of m.trace){const li=document.createElement('li');li.textContent=step;trace.append(li);}
    host.querySelector('#read-retry-counts').textContent='GETs: '+m.calls+' · Waits: '+m.waits+' · '+labels[m.outcome];
    result.textContent=(Number(calls.value)===m.calls&&prediction.value===m.outcome?'Prediction matched. ':'Prediction differed. ')+(m.outcome==='taskCancelled'?'The cancellation checkpoint stops work or discards a late result.':scenario.value==='wait'?'Without a fresh check, the completed delay permits a second GET despite cancellation.':m.outcome==='http503'?'A returned HTTP status is not a thrown timeout.':m.outcome==='timeout'?'The second timeout is terminal; the budget is exhausted.':m.outcome==='transportCancelled'?'A transport cancellation error is terminal.':'Inspect the trace for the exact cancellation and response boundary.');
    output.hidden=false;transfer.hidden=false;
  });
  return ()=>{form.reset();clear();};
}
