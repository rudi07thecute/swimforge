// Workout calendar: which days of one month have a completed swim. Weeks start on Monday.
import { monthKey } from './swimCapsule.js';

const pad = (n) => String(n).padStart(2, '0');

// `month` is 0-11. `lead` is how many blank cells come before the 1st in a Monday-first grid.
export function monthDays(list, { year, month }) {
  const prefix = monthKey(year, month);
  const byDay = new Map();
  for (const r of list) {
    if (!r.date.startsWith(`${prefix}-`)) continue;
    if (!byDay.has(r.date)) byDay.set(r.date, []);
    byDay.get(r.date).push(r);
  }
  const days = Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => {
    const key = `${prefix}-${pad(i + 1)}`;
    const sessions = byDay.get(key) || [];
    return { key, day: i + 1, sessions, distance: sessions.reduce((m, r) => m + r.distance, 0) };
  });
  return {
    lead: (new Date(year, month, 1).getDay() + 6) % 7,
    days,
    workouts: days.reduce((n, d) => n + d.sessions.length, 0),
    distance: days.reduce((n, d) => n + d.distance, 0),
  };
}
