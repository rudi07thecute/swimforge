// Screen 1: Home dashboard.
import { icon, escapeHtml, formatDate, formatMetres, formatKm } from '../utilities.js';
import { APP_NAME, strokeBadge, strokeName, emptyState } from './components.js';
import { records, summary, achievements, profile } from '../state.js';
import { GOAL_LABELS } from '../exerciseLibrary.js';
import { openGuide } from './guide.js';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function recentList(list) {
  return `<ul class="card divider overflow-hidden">${list.map((r) => `
    <li class="flex items-center gap-3 px-4 py-3">
      ${strokeBadge(r.stroke)}
      <div class="flex-1 min-w-0">
        <p class="font-semibold truncate">${strokeName(r.stroke)} <span class="text-muted font-normal">· ${GOAL_LABELS[r.goal] || ''}</span></p>
        <p class="text-sm text-muted">${formatDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${r.minutes} min</p>
      </div>
      <p class="font-semibold tabular">${formatMetres(r.distance)}</p>
    </li>`).join('')}</ul>`;
}

export const home = {
  render() {
    const p = profile();
    const s = summary();
    const badges = achievements().list;
    const unlocked = badges.filter((b) => b.unlocked).length;
    const recent = records().slice(0, 3);
    const name = p.name ? escapeHtml(p.name) : 'Swimmer';

    const tiles = [
      { route: 'stats', iconName: 'trend', title: 'Your Progress', text: s.sessions ? `${formatKm(s.distance)} swum` : 'Distance, sessions, streak' },
      { route: 'rankings', iconName: 'medal', title: 'Rankings', text: s.rank.current.name },
      { route: 'achievements', iconName: 'trophy', title: 'Achievements', text: `${unlocked} of ${badges.length} unlocked` },
      { route: 'capsule', iconName: 'capsule', title: 'Swim Capsule', text: 'Your month in review' },
    ];

    return `
    <div class="screen">
      <header class="flex items-center justify-between mb-5">
        <div class="flex items-center gap-2.5">
          <span class="w-9 h-9 rounded-xl bg-navy text-white flex items-center justify-center">${icon('wave', 'w-5 h-5')}</span>
          <span class="font-bold">${APP_NAME}</span>
        </div>
        ${s.streak.current ? `<span class="chip-accent" title="Current streak">${icon('flame', 'w-3.5 h-3.5')} ${s.streak.current} day streak</span>` : ''}
      </header>

      <section class="hero p-6 pb-5 mb-6" aria-labelledby="welcome">
        <svg class="absolute -right-8 -bottom-6 w-64 opacity-[0.12]" viewBox="0 0 200 80" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3">
          <path d="M0 20c15 0 15-10 30-10s15 10 30 10 15-10 30-10 15 10 30 10 15-10 30-10 15 10 30 10 15-10 20-10"/>
          <path d="M0 42c15 0 15-10 30-10s15 10 30 10 15-10 30-10 15 10 30 10 15-10 30-10 15 10 30 10 15-10 20-10"/>
          <path d="M0 64c15 0 15-10 30-10s15 10 30 10 15-10 30-10 15 10 30 10 15-10 30-10 15 10 30 10 15-10 20-10"/>
        </svg>
        <p class="text-white/70 text-sm font-medium">${greeting()}</p>
        <h1 id="welcome" class="text-[1.75rem] leading-tight font-bold mt-1">Welcome back,<br>${name}.</h1>
        <p class="text-white/75 mt-2 text-[0.9375rem]">Smarter training. Better results.</p>
        <button class="btn w-full mt-6 bg-white text-navy min-h-[56px] text-base shadow-lift hover:bg-white/95" data-action="go" data-route="explore">
          ${icon('play', 'w-4 h-4')} Start Today's Workout
        </button>
        <div class="flex justify-between mt-4 text-sm text-white/80 tabular">
          <span>${formatKm(s.distance)} total</span><span>${s.sessions} session${s.sessions === 1 ? '' : 's'}</span><span>${s.rank.current.name}</span>
        </div>
      </section>

      <section aria-label="Quick access" class="grid grid-cols-2 gap-3 mb-6">
        ${tiles.map((t) => `
          <button class="tile flex flex-col gap-3 min-h-[118px]" data-action="go" data-route="${t.route}">
            <span class="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center">${icon(t.iconName)}</span>
            <span><span class="block font-semibold">${t.title}</span><span class="block text-sm text-muted mt-0.5 leading-snug">${escapeHtml(t.text)}</span></span>
          </button>`).join('')}
      </section>

      <button class="card w-full flex items-center gap-4 p-4 text-left mb-7 active:scale-[0.99] transition" data-action="guide">
        <span class="w-11 h-11 rounded-2xl bg-navy text-white flex items-center justify-center shrink-0">${icon('guide')}</span>
        <span class="flex-1"><span class="block font-semibold">Swim Guide</span>
          <span class="block text-sm text-muted">Strokes, workout terms and how the app works</span></span>
        <span class="text-muted">${icon('right', 'w-4 h-4')}</span>
      </button>

      <section aria-labelledby="recent">
        <div class="flex items-end justify-between mb-3">
          <h2 id="recent" class="section-title">Recent activity</h2>
          ${recent.length ? `<button class="btn-ghost min-h-[36px] text-sm" data-action="go" data-route="history">See all</button>` : ''}
        </div>
        ${recent.length ? recentList(recent) : `<div class="card">${emptyState({ iconName: 'drop', title: 'Your first swim is waiting', text: 'Generate a workout, swim it, then mark it as completed to start tracking.' })}</div>`}
      </section>
    </div>`;
  },
  actions: {
    guide: () => openGuide(),
  },
};
