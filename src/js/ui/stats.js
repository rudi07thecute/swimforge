// Screen 5: Progress and Rankings, shown as two tabs of the Stats section.
import { icon, formatKm, formatMetres, formatNumber } from '../utilities.js';
import { header, emptyState, lineChart, rankEmblem } from './components.js';
import { records, summary } from '../state.js';
import { distanceSeries, RANGES } from '../progress.js';
import { RANKS } from '../rankings.js';
import { navigate } from '../navigation.js';
import { recentList } from './home.js';

let range = '30d';

function tabs(active) {
  return `
    <div class="seg grid-cols-2 mb-6" role="tablist" aria-label="Stats view">
      <button class="seg-btn" role="tab" aria-selected="${active === 'progress'}" data-action="go" data-route="stats" data-replace="1">Progress</button>
      <button class="seg-btn" role="tab" aria-selected="${active === 'rankings'}" data-action="go" data-route="rankings" data-replace="1">Rankings</button>
    </div>`;
}

function progressView() {
  const s = summary();
  const list = records();
  const series = distanceSeries(list, range);
  const hasData = series.some((p) => p.value > 0);
  const stat = (label, value, unit, iconName) => `
    <div class="card p-4">
      <p class="flex items-center gap-1.5 text-xs font-semibold text-muted uppercase tracking-wide">${icon(iconName, 'w-3.5 h-3.5')} ${label}</p>
      <p class="stat-num text-[1.75rem] leading-none mt-2.5">${value}</p>
      <p class="text-xs text-muted mt-1">${unit}</p>
    </div>`;
  return `
    <section aria-label="Main statistics" class="grid grid-cols-3 gap-2.5 mb-6">
      ${stat('Distance', s.distance >= 10000 ? (s.distance / 1000).toFixed(1) : formatNumber(s.distance), s.distance >= 10000 ? 'kilometres' : 'metres', 'wave')}
      ${stat('Sessions', s.sessions, 'completed', 'check')}
      ${stat('Streak', s.streak.current, s.streak.current === 1 ? 'day' : 'days', 'flame')}
    </section>

    <section class="card p-4 mb-6" aria-labelledby="chart-h">
      <div class="flex items-center justify-between mb-3">
        <h2 id="chart-h" class="font-bold">Distance over time</h2>
        <span class="text-sm text-muted tabular">${formatMetres(series.reduce((a, p) => a + p.value, 0))}</span>
      </div>
      <div class="flex gap-1.5 mb-4 overflow-x-auto -mx-1 px-1" role="group" aria-label="Time range">
        ${Object.entries(RANGES).map(([k, label]) => `<button class="chip min-h-[32px] px-3 shrink-0 ${k === range ? 'bg-accent text-accentink' : ''}" aria-pressed="${k === range}" data-action="range" data-range="${k}">${label}</button>`).join('')}
      </div>
      ${hasData ? lineChart(series) : `<div class="py-6 text-center text-sm text-muted">No completed swims in this period yet.</div>`}
    </section>

    <button class="card w-full flex items-center gap-4 p-4 mb-3 text-left active:scale-[0.99] transition overflow-hidden relative" data-action="go" data-route="capsule">
      <span class="w-11 h-11 rounded-2xl bg-gradient-to-br from-accent to-navy text-white flex items-center justify-center shrink-0">${icon('capsule')}</span>
      <span class="flex-1"><span class="block font-semibold">Swim Capsule</span><span class="block text-sm text-muted">Last month at a glance</span></span>
      <span class="text-muted">${icon('right', 'w-4 h-4')}</span>
    </button>

    <button class="card w-full flex items-center gap-4 p-4 mb-6 text-left active:scale-[0.99] transition" data-action="go" data-route="calendar">
      <span class="w-11 h-11 rounded-2xl bg-accent/10 text-accent flex items-center justify-center shrink-0">${icon('calendar')}</span>
      <span class="flex-1"><span class="block font-semibold">Workout calendar</span><span class="block text-sm text-muted">Days you swam this month</span></span>
      <span class="text-muted">${icon('right', 'w-4 h-4')}</span>
    </button>

    <section aria-labelledby="recent-h">
      <div class="flex items-end justify-between mb-3">
        <h2 id="recent-h" class="section-title">Recent sessions</h2>
        <button class="btn-ghost min-h-[36px] text-sm" data-action="go" data-route="history">${icon('history', 'w-4 h-4')} Workout history</button>
      </div>
      ${list.length ? recentList(list.slice(0, 4)) : `<div class="card">${emptyState({ iconName: 'trend', title: 'No sessions yet', text: 'Completed workouts will appear here with your totals and streak.',
        cta: '<button class="btn-primary" data-action="go" data-route="explore">Generate a workout</button>' })}</div>`}
    </section>`;
}

function rankingsView() {
  const s = summary();
  const { current, next, remaining, percent, index } = s.rank;
  return `
    <section class="hero p-6 text-center mb-6" aria-labelledby="rank-h">
      <div class="flex justify-center">${rankEmblem(current, 'w-24 h-24 drop-shadow-xl')}</div>
      <p class="text-white/70 text-sm mt-3">Current rank</p>
      <h2 id="rank-h" class="text-3xl font-bold">${current.name}</h2>
      <p class="text-white/75 text-sm mt-1">${current.note}</p>
      <p class="mt-4 text-white/90 tabular"><span class="text-2xl font-bold">${formatKm(s.distance)}</span> total distance</p>
      ${next ? `
        <div class="mt-5 text-left">
          <div class="flex justify-between text-sm mb-2"><span class="text-white/80">Next: <b class="text-white">${next.name}</b></span><span class="tabular font-semibold">${percent}%</span></div>
          <div class="h-3 rounded-full bg-white/15 overflow-hidden" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="Progress to ${next.name}">
            <div class="bar-fill bg-white" style="width:${percent}%"></div>
          </div>
          <p class="text-sm text-white/80 mt-2 tabular">${formatMetres(remaining)} to go · ${next.name} at ${formatKm(next.min)}</p>
        </div>` : '<p class="mt-4 font-semibold">You have reached the highest rank.</p>'}
    </section>

    <h2 class="section-title mb-1">Rank ladder</h2>
    <p class="text-sm text-muted mb-3">Ranks are based on the total distance of your completed workouts.</p>
    <ol class="card divider overflow-hidden">
      ${RANKS.map((r, i) => `
        <li class="flex items-center gap-3 px-4 py-3 ${i === index ? 'bg-accent/[0.07]' : ''}" ${i === index ? 'aria-current="step"' : ''}>
          <span class="${i > index ? 'opacity-35 grayscale' : ''}">${rankEmblem(r, 'w-9 h-9')}</span>
          <span class="flex-1"><span class="block font-semibold">${r.name}</span><span class="block text-sm text-muted tabular">${r.min ? `From ${formatKm(r.min)}` : 'Starting rank'}</span></span>
          ${i < index ? `<span class="text-good" aria-label="Reached">${icon('check')}</span>` : i === index ? '<span class="chip-accent">You</span>' : `<span class="text-muted" aria-label="Locked">${icon('lock', 'w-4 h-4')}</span>`}
        </li>`).join('')}
    </ol>
    <p class="text-xs text-muted mt-4">Ranks show your own improvement. There is no leaderboard and no comparing with other swimmers.</p>`;
}

const make = (tab) => ({
  render: () => `
    <div class="screen">
      ${header({ title: 'Progress & Rankings', eyebrow: 'Stats', action: `<button class="icon-btn" data-action="go" data-route="achievements" aria-label="Achievements">${icon('trophy')}</button>` })}
      ${tabs(tab)}
      ${tab === 'progress' ? progressView() : rankingsView()}
    </div>`,
  actions: {
    range(el) {
      range = el.dataset.range;
      navigate(tab === 'progress' ? 'stats' : 'rankings');
    },
  },
});

export const statsScreen = make('progress');
export const rankingsScreen = make('rankings');
