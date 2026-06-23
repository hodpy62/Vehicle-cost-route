/* =========================================================================
   emergency.js — "I'm struggling right now"
   Calm, immediate. 10-minute urge-delay timer, the user's reason, a
   grounding/breathing prompt, and clear next actions. Craving surfing.
   ========================================================================= */

import { html, raw, icons, escapeHtml, pad, toast } from '../ui.js';
import { state } from '../state.js';

const DELAY_SECONDS = 10 * 60;
let remaining = DELAY_SECONDS;
let handle = null;

function render(ctx) {
  const profile = state.getData().profile;
  remaining = DELAY_SECONDS;

  return html`
    <div class="screen emergency-screen">
      <div class="screen-head">
        <button class="back-btn" data-back aria-label="Return to dashboard">${raw(icons.back)}</button>
        <div>
          <h2 class="serif">You're not alone in this</h2>
          <div class="sub">Stay here for a few minutes. Let the wave pass.</div>
        </div>
      </div>

      <div class="stack">
        <div class="reason-card">
          <div class="q">Your reason for quitting</div>
          <div class="a serif">${escapeHtml(profile.reasonForQuitting)}</div>
        </div>

        <div class="card">
          <div class="card-title">Urge delay · ride it out</div>
          <div class="em-timer">
            <div class="count" data-count>${pad(10)}:${pad(0)}</div>
            <div class="cap">Don't decide anything yet. Just let these minutes pass.</div>
          </div>
        </div>

        <div class="breath-wrap">
          <div class="orb"><span data-breath>Breathe</span></div>
          <div class="wave-note">
            Cravings <strong>rise</strong>, <strong>peak</strong>, and <strong>fall</strong>.
            This feeling is real — and it is temporary. Breathe in as the circle grows, out as it shrinks.
          </div>
        </div>

        <div class="card" style="text-align:center">
          <p class="muted" style="font-size:0.92rem">Notice five things you can see, four you can hear, and the feeling of your feet on the ground. You are here, and you are safe.</p>
        </div>

        <button class="btn btn-primary" data-through>${raw(icons.check)} I got through it</button>
        <div class="btn-row">
          <button class="btn btn-ghost" data-log>${raw(icons.craving)} Log this craving</button>
          <button class="btn btn-soft" data-relapse>I relapsed</button>
        </div>
        <button class="btn-link center" data-back2 style="margin:0 auto">Return to dashboard</button>
      </div>
    </div>`;
}

function startCountdown(ctx) {
  stopCountdown();
  const el = ctx.root.querySelector('[data-count]');
  const breath = ctx.root.querySelector('[data-breath]');
  // Sync breathing word loosely to the 11s CSS breathe cycle.
  let phaseStart = Date.now();
  handle = setInterval(() => {
    remaining = Math.max(0, remaining - 1);
    const m = Math.floor(remaining / 60), s = remaining % 60;
    if (el) el.textContent = `${pad(m)}:${pad(s)}`;

    if (breath) {
      const t = (Date.now() - phaseStart) / 1000 % 11;
      breath.textContent = t < 4 ? 'Breathe in' : t < 6 ? 'Hold' : 'Breathe out';
    }

    if (remaining === 0) {
      stopCountdown();
      if (el) el.textContent = 'Done';
      toast('You made it through the delay. The peak has passed.');
    }
  }, 1000);
}

function stopCountdown() {
  if (handle) { clearInterval(handle); handle = null; }
}

function mount(ctx) {
  const root = ctx.root;
  const leave = () => { stopCountdown(); ctx.navigate('dashboard'); };

  root.querySelector('[data-back]').addEventListener('click', leave);
  root.querySelector('[data-back2]').addEventListener('click', leave);

  root.querySelector('[data-through]').addEventListener('click', () => {
    stopCountdown();
    toast('That is exactly how it is done. Well held.');
    ctx.navigate('dashboard');
  });

  root.querySelector('[data-log]').addEventListener('click', () => {
    stopCountdown();
    ctx.navigate('craving', { from: 'dashboard' });
  });

  root.querySelector('[data-relapse]').addEventListener('click', () => {
    stopCountdown();
    ctx.navigate('relapse');
  });

  startCountdown(ctx);
}

export const emergency = { render, mount, stopCountdown };
