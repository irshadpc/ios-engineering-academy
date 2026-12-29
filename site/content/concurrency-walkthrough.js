import {mountFailure} from './refresh-failure.js';
// One deliberately controlled schedule, never a timing or thread simulation.
const cases=['stay','switch','cancel'];
const guesses=['frozen','always','check'];
const key='ios-actors-walkthrough-v1';
export function refreshStory(action){
  if(!cases.includes(action))throw new RangeError('Unknown screen action');
  const changed=action==='switch',cancelled=action==='cancel';
  const ui=changed?'B selected':cancelled?'Closed':'A selected';
  const outcome=changed?'Keep B':cancelled?'Skip display':'Show A';
  return [
    ['Start one refresh','A selected','Running','Not started','Not started',
      'A task is one ongoing job. A thread executes a piece of that job. The screen keeps a handle so it can request cancellation. Simply dropping the handle can leave the task running.',
      'handle = Task { await refresh() }'],
    ['Start two child tasks','A selected','Running','Started','Started',
      'Two async let declarations start independent child tasks. Each can make progress while the other waits. Two plain calls with await, one after the other, would start the second only after the first returned.',
      'async let amount = balance()\nasync let count = receipts()'],
    ['Pause at the join','A selected','Suspended','Waiting','Waiting',
      'Here neither result is ready. Swift saves the local values and where to continue. The thread can run other work. An await marks a possible pause. If a result is already available there may be no pause at all.',
      'let pair = await (amount, count)'],
    ['The screen stays responsive',ui,cancelled?'Cancel requested':'Suspended','Waiting','Returned 3',
      (changed?'The main actor selects B while A waits.':cancelled?'Closing the screen asks the parent and its children to cancel. This fake balance read ignores the request.':'The main actor can still process a tap while the parent waits.')+' The receipt count arrived first. One result is still missing.',
      changed?'selected = "B"':cancelled?'handle?.cancel()':'// Receipt count is ready'],
    ['Resume on the main actor',ui,'Checking','Returned ₹80','Returned 3',
      'Both children finished. The executor can now schedule the next piece of the task on the main actor. The saved local account is A. The current screen may have changed. Check cancellation and identity before publishing, with no await between the check and the write.',
      'guard !Task.isCancelled,\n      selected == original\nelse { return }'],
    [outcome,changed?'B selected':cancelled?'Closed':'₹80 · 3 receipts','Finished','Finished','Finished',
      changed?'A’s reply is valid for A. Showing it on B would be wrong even though every screen update ran on the main actor.':cancelled?'Cancellation did not destroy the running task. The final check kept the late balance off the closed screen.':'The account still matches and the task is active. Both results can be shown together.',
      changed||cancelled?'// No update':'summary = pair']
  ];
}

export function compareStarts(prediction){
  const feedback={
    both:'Reconsider. An await can let other tasks run, but the next line in this task still needs the first call to return.',
    neither:'Reconsider. Starting a child and waiting for its value are separate decisions. The parent can start both before it needs either value.',
    children:'Correct. The two child declarations make both reads eligible to run independently.'
  };
  if(!Object.hasOwn(feedback,prediction))throw new RangeError('Choose a start order');
  return feedback[prediction];
}

export function mountWalkthrough(host){
  host.innerHTML=`<article class="runbook" aria-labelledby="flow-title">
    <small>Swift concurrency · Conceptual walkthrough</small>
    <h2 id="flow-title">Why can I still tap while the app waits?</h2>
    <p>Account A needs a balance and a receipt count. The count arrives first. The balance takes longer. Can you switch accounts safely while the spinner is running?</p>
    <details><summary>New to async and await?</summary>
      <p><code>async</code> says a function can pause. <code>await</code> marks a call where the current task might pause. Calling an async function directly continues the same task. To start independent work, you need a separate task.</p>
      <p>The main actor coordinates UI state. While a refresh is suspended, the main actor can handle a tap. The diagram tracks work and ownership, not physical threads.</p>
    </details>
    <label for="flow-action">While the balance is pending</label>
    <select id="flow-action"><option value="switch">Switch from A to B</option><option value="stay">Stay on A</option><option value="cancel">Close and cancel</option></select>
    <label for="flow-guess">What should the screen do?</label>
    <select id="flow-guess"><option value="">Predict before stepping through</option><option value="frozen">Block taps until both finish</option><option value="always">Always display A’s reply</option><option value="check">Check the screen and task first</option></select>
    <div class="flow-panel" hidden>
      <div aria-live="polite" aria-atomic="true">
        <small class="flow-position"></small>
        <h3></h3>
        <dl aria-label="One refresh and its two children"></dl>
        <pre tabindex="0" aria-label="Swift fragment"><code></code></pre>
        <p class="flow-why"></p>
        <p class="flow-feedback"></p>
      </div>
    </div>
    <div class="flow-nav"><button type="button" disabled>Back</button><button type="button" class="action-primary" disabled>Start trace</button><button type="button">Reset</button></div>
    <div class="flow-more" hidden>
      <section aria-labelledby="starts-title">
        <h3 id="starts-title">Why did the receipt request start late?</h3>
        <p>Two independent reads should overlap. Instead the network log shows the receipt request starting after the balance returns. Is the server slow, or did the app wait to ask?</p>
        <p>Keep A selected. Hold the balance reply in a fake and log entry into each read. Change only how the reads start.</p>
        <pre tabindex="0" aria-label="Consecutive calls"><code>let amount = await balance()
let count = await receipts()</code></pre>
        <pre tabindex="0" aria-label="Child tasks"><code>async let amount = balance()
async let count = receipts()
let pair = await (amount, count)</code></pre>
        <label for="starts-guess">Which version can enter receipts() while balance() is still waiting?</label>
        <select id="starts-guess"><option value="">Predict a trace</option><option value="both">Both versions</option><option value="children">Only async let</option><option value="neither">Neither version</option></select>
        <button type="button" class="action-primary" disabled>Compare starts</button>
        <p role="status"></p>
        <div hidden>
          <dl aria-label="Before releasing the balance">
            <div><dt>Two awaits</dt><dd>Balance waiting · receipts not called</dd></div>
            <div><dt>Two children</dt><dd>Balance waiting · receipts can reply 3</dd></div>
          </dl>
          <p>Release ₹80. Only now can the first version ask for receipts. Both can end at ₹80 and 3 receipts. A final screenshot misses the difference. Overlap permits progress without promising two threads or a speedup.</p>
          <p>Run <code>swift test --filter RefreshFlowTests</code> in swift-labs. Record which read entered before release, revise your diagnosis and name the next log you need. If the request already started, investigate response time with a sanitized trace.</p>
          <p>Now receipts require a token returned by balance. Which line must wait? Defend the extra work of parallel reads or revert to consecutive calls if they depend on each other.</p>
        </div>
      </section>
      <details class="failure-lab"></details>
      <h3>Try to break the rule</h3>
      <p>Change only the screen action and replay. Write the first step where the two traces differ. Which observation rules out a frozen UI? What would you test next?</p>
      <details><summary>What runs under the hood?</summary>
        <p>A task runs in pieces separated by suspensions. An executor schedules runnable pieces. An actor protects its state by running one isolated piece at a time. While one call is suspended, another can enter. This is reentrancy.</p>
        <p>Suspending frees a thread to do other work. Blocking occupies it. A long synchronous decode on the main actor can still freeze scrolling, even inside Task. Move substantial processing to an appropriate worker and measure responsiveness.</p>
      </details>
      <details><summary>Who owns the work?</summary>
        <p>Use an ordinary await for a dependency. Use async let for a fixed pair of independent operations. Use a task group for a changing number of children. Keep an index if display order matters and limit how many requests start at once.</p>
        <p>Structured children must finish before their scope exits. Cancellation asks them to stop. They need to cooperate. A Task you create separately is unstructured. Keep its handle, decide when to cancel it and avoid keeping a screen alive unnecessarily.</p>
      </details>
      <details><summary>Prove it in Swift</summary>
        <p>Build the two reads with controlled replies. Release the count, switch accounts, then release ₹80. Assert no A summary appears on B. Reverse the order. Compare with <code>swift test --filter RefreshFlowTests</code> inside swift-labs. Record your observed result in Demonstrate.</p>
        <p>Now switch A → B → A. Why is account equality insufficient? Add a request ID, then run the <a href="#swift/await">account switch exercise</a>. For two competing writes, open the <a href="#actors/practice">actor lab</a>.</p>
      </details>
    </div>
  </article>`;
  const find=s=>host.querySelector(s);
  const action=find('#flow-action'),guess=find('#flow-guess');
  const [back,next,reset]=host.querySelectorAll('.flow-nav button');
  const prediction=find('#starts-guess'),compare=find('.flow-more section button');
  const feedback=find('.flow-more section [role=status]'),result=find('.flow-more section > div');
  function updateComparison(reveal=false){
    compare.disabled=!prediction.value;
    feedback.textContent=reveal?compareStarts(prediction.value):'';
    result.hidden=!reveal;
  }
  prediction.onchange=()=>{updateComparison();render();};
  compare.onclick=()=>{updateComparison(true);render();};
  const failure=mountFailure(find('.failure-lab'),render);
  let step=-1;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved&&cases.includes(saved.action)&&guesses.includes(saved.guess)&&Number.isInteger(saved.step)&&saved.step>=0&&saved.step<6){
      action.value=saved.action;guess.value=saved.guess;step=saved.step;
      if(step===5)failure.restore(saved.failure);
      if(step===5 && ['both','children','neither'].includes(saved.comparison)){
        prediction.value=saved.comparison;
        updateComparison(true);
      }
    }
  }catch{}
  function render(){
    if(step!==5){failure.reset();prediction.value='';updateComparison();}
    back.disabled=step<=0;
    next.disabled=!guess.value||step===5;
    next.textContent=step<0?'Start trace':step===5?'Finished':'Next step';
    find('.flow-panel').hidden=step<0;
    find('.flow-more').hidden=step!==5;
    try{
      if(step<0)localStorage.removeItem(key);
      else localStorage.setItem(key,JSON.stringify({action:action.value,guess:guess.value,step,failure:failure.snapshot(),comparison:result.hidden?null:prediction.value}));
    }catch{}
    if(step<0)return;
    const [title,screen,parent,balance,receipts,why,code]=refreshStory(action.value)[step];
    find('.flow-position').textContent='Step '+(step+1)+' of 6';
    find('h3').textContent=title;
    const diagram=find('dl');
    diagram.replaceChildren();
    for(const [label,value] of [['Screen',screen],['Refresh',parent],['Balance',balance],['Receipts',receipts]]){
      const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value;row.append(dt,dd);diagram.append(row);
    }
    find('.flow-panel code').textContent=code;
    find('.flow-why').textContent=why;
    find('.flow-feedback').textContent=step!==5?'':({frozen:'Reconsider. A suspended task leaves the main actor available for other events.',always:'Reconsider. A valid result can belong to an old screen.',check:'Correct. Isolation protects access. The final check protects relevance.'})[guess.value];
  }
  action.onchange=()=>{guess.value='';step=-1;render();};
  guess.onchange=()=>{step=-1;render();};
  function move(delta){
    step+=delta;
    render();
    if(step===5)back.focus({preventScroll:true});
    if(step===0)next.focus({preventScroll:true});
    find('.flow-panel').scrollIntoView({block:'start'});
  }
  next.onclick=()=>move(1);
  back.onclick=()=>move(-1);
  reset.onclick=()=>{step=-1;guess.value='';action.selectedIndex=0;render();action.focus();};
  render();
}
