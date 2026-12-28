// One source of truth for completed records and everything derived from them.
// Derived values (totals, rank, badges) are recalculated from records, never stored separately,
// except the badge unlock map which is kept so we know when to announce a new badge.
import { KEYS, loadData, saveData } from './storage.js';
import { getHistory } from './workoutHistory.js';
import { totals, streaks } from './progress.js';
import { rankFor } from './rankings.js';
import { evaluateAchievements } from './achievements.js';
import { applyPalette, resolvePalette } from './themes.js';

let cache = null;

export function records() {
  if (!cache) cache = getHistory();
  return cache;
}

export function summary() {
  const list = records();
  const t = totals(list);
  return { ...t, streak: streaks(list), rank: rankFor(t.distance) };
}

export function achievements() {
  return evaluateAchievements(records(), loadData(KEYS.achievements));
}

// Call after any change to completed records. Returns badges that were just unlocked.
export function recordsChanged() {
  cache = null;
  const result = achievements();
  saveData(KEYS.achievements, result.unlocks); // also drops badges no longer earned after a delete
  refreshPalette(); // a lost rank locks its theme again
  return result.newly;
}

export const settings = () => loadData(KEYS.settings);

// Show the chosen colour theme, or Lane if that theme is not unlocked.
export function refreshPalette() {
  if (typeof document !== 'undefined') applyPalette(resolvePalette(settings().palette, summary().distance));
}
export const profile = () => loadData(KEYS.profile);
