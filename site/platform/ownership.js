import {mountObservationTransfer} from '../content/observation-lab.js';
// A one-shot queue owns the callback. The screen never owns that callback.
export function receiptOutcome(capture, queued) {
  const aliveAfterDismissal = queued && capture === 'strong';
  const callback = !queued ? 'none' : capture === 'none' ? 'independent' : capture === 'unowned' ? (queued ? 'trap' : 'none') :
    aliveAfterDismissal ? 'refresh' : 'skipped';
  return {aliveAfterDismissal, callback};
}

export function mountOwnership(host) {
  host.innerHTML = `<section class="lab" aria-labelledby="arc-lab-title">
    <h2 id="arc-lab-title">Will the receipt screen deinitialize?</h2>
    <p>A navigation stack owns a receipt screen. A separate queue can hold a one-shot callback. Dismissing the screen removes the stack’s reference. Assume there are no other owners.</p>
    <form>
      <p><label for="arc-capture">Callback capture</label>
      <select id="arc-capture" name="capture">
        <option value="strong">Strong self capture</option>
        <option value="weak">Weak self capture</option>
        <option value="unowned">Unowned self capture</option>
        <option value="none">No capture of self</option>
      </select></p>
      <p><label><input type="checkbox" name="queued" checked> Queue the callback before dismissal</label></p>
      <p><label for="arc-prediction">Your prediction: what happens at dismissal?</label>
      <select id="arc-prediction" name="prediction" required>
        <option value="">Choose a prediction</option>
        <option value="deinit">Screen deinitializes</option>
        <option value="alive">Screen is still alive</option>
      </select></p>
      <button type="submit">Reveal outcome</button>
      <button type="reset">Reset</button>
    </form>
    <p role="status" id="arc-result"></p>
    <p><small>Conceptual model, not Swift execution. A queued callback can extend a lifetime without making a retain cycle. This model has no cycle because the screen does not own the callback.</small></p>
  </section>`;
  const transfer=document.createElement('div'); transfer.className='observation-transfer'; transfer.hidden=true; host.append(transfer);
  const resetTransfer=mountObservationTransfer(transfer);
  const form = host.querySelector('form');
  const result = host.querySelector('#arc-result');
  const {capture, queued, prediction} = form.elements;
  const clear = () => { result.textContent = ''; transfer.hidden=true; resetTransfer(); };
  for (const field of [capture, queued]) field.addEventListener('change', () => {
    prediction.value = '';
    clear();
  });
  prediction.addEventListener('change', clear);
  form.addEventListener('reset', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!prediction.value) return;
    const {aliveAfterDismissal, callback} = receiptOutcome(capture.value, queued.checked);
    const correct = (prediction.value === 'alive') === aliveAfterDismissal;
    const detail = {
      none: 'No callback was queued and nothing else owns the screen. It deinitializes at dismissal.',
      independent: 'The screen deinitializes at dismissal. The callback can log a copied receipt ID but cannot refresh the screen.',
      refresh: 'The queued callback keeps the screen alive and can refresh it after dismissal. The screen deinitializes when the queue releases the last owning callback.',
      skipped: 'The screen deinitializes at dismissal. The callback still runs, but weak self is nil, so it skips the refresh.',
      trap: 'The screen deinitializes at dismissal because unowned does not retain it. If the queued callback later reads self, the program traps: the lifetime assumption was false.'
    }[callback];
    result.textContent = (correct ? 'Correct. ' : 'Not quite. ') + detail;
    transfer.hidden=false;
  });
}
