import {copyOnWrite} from './copy-on-write.js';

// Evidence is local, learner-recorded, and distinct from authored/planned topics.
export function homeSummary(data, state, roleId) {
  const role = data.roles.find(r => r.id === roleId) || data.roles[0];
  const resume = data.lessons.find(l => l.id === state.lastLesson)
    || data.lessons.find(l => !state[l.id]?.evidence) || data.lessons[0];
  return {
    role, resume, resumed: data.lessons.some(l => l.id === state.lastLesson),
    completed: data.lessons.filter(l => state[l.id]?.evidence).length,
    total: data.lessons.length,
    modules: data.modules.filter(m => role.focus.includes(m.id)).map(m => ({
      ...m,
      authored: m.topics.filter(t => t.lesson).length,
      recorded: m.topics.filter(t => t.lesson && state[t.lesson]?.evidence).length
    }))
  };
}

export function renderHome(main, data, state, roleId, esc) {
  const {role, resume, resumed, completed, total, modules} = homeSummary(data, state, roleId);
  main.innerHTML = `
    <div class="academy-home">
      <div class="home-heading"><h1>Learn iOS engineering</h1><p>Build confidence in Swift, one mechanism at a time.</p></div>
      <div class="home-workspace">
        <section class="home-resume card" aria-labelledby="resume-title">
          <p class="home-kicker">${resumed ? 'Continue learning' : 'Start learning'} · Module ${esc(resume.module)}</p>
          <h2 id="resume-title">${esc(resume.title)}</h2>
          <p>${esc(resume.definition)}</p>
          <a class="action-primary" href="#${esc(resume.id)}">${resumed ? 'Resume lesson' : 'Start lesson'} →</a>
          <div class="home-evidence">
            <div><strong>${completed} of ${total}</strong> lessons with recorded evidence</div>
            <progress value="${completed}" max="${total}" aria-label="Lessons with learner-recorded evidence"></progress>
            <small>Saved in this browser; not a mastery certification.</small>
          </div>
          <div class="home-shortcuts">
            <a href="#review">Review</a><a href="#diagnostic">Diagnostic</a><a href="#projects">Projects</a>
          </div>
        </section>
        <section class="home-preview card" aria-labelledby="preview-title">
          <p class="home-kicker">Try Swift concepts · Copy-on-write</p>
          <h2 id="preview-title">Which array changes?</h2>
          <p>Two Swift array values begin with the same elements. Predict what happens when we append to the copy.</p>
          <pre><code>var copy = original
copy.append(250)</code></pre>
          <div class="home-arrays" aria-label="Illustrative array values">
            <div><span>original</span><code id="home-original">[1250, 500]</code></div>
            <div><span>copy</span><code id="home-copy">[1250, 500]</code></div>
          </div>
          <form class="home-predict">
            <fieldset><legend>Which contains 250?</legend>
              <div class="home-options">
                <button type="submit" value="copy">Only copy</button>
                <button type="submit" value="both">Both</button>
              </div>
            </fieldset>
            <p id="home-result" role="status" aria-atomic="true">Choose a prediction to reveal the result.</p>
            <button type="reset" class="home-reset">Reset preview</button>
          </form>
          <small>Conceptual JavaScript model, not native Swift execution.</small>
          <a class="home-practice" href="#playground">Explore all playground labs →</a>
        </section>
      </div>
      <section class="home-modules" aria-labelledby="modules-title">
        <h2 id="modules-title">${esc(role.title)} path</h2>
        <p>${esc(role.evidence)}</p>
        <div class="grid">${modules.map(m => `<article class="card module-card home-module">
          <h3>${esc(m.title)}</h3>
          <div class="home-module-progress"><span>${m.recorded}/${m.authored} authored lessons with evidence</span>
            ${m.authored ? `<progress value="${m.recorded}" max="${m.authored}" aria-label="${esc(m.title)} evidence"></progress>` : ''}
          </div>
          ${m.topics.map(t=>t.lesson ? `<p><a href="#${esc(t.lesson)}">${esc(t.title)}${state[t.lesson]?.evidence ? ' <span class="home-recorded">· Evidence saved</span>' : ''}</a></p>` : `<p class="muted">${esc(t.title)} · planned</p>`).join('')}
        </article>`).join('')}</div>
      </section>
    </div>`;
  const form = main.querySelector('.home-predict');
  const original = main.querySelector('#home-original');
  const copy = main.querySelector('#home-copy');
  const result = main.querySelector('#home-result');
  function reveal(target) {
    const values = copyOnWrite(target);
    original.textContent = '[' + values.original.join(', ') + ']';
    copy.textContent = '[' + values.copy.join(', ') + ']';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!event.submitter) return;
    reveal('copy');
    result.textContent = (event.submitter.value === 'copy' ? 'Correct. ' : 'Not quite. ') +
      'Only the copy contains 250. Array value semantics keep the original unchanged.';
  });
  form.addEventListener('reset', () => {
    reveal('neither');
    result.textContent = 'Choose a prediction to reveal the result.';
  });
}
