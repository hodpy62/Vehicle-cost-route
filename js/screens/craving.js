/* =========================================================================
   craving.js — log a craving in under 10 seconds
   Pick a trigger, rate 1–10, optional note. Fast by design.
   ========================================================================= */

import { html, raw, icons, escapeHtml, toast } from '../ui.js';
import { state, TRIGGERS } from '../state.js';

// `from` lets emergency mode return the user to where they came from.
let selectedTrigger = '';

function render(ctx) {
  selectedTrigger = '';
  const chips = TRIGGERS.map((t) =>
    `<button type="button" class="option" data-trigger="${escapeHtml(t)}">${escapeHtml(t)}</button>`
  ).join('');

  return html`
    <div class="screen">
      <div class="screen-head">
        <button class="back-btn" data-back aria-label="Back">${raw(icons.back)}</button>
        <div>
          <h2 class="serif">Log a craving</h2>
          <div class="sub">Quick and honest — this is just data.</div>
        </div>
      </div>

      <div class="stack">
        <div class="field">
          <label>What triggered it?</label>
          <div class="options">${raw(chips)}</div>
        </div>

        <div class="field">
          <label for="intensity">How strong is it?</label>
          <div class="slider-wrap">
            <input type="range" id="intensity" min="1" max="10" value="5" data-intensity />
            <output data-intensity-out>5</output>
          </div>
          <div class="slider-scale"><span>1 · faint</span><span>10 · overwhelming</span></div>
        </div>

        <div class="field">
          <label for="note">Note <span class="opt">(optional)</span></label>
          <textarea id="note" data-note placeholder="Where are you, who's around, what's the urge tied to?"></textarea>
        </div>

        <button class="btn btn-primary" data-save>${raw(icons.check)} Save craving</button>
        <p class="identity-note">Noticing a craving without acting on it is the skill itself. Cravings rise, peak, and fall.</p>
      </div>
    </div>`;
}

function mount(ctx) {
  const root = ctx.root;
  const backTo = ctx.params?.from || 'dashboard';

  root.querySelectorAll('[data-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-trigger]').forEach((o) => o.classList.toggle('selected', o === btn));
      selectedTrigger = btn.dataset.trigger;
    });
  });

  const slider = root.querySelector('[data-intensity]');
  const out = root.querySelector('[data-intensity-out]');
  slider.addEventListener('input', () => { out.textContent = slider.value; });

  root.querySelector('[data-back]').addEventListener('click', () => ctx.navigate(backTo));

  root.querySelector('[data-save]').addEventListener('click', () => {
    if (!selectedTrigger) return toast('Pick a trigger — even "other" or "habit" counts.');
    state.logCraving({
      trigger: selectedTrigger,
      intensity: slider.value,
      note: root.querySelector('[data-note]').value,
    });
    toast('Craving logged. That was a strong move.');
    ctx.navigate(backTo);
  });
}

export const craving = { render, mount };
