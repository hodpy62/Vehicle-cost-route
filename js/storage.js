/* =========================================================================
   storage.js — localStorage persistence layer
   The single source of truth for all MVP data. No backend, no login.
   ========================================================================= */

const STORAGE_KEY = 'anchor.recovery.v1';

/**
 * The complete data shape persisted to localStorage.
 *
 * profile        — { behaviourName, reasonForQuitting, lastUseDateTime, startDate } | null
 * personalBestMs — longest single clean run ever achieved, in milliseconds
 * cravings       — [{ id, datetime, trigger, intensity, note }]
 * relapses       — [{ id, datetime, trigger, location, emotion, notes, lesson }]
 */
const DEFAULT_DATA = {
  profile: null,
  personalBestMs: 0,
  cravings: [],
  relapses: [],
};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    // Merge against defaults so older saves stay forward-compatible.
    return { ...structuredClone(DEFAULT_DATA), ...parsed };
  } catch (err) {
    console.warn('Could not read saved data, starting fresh.', err);
    return structuredClone(DEFAULT_DATA);
  }
}

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Could not save data.', err);
  }
}

function clearAll() {
  localStorage.removeItem(STORAGE_KEY);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export const storage = { load, save, clearAll, uid, STORAGE_KEY };
