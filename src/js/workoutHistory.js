// Saved (planned) workouts and completed workout records.
// Only completed records count towards progress, ranks, achievements and Swim Capsule.
import { KEYS, loadData, saveData } from './storage.js';
import { STROKES, GOALS, LEVELS } from './exerciseLibrary.js';
import { dayKey, isDayKey, uid } from './utilities.js';

const isRecord = (r) =>
  r && typeof r.id === 'string' && isDayKey(r.date) && STROKES.includes(r.stroke) &&
  Number.isFinite(r.distance) && r.distance > 0 && Number.isFinite(r.minutes) && r.minutes > 0;

// Newest first. Invalid records (e.g. hand-edited storage) are ignored rather than crashing.
export const sortRecords = (records) =>
  [...records].sort((a, b) => b.date.localeCompare(a.date) || String(b.completedAt).localeCompare(String(a.completedAt)));

export function getHistory() {
  return sortRecords(loadData(KEYS.history).filter(isRecord));
}

export const isCompleted = (planId) => getHistory().some((r) => r.planId === planId);

// Compact copy of the plan kept with the record, so history can show what was swum.
const exerciseSummary = (workout) =>
  workout.sections.map((s) => ({
    title: s.title,
    items: s.items.map((i) => ({ reps: i.reps, distance: i.distance, name: i.name })),
  }));

export function completeWorkout(workout, { distance, minutes, date = dayKey() }) {
  const history = loadData(KEYS.history);
  if (history.some((r) => r.planId === workout.id)) return { ok: false, reason: 'duplicate' };
  const record = {
    id: uid('r'),
    planId: workout.id,
    date,
    completedAt: new Date().toISOString(),
    stroke: workout.input.stroke,
    goal: workout.input.goal,
    level: workout.input.level,
    plannedDistance: workout.totalDistance,
    distance: Number(distance),
    plannedMinutes: workout.estimatedMinutes,
    minutes: Number(minutes),
    exercises: exerciseSummary(workout),
  };
  if (!isRecord(record)) return { ok: false, reason: 'invalid' };
  if (!saveData(KEYS.history, [...history, record])) return { ok: false, reason: 'storage' };
  removeSaved(workout.id); // a saved plan becomes a completed session
  return { ok: true, record };
}

export function updateRecord(id, changes) {
  const history = loadData(KEYS.history);
  const next = history.map((r) => (r.id === id ? { ...r, ...changes, distance: Number(changes.distance ?? r.distance), minutes: Number(changes.minutes ?? r.minutes) } : r));
  const updated = next.find((r) => r.id === id);
  if (!isRecord(updated)) return false;
  return saveData(KEYS.history, next);
}

export function deleteRecord(id) {
  return saveData(KEYS.history, loadData(KEYS.history).filter((r) => r.id !== id));
}

// Saved workouts: generated plans the swimmer wants to keep. They are not activity.
export const getSaved = () =>
  loadData(KEYS.saved).filter((w) => w && w.id && Array.isArray(w.sections) && w.input && GOALS.includes(w.input.goal) && LEVELS.includes(w.input.level));

export function saveWorkout(workout) {
  const saved = getSaved();
  if (saved.some((w) => w.id === workout.id)) return { ok: false, reason: 'duplicate' };
  return { ok: saveData(KEYS.saved, [{ ...workout, savedAt: new Date().toISOString() }, ...saved]) };
}

export const isSaved = (id) => getSaved().some((w) => w.id === id);

export function removeSaved(id) {
  return saveData(KEYS.saved, getSaved().filter((w) => w.id !== id));
}
