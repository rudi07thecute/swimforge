// Swim Capsule: a monthly (and yearly) look back built only from completed records.
import { STROKES } from './exerciseLibrary.js';
import { dayKey } from './utilities.js';

const pad = (n) => String(n).padStart(2, '0');
export const monthKey = (year, month) => `${year}-${pad(month + 1)}`; // month is 0-11

export function previousMonth(today = dayKey()) {
  const [y, m] = today.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}
export function shiftMonth({ year, month }, n) {
  const d = new Date(year, month + n, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

function summarise(records) {
  const byStroke = Object.fromEntries(STROKES.map((s) => [s, 0]));
  const countByStroke = Object.fromEntries(STROKES.map((s) => [s, 0]));
  for (const r of records) {
    byStroke[r.stroke] += r.distance;
    countByStroke[r.stroke] += 1;
  }
  // Most used = most sessions; ties broken by distance, then stroke order.
  const topStroke = records.length
    ? [...STROKES].sort((a, b) => countByStroke[b] - countByStroke[a] || byStroke[b] - byStroke[a])[0]
    : null;
  return {
    distance: records.reduce((sum, r) => sum + r.distance, 0),
    sessions: records.length,
    minutes: records.reduce((sum, r) => sum + r.minutes, 0),
    topStroke,
    byStroke,
    countByStroke,
  };
}

export function monthStats(records, { year, month }) {
  const key = monthKey(year, month);
  const inMonth = records.filter((r) => r.date.startsWith(key));
  const days = new Date(year, month + 1, 0).getDate();
  const daily = Array.from({ length: days }, () => 0);
  for (const r of inMonth) daily[Number(r.date.slice(8, 10)) - 1] += r.distance;
  return { ...summarise(inMonth), daily, activeDays: daily.filter(Boolean).length };
}

export function yearStats(records, year) {
  const inYear = records.filter((r) => r.date.startsWith(`${year}-`));
  const monthly = Array.from({ length: 12 }, (_, m) => inYear.filter((r) => r.date.startsWith(monthKey(year, m))).reduce((s, r) => s + r.distance, 0));
  return { ...summarise(inYear), monthly };
}

// Compare two values. With no activity in the earlier month a percentage would be misleading,
// so we return a plain direction instead.
export function compare(current, previous) {
  const diff = current - previous;
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same';
  const percent = previous > 0 ? Math.round((diff / previous) * 100) : null;
  return { diff, direction, percent };
}

export function yearsWithData(records, today = dayKey()) {
  const years = new Set(records.map((r) => Number(r.date.slice(0, 4))));
  years.add(Number(today.slice(0, 4)));
  return [...years].sort((a, b) => b - a);
}
