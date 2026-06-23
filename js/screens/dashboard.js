/* =========================================================================
   dashboard.js — the recovery command centre (home)
   Hero live timer + personal best + recovery % + successful days +
   recent triggers + emergency button.
   ========================================================================= */

import { html, raw, icons, escapeHtml, breakdown, pad, humanDuration, relativeTime, confirmDialog } from '../ui.js';
import { state } from '../state.js';

let tickHandle = null;

function timerHero(profile, stats) {
  const b = breakdown(stats.currentRunMs);
  const unit = (val, lab, isPad) => `
    <div class="t-unit">
      <span class="t-val" data-unit="${lab}">${isPad ? pad(val) : val}</span>
      <span class="t-lab">${lab}</span>
    </div>`;
  const status = stats.isNewRecord
    ? 'Your longest run yet — keep protecting it.'
    : 'Every second here is one you chose differently.';
  return html`
    <div class="hero">
      <div class="label">Current run · free from <b>${escapeHtml(profile.behaviourName)}</b></div>
      <div class="timer">
        ${raw(unit(b.days, 'days', false))}
        <span class="t-sep">:</span>
        ${raw(unit(b.hours, 'hours', true))}
        <span class="t-sep">:</span>
        ${raw(unit(b.minutes, 'mins', true))}
        <span class="t-sep">:</span>
        ${raw(unit(b.seconds, 'secs', true))}
      </div>
      <div class="since">${stats.isNewRecord ? '★ ' : ''}${status}</div>
    </div>`;
}

function recoveryCard(stats) {
  const R = 46, C = 2 * Math.PI * R;
  const offset = C * (1 - stats.recoveryPercentage / 100);
  return html`
    <div class="card card-feature">
      <div class="card-title">Recovery percentage</div>
      <div class="recovery">
        <div class="ring">
          <svg viewBox="0 0 104 104">
            <defs>
              <linearGradient id="recoveryGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#7ee0cf"/>
                <stop offset="100%" stop-color="#36a895"/>
              </linearGradient>
            </defs>
            <circle class="track" cx="52" cy="52" r="${R}" fill="none" stroke-width="9"/>
            <circle class="fill" cx="52" cy="52" r="${R}" fill="none" stroke-width="9"
              stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>
          </svg>
          <div class="pct">${stats.recoveryPercentage}%</div>
        </div>
        <div class="detail">
          <div class="line"><span class="muted">Successful days</span><span class="v ok">${stats.successfulDays}</span></div>
          <div class="line"><span class="muted">Relapse days</span><span class="v relapse">${stats.relapseDays}</span></div>
          <div class="line"><span class="muted">Days tracked</span><span class="v">${stats.totalTrackedDays}</span></div>
        </div>
      </div>
      <p class="fineprint">A single hard day never erases the rest. This is your whole journey, measured fairly.</p>
    </div>`;
}

function statCards(stats) {
  return html`
    <div class="grid grid-2">
      <div class="card stat gold">
        <div class="card-title">Personal best</div>
        <div class="big">${humanDuration(stats.personalBestMs) || '—'}</div>
        <div class="sub">Your record to protect</div>
      </div>
      <div class="card stat accent">
        <div class="card-title">Total successful days</div>
        <div class="big">${stats.successfulDays}</div>
        <div class="sub">${stats.totalCravingsLogged} craving${stats.totalCravingsLogged === 1 ? '' : 's'} logged</div>
      </div>
    </div>`;
}

function recentTriggers() {
  const data = state.getData();
  const cravings = data.cravings.slice(0, 4);
  const stats = state.computeStats();

  const topChips = stats.mostCommonTriggers.slice(0, 4)
    .map((t) => `<span class="chip-stat">${escapeHtml(t.trigger)} · ${t.count}</span>`).join('');

  const tier = (n) => (n <= 3 ? 'low' : n <= 6 ? 'mid' : 'high');

  let listHtml;
  if (cravings.length === 0) {
    listHtml = `<div class="empty">
      <span class="empty-ico">${icons.craving}</span>
      <span><strong>No cravings logged yet</strong>Logging one — even after it passes — turns an urge into useful data.</span>
    </div>`;
  } else {
    listHtml = `<div class="trigger-list">${cravings.map((c) => `
      <div class="trigger-row">
        <div class="meta">
          <span class="intensity-pill ${tier(c.intensity)}">${c.intensity}/10</span>
          <div style="min-width:0">
            <div class="tname">${escapeHtml(c.trigger)}</div>
            ${c.note ? `<div class="tnote">${escapeHtml(c.note)}</div>` : ''}
          </div>
        </div>
        <span class="when">${relativeTime(c.datetime)}</span>
      </div>`).join('')}</div>`;
  }

  return html`
    <div class="card">
      <div class="card-title">Recent triggers</div>
      ${raw(topChips ? `<div class="top-triggers" style="margin-bottom:12px">${topChips}</div>` : '')}
      ${raw(listHtml)}
    </div>`;
}

function render() {
  const data = state.getData();
  const profile = data.profile;
  const stats = state.computeStats();

  return html`
    <div class="screen">
      <div class="topbar">
        <div class="brand">
          <div class="logo">${raw(icons.anchor)}</div>
          <div>
            <div class="name">Anchor</div>
            <div class="sub">Reason: ${escapeHtml(profile.reasonForQuitting)}</div>
          </div>
        </div>
        <button class="icon-btn" data-settings aria-label="Settings">${raw(icons.settings)}</button>
      </div>

      ${raw(timerHero(profile, stats))}

      <div class="stack section-gap">
        <div class="section-label">Your progress</div>
        ${raw(statCards(stats))}
        ${raw(recoveryCard(stats))}

        <div class="section-label">In the moment</div>
        <button class="btn-emergency" data-emergency aria-label="I'm struggling right now — open emergency mode">
          <span class="pulse"></span>
          <span class="em-ico">${raw(icons.lifebuoy)}</span>
          <span class="em-text">
            <span class="em-title">I'm struggling right now</span>
            <span class="em-sub">Open a calm space to ride out the urge</span>
          </span>
        </button>

        <div class="btn-row">
          <button class="btn btn-ghost" data-craving>${raw(icons.craving)} Log craving</button>
          <button class="btn btn-soft" data-relapse>${raw(icons.relapse)} Log relapse</button>
        </div>

        <div class="section-label">Patterns</div>
        ${raw(recentTriggers())}

        <p class="identity-note">You are building evidence that change is possible — entry by entry.</p>
      </div>

      <p class="disclaimer">
        <strong>Anchor is a self-support tool, not treatment.</strong> It is not a substitute for emergency,
        medical, psychological, or addiction services. If you are in crisis or at risk of harm, contact your
        local emergency number or a qualified professional.
      </p>
    </div>`;
}

function startTicking(ctx) {
  stopTicking();
  tickHandle = setInterval(() => {
    const stats = state.computeStats();
    const b = breakdown(stats.currentRunMs);
    const set = (lab, val, isPad) => {
      const el = ctx.root.querySelector(`.t-val[data-unit="${lab}"]`);
      if (el) el.textContent = isPad ? pad(val) : val;
    };
    set('days', b.days, false);
    set('hours', b.hours, true);
    set('mins', b.minutes, true);
    set('secs', b.seconds, true);
  }, 1000);
}

function stopTicking() {
  if (tickHandle) { clearInterval(tickHandle); tickHandle = null; }
}

function mount(ctx) {
  const root = ctx.root;
  root.querySelector('[data-emergency]')?.addEventListener('click', () => ctx.navigate('emergency'));
  root.querySelector('[data-craving]')?.addEventListener('click', () => ctx.navigate('craving'));
  root.querySelector('[data-relapse]')?.addEventListener('click', () => ctx.navigate('relapse'));
  root.querySelector('[data-settings]')?.addEventListener('click', () => openSettings(ctx));
  startTicking(ctx);
}

async function openSettings(ctx) {
  const data = state.getData();
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <h3>Settings</h3>
      <div class="field">
        <label>Tracking</label>
        <p class="muted" style="font-size:0.86rem">Behaviour: <strong>${escapeHtml(data.profile.behaviourName)}</strong><br>
        Reason: <strong>${escapeHtml(data.profile.reasonForQuitting)}</strong><br>
        Since: ${new Date(data.profile.startDate).toLocaleDateString()}</p>
      </div>
      <p class="dim" style="font-size:0.8rem; margin-bottom:16px">Your data lives only in this browser. Clearing it cannot be undone.</p>
      <div class="btn-row">
        <button class="btn btn-soft" data-act="close">Close</button>
        <button class="btn btn-ghost" data-act="reset" style="color:var(--emergency)">Reset all data</button>
      </div>
    </div>`;
  backdrop.addEventListener('click', async (e) => {
    if (e.target === backdrop || e.target.closest('[data-act="close"]')) return backdrop.remove();
    if (e.target.closest('[data-act="reset"]')) {
      backdrop.remove();
      const ok = await confirmDialog({
        title: 'Reset all data?',
        body: 'This permanently erases your runs, cravings, relapses and personal best from this device.',
        confirmLabel: 'Erase everything', danger: true,
      });
      if (ok) {
        state.resetEverything();
        // Full reload guarantees a clean slate (timers + per-screen state).
        location.reload();
      }
    }
  });
  document.body.appendChild(backdrop);
}

export const dashboard = { render, mount, stopTicking };
