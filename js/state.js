/* =========================================================================
   state.js — application state + derived statistics
   Holds the working copy of data, exposes mutation actions, and computes
   the relapse-aware stats that power the dashboard.
   ========================================================================= */

import { storage } from './storage.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

let data = storage.load();

function persist() {
  storage.save(data);
}

/* ----------------------------- Reads ----------------------------- */

function getData() {
  return data;
}

function hasProfile() {
  return !!data.profile && !!data.profile.lastUseDateTime;
}

/* --------------------------- Date helpers ------------------------ */

// Distinct calendar days (local) that contain at least one relapse.
function relapseDaySet() {
  const days = new Set();
  for (const r of data.relapses) {
    const d = new Date(r.datetime);
    days.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  }
  return days;
}

/**
 * Core derived statistics.
 *
 * Design choices that embed the behavioural science:
 *  - Recovery % is successful days / total tracked days. A relapse costs a
 *    single day, never the whole journey — this prevents all-or-nothing
 *    thinking (30 days clean + 1 relapse => ~97%, never "back to zero").
 *  - personalBest is preserved across relapses to create something the user
 *    wants to protect (loss aversion).
 */
function computeStats(now = Date.now()) {
  const profile = data.profile;
  if (!profile) return null;

  const lastUse = new Date(profile.lastUseDateTime).getTime();
  const start = new Date(profile.startDate).getTime();

  // Current run — never negative (guards against a future "last use" entry).
  const currentRunMs = Math.max(0, now - lastUse);

  // Personal best includes the current run if it is the longest so far.
  const personalBestMs = Math.max(data.personalBestMs, currentRunMs);

  // Total tracked days (at least 1 so day-one shows 100%, not divide-by-zero).
  const totalTrackedDays = Math.max(1, Math.ceil((now - start) / MS_PER_DAY));

  const relapseDays = relapseDaySet().size;
  const successfulDays = Math.max(0, totalTrackedDays - relapseDays);

  const recoveryPercentage = Math.round((successfulDays / totalTrackedDays) * 100);

  // Most common triggers across cravings + relapses.
  const counts = {};
  for (const c of data.cravings) if (c.trigger) counts[c.trigger] = (counts[c.trigger] || 0) + 1;
  for (const r of data.relapses) if (r.trigger) counts[r.trigger] = (counts[r.trigger] || 0) + 1;
  const mostCommonTriggers = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([trigger, count]) => ({ trigger, count }));

  return {
    currentRunMs,
    personalBestMs,
    successfulDays,
    relapseDays,
    totalTrackedDays,
    recoveryPercentage,
    totalCravingsLogged: data.cravings.length,
    totalRelapses: data.relapses.length,
    mostCommonTriggers,
    isNewRecord: currentRunMs >= data.personalBestMs && data.personalBestMs > 0,
  };
}

/* ----------------------------- Writes ---------------------------- */

function createProfile({ behaviourName, reasonForQuitting, lastUseDateTime }) {
  data.profile = {
    behaviourName: behaviourName.trim(),
    reasonForQuitting: reasonForQuitting.trim(),
    lastUseDateTime: new Date(lastUseDateTime).toISOString(),
    startDate: new Date().toISOString(),
  };
  data.personalBestMs = 0;
  persist();
}

function logCraving({ trigger, intensity, note }) {
  data.cravings.unshift({
    id: storage.uid(),
    datetime: new Date().toISOString(),
    trigger,
    intensity: Number(intensity),
    note: (note || '').trim(),
  });
  persist();
}

/**
 * Record a relapse. This is framed as data, never failure.
 * It resets the current run but preserves personal best, history and stats.
 */
function logRelapse({ trigger, location, emotion, notes, lesson, datetime }) {
  const relapseTime = datetime ? new Date(datetime) : new Date();

  // Bank the run that just ended into personal best before resetting.
  const runEndedMs = relapseTime.getTime() - new Date(data.profile.lastUseDateTime).getTime();
  if (runEndedMs > data.personalBestMs) {
    data.personalBestMs = Math.max(0, runEndedMs);
  }

  data.relapses.unshift({
    id: storage.uid(),
    datetime: relapseTime.toISOString(),
    trigger: trigger || '',
    location: (location || '').trim(),
    emotion: (emotion || '').trim(),
    notes: (notes || '').trim(),
    lesson: (lesson || '').trim(),
  });

  // Reset the current run: the new run starts at the moment of relapse.
  data.profile.lastUseDateTime = relapseTime.toISOString();
  persist();
}

function resetEverything() {
  storage.clearAll();
  data = storage.load();
}

export const state = {
  getData,
  hasProfile,
  computeStats,
  createProfile,
  logCraving,
  logRelapse,
  resetEverything,
};

export const TRIGGERS = [
  'stress', 'boredom', 'tiredness', 'anger', 'sadness',
  'habit', 'social pressure', 'location', 'after work', 'evening', 'other',
];

export const BEHAVIOURS = [
  'Sugary drinks', 'Smoking', 'Alcohol', 'Gambling',
  'Drugs', 'Pornography', 'Social media', 'Other',
];

export const REASONS = [
  'Health', 'Family', 'Money', 'Freedom',
  'Self-respect', 'Faith', 'Career', 'Other',
];
