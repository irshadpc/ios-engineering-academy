// A local preparation worksheet, not a peer assessment or verified evidence.
const MAX_DRAFT=1800;
export function defenseDraft(state,rubric){
  const record=state.defenseDraft;
  return Object.fromEntries(rubric.map(({id})=>[id,typeof record?.[id]==='string'?record[id].slice(0,MAX_DRAFT):'']));
}
export function updateDefenseDraft(rubric,entries){
  return defenseDraft({defenseDraft:entries},rubric);
}
export function draftedDimensions(draft,rubric){
  return rubric.filter(({id})=>typeof draft[id]==='string'&&draft[id].trim()).length;
}
export function defenseMarkup(rubric,state,esc){
  const draft=defenseDraft(state,rubric);
  return `<section class="card defense-workspace" aria-labelledby="defense-title">
    <h2 id="defense-title" tabindex="-1">Prepare your architecture defense</h2>
    <p>Write a claim, cite a reproducible artifact or test, and name a limitation for each dimension. Use synthetic references only; never include secrets or customer data.</p>
    <p class="defense-count" id="defense-count" role="status">${draftedDimensions(draft,rubric)} of ${rubric.length} dimensions drafted (not scored)</p>
    <form id="defense-form">
      <div class="defense-fields">${rubric.map(({id,title,prompt})=>`<div class="defense-field"><label for="defense-${esc(id)}">${esc(title)}</label><p id="defense-${esc(id)}-hint">${esc(prompt)}</p><textarea id="defense-${esc(id)}" name="${esc(id)}" maxlength="${MAX_DRAFT}" rows="4" aria-describedby="defense-${esc(id)}-hint">${esc(draft[id])}</textarea></div>`).join('')}</div>
      <button type="submit" id="save-defense">Save defense draft</button><p id="defense-save-status" role="status"></p>
    </form>
    <div class="defense-review"><h3>Independent review</h3><p>Ask another engineer to assess each dimension on the 0–4 scale: 0 missing or incorrect, 1 assertion only, 2 partial support, 3 sound with evidence, 4 sound with evidence and limitations defended. The capstone gate is at least 16/20 and no critical defect. This worksheet does not assign a score or mark the milestone complete.</p><p>Saved drafts are local to this browser. Save before leaving the milestone.</p></div>
  </section>`;
}
export function mountDefense(main,rubric,state,onSave){
  const form=main.querySelector('#defense-form');
  const values=()=>updateDefenseDraft(rubric,Object.fromEntries(rubric.map(({id})=>[id,form.elements.namedItem(id).value])));
  form.oninput=()=>{
    main.querySelector('#defense-count').textContent=`${draftedDimensions(values(),rubric)} of ${rubric.length} dimensions drafted (not scored)`;
    main.querySelector('#defense-save-status').textContent='Unsaved changes.';
  };
  form.onsubmit=event=>{
    event.preventDefault();state.defenseDraft=values();
    main.querySelector('#defense-save-status').textContent=onSave()?'Defense draft saved on this browser.':'Kept for this session; browser storage unavailable.';
  };
}
