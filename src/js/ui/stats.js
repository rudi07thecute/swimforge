// Screen 5: Progress and Rankings, shown as two tabs of the Stats section.
import { icon, formatKm, formatMetres, formatNumber } from '../utilities.js';
import { header, emptyState, distanceChart, rankEmblem, laneRope } from './components.js';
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
  const stat = (label, value, unit) => `
    <div class="card p-4">
      <p class="text-sm text-muted">${label}</p>
      <p class="stat-num text-[1.75rem] leading-none mt-3">${value}</p>
      <p class="text-xs text-muted mt-2">${unit}</p>
    </div>`;
  return `
    <section aria-label="Main statistics" class="grid grid-cols-3 gap-2 mb-4">
      ${stat('Distance', s.distance >= 10000 ? (s.distance / 1000).toFixed(1) : formatNumber(s.distance), s.distance >= 10000 ? 'kilometres' : 'metres')}
      ${stat('Sessions', s.sessions, 'completed')}
      ${stat('Streak', s.streak.current, s.streak.current === 1 ? 'day' : 'days')}
    </section>

    <section class="card p-4 mb-6" aria-labelledby="chart-h">
      <h2 id="chart-h" class="text-sm text-muted">Distance, ${RANGES[range].toLowerCase()}</h2>
      <p class="stat-num text-[1.75rem] leading-none mt-2 mb-4">${formatMetres(series.reduce((a, p) => a + p.value, 0))}</p>
      <div class="grid grid-cols-4 gap-1 mb-4 -mx-2" role="group" aria-label="Time range">
        ${Object.entries(RANGES).map(([k, label]) => `<button class="filter" aria-pressed="${k === range}" data-action="range" data-range="${k}">${label.replace('Last ', '')}</button>`).join('')}
      </div>
      ${hasData ? distanceChart(series) : `<div class="py-6 text-center text-sm text-muted">No completed swims in this period</div>`}
    </section>

    <button class="card w-full flex items-center gap-3 p-4 mb-2 text-left transition-colors hover:bg-raised/60 active:bg-raised overflow-hidden relative" data-action="go" data-route="capsule">
      <span class="row-icon">${icon('capsule')}</span>
      <span class="flex-1"><span class="block font-medium">Swim Capsule</span><span class="block text-sm text-muted">Last month at a glance</span></span>
      <span class="text-muted">${icon('right', 'w-4 h-4')}</span>
    </button>

    <button class="card w-full flex items-center gap-3 p-4 mb-8 text-left transition-colors hover:bg-raised/60 active:bg-raised" data-action="go" data-route="calendar">
      <span class="row-icon">${icon('calendar')}</span>
      <span class="flex-1"><span class="block font-medium">Workout calendar</span><span class="block text-sm text-muted">Days you swam this month</span></span>
      <span class="text-muted">${icon('right', 'w-4 h-4')}</span>
    </button>

    <section aria-labelledby="recent-h">
      <div class="flex items-end justify-between mb-3">
        <h2 id="recent-h" class="section-title">Recent sessions</h2>
        <button class="btn-ghost min-h-[36px] text-sm -mr-3 -mb-1" data-action="go" data-route="history">Workout history</button>
      </div>
      ${list.length ? recentList(list.slice(0, 4)) : `<div class="card">${emptyState({ iconName: 'trend', title: 'No sessions yet', text: 'Mark a workout as completed and it is listed here.',
        cta: '<button class="btn-primary" data-action="go" data-route="explore">Generate a workout</button>' })}</div>`}
    </section>`;
}

function rankingsView() {
  const s = summary();
  const { current, next, remaining, percent, index } = s.rank;
  return `
    <section class="hero on-water p-6 pt-8 text-center mb-8" aria-labelledby="rank-h">
      <div class="flex justify-center">${rankEmblem(current, 'w-36 h-36')}</div>
      <p class="text-white/80 text-sm mt-4">Current rank</p>
      <h2 id="rank-h" class="text-[1.75rem] leading-9 font-medium">${current.name}</h2>
      <p class="text-white/80 text-sm mt-1">${current.note}</p>
      <p class="mt-4 text-sm text-white/80 tabular">${formatKm(s.distance)} swum in total</p>
      ${next ? `
        <div class="mt-6 text-left">
          <div class="flex justify-between text-sm mb-2"><span class="text-white/80">Next: <b class="text-white">${next.name}</b></span><span class="tabular font-medium">${percent}%</span></div>
          ${laneRope(percent, `Progress to ${next.name}`)}
          <p class="text-sm text-white/80 mt-2 tabular">${formatMetres(remaining)} to go · ${next.name} at ${formatKm(next.min)}</p>
        </div>` : '<p class="mt-4 font-medium">This is the highest rank</p>'}
    </section>

    <h2 class="section-title mb-1">Rank ladder</h2>
    <p class="text-sm text-muted mb-3">Based on the total distance of your completed workouts</p>
    <ol class="card divider overflow-hidden">
      ${RANKS.map((r, i) => `
        <li class="flex items-center gap-3 px-4 py-3 ${i === index ? 'bg-accent/[0.07]' : ''}" ${i === index ? 'aria-current="step"' : ''}>
          <span class="${i > index ? 'opacity-40 grayscale' : ''}">${rankEmblem(r, 'w-10 h-10')}</span>
          <span class="flex-1"><span class="block font-medium">${r.name}</span><span class="block text-sm text-muted tabular">${r.min ? `From ${formatKm(r.min)}` : 'Starting rank'}</span></span>
          ${i < index ? `<span class="text-muted" aria-label="Reached">${icon('check')}</span>` : i === index ? '<span class="text-sm font-medium text-accent">You are here</span>' : `<span class="text-muted" aria-label="Locked">${icon('lock', 'w-4 h-4')}</span>`}
        </li>`).join('')}
    </ol>
    <p class="text-xs text-muted mt-4">Ranks show your own improvement. There is no leaderboard and no comparing with other swimmers.</p>`;
}

const make = (tab) => ({
  render: () => `
    <div class="screen">
      ${header({ title: tab === 'progress' ? 'Progress' : 'Rankings', eyebrow: 'Stats', action: `<button class="icon-btn" data-action="go" data-route="achievements" aria-label="Achievements">${icon('trophy')}</button>` })}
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
