// Shared UI building blocks used by every screen.
import { icon, escapeHtml, formatNumber } from '../utilities.js';
import { STROKE_LABELS } from '../exerciseLibrary.js';
import { RANKS } from '../rankings.js';

export const APP_NAME = 'SwimForge';

// Screen header. `back` shows a back button that returns to the previous screen.
export function header({ title, eyebrow = '', back = false, action = '' }) {
  return `
    <header class="flex items-center gap-3 mb-5 min-h-[44px]">
      ${back ? `<button class="icon-btn shrink-0" data-action="back" aria-label="Back">${icon('left')}</button>` : ''}
      <div class="min-w-0 flex-1">
        ${eyebrow ? `<p class="eyebrow">${escapeHtml(eyebrow)}</p>` : ''}
        <h1 class="page-title truncate">${escapeHtml(title)}</h1>
      </div>
      ${action}
    </header>`;
}

export function emptyState({ iconName = 'wave', title, text, cta = '' }) {
  return `
    <div class="flex flex-col items-center text-center px-6 py-10">
      <div class="text-muted mb-3">${icon(iconName, 'w-6 h-6')}</div>
      <p class="font-medium">${escapeHtml(title)}</p>
      <p class="text-sm text-muted mt-1 max-w-[30ch]">${escapeHtml(text)}</p>
      ${cta ? `<div class="mt-5">${cta}</div>` : ''}
    </div>`;
}

const STROKE_ABBR = { freestyle: 'FR', backstroke: 'BK', breaststroke: 'BR', butterfly: 'FL' };
// Each theme sets its own four stroke colours. Used only where a colour stands for a stroke.
export const STROKE_COLOR = { freestyle: 'rgb(var(--s1))', backstroke: 'rgb(var(--s2))', breaststroke: 'rgb(var(--s3))', butterfly: 'rgb(var(--s4))' };

export function strokeBadge(stroke, size = '') {
  return `<span class="stroke-badge ${size}" aria-hidden="true">${STROKE_ABBR[stroke]}</span>`;
}
// ---------- Lane rope (the app's progress bar) ----------
export function laneRope(percent, label) {
  return `<div class="rope" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="${escapeHtml(label)}">
    <div class="rope-fill" style="width:${percent}%"></div></div>`;
}
// One float per item, for small totals such as badges.
export function countedRope(done, total) {
  return `<div class="rope-count" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div>`;
}

// ---------- Pool (home hero) ----------
// The pool seen from the starting block: tile lines on the floor, bent by the water, and light on the surface.
const POOL = { w: 360, h: 340, cx: 236, far: 14 };
function tileLine(lane) {
  const left = [], right = [];
  for (let y = POOL.far; y <= POOL.h + 8; y += 5) {
    const t = (y - POOL.far) / (POOL.h - POOL.far); // 0 at the far wall, 1 at the block
    const x = POOL.cx + lane * (44 + 104 * t);
    const half = 3.5 + 10 * t;
    const bend = Math.sin(y / (7 + 9 * t) + lane * 1.7) * (0.6 + 4.2 * t);
    left.push(`${(x - half + bend).toFixed(1)},${y}`);
    right.unshift(`${(x + half + bend * 0.6).toFixed(1)},${y}`);
  }
  const x = POOL.cx + lane * 44;
  return `<path d="M${left.join('L')}L${right.join('L')}Z"/><rect x="${x - 11}" y="${POOL.far - 3}" width="22" height="5" rx="1"/>`;
}
function glints() {
  let out = '';
  for (let row = 0; row < 15; row++) {
    const t = row / 14;
    const y = POOL.far + 14 + t * t * 120 + t * 170;
    const gap = 52 + 52 * t;
    for (let x = ((row * 37) % 60) - 30; x < POOL.w; x += gap) {
      const w = (14 + 40 * t) * (0.7 + 0.3 * Math.sin(row * 2.3 + x));
      const h = 1 + 2.6 * t;
      const px = x + 9 * Math.sin(x * 0.7 + row);
      out += `<path d="M${px.toFixed(1)} ${y.toFixed(1)}q${(w / 2).toFixed(1)} ${(-h * 2).toFixed(1)} ${w.toFixed(1)} 0q${(-w / 2).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(-w).toFixed(1)} 0z"/>`;
    }
  }
  return out;
}
export function poolWater() {
  return `
    <svg class="pool-art" viewBox="0 0 ${POOL.w} ${POOL.h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g class="pool-line" opacity=".6">${[-3, -2, -1, 0, 1, 2].map(tileLine).join('')}</g>
      <g class="pool-glint" opacity=".18">${glints()}</g>
    </svg>`;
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
      <div class="sticky top-0 bg-surface pt-3 pb-1 flex justify-center z-10"><span class="w-10 h-1 rounded-full bg-line"></span></div>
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
        <h2 class="text-xl font-medium">${escapeHtml(title)}</h2>
        ${subtitle ? `<p class="text-sm text-muted mt-0.5">${escapeHtml(subtitle)}</p>` : ''}
      </div>
      <button class="icon-btn w-10 h-10" data-action="close-sheet" aria-label="Close">${icon('close', 'w-4 h-4')}</button>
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

// Distance chart: one lane per day (or month), each swim a column of floats. Lane ropes split the weeks.
// Uses real data only; caller handles the empty state.
export function distanceChart(series, { height = 190, unit = 'm' } = {}) {
  const H = height;
  const pad = { t: 24, b: 24 };
  const base = H - pad.b;
  const max = Math.max(...series.map((p) => p.value), 1);
  const slot = W / series.length;
  const bw = Math.min(26, Math.max(5, slot * 0.6));
  const x = (i) => i * slot + slot / 2;
  const h = (v) => (base - pad.t) * (v / max);
  const best = series.findIndex((p) => p.value === max);
  const total = series.reduce((s, p) => s + p.value, 0);
  // Ropes between every lane when there are few, otherwise one per week counted back from today.
  const group = series.length > 12 ? 7 : 1;
  const ropes = series.map((_, i) => i).filter((i) => i > 0 && (series.length - i) % group === 0);
  const every = Math.ceil(series.length / 7);
  const anchor = x(best) < 40 ? 'start' : x(best) > W - 40 ? 'end' : 'middle';
  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto max-h-[320px]" role="img"
         aria-label="Distance chart, ${series.length} columns, total ${formatNumber(total)} ${unit}, highest ${formatNumber(max)} ${unit}">
      <g stroke="rgb(var(--line))" stroke-width="2.5" stroke-dasharray="5 1.5">
        ${ropes.map((i) => `<line x1="${(i * slot).toFixed(1)}" x2="${(i * slot).toFixed(1)}" y1="${pad.t}" y2="${base}"/>`).join('')}
      </g>
      <line x1="0" x2="${W}" y1="${base + 0.5}" y2="${base + 0.5}" stroke="rgb(var(--muted))" stroke-opacity=".5"/>
      <g class="chart-columns" stroke="rgb(var(--accent))" stroke-width="${bw.toFixed(1)}" stroke-dasharray="7 1.5">
        ${series.map((p, i) => (p.value ? `<line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${base}" y2="${(base - Math.max(3, h(p.value))).toFixed(1)}"><title>${escapeHtml(p.label)}: ${formatNumber(p.value)} ${unit}</title></line>` : '')).join('')}
      </g>
      <text x="${anchor === 'start' ? 0 : anchor === 'end' ? W : x(best).toFixed(1)}" y="${pad.t - 8}" text-anchor="${anchor}" font-size="12" font-weight="500" fill="rgb(var(--ink))">${formatNumber(max)} ${unit}</text>
      ${series.map((p, i) => ((series.length - 1 - i) % every === 0 ? `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${series.length > 12 && i === series.length - 1 ? 'end' : 'middle'}" ${series.length > 12 && i === series.length - 1 ? `dx="${(slot / 2).toFixed(1)}"` : ''} font-size="12" fill="rgb(var(--muted))">${escapeHtml(p.label)}</text>` : '')).join('')}
    </svg>`;
}

// Vertical bar chart (Swim Capsule activity).
export function barChart(values, labels, { height = 120, unit = 'm', color = 'rgb(var(--accent))' } = {}) {
  const H = height;
  const pad = { t: 8, b: 22 };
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
      ${labels.map((l, i) => (i % every === 0 ? `<text x="${(i * slot + slot / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="12" fill="rgb(var(--muted))">${escapeHtml(l)}</text>` : '')).join('')}
    </svg>`;
}

// ---------- Emblems ----------
// Rank emblem: an enamel shield that fills with water. Every rank raises the waterline, from Ripple to Ocean Legend.
const mix = (hex, to, amount) => '#' + [1, 3, 5].map((i) => {
  const a = parseInt(hex.slice(i, i + 2), 16);
  return Math.round(a + (to - a) * amount).toString(16).padStart(2, '0');
}).join('');
export function rankEmblem(rank, size = 'w-20 h-20') {
  const level = 60 - RANKS.findIndex((r) => r.id === rank.id) * 4.6;
  const wave = (y) => `M8 ${y}q4-3.5 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0`;
  const c = rank.color;
  const id = `rank-${rank.id}`;
  return `
    <svg class="${size}" viewBox="0 0 80 80" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="M40 9.5 65 18v20c0 16-10.500 26.500-25 32-14.500-5.500-25-16-25-32V18z"/></clipPath></defs>
      <path d="M40 3 71 13.500v24.500c0 20-13.500 33-31 39C22.500 71 9 58 9 38V13.500z" fill="${mix(c, 255, 0.62)}"/>
      <path d="M40 3 71 13.500v24.500c0 20-13.500 33-31 39z" fill="${mix(c, 255, 0.34)}"/>
      <g clip-path="url(#${id})">
        <path d="M0 0h80v80H0z" fill="${mix(c, 0, 0.52)}"/>
        <path d="${wave(level)}V80H8z" fill="${c}"/>
        <path d="${wave(level + 9)}V80H8z" fill="${mix(c, 0, 0.18)}"/>
        <path d="${wave(level)}" fill="none" stroke="#fff" stroke-width="2"/>
        <path d="M40 0h40v80H40z" fill="#000" fill-opacity=".14"/>
      </g>
      <path d="m40 17 2.900 5.900 6.500.9-4.700 4.600 1.100 6.500-5.800-3.100-5.800 3.100 1.100-6.500-4.700-4.600 6.500-.9z" fill="#fff"/>
    </svg>`;
}

// Achievement badge: hexagon with an icon. Locked badges are greyed out with a lock.
export function achievementBadge(a, size = 'w-16 h-16') {
  const fill = a.unlocked ? 'rgb(var(--accent))' : 'rgb(var(--raised))';
  return `
    <div class="relative ${size} shrink-0" aria-hidden="true">
      <svg viewBox="0 0 64 64" class="absolute inset-0 w-full h-full">
        <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="${fill}" ${a.unlocked ? '' : 'stroke="rgb(var(--line))" stroke-width="2"'}/>
        ${a.unlocked ? '<path d="M32 9 52 20.5v23L32 55 12 43.5v-23z" fill="none" stroke="rgb(var(--accent-ink))" stroke-opacity=".35" stroke-width="1.5"/>' : ''}
      </svg>
      <div class="absolute inset-0 flex items-center justify-center ${a.unlocked ? 'text-accentink' : 'text-muted'}">
        ${icon(a.unlocked ? a.icon : 'lock', 'w-6 h-6')}
      </div>
    </div>`;
}
