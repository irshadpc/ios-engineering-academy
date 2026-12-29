import {lessonArt,swiftMark} from '../content/lesson-art.js';
import {lessonHref,validSection,sectionLabel,lessonSections,labHref} from './search.js';
import {copyOnWrite} from './copy-on-write.js';
import {reviewGroups} from './review.js';

// Evidence is local, learner-recorded, and distinct from authored/planned topics.
export function homeSummary(data, state, roleId, now=Date.now()) {
  const role = data.roles.find(r => r.id === roleId) || data.roles[0];
  const path = data.lessons.filter(l => role.focus.includes(l.module));
  const nextRoleLesson = path.find(l => !state[l.id]?.evidence);
  const last = data.lessons.find(l => l.id === state.lastLesson);
  const resume = last || nextRoleLesson || path[0] || data.lessons[0];
  const pathRecorded = path.filter(l => state[l.id]?.evidence).length;
  const outsidePath = !!last&&!role.focus.includes(last.module);
  // Keep exactly the learner's saved position. Offer a separate continuation
  // only when the current lesson has evidence or is outside the selected path.
  const pathContinuation = last && nextRoleLesson && nextRoleLesson.id!==last.id &&
    (outsidePath || !!state[last.id]?.evidence) ? nextRoleLesson : undefined;
  // Recall is independent of role focus and recorded lesson evidence.
  const {due} = reviewGroups(data.lessons,state,now);
  return {
    role, resume, nextRoleLesson, pathContinuation, pathTotal:path.length, pathRecorded,
    dueReviewCount:due.length, nextDueReview:due[0]?.lesson,
    pathComplete:path.length>0 && pathRecorded===path.length,
    outsidePath,
    resumeSection: validSection(last ? state.lastSection : undefined), resumed: !!last,
    completed: data.lessons.filter(l => state[l.id]?.evidence).length,
    total: data.lessons.length,
    modules: data.modules.filter(m => role.focus.includes(m.id)).map(m => {
      const availableTopics = m.topics.filter(t => t.lesson && data.lessons.some(l => l.id === t.lesson));
      const plannedTopics = m.topics.filter(t => !availableTopics.includes(t));
      const recorded = availableTopics.filter(t => state[t.lesson]?.evidence).length;
      const next = availableTopics.find(t => !state[t.lesson]?.evidence) || availableTopics[0];
      const previewLesson = next && data.lessons.find(l => l.id === next.lesson);
      return {...m, availableTopics, plannedTopics, authored: availableTopics.length, recorded, previewLesson};
    })
  };
}

// Keep mechanism previews derived from authored curriculum, and lab links from its actual registry.
function moduleCard(m, state, labs, esc) {
  const preview = m.previewLesson;
  const lab = preview && labs.find(l => l.lesson === preview.id);
  return `<article class="card home-module" aria-labelledby="module-${esc(m.id)}-title">
    <div class="module-label">Module ${esc(m.id)}</div>
    <h3 id="module-${esc(m.id)}-title">${esc(m.title)}</h3>
    <div class="home-module-progress"><span><strong>${m.recorded} of ${m.authored}</strong> authored lessons with evidence</span>
      ${m.authored ? `<progress value="${m.recorded}" max="${m.authored}" aria-label="${esc(m.title)} evidence"></progress>` : ''}
    </div>
    ${preview?.mentalModel?.length ? `<figure class="module-mechanism">
      <div class="artboard">${lessonArt(preview.id)}</div>
      <details class="mechanism-steps"><summary>Trace the mechanism</summary>
      <ol>${preview.mentalModel.map(step=>`<li>${esc(step)}</li>`).join('')}</ol></details>
      ${lab ? `<a class="module-lab-link" href="${esc(labHref(lab))}">${esc(lab.title)}</a>` : ''}
    </figure>` : ''}
    ${m.availableTopics.length ? `<ul class="module-lessons" aria-label="Available lessons">${m.availableTopics.map(t=>`<li><a href="#${esc(t.lesson)}"><span>${esc(t.title)}</span><span class="home-recorded">${state[t.lesson]?.evidence ? 'Evidence saved' : 'No evidence yet'}</span></a></li>`).join('')}</ul>` : '<p class="muted">No authored lessons yet.</p>'}
    ${m.plannedTopics.length ? `<details class="module-roadmap"><summary>${m.plannedTopics.length} planned topic${m.plannedTopics.length===1?'':'s'}</summary><ul>${m.plannedTopics.map(t=>`<li>${esc(t.title)} · planned</li>`).join('')}</ul></details>` : ''}
  </article>`;
}

export function renderHome(main, data, state, roleId, esc, labs = [], investigation = null, revision = null) {
  const {role, resume, resumeSection, resumed, completed, total, modules, pathContinuation, pathTotal, pathRecorded, outsidePath, pathComplete, dueReviewCount, nextDueReview} = homeSummary(data, state, roleId);
  main.innerHTML = `
    <div class="academy-home">
      <div class="home-heading"><h1>${esc(data.title)}</h1></div>
      <div class="home-workspace">
        <section class="home-resume card" aria-labelledby="resume-title">
          <div class="lesson-intro">
            <div><p class="home-kicker">Swift / iOS</p>
              <p class="lesson-lead">${resumed?'Pick up where you left off.':'Learn Swift by tracing what changes.'}</p>
            </div>
            <div class="hero-art">${swiftMark}</div>
          </div>
          <div class="lesson-entry">
          <p class="home-kicker">${resumed ? 'Continue learning' : pathComplete ? 'Revisit your path' : 'Start learning'} · Module ${esc(resume.module)}</p>
          <h2 id="resume-title">${esc(resume.title)}</h2>
          <p class="home-objective">${resumed ? esc(sectionLabel(resumeSection)) + ' · Section ' + (lessonSections.indexOf(resumeSection)+1) + ' of ' + lessonSections.length : esc(resume.objectives[0])}</p>
          <a class="action-primary" href="${esc(lessonHref(resume.id,resumeSection))}">${resumed ? 'Resume lesson' : pathComplete ? 'Revisit lesson' : 'Start lesson'} →</a>
          ${outsidePath ? '<small>Last visited lesson is outside your selected path.</small>' : ''}
          ${pathContinuation ? `<a class="action-secondary home-path-next" href="#${esc(pathContinuation.id)}"><span>Next lesson without recorded evidence</span><strong>${esc(pathContinuation.title)} →</strong></a>` : ''}
          </div>
        </section>
        <section class="home-preview card" aria-labelledby="preview-title">
          <p class="home-kicker">Quick practice · Copy-on-write</p>
          <h2 id="preview-title">Which array changes?</h2>
          <pre><code><b>var</b> copy = original
copy.<em>append</em>(<strong>250</strong>)</code></pre>
          <div class="home-arrays" aria-label="Array values before or after the append">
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
            <div class="home-preview-actions"><button type="reset" class="home-reset">Reset preview</button><a class="home-practice" href="#playground">All labs →</a></div>
          </form>
          <small>Conceptual JavaScript model, not native Swift execution.</small>
        </section>
        <section class="home-progress card" aria-label="Your progress">
          <div class="home-evidence">
            <h2>Your progress</h2>
            <div><strong>${completed} of ${total}</strong> lessons with recorded evidence</div>
            <progress value="${completed}" max="${total}" aria-label="Lessons with learner-recorded evidence"></progress>
            <div class="path-meter" aria-hidden="true">${modules.flatMap(m=>m.availableTopics.map(t=>`<span class="${state[t.lesson]?.evidence?'saved':t.lesson===resume.id?'current':''}"></span>`)).join('')}</div>
            <small>${pathRecorded} of ${pathTotal} lessons in your selected path have recorded evidence. Saved locally. Evidence is self-reported.</small>
          </div>
          ${revision ? `<nav class="home-revision" aria-label="Swift revision">
            <small>Swift revision · Topic ${revision.number} of ${revision.total}</small>
            <a href="#swift/${esc(revision.current.id)}"><span>Resume</span><strong>${esc(revision.current.title)}</strong></a>
            ${revision.next ? `<a class="home-revision-next" href="#swift/${esc(revision.next.id)}"><span>Next</span><strong>${esc(revision.next.title)}</strong></a>` : ''}
          </nav>` : ''}
          <div class="home-shortcuts">
            ${revision ? '' : '<a href="#swift" class="action-secondary">Swift revision</a>'}
            <a href="#review">Review queue</a>
            ${nextDueReview ? `<a class="action-secondary" href="#review/${esc(nextDueReview.id)}" aria-label="Recall ${esc(nextDueReview.title)}, ${dueReviewCount} due">Recall next · ${dueReviewCount} due</a>` : ''}
            <a href="#diagnostic">Diagnostic</a><a href="#projects">Projects</a>
            ${investigation ? `<a class="action-secondary home-investigation" href="${esc(investigation.href)}">${esc(investigation.label)} · ${esc(investigation.detail)}</a>` : ''}
          </div>
        </section>
      </div>
      <section class="home-modules" aria-labelledby="modules-title">
        <h2 id="modules-title">${esc(role.title)} path</h2>
        <p>${esc(role.evidence)}</p>
        <div class="module-grid">${modules.map(m => moduleCard(m, state, labs, esc)).join('')}</div>
      </section>
    </div>`;
  const form = main.querySelector('.home-predict');
  const original = main.querySelector('#home-original');
  const copy = main.querySelector('#home-copy');
  const result = main.querySelector('#home-result');
  function reveal(target) {
    const values = copyOnWrite(target);
    copy.classList.toggle('changed',target==='copy');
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
