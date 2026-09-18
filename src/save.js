// save.js — localStorage persistence. Versioned, defensive, with one backup slot (ADR-3).
import { SAVE_VERSION } from './content.js';

const KEY = 'emberwake.save';
const BAK = 'emberwake.save.bak';
const SETTINGS_KEY = 'emberwake.settings';

export function saveGame(snapshot) {
  try {
    const payload = JSON.stringify({ v: SAVE_VERSION, t: Date.now(), data: snapshot });
    // keep previous as backup before overwriting
    const prev = localStorage.getItem(KEY);
    if (prev) { try { localStorage.setItem(BAK, prev); } catch (_) {} }
    localStorage.setItem(KEY, payload);
    return true;
  } catch (e) { console.warn('[emberwake] save failed', e); return false; }
}

function parseSlot(raw) {
  if (!raw) return null;
  let obj;
  try { obj = JSON.parse(raw); } catch (e) { return null; }
  if (!obj || typeof obj !== 'object' || !obj.data) return null;
  return migrate(obj);
}

export function loadGame() {
  const main = parseSlot(localStorage.getItem(KEY));
  if (main) return main;
  // fall back to backup if main is corrupt
  const bak = parseSlot(localStorage.getItem(BAK));
  if (bak) { console.warn('[emberwake] main save unreadable — restored backup'); return bak; }
  return null;
}

export function hasSave() {
  try { return !!(localStorage.getItem(KEY) || localStorage.getItem(BAK)); } catch (_) { return false; }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(BAK); } catch (_) {}
}

// migrate(old) — future schema changes slot in here. Returns { v, data } or null.
function migrate(obj) {
  let v = obj.v || 0;
  let data = obj.data;
  // (no migrations yet; when SAVE_VERSION bumps, transform data step by step)
  if (v > SAVE_VERSION) return null; // save from a newer build — refuse rather than corrupt
  return { v: SAVE_VERSION, data };
}

// --- Settings (separate, never blocks the game if it fails) ---
export function saveSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (_) {}
}
export function loadSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (_) { return {}; }
}
