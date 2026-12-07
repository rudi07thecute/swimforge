// Achievements screen: unlocked badges first, locked ones with progress towards them.
import { formatDate, formatNumber, escapeHtml } from '../utilities.js';
import { header, achievementBadge } from './components.js';
import { achievements } from '../state.js';

function progressText(a) {
  if (a.unit === 'm') return `${(a.value / 1000).toFixed(1)} / ${(a.target / 1000).toFixed(a.target % 1000 ? 1 : 0)} km`;
  return `${a.value} / ${a.target} ${a.unit}`;
}

export const achievementsScreen = {
  render() {
    const { list } = achievements();
    const unlocked = list.filter((a) => a.unlocked).sort((a, b) => b.date.localeCompare(a.date));
    const locked = list.filter((a) => !a.unlocked).sort((a, b) => b.value / b.target - a.value / a.target);
    const pct = Math.round((unlocked.length / list.length) * 100);
    return `
    <div class="screen">
      ${header({ title: 'Achievements', eyebrow: 'Badges', back: true })}
      <section class="card p-5 mb-6 flex items-center gap-4">
        <div class="relative w-16 h-16 shrink-0">
          <svg viewBox="0 0 36 36" class="w-16 h-16 -rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgb(var(--raised))" stroke-width="4"/>
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgb(var(--accent))" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(pct / 100) * 97.4} 97.4"/>
          </svg>
          <span class="absolute inset-0 flex items-center justify-center font-bold tabular text-sm">${pct}%</span>
        </div>
        <div><p class="text-2xl font-bold tabular">${unlocked.length} of ${list.length}</p><p class="text-sm text-muted">badges unlocked. Each one unlocks once, the first time you reach it.</p></div>
      </section>

      ${unlocked.length ? `<h2 class="section-title mb-3">Unlocked</h2>
      <ul class="grid grid-cols-2 gap-3 mb-8">${unlocked.map((a) => `
        <li class="card p-4 flex flex-col items-start gap-3">
          ${achievementBadge(a, 'w-14 h-14')}
          <div><p class="font-semibold">${escapeHtml(a.name)}</p><p class="text-sm text-muted leading-snug mt-0.5">${escapeHtml(a.description)}</p>
          <p class="chip-accent mt-2">Unlocked ${formatDate(a.date, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
        </li>`).join('')}</ul>` : ''}

      <h2 class="section-title mb-3">${unlocked.length ? 'Still to unlock' : 'Badges to unlock'}</h2>
      <ul class="card divider overflow-hidden">${locked.map((a) => {
        const p = Math.floor((a.value / a.target) * 100);
        return `
        <li class="flex items-center gap-4 p-4">
          ${achievementBadge(a, 'w-12 h-12')}
          <div class="flex-1 min-w-0">
            <p class="font-semibold">${escapeHtml(a.name)} <span class="sr-only">(locked)</span></p>
            <p class="text-sm text-muted leading-snug">${escapeHtml(a.description)}</p>
            <div class="flex items-center gap-2 mt-2">
              <div class="bar-track h-1.5 flex-1" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-label="${escapeHtml(a.name)} progress"><div class="bar-fill" style="width:${p}%"></div></div>
              <span class="text-xs text-muted tabular shrink-0">${progressText(a)}</span>
            </div>
          </div>
        </li>`;
      }).join('') || '<li class="p-6 text-center text-muted">Every badge unlocked. Amazing work.</li>'}</ul>
    </div>`;
  },
};
