// Screen 4: Swim Capsule. Previous month by default, browsable months and a yearly view.
import { icon, MONTHS, formatNumber, dayKey } from '../utilities.js';
import { header, emptyState, barChart, strokeName, STROKE_COLOR } from './components.js';
import { STROKES } from '../exerciseLibrary.js';
import { records } from '../state.js';
import { monthStats, yearStats, compare, previousMonth, shiftMonth, yearsWithData } from '../swimCapsule.js';
import { navigate } from '../navigation.js';

let mode = 'month';
let selected = null; // { year, month }
let year = null;

function changeText(c, unit, label) {
  const arrow = c.direction === 'up' ? '↑' : c.direction === 'down' ? '↓' : '';
  const word = c.direction === 'up' ? 'Up' : c.direction === 'down' ? 'Down' : 'Same as';
  const amount = c.direction === 'same' ? '' : `${formatNumber(Math.abs(c.diff))}${unit}`;
  const pct = c.percent !== null && c.direction !== 'same' ? ` (${c.percent > 0 ? '+' : ''}${c.percent}%)` : '';
  const tone = c.direction === 'up' ? 'text-good' : c.direction === 'down' ? 'text-bad' : 'text-muted';
  return `<span class="${tone} font-medium"><span aria-hidden="true">${arrow}</span> ${c.direction === 'same' ? `Same as ${label}` : `${word} ${amount}${pct}`}</span>`;
}

function strokeBreakdown(byStroke, total) {
  const used = STROKES.filter((s) => byStroke[s] > 0);
  return `
    <div class="rope flex mb-4" aria-hidden="true">
      ${used.map((s) => `<span style="width:${(byStroke[s] / total) * 100}%;background:${STROKE_COLOR[s]}"></span>`).join('')}
    </div>
    <ul class="space-y-3">
      ${STROKES.map((s) => `
        <li class="flex items-center gap-3 text-sm">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${STROKE_COLOR[s]}"></span>
          <span class="flex-1">${strokeName(s)}</span>
          <span class="tabular font-medium">${formatNumber(byStroke[s])} m</span>
          <span class="tabular text-muted w-10 text-right">${total ? Math.round((byStroke[s] / total) * 100) : 0}%</span>
        </li>`).join('')}
    </ul>`;
}

function bigStats(s) {
  const items = [
    ['Distance', formatNumber(s.distance), 'metres'],
    ['Sessions', s.sessions, 'completed'],
    ['Time in the water', s.minutes >= 60 ? `${Math.floor(s.minutes / 60)}h ${String(s.minutes % 60).padStart(2, '0')}m` : `${s.minutes}m`, 'total time'],
    ['Most used stroke', s.topStroke ? strokeName(s.topStroke) : '-', s.topStroke ? `${s.countByStroke[s.topStroke]} sessions` : ''],
  ];
  return `<dl class="grid grid-cols-2 gap-x-4 gap-y-5 mt-6">${items.map(([k, v, u]) => `
    <div><dt class="text-white/80 text-sm">${k}</dt>
    <dd class="text-[1.375rem] leading-7 font-medium tabular mt-1">${v}</dd><dd class="text-white/80 text-xs">${u}</dd></div>`).join('')}</dl>`;
}

function monthView(list) {
  const s = monthStats(list, selected);
  const prevSel = shiftMonth(selected, -1);
  const prev = monthStats(list, prevSel);
  const name = `${MONTHS[selected.month]} ${selected.year}`;
  const prevName = MONTHS[prevSel.month];
  const isLast = dayKey().slice(0, 7) <= `${selected.year}-${String(selected.month + 1).padStart(2, '0')}`;
  const nav = `
    <div class="flex items-center justify-between mb-4">
      <button class="icon-btn" data-action="month" data-step="-1" aria-label="Previous month">${icon('left')}</button>
      <p class="font-medium">${name}</p>
      <button class="icon-btn" data-action="month" data-step="1" aria-label="Next month" ${isLast ? 'disabled style="opacity:.4"' : ''}>${icon('right')}</button>
    </div>`;

  if (!s.sessions) {
    return `${nav}<div class="card">${emptyState({ iconName: 'capsule', title: list.length ? `No swims in ${name}` : 'No swims to look back on yet',
      text: list.length ? 'Try another month, or go for a swim to fill this one.' : 'Complete a workout and it will appear in next month\'s capsule.' })}</div>`;
  }
  const days = s.daily.map((_, i) => String(i + 1));
  return `
    ${nav}
    <section class="hero p-6 mb-5" aria-label="${name} summary">
      <h2 class="text-[1.75rem] leading-9 font-medium">${name}</h2>
      <p class="text-white/80 mt-1 text-sm">In the water on ${s.activeDays} day${s.activeDays === 1 ? '' : 's'}</p>
      ${bigStats(s)}
    </section>

    <section class="card p-5 mb-5" aria-labelledby="cmp-h">
      <h3 id="cmp-h" class="font-medium mb-3">Compared with ${prevName}</h3>
      ${prev.sessions ? '' : `<p class="text-sm text-muted mb-3">No swims were recorded in ${prevName}, so there is no percentage to compare.</p>`}
      <ul class="space-y-3 text-[0.9375rem]">
        <li class="flex justify-between gap-3"><span>Distance</span><span class="text-right">${changeText(compare(s.distance, prev.distance), ' m', prevName)}</span></li>
        <li class="flex justify-between gap-3"><span>Sessions</span><span class="text-right">${changeText(compare(s.sessions, prev.sessions), '', prevName)}</span></li>
        <li class="flex justify-between gap-3"><span>Time</span><span class="text-right">${changeText(compare(s.minutes, prev.minutes), ' min', prevName)}</span></li>
      </ul>
    </section>

    <section class="card p-5 mb-5" aria-labelledby="stroke-h">
      <h3 id="stroke-h" class="font-medium mb-4">Stroke breakdown</h3>
      ${strokeBreakdown(s.byStroke, s.distance)}
    </section>

    <section class="card p-5" aria-labelledby="act-h">
      <div class="flex justify-between items-baseline mb-3"><h3 id="act-h" class="font-medium">Daily activity</h3><span class="text-sm text-muted">metres per day</span></div>
      ${barChart(s.daily, days)}
    </section>`;
}

function yearView(list) {
  const years = yearsWithData(list);
  if (!years.includes(year)) year = years[0];
  const s = yearStats(list, year);
  return `
    <div class="flex gap-2 mb-4 overflow-x-auto" role="group" aria-label="Year">
      ${years.map((y) => `<button class="filter tabular" aria-pressed="${y === year}" data-action="year" data-year="${y}">${y}</button>`).join('')}
    </div>
    ${s.sessions ? `
      <section class="hero p-6 mb-5"><h2 class="text-[1.75rem] leading-9 font-medium tabular">${year}</h2>${bigStats(s)}</section>
      <section class="card p-5 mb-5"><h3 class="font-medium mb-3">Distance by month</h3>${barChart(s.monthly, MONTHS.map((m) => m[0]))}</section>
      <section class="card p-5"><h3 class="font-medium mb-4">Stroke breakdown</h3>${strokeBreakdown(s.byStroke, s.distance)}</section>`
      : `<div class="card">${emptyState({ iconName: 'calendar', title: `No swims in ${year} yet`, text: 'Completed workouts add up here month by month.' })}</div>`}`;
}

export const capsuleScreen = {
  render() {
    if (!selected) selected = previousMonth();
    if (!year) year = Number(dayKey().slice(0, 4));
    const list = records();
    return `
    <div class="screen">
      ${header({ title: 'Swim Capsule', eyebrow: 'Stats', back: true })}
      <div class="seg grid-cols-2 mb-5" role="tablist" aria-label="Summary period">
        <button class="seg-btn" role="tab" aria-selected="${mode === 'month'}" data-action="mode" data-mode="month">Month</button>
        <button class="seg-btn" role="tab" aria-selected="${mode === 'year'}" data-action="mode" data-mode="year">Year</button>
      </div>
      ${mode === 'month' ? monthView(list) : yearView(list)}
    </div>`;
  },
  actions: {
    mode(el) { mode = el.dataset.mode; navigate('capsule'); },
    month(el) { selected = shiftMonth(selected, Number(el.dataset.step)); navigate('capsule'); },
    year(el) { year = Number(el.dataset.year); navigate('capsule'); },
  },
};
