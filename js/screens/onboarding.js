/* =========================================================================
   onboarding.js — first launch flow
   Three calm questions: behaviour, reason, last use.
   ========================================================================= */

import { html, raw, icons, escapeHtml, nowLocalInput, toast } from '../ui.js';
import { state, BEHAVIOURS, REASONS } from '../state.js';

// Local working draft for the onboarding session.
const draft = { behaviourName: '', reasonForQuitting: '', lastUseDateTime: '' };
let step = 0; // 0 welcome, 1 behaviour, 2 reason, 3 last use

function optionChips(values, selected, custom) {
  const chips = values.map((v) => {
    const isOther = v.toLowerCase() === 'other';
    const isSel = !isOther && selected === v;
    return `<button type="button" class="option ${isSel ? 'selected' : ''}" data-val="${escapeHtml(v)}">${escapeHtml(v)}</button>`;
  }).join('');
  // Custom text input revealed when "Other" / a non-listed value is in play.
  const showCustom = custom !== undefined;
  return `
    <div class="options">${chips}</div>
    <div class="field" style="margin-top:14px; ${showCustom ? '' : 'display:none'}" data-custom-wrap>
      <input type="text" data-custom placeholder="Type your own…" value="${escapeHtml(custom || '')}" />
    </div>`;
}

function render() {
  const dots = [0, 1, 2, 3].map((i) => `<span class="dot ${i <= step ? 'active' : ''}"></span>`).join('');

  let inner = '';
  if (step === 0) {
    inner = html`
      <div class="onb-welcome">
        <div class="mark">${raw(icons.anchor)}</div>
        <h1 class="serif">Welcome to Anchor</h1>
        <p class="lead">A calm, private space to help you reduce or quit an unwanted behaviour — one honest day at a time.</p>
        <p class="muted" style="font-size:0.88rem; margin-bottom:26px">This is a self-support tool. Everything stays on your device. There are no accounts and no judgement here.</p>
        <button class="btn btn-primary" data-next>Begin</button>
        <p class="identity-note" style="margin-top:18px">You are building evidence that change is possible.</p>
      </div>`;
  } else if (step === 1) {
    const isCustom = draft.behaviourName && !BEHAVIOURS.includes(draft.behaviourName);
    inner = html`
      <span class="eyebrow">Question 1 of 3</span>
      <h1 class="serif">What are you trying to stop or reduce?</h1>
      <p class="lead">Naming it clearly is the first act of taking control.</p>
      ${raw(optionChips(BEHAVIOURS, draft.behaviourName, isCustom ? draft.behaviourName : undefined))}
      <div class="btn-row section-gap">
        <button class="btn btn-soft" data-back>Back</button>
        <button class="btn btn-primary" data-next>Continue</button>
      </div>`;
  } else if (step === 2) {
    const isCustom = draft.reasonForQuitting && !REASONS.includes(draft.reasonForQuitting);
    inner = html`
      <span class="eyebrow">Question 2 of 3</span>
      <h1 class="serif">What is your main reason for quitting?</h1>
      <p class="lead">In a hard moment, this is what you will come back to.</p>
      ${raw(optionChips(REASONS, draft.reasonForQuitting, isCustom ? draft.reasonForQuitting : undefined))}
      <div class="btn-row section-gap">
        <button class="btn btn-soft" data-back>Back</button>
        <button class="btn btn-primary" data-next>Continue</button>
      </div>`;
  } else {
    inner = html`
      <span class="eyebrow">Question 3 of 3</span>
      <h1 class="serif">When was your last use?</h1>
      <p class="lead">We'll start your run timer from here. If you're not sure, your best estimate is fine.</p>
      <div class="field">
        <label for="lastUse">Date &amp; time of last use</label>
        <input type="datetime-local" id="lastUse" data-lastuse max="${nowLocalInput()}" value="${draft.lastUseDateTime || nowLocalInput()}" />
        <p class="hint">Choosing now is perfectly valid — every run starts somewhere.</p>
      </div>
      <div class="btn-row section-gap">
        <button class="btn btn-soft" data-back>Back</button>
        <button class="btn btn-primary" data-finish>Start my run</button>
      </div>`;
  }

  return html`
    <div class="screen onb">
      <div class="onb-progress">${raw(dots)}</div>
      ${raw(inner)}
    </div>`;
}

function mount(ctx) {
  const root = ctx.root;

  function rerender() {
    root.innerHTML = render();
    mount(ctx);
  }

  // Option chip selection
  root.querySelectorAll('.option').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.val;
      const customWrap = root.querySelector('[data-custom-wrap]');
      const customInput = root.querySelector('[data-custom]');
      if (val.toLowerCase() === 'other') {
        customWrap.style.display = '';
        root.querySelectorAll('.option').forEach((o) => o.classList.remove('selected'));
        customInput?.focus();
        // value comes from the custom input on continue
        if (step === 1) draft.behaviourName = customInput.value || '';
        else draft.reasonForQuitting = customInput.value || '';
        return;
      }
      root.querySelectorAll('.option').forEach((o) => o.classList.toggle('selected', o === btn));
      if (customWrap) customWrap.style.display = 'none';
      if (step === 1) draft.behaviourName = val;
      else draft.reasonForQuitting = val;
    });
  });

  root.querySelector('[data-custom]')?.addEventListener('input', (e) => {
    if (step === 1) draft.behaviourName = e.target.value;
    else draft.reasonForQuitting = e.target.value;
  });

  root.querySelector('[data-lastuse]')?.addEventListener('input', (e) => {
    draft.lastUseDateTime = e.target.value;
  });

  root.querySelector('[data-next]')?.addEventListener('click', () => {
    if (step === 1 && !draft.behaviourName.trim()) return toast('Please choose or type a behaviour.');
    if (step === 2 && !draft.reasonForQuitting.trim()) return toast('Please choose or type a reason.');
    step += 1;
    rerender();
  });

  root.querySelector('[data-back]')?.addEventListener('click', () => {
    step = Math.max(0, step - 1);
    rerender();
  });

  root.querySelector('[data-finish]')?.addEventListener('click', () => {
    const val = root.querySelector('[data-lastuse]').value || nowLocalInput();
    draft.lastUseDateTime = val;
    state.createProfile({
      behaviourName: draft.behaviourName,
      reasonForQuitting: draft.reasonForQuitting,
      lastUseDateTime: draft.lastUseDateTime,
    });
    toast('Your run has begun. Welcome aboard.');
    ctx.navigate('dashboard');
  });
}

export const onboarding = { render, mount };
