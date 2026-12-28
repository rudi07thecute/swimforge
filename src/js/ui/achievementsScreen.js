// Achievements screen: unlocked badges first, locked ones with progress towards them.
import { formatDate, formatNumber, escapeHtml } from '../utilities.js';
import { header, achievementBadge, laneRope, countedRope } from './components.js';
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
    return `
    <div class="screen">
      ${header({ title: 'Achievements', eyebrow: 'Badges', back: true })}
      <section class="card p-5 mb-8">
        <p class="text-2xl font-medium tabular">${unlocked.length} of ${list.length}</p>
        <p class="text-sm text-muted mt-1 mb-4">Badges earned</p>
        ${countedRope(unlocked.length, list.length)}
      </section>

      ${unlocked.length ? `<h2 class="section-title mb-3">Earned</h2>
      <ul class="grid grid-cols-2 gap-3 mb-8">${unlocked.map((a) => `
        <li class="card p-4 flex flex-col items-start gap-3">
          ${achievementBadge(a, 'w-14 h-14')}
          <div><p class="font-medium">${escapeHtml(a.name)}</p><p class="text-sm text-muted leading-snug mt-0.5">${escapeHtml(a.description)}</p>
          <p class="text-xs text-muted mt-2">${formatDate(a.date, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
        </li>`).join('')}</ul>` : ''}

      <h2 class="section-title mb-3">${unlocked.length ? 'Still to earn' : 'Badges to earn'}</h2>
      <ul class="card divider overflow-hidden">${locked.map((a) => {
        const p = Math.floor((a.value / a.target) * 100);
        return `
        <li class="flex items-center gap-4 p-4">
          ${achievementBadge(a, 'w-12 h-12')}
          <div class="flex-1 min-w-0">
            <p class="font-medium">${escapeHtml(a.name)} <span class="sr-only">(locked)</span></p>
            <p class="text-sm text-muted leading-snug">${escapeHtml(a.description)}</p>
            <div class="flex items-center gap-2 mt-2">
              <div class="flex-1">${laneRope(p, `${a.name} progress`)}</div>
              <span class="text-xs text-muted tabular shrink-0">${progressText(a)}</span>
            </div>
          </div>
        </li>`;
      }).join('') || `<li class="p-6 text-center text-muted">All ${list.length} badges earned</li>`}</ul>
    </div>`;
  },
};
