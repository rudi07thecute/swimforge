// All LocalStorage access goes through here, so bad or missing data never crashes the app.

export const KEYS = {
  profile: 'swim.userProfile',
  history: 'swim.workoutHistory',
  saved: 'swim.savedWorkouts',
  achievements: 'swim.achievements',
  settings: 'swim.settings',
  draft: 'swim.generatorDraft',
  current: 'swim.currentWorkout',
};

export const DEFAULTS = {
  [KEYS.profile]: { name: '', age: null, experienceLevel: '', preferredStroke: '', poolLength: 25 },
  [KEYS.history]: [],
  [KEYS.saved]: [],
  [KEYS.achievements]: {}, // { achievementId: 'YYYY-MM-DD' unlock date }
  [KEYS.settings]: { theme: 'light', palette: 'lane', notifications: { reminders: false, achievements: true, weekly: false } },
  [KEYS.draft]: null,
  [KEYS.current]: null,
};

const store = () => globalThis.localStorage;
let onError = () => {};
export const setStorageErrorHandler = (fn) => { onError = fn; };

const clone = (v) => (v === null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v)));

// Load a value; fall back to the default if it is missing, unreadable or the wrong shape.
export function loadData(key) {
  const fallback = clone(DEFAULTS[key] ?? null);
  try {
    const raw = store().getItem(key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    if (Array.isArray(fallback)) return Array.isArray(value) ? value : fallback;
    if (fallback && typeof fallback === 'object') {
      return value && typeof value === 'object' && !Array.isArray(value) ? { ...fallback, ...value } : fallback;
    }
    return value;
  } catch {
    return fallback; // corrupted JSON: keep the app usable
  }
}

export function saveData(key, value) {
  try {
    store().setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    onError(err); // usually storage full or blocked in private mode
    return false;
  }
}

export function updateData(key, fn) {
  return saveData(key, fn(loadData(key)));
}

export function deleteData(key) {
  try { store().removeItem(key); } catch { /* nothing to remove */ }
}

// Only ever called after the user confirms the reset dialog.
export function clearUserData() {
  Object.values(KEYS).forEach(deleteData);
}
