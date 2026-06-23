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
  return html`
    <div class="hero">
      <div class="label">Current run · clean from ${escapeHtml(profile.behaviourName)}</div>
      <div class="timer">
        ${raw(unit(b.days, 'days', false))}
        <span class="t-sep">:</span>
        ${raw(unit(b.hours, 'hours', true))}
        <span class="t-sep">:</span>
        ${raw(unit(b.minutes, 'mins', true))}
        <span class="t-sep">:</span>
        ${raw(unit(b.seconds, 'secs', true))}
      </div>
      <div class="since">${stats.isNewRecord ? '🏆 This is your longest run yet — keep protecting it.' : 'Every second here is a second you chose differently.'}</div>
    </div>`;
}

function recoveryCard(stats) {
  const R = 42, C = 2 * Math.PI * R;
  const offset = C * (1 - stats.recoveryPercentage / 100);
  return html`
    <div class="card">
      <div class="card-title">Recovery percentage</div>
      <div class="recovery">
        <div class="ring">
          <svg viewBox="0 0 96 96">
            <circle class="track" cx="48" cy="48" r="${R}" fill="none" stroke-width="8"/>
            <circle class="fill" cx="48" cy="48" r="${R}" fill="none" stroke-width="8"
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
      <p class="dim" style="font-size:0.78rem; margin-top:12px">A single hard day never erases the rest. This is your overall picture.</p>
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

  let listHtml;
  if (cravings.length === 0) {
    listHtml = `<div class="empty">No cravings logged yet. Logging one — even after the fact — turns a urge into useful data.</div>`;
  } else {
    listHtml = `<div class="trigger-list">${cravings.map((c) => `
      <div class="trigger-row">
        <div class="meta">
          <span class="intensity-pill">${c.intensity}/10</span>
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
        ${raw(statCards(stats))}
        ${raw(recoveryCard(stats))}

        <button class="btn btn-emergency" data-emergency>
          <span class="pulse"></span>
          ${raw(icons.lifebuoy)} I'm struggling right now
        </button>

        <div class="btn-row">
          <button class="btn btn-ghost" data-craving>${raw(icons.craving)} Log craving</button>
          <button class="btn btn-soft" data-relapse>${raw(icons.relapse)} Log relapse</button>
        </div>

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
