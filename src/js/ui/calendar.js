// Workout calendar: one month as a grid. A day with a swim is a circle in the theme colour (bigger
// for a longer swim), any other day is just its date. Tap a day to see what was swum on it.
import { icon, MONTHS, formatDate, formatMetres, formatKm, dayKey } from '../utilities.js';
import { header, strokeBadge, strokeName } from './components.js';
import { GOAL_LABELS } from '../exerciseLibrary.js';
import { records } from '../state.js';
import { monthKey, shiftMonth } from '../swimCapsule.js';
import { monthDays } from '../workoutCalendar.js';
import { sessionBody } from './history.js';
import { navigate } from '../navigation.js';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const thisMonth = () => { const [year, m] = dayKey().split('-').map(Number); return { year, month: m - 1 }; };

let shown = null; // { year, month }
let picked = null; // a day key in the shown month
let refocus = null; // selector to focus again after a redraw, so keyboard users keep their place

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const dayLabel = (d) => `${formatDate(d.key, { weekday: 'long', day: 'numeric', month: 'long' })}, ${d.sessions.length ? plural(d.sessions.length, 'workout') : 'no workout'}`;

function cell(d, best) {
  const swum = d.sessions.length > 0;
  const size = swum ? 0.6 + 0.4 * (d.distance / best) : 0.8; // 60% to 100% of the cell
  return `
    <button class="cal-day" data-action="day" data-key="${d.key}" data-swum="${swum}" aria-pressed="${d.key === picked}" aria-label="${dayLabel(d)}">
      <span class="cal-dot" style="--k:${size.toFixed(2)}"></span>
      <span class="relative">${d.day}</span>
      ${d.sessions.length > 1 ? `<span class="cal-count" aria-hidden="true">${d.sessions.length}</span>` : ''}
    </button>`;
}

function dayPanel(cal) {
  const d = cal.days.find((x) => x.key === picked);
  if (!d) return '<p class="text-sm text-muted text-center py-2">Tap a day to see its workout.</p>';
  const title = formatDate(d.key, { weekday: 'long', day: 'numeric', month: 'long' });
  if (!d.sessions.length) {
    return `<section class="card p-5"><h2 class="section-title">${title}</h2><p class="text-muted mt-1">No workout on this day.</p></section>`;
  }
  return `
    <h2 class="section-title mb-3 px-1">${title}</h2>
    ${d.sessions.map((r) => `
      <section class="card p-5 mb-3">
        <div class="flex items-center gap-3 mb-4">
          ${strokeBadge(r.stroke)}
          <p class="flex-1 min-w-0 font-semibold truncate">${strokeName(r.stroke)} <span class="font-normal text-muted">· ${GOAL_LABELS[r.goal]}</span></p>
        </div>
        ${sessionBody(r)}
      </section>`).join('')}`;
}

export const calendarScreen = {
  render() {
    if (!shown) shown = thisMonth();
    const cal = monthDays(records(), shown);
    const best = Math.max(1, ...cal.days.map((d) => d.distance));
    const atNow = monthKey(shown.year, shown.month) >= dayKey().slice(0, 7);
    const todayCol = atNow ? (new Date().getDay() + 6) % 7 : -1;
    return `
    <div class="screen">
      ${header({ title: 'Workout Calendar', eyebrow: 'Stats', back: true })}
      <section class="card p-4 mb-5" aria-label="${MONTHS[shown.month]} ${shown.year}">
        <div class="flex items-center justify-between mb-4">
          <button class="icon-btn" data-action="month" data-step="-1" aria-label="Previous month">${icon('left')}</button>
          <div class="text-center">
            <h2 class="font-semibold">${MONTHS[shown.month]} ${shown.year}</h2>
            <p class="text-sm text-muted tabular">${cal.workouts ? `${plural(cal.workouts, 'workout')} · ${formatKm(cal.distance)}` : 'No workouts'}</p>
          </div>
          <button class="icon-btn" data-action="month" data-step="1" aria-label="Next month" ${atNow ? 'disabled style="opacity:.4"' : ''}>${icon('right')}</button>
        </div>
        <div class="grid grid-cols-7 gap-y-1">
          ${'<span></span>'.repeat(cal.lead)}${cal.days.map((d) => cell(d, best)).join('')}
        </div>
        <div class="grid grid-cols-7 mt-3 text-center text-xs text-muted" aria-hidden="true">
          ${WEEK.map((w, i) => `<span class="${i === todayCol ? 'font-bold text-ink' : ''}">${w}</span>`).join('')}
        </div>
        <p class="text-xs text-muted text-center mt-3">A bigger circle means a longer swim.</p>
      </section>
      <div id="day-panel" aria-live="polite">${dayPanel(cal)}</div>
    </div>`;
  },
  mount(view) {
    if (refocus) view.querySelector(refocus)?.focus({ preventScroll: true });
    if (refocus?.startsWith('[data-key')) view.querySelector('#day-panel')?.scrollIntoView({ block: 'nearest' });
    refocus = null;
  },
  actions: {
    month(el) {
      shown = shiftMonth(shown, Number(el.dataset.step));
      picked = null;
      refocus = `[data-action=month][data-step="${el.dataset.step}"]`;
      navigate('calendar');
    },
    day(el) {
      picked = el.dataset.key === picked ? null : el.dataset.key;
      refocus = `[data-key="${el.dataset.key}"]`;
      navigate('calendar');
    },
  },
};
