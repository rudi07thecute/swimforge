// Totals, streaks and chart series, all calculated from completed records only.
import { dayKey, addDays, fromDayKey, MONTHS } from './utilities.js';

export function totals(records) {
  return {
    distance: records.reduce((sum, r) => sum + r.distance, 0),
    sessions: records.length,
    minutes: records.reduce((sum, r) => sum + r.minutes, 0),
  };
}

// Streaks count calendar days with at least one session. Several swims on one day count once.
// The current streak stays alive until a full day is missed, so it is not lost before you swim today.
export function streaks(records, today = dayKey()) {
  const days = [...new Set(records.map((r) => r.date))].sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const active = new Set(days);
  let start = active.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (active.has(start)) {
    current++;
    start = addDays(start, -1);
  }
  return { current, longest, trainedToday: active.has(today) };
}

export const RANGES = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '6m': 'Last 6 months',
  all: 'All time',
};

// Buckets of distance for the progress chart: days for short ranges, months for long ones.
export function distanceSeries(records, range, today = dayKey()) {
  const sumBy = (keyFn) => {
    const map = new Map();
    for (const r of records) map.set(keyFn(r.date), (map.get(keyFn(r.date)) || 0) + r.distance);
    return map;
  };
  if (range === '7d' || range === '30d') {
    const n = range === '7d' ? 7 : 30;
    const map = sumBy((d) => d);
    return Array.from({ length: n }, (_, i) => {
      const key = addDays(today, i - n + 1);
      const date = fromDayKey(key);
      return { key, label: n === 7 ? date.toLocaleDateString(undefined, { weekday: 'short' }) : String(date.getDate()), value: map.get(key) || 0 };
    });
  }
  const month = (d) => d.slice(0, 7);
  const map = sumBy(month);
  const end = fromDayKey(today);
  let count = 6;
  if (range === 'all') {
    const first = records.reduce((min, r) => (r.date < min ? r.date : min), today);
    const f = fromDayKey(first);
    count = Math.max(2, (end.getFullYear() - f.getFullYear()) * 12 + end.getMonth() - f.getMonth() + 1);
  }
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(end.getFullYear(), end.getMonth() - (count - 1 - i), 1);
    const key = dayKey(d).slice(0, 7);
    return { key, label: MONTHS[d.getMonth()].slice(0, 3), value: map.get(key) || 0 };
  });
}
