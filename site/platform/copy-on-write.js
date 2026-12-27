import {mountBufferTransfer} from '../content/buffer-lab.js';
// Two Array values in a conceptual Swift copy-on-write model.
// Storage labels are illustrative, never addresses, allocation counts, or timing.
export function copyOnWrite(target) {
  if (!['neither', 'original', 'copy'].includes(target)) {
    throw new RangeError('Unknown mutation target');
  }
  const shared = Object.freeze([1250, 500]);
  const changed = target === 'neither' ? shared : Object.freeze([...shared, 250]);
  return {
    original: target === 'original' ? changed : shared,
    copy: target === 'copy' ? changed : shared,
    sharedAfter: target === 'neither'
  };
}

export function mountCopyOnWrite(host) {
  host.innerHTML = `<section class="lab" aria-labelledby="cow-title">
    <h2 id="cow-title">Which Swift array changes?</h2>
    <p>Start with <code>original = [1250, 500]</code> and <code>copy = original</code>. The numbers are fictional minor units. In this model the two array values initially share backing storage.</p>
    <form>
      <p><label for="cow-target">Where should 250 be appended?</label>
      <select id="cow-target" name="target">
        <option value="copy">Append to the copy</option>
        <option value="original">Append to the original</option>
        <option value="neither">Do not append</option>
      </select></p>
      <p><label for="cow-prediction">Predict which values will contain 250</label>
      <select id="cow-prediction" name="prediction" required>
        <option value="">Choose a prediction</option>
        <option value="copy">Only the copy</option>
        <option value="original">Only the original</option>
        <option value="neither">Neither</option>
        <option value="both">Both</option>
      </select></p>
      <button type="submit">Reveal array values</button>
      <button type="reset">Reset</button>
    </form>
    <p id="cow-result" role="status" aria-atomic="true"></p>
    <p><small>This is a JavaScript illustration. Swift guarantees independent Array value behavior here, not exact allocation counts, addresses, or timing.</small></p>
  </section>`;
  const transfer=document.createElement('div');transfer.className='buffer-transfer';transfer.hidden=true;host.append(transfer);
  const resetTransfer=mountBufferTransfer(transfer);
  const form = host.querySelector('form');
  const result = host.querySelector('#cow-result');
  const {target, prediction} = form.elements;
  const clear = () => { result.textContent = ''; transfer.hidden=true; resetTransfer(); };
  target.addEventListener('change', () => { prediction.value = ''; clear(); });
  prediction.addEventListener('change', clear);
  form.addEventListener('reset', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!prediction.value) return;
    const {original, copy, sharedAfter} = copyOnWrite(target.value);
    const actual = original.length === 3 ? 'original' : copy.length === 3 ? 'copy' : 'neither';
    result.textContent = (prediction.value === actual ? 'Correct. ' : 'Not quite. ') +
      `Original: [${original.join(', ')}]. Copy: [${copy.join(', ')}]. ` +
      (sharedAfter ? 'No mutation: the model still shows shared storage.' :
        'Only the appended-to value changes. The model shows separate storage.');
    transfer.hidden=false;
  });
}
