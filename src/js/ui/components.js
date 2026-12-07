// Shared UI building blocks used by every screen.
import { icon, escapeHtml, formatNumber } from '../utilities.js';
import { STROKE_LABELS } from '../exerciseLibrary.js';

export const APP_NAME = '(placeholder)';

// Screen header. `back` shows a back button that returns to the previous screen.
export function header({ title, eyebrow = '', back = false, action = '' }) {
  return `
    <header class="flex items-center gap-3 mb-5 min-h-[44px]">
      ${back ? `<button class="icon-btn shrink-0" data-action="back" aria-label="Back">${icon('left')}</button>` : ''}
      <div class="min-w-0 flex-1">
        ${eyebrow ? `<p class="eyebrow">${escapeHtml(eyebrow)}</p>` : ''}
        <h1 class="text-2xl font-bold truncate">${escapeHtml(title)}</h1>
      </div>
      ${action}
    </header>`;
}

export function emptyState({ iconName = 'wave', title, text, cta = '' }) {
  return `
    <div class="flex flex-col items-center text-center px-6 py-10">
      <div class="w-14 h-14 rounded-2xl bg-accent/10 text-accent flex items-center justify-center mb-4">${icon(iconName, 'w-7 h-7')}</div>
      <p class="font-semibold">${escapeHtml(title)}</p>
      <p class="text-sm text-muted mt-1 max-w-[30ch]">${escapeHtml(text)}</p>
      ${cta ? `<div class="mt-5">${cta}</div>` : ''}
    </div>`;
}

const STROKE_TONE = {
  freestyle: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  backstroke: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  breaststroke: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  butterfly: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
};
const STROKE_ABBR = { freestyle: 'FR', backstroke: 'BK', breaststroke: 'BR', butterfly: 'FL' };
export const STROKE_COLOR = { freestyle: '#0EA5E9', backstroke: '#6366F1', breaststroke: '#14B8A6', butterfly: '#F59E0B' };

export function strokeBadge(stroke, size = '') {
  return `<span class="stroke-badge ${STROKE_TONE[stroke]} ${size}" aria-hidden="true">${STROKE_ABBR[stroke]}</span>`;
}
export const strokeName = (s) => STROKE_LABELS[s] || s;

// ---------- Sheets (bottom modals) ----------
let lastFocus = null;
export function openSheet(html, { label = 'Dialog' } = {}) {
  lastFocus = document.activeElement;
  const overlay = document.getElementById('overlay');
  overlay.innerHTML = `
    <div class="backdrop" data-action="close-sheet"></div>
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(label)}">
      <div class="sticky top-0 bg-surface/95 backdrop-blur pt-3 pb-1 flex justify-center z-10"><span class="w-10 h-1.5 rounded-full bg-line"></span></div>
      <div class="px-5 pt-2">${html}</div>
    </section>`;
  document.body.style.overflow = 'hidden';
  const first = overlay.querySelector('.sheet input, .sheet select, .sheet button:not([data-action="close-sheet"]), .sheet summary');
  (first || overlay.querySelector('.sheet')).focus?.();
}
export function closeSheet() {
  const overlay = document.getElementById('overlay');
  if (!overlay.innerHTML) return;
  overlay.innerHTML = '';
  document.body.style.overflow = '';
  lastFocus?.focus?.();
}
export const sheetOpen = () => Boolean(document.getElementById('overlay')?.innerHTML);

export function sheetHeader(title, subtitle = '') {
  return `
    <div class="flex items-start gap-3 mb-4">
      <div class="flex-1">
        <h2 class="text-xl font-bold">${escapeHtml(title)}</h2>
        ${subtitle ? `<p class="text-sm text-muted mt-0.5">${escapeHtml(subtitle)}</p>` : ''}
      </div>
      <button class="icon-btn w-9 h-9" data-action="close-sheet" aria-label="Close">${icon('close', 'w-4 h-4')}</button>
    </div>`;
}

// ---------- Toasts ----------
const TONES = { accent: 'bg-accent/15 text-accent', good: 'bg-good/15 text-good', bad: 'bg-bad/15 text-bad' };
export function toast(message, { iconName = 'check', tone = 'accent', timeout = 3200 } = {}) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="w-8 h-8 rounded-full ${TONES[tone]} flex items-center justify-center shrink-0">${icon(iconName, 'w-4 h-4')}</span><span>${message}</span>`;
  box.appendChild(el);
  setTimeout(() => el.remove(), timeout);
}

// ---------- Charts (plain SVG) ----------
const W = 320;

// Line chart of values with labels. Uses real data only; caller handles empty state.
export function lineChart(series, { height = 150, unit = 'm' } = {}) {
  const H = height;
  const pad = { l: 6, r: 6, t: 18, b: 22 };
  const max = Math.max(...series.map((p) => p.value), 1);
  const nice = niceMax(max);
  const step = series.length > 1 ? (W - pad.l - pad.r) / (series.length - 1) : 0;
  const x = (i) => pad.l + i * step;
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
  const pts = series.map((p, i) => [x(i), y(p.value)]);
  const line = pts.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)},${b.toFixed(1)}`).join(' ');
  const area = `${line} L${x(series.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const every = Math.ceil(series.length / 7);
  const total = series.reduce((s, p) => s + p.value, 0);
  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto overflow-visible" role="img"
         aria-label="Line chart, ${series.length} points, total ${formatNumber(total)} ${unit}, highest ${formatNumber(max)} ${unit}">
      <defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="rgb(var(--accent))" stop-opacity=".28"/><stop offset="1" stop-color="rgb(var(--accent))" stop-opacity="0"/>
      </linearGradient></defs>
      ${[0.5, 1].map((f) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(nice * f)}" y2="${y(nice * f)}" stroke="rgb(var(--line))" stroke-dasharray="3 4"/>
        <text x="${W - pad.r}" y="${y(nice * f) - 4}" text-anchor="end" font-size="9" fill="rgb(var(--muted))">${formatNumber(nice * f)} ${unit}</text>`).join('')}
      <line x1="${pad.l}" x2="${W - pad.r}" y1="${H - pad.b}" y2="${H - pad.b}" stroke="rgb(var(--line))"/>
      <path d="${area}" fill="url(#lg)"/>
      <path d="${line}" fill="none" stroke="rgb(var(--accent))" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" class="chart-line" style="--len:1200"/>
      ${pts.map(([a, b], i) => (series[i].value ? `<circle cx="${a}" cy="${b}" r="3" fill="rgb(var(--surface))" stroke="rgb(var(--accent))" stroke-width="2"/>` : '')).join('')}
      ${series.map((p, i) => (i % every === 0 || i === series.length - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="9" fill="rgb(var(--muted))">${escapeHtml(p.label)}</text>` : '')).join('')}
    </svg>`;
}

// Vertical bar chart (Swim Capsule activity).
export function barChart(values, labels, { height = 120, unit = 'm', color = 'rgb(var(--accent))' } = {}) {
  const H = height;
  const pad = { t: 8, b: 18 };
  const max = Math.max(...values, 1);
  const slot = W / values.length;
  const bw = Math.max(2, slot * 0.62);
  const every = Math.ceil(values.length / 8);
  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto" role="img" aria-label="Bar chart, highest ${formatNumber(max)} ${unit}">
      ${values.map((v, i) => {
        const h = v ? Math.max(3, (H - pad.t - pad.b) * (v / max)) : 2;
        return `<rect x="${(i * slot + (slot - bw) / 2).toFixed(1)}" y="${(H - pad.b - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, bw / 2)}"
          fill="${v ? color : 'rgb(var(--line))'}"><title>${escapeHtml(labels[i])}: ${formatNumber(v)} ${unit}</title></rect>`;
      }).join('')}
      ${labels.map((l, i) => (i % every === 0 ? `<text x="${(i * slot + slot / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="9" fill="rgb(var(--muted))">${escapeHtml(l)}</text>` : '')).join('')}
    </svg>`;
}

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

// ---------- Emblems ----------
// Rank emblem: a shield with a wave crest, tinted with the rank colour.
export function rankEmblem(rank, size = 'w-20 h-20') {
  return `
    <svg class="${size}" viewBox="0 0 80 80" aria-hidden="true">
      <defs><linearGradient id="rg-${rank.id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${rank.color}" stop-opacity=".95"/><stop offset="1" stop-color="${rank.color}" stop-opacity=".65"/></linearGradient></defs>
      <path d="M40 4 70 14v24c0 19-13 32-30 38C23 70 10 57 10 38V14z" fill="url(#rg-${rank.id})"/>
      <path d="M40 10 64 18v20c0 15-10 26-24 31-14-5-24-16-24-31V18z" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>
      <path d="M22 42c4 0 4-3 9-3s5 3 9 3 4-3 9-3 5 3 9 3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <path d="M22 51c4 0 4-3 9-3s5 3 9 3 4-3 9-3 5 3 9 3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
      <path d="m40 20 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#fff"/>
    </svg>`;
}

// Achievement badge: hexagon with an icon. Locked badges are greyed out with a lock.
export function achievementBadge(a, size = 'w-16 h-16') {
  const fill = a.unlocked ? 'rgb(var(--accent))' : 'rgb(var(--raised))';
  return `
    <div class="relative ${size} shrink-0" aria-hidden="true">
      <svg viewBox="0 0 64 64" class="absolute inset-0 w-full h-full">
        <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="${fill}" ${a.unlocked ? '' : 'stroke="rgb(var(--line))" stroke-width="2"'}/>
        ${a.unlocked ? '<path d="M32 9 52 20.5v23L32 55 12 43.5v-23z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>' : ''}
      </svg>
      <div class="absolute inset-0 flex items-center justify-center ${a.unlocked ? 'text-accentink' : 'text-muted'}">
        ${icon(a.unlocked ? a.icon : 'lock', 'w-6 h-6')}
      </div>
    </div>`;
}
