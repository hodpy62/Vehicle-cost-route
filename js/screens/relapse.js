/* =========================================================================
   relapse.js — calm, anti-shame relapse analysis
   Frames relapse as data. Resets the run but preserves all history + stats.
   ========================================================================= */

import { html, raw, icons, escapeHtml, humanDuration, toast } from '../ui.js';
import { state, TRIGGERS } from '../state.js';

let selectedTrigger = '';
let phase = 'form'; // 'form' | 'done'

function render(ctx) {
  if (phase === 'done') return renderDone(ctx);

  selectedTrigger = '';
  const chips = TRIGGERS.map((t) =>
    `<button type="button" class="option" data-trigger="${escapeHtml(t)}">${escapeHtml(t)}</button>`
  ).join('');

  return html`
    <div class="screen">
      <div class="screen-head">
        <button class="back-btn" data-back aria-label="Back">${raw(icons.back)}</button>
        <div>
          <h2 class="serif">Log a relapse</h2>
          <div class="sub">No blame — we're just gathering information.</div>
        </div>
      </div>

      <div class="support-panel" style="margin-bottom:var(--sp-4)">
        <div class="headline">This is a moment, not the whole story.</div>
        <p>Your personal best, successful days, and recovery percentage are all kept. Answer only what you can — even a few words help you spot the pattern next time.</p>
      </div>

      <div class="stack">
        <div class="field">
          <label>What triggered it? <span class="opt">(if you know)</span></label>
          <div class="options">${raw(chips)}</div>
        </div>
        <div class="field">
          <label for="r-where">Where were you? <span class="opt">(optional)</span></label>
          <input type="text" id="r-where" data-where placeholder="e.g. at home, at a bar, in the car" />
        </div>
        <div class="field">
          <label for="r-feel">What were you feeling? <span class="opt">(optional)</span></label>
          <input type="text" id="r-feel" data-feel placeholder="e.g. anxious, lonely, celebrating, exhausted" />
        </div>
        <div class="field">
          <label for="r-what">What happened? <span class="opt">(optional)</span></label>
          <textarea id="r-what" data-what placeholder="Tell the story plainly. What led up to it?"></textarea>
        </div>
        <div class="field">
          <label for="r-lesson">What could help next time? <span class="opt">(optional)</span></label>
          <textarea id="r-lesson" data-lesson placeholder="One small thing you could try when this trigger returns."></textarea>
        </div>

        <button class="btn btn-primary" data-save>${raw(icons.check)} Save &amp; start a new run</button>
      </div>
    </div>`;
}

function renderDone(ctx) {
  const stats = state.computeStats();
  return html`
    <div class="screen">
      <div class="support-panel" style="margin-top:30px">
        <div class="headline">This does not erase your progress.</div>
        <p>It gives us data to help you improve the next run. Here's what you keep:</p>
      </div>

      <div class="grid grid-2 section-gap">
        <div class="card stat gold">
          <div class="card-title">Personal best</div>
          <div class="big">${humanDuration(stats.personalBestMs) || '—'}</div>
          <div class="sub">Still yours</div>
        </div>
        <div class="card stat accent">
          <div class="card-title">Successful days</div>
          <div class="big">${stats.successfulDays}</div>
          <div class="sub">${stats.recoveryPercentage}% recovery</div>
        </div>
      </div>

      <p class="identity-note section-gap">A new run starts now. You are not back to zero — you are back to building.</p>

      <button class="btn btn-primary section-gap" data-dash>Return to dashboard</button>
    </div>`;
}

function mount(ctx) {
  const root = ctx.root;

  if (phase === 'done') {
    root.querySelector('[data-dash]').addEventListener('click', () => {
      phase = 'form';
      ctx.navigate('dashboard');
    });
    return;
  }

  root.querySelectorAll('[data-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-trigger]').forEach((o) => o.classList.toggle('selected', o === btn));
      selectedTrigger = btn.dataset.trigger;
    });
  });

  root.querySelector('[data-back]').addEventListener('click', () => ctx.navigate('dashboard'));

  root.querySelector('[data-save]').addEventListener('click', () => {
    state.logRelapse({
      trigger: selectedTrigger,
      location: root.querySelector('[data-where]').value,
      emotion: root.querySelector('[data-feel]').value,
      notes: root.querySelector('[data-what]').value,
      lesson: root.querySelector('[data-lesson]').value,
    });
    toast('Saved. A new run has begun.');
    phase = 'done';
    ctx.rerender();
  });
}

export const relapse = { render, mount };
