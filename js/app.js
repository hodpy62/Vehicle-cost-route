/* =========================================================================
   app.js — application entry point + tiny screen router
   Wires screens together and tears down any per-screen intervals on change.
   ========================================================================= */

import { state } from './state.js';
import { onboarding } from './screens/onboarding.js';
import { dashboard } from './screens/dashboard.js';
import { craving } from './screens/craving.js';
import { relapse } from './screens/relapse.js';
import { emergency } from './screens/emergency.js';

const root = document.getElementById('app');

const screens = { onboarding, dashboard, craving, relapse, emergency };

let current = null;

/** Stop any timers a leaving screen left running. */
function teardown() {
  dashboard.stopTicking?.();
  emergency.stopCountdown?.();
}

function navigate(name, params = {}) {
  // Guard: everything except onboarding requires a profile.
  if (name !== 'onboarding' && !state.hasProfile()) name = 'onboarding';

  teardown();
  current = { name, params };
  render();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function render() {
  const screen = screens[current.name];
  const ctx = {
    root,
    params: current.params,
    navigate,
    // Re-render the current screen in place (used after in-screen state change).
    rerender: () => { teardown(); render(); },
  };
  root.innerHTML = screen.render(ctx);
  screen.mount(ctx);
}

// First launch decides the entry screen.
navigate(state.hasProfile() ? 'dashboard' : 'onboarding');

// Keep the live timer honest after the tab is backgrounded/restored.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && current?.name === 'dashboard') navigate('dashboard');
});
