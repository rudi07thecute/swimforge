// Screen 1: Home dashboard.
import { icon, escapeHtml, formatDate, formatMetres, formatKm, dayKey, MONTHS } from '../utilities.js';
import { APP_NAME, strokeBadge, strokeName, emptyState, laneRope, poolWater, rankEmblem } from './components.js';
import { records, summary, achievements, profile } from '../state.js';
import { GOAL_LABELS } from '../exerciseLibrary.js';
import { previousMonth } from '../swimCapsule.js';
import { openGuide } from './guide.js';

// Under 1 km the distance reads better in metres.
const togo = (m) => (m < 1000 ? formatMetres(m) : formatKm(m));

export function recentList(list) {
  return `<ul class="card divider overflow-hidden">${list.map((r) => `
    <li class="flex items-center gap-3 px-4 py-3">
      ${strokeBadge(r.stroke)}
      <div class="flex-1 min-w-0">
        <p class="font-medium truncate">${strokeName(r.stroke)} <span class="text-muted font-normal">· ${GOAL_LABELS[r.goal] || ''}</span></p>
        <p class="text-sm text-muted">${formatDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${r.minutes} min</p>
      </div>
      <p class="font-medium tabular">${formatMetres(r.distance)}</p>
    </li>`).join('')}</ul>`;
}

export const home = {
  render() {
    const p = profile();
    const s = summary();
    const badges = achievements().list;
    const unlocked = badges.filter((b) => b.unlocked).length;
    const recent = records().slice(0, 3);
    const { current, next, remaining, percent } = s.rank;
    const today = formatDate(dayKey(), { weekday: 'long', day: 'numeric', month: 'long' });

    const tiles = [
      { route: 'stats', title: 'Progress', value: formatKm(s.distance), text: `${s.sessions} session${s.sessions === 1 ? '' : 's'}` },
      { route: 'rankings', title: 'Rank', value: current.name, text: next ? `Next is ${next.name}` : 'Highest rank', art: rankEmblem(current, 'w-9 h-9') },
      { route: 'achievements', title: 'Achievements', value: `${unlocked} of ${badges.length}`, text: 'Badges earned' },
      { route: 'capsule', title: 'Swim Capsule', value: MONTHS[previousMonth().month], text: 'Last month' },
    ];

    return `
    <div class="screen">
      <header class="flex items-center justify-between mb-5">
        <div class="flex items-center gap-2.5">
          <span class="text-accent">${icon('wave', 'w-6 h-6')}</span>
          <span class="font-medium">${APP_NAME}</span>
        </div>
        ${s.streak.current ? `<span class="text-sm text-muted tabular">${s.streak.current} day streak</span>` : ''}
      </header>

      <section class="hero pool on-water p-6 mb-6" aria-labelledby="next-rank">
        ${poolWater()}
        <div class="relative">
          <p class="text-white/90 text-sm">${p.name ? `${escapeHtml(p.name)} · ` : ''}${today}</p>
          <h1 id="next-rank" class="text-4xl leading-[1.08] font-medium mt-3 tabular" style="letter-spacing:-0.01em">${next ? `${togo(remaining)}<br>to ${next.name}` : `${formatKm(s.distance)}<br>swum`}</h1>
          <div class="mt-16">
            ${laneRope(percent, next ? `Progress to ${next.name}` : 'Highest rank reached')}
            <div class="flex justify-between mt-2 text-sm text-white/90 tabular"><span>${current.name}</span><span>${next ? `${percent}%` : 'Highest rank'}</span></div>
          </div>
          <button class="btn w-full mt-6 bg-white text-navy min-h-[52px] hover:bg-white/90" data-action="go" data-route="explore">Start today's workout</button>
        </div>
      </section>

      <section aria-label="Quick access" class="grid grid-cols-2 gap-3 mb-6">
        ${tiles.map((t) => `
          <button class="tile relative flex flex-col" data-action="go" data-route="${t.route}">
            <span class="text-sm text-muted">${t.title}</span>
            <span class="text-xl leading-6 font-medium tabular mt-3 ${t.art ? 'pr-1' : ''}">${escapeHtml(t.value)}</span>
            <span class="text-sm text-muted mt-1">${escapeHtml(t.text)}</span>
            ${t.art ? `<span class="absolute top-3 right-3">${t.art}</span>` : ''}
          </button>`).join('')}
      </section>

      <button class="card w-full flex items-center gap-3 p-4 text-left mb-8 transition-colors hover:bg-raised/60 active:bg-raised" data-action="guide">
        <span class="row-icon">${icon('guide')}</span>
        <span class="flex-1"><span class="block font-medium">Swim Guide</span>
          <span class="block text-sm text-muted">Strokes, workout terms and how the app works</span></span>
        <span class="text-muted">${icon('right', 'w-4 h-4')}</span>
      </button>

      <section aria-labelledby="recent">
        <div class="flex items-end justify-between mb-3">
          <h2 id="recent" class="section-title">Recent activity</h2>
          ${recent.length ? `<button class="btn-ghost min-h-[36px] text-sm -mr-3 -mb-1" data-action="go" data-route="history">See all</button>` : ''}
        </div>
        ${recent.length ? recentList(recent) : `<div class="card">${emptyState({ iconName: 'drop', title: 'No swims yet', text: 'Generate a workout, swim it, then mark it as completed. It will show up here.' })}</div>`}
      </section>
    </div>`;
  },
  actions: {
    guide: () => openGuide(),
  },
};
