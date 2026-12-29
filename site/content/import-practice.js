// Conceptual replay of the synthetic fixtures in RecordImportTests.swift.
export function importTrace(writer,row,guess){
  if(!['Receipt','Refund'].includes(writer)||!['42','bad'].includes(row)||!['compile','decode','write'].includes(guess))
    throw new RangeError('Choose a writer, row and prediction');
  const stage=writer!=='Receipt'?'compile':row==='bad'?'decode':'write';
  return {stage,matched:guess===stage,attempted:stage==='compile'?0:2,saved:stage==='write'?[17,42]:[]};
}

export function mountImport(host){
  const associated=host.closest('.revision').querySelector('#revision-topic').value==='associated';
  host.innerHTML=`<section class="balance-case" aria-label="Import experiment">
    <h3>Why is the receipt inbox empty?</h3>
    <p>Conceptual Swift replay · The importer converts text to Receipt values with integer IDs. The writer saves the whole batch only after every row decodes. A Refund also has an integer ID.</p>
    <p>Start with row 17. Choose a writer and a second row. Before running, write down what you expect to be saved and which single change would disprove your explanation.</p>
    <label for="import-writer">Writer accepts</label>
    <select id="import-writer"><option>Refund</option><option>Receipt</option></select>
    <label for="import-row">Second row</label>
    <select id="import-row"><option value="bad">bad</option><option value="42">42</option></select>
    <label for="import-guess">Predict the outcome</label>
    <select id="import-guess"><option value="">Choose a prediction</option><option value="compile">Compiler rejects call</option><option value="decode">Decoding fails</option><option value="write">Both rows saved</option></select>
    <button type="button" disabled>Run import</button>
    <div aria-live="polite" aria-atomic="true"></div>
    <div class="balance-review" hidden>
      <h4>Build the Swift version</h4>
      <p>Give Importer and Writer an associated type named Record. Write a function generic over I and W. Connect them with <code>where I.Record == W.Record</code>. Decode with throwing map before calling the writer.</p>
      <p>Change only the writer, then only row two. Record the first failing stage and saved IDs each time. Which observation made you revise your diagnosis?</p>
      <code style="overflow-wrap:anywhere;white-space:normal">swift test --package-path swift-labs --filter RecordImportTests</code>
      <p>From the repository root, enable the deliberately invalid call. Expect a compiler diagnostic naming Receipt and Refund.</p>
      <code style="overflow-wrap:anywhere;white-space:normal">swiftc -typecheck -D MISMATCH swift-labs/Tests/AcademyCoreTests/RecordImportTests.swift</code>
      <p>Transfer to a million rows. Staging everything costs memory. If batches commit separately, how will you prevent duplicates after a retry? If stuck, share the two synthetic rows, both record types and the diagnostic with the importer owner.</p>
      <a href="#swift/${associated?'generic':'associated'}">Review ${associated?'generics':'associated types'} →</a>
    </div>
  </section>`;
  const [writer,row,guess]=host.querySelectorAll('select');
  const button=host.querySelector('button'),output=host.querySelector('[aria-live]'),review=host.querySelector('.balance-review');
  function clear(){
    output.replaceChildren();
    review.hidden=true;
    button.disabled=!guess.value;
  }
  writer.onchange=row.onchange=()=>{guess.value='';clear();};
  guess.onchange=clear;
  button.onclick=()=>{
    const result=importTrace(writer.value,row.value,guess.value);
    const reason={
      compile:'Swift rejects the call before reading any rows. Receipt and Refund are distinct types even with identical fields.',
      decode:'The types agree. Row two cannot become an integer, so the throwing map stops before the writer runs.',
      write:'The record types agree and both IDs decode. The writer receives the complete batch.'
    }[result.stage];
    const trace=document.createElement('ol');
    for(const line of ['Receipt → '+writer.value,'Rows attempted · '+result.attempted,'Saved IDs · '+(result.saved.join(', ')||'none')]){
      const item=document.createElement('li');
      item.textContent=line;
      trace.append(item);
    }
    const message=document.createElement('p');
    message.textContent=(result.matched?'Correct. ':'Reconsider. ')+reason;
    output.replaceChildren(trace,message);
    review.hidden=false;
  };
  return ()=>{writer.selectedIndex=row.selectedIndex=guess.selectedIndex=0;clear();};
}
