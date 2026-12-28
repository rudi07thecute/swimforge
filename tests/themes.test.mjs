// Run: node tests/themes.test.mjs
// Rank themes: unlocking, fallback to Lane, and text contrast (4.5:1) of every theme in light and dark.
// Colours are read straight from src/input.css so the test checks what the app really ships.
import { readFileSync } from 'node:fs';
import { PALETTES, isUnlocked, resolvePalette, newlyUnlocked } from '../src/js/themes.js';
import { RANKS } from '../src/js/rankings.js';

let pass = 0, fail = 0;
const eq = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: got ${JSON.stringify(actual)}${ok ? '' : ` expected ${JSON.stringify(expected)}`}`);
};

// ---- Unlocking follows the rank thresholds (metres)
eq('one theme per rank', PALETTES.length, RANKS.length);
eq('Lane unlocked at 0', isUnlocked('lane', 0), true);
eq('Shallow locked at 1999', isUnlocked('shallow', 1999), false);
eq('Shallow unlocked at 2000', isUnlocked('shallow', 2000), true);
eq('Abyss locked at 199999', isUnlocked('abyss', 199999), false);
eq('Abyss unlocked at 200000', isUnlocked('abyss', 200000), true);
eq('unknown theme is never unlocked', isUnlocked('neon', 999999), false);

// ---- Fallback: a locked, unknown or missing choice shows Lane
eq('keeps an unlocked choice', resolvePalette('steel', 15000), 'steel');
eq('lost rank falls back to Lane', resolvePalette('steel', 14999), 'lane');
eq('unknown id falls back to Lane', resolvePalette('neon', 999999), 'lane');
eq('missing id falls back to Lane', resolvePalette(undefined, 999999), 'lane');

// ---- Announcing unlocks
eq('crossing 5 km unlocks Copper only', newlyUnlocked(4900, 5100).map((p) => p.id), ['copper']);
eq('a big jump unlocks several', newlyUnlocked(1000, 16000).map((p) => p.id), ['shallow', 'copper', 'steel']);
eq('no new theme inside a rank', newlyUnlocked(5100, 9000), []);

// ---- Contrast, from the shipped CSS
const css = readFileSync(new URL('../src/input.css', import.meta.url), 'utf8');
const triplet = (block, name) => block.match(new RegExp(`--${name}:\\s*(\\d+) (\\d+) (\\d+)`)).slice(1).map(Number);
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rule = (selector) => css.match(new RegExp(selector.replace(/[.[\]]/g, '\\$&') + '\\s*\\{([^}]*)\\}'))?.[1] ?? '';
const WHITE = [255, 255, 255];
// Perceptual distance between two colours (CIE76 in Lab), so "different" means different to the eye.
const lab = (c) => {
  const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = c.map(f);
  const [x, y, z] = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883];
  const q = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * q(y) - 16, 500 * (q(x) - q(y)), 200 * (q(y) - q(z))];
};
const deltaE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
for (const p of PALETTES) {
  for (const mode of ['light', 'dark']) {
    const block = rule(mode === 'light' ? `[data-palette='${p.id}']` : `.dark[data-palette='${p.id}'], .dark [data-palette='${p.id}']`);
    const t = Object.fromEntries(['bg', 'surface', 'raised', 'ink', 'muted', 'line', 'accent', 'accent-ink', 'navy', 'deep'].map((n) => [n, triplet(block, n)]));
    const pages = [t.bg, t.surface, t.raised];
    const label = `${p.name} ${mode}`;
    eq(`${label}: body text on page, cards and chips >= 7`, Math.min(...pages.map((s) => ratio(t.ink, s))) >= 7, true);
    eq(`${label}: secondary text >= 4.5`, Math.min(...pages.map((s) => ratio(t.muted, s))) >= 4.5, true);
    eq(`${label}: accent text on page, cards and chips >= 4.5`, Math.min(...pages.map((s) => ratio(t.accent, s))) >= 4.5, true);
    eq(`${label}: accent text on an accent-tinted chip >= 4.5`, ratio(t.accent, mix(t.surface, t.accent, 0.12)) >= 4.5, true);
    eq(`${label}: text on accent buttons >= 4.5`, ratio(t['accent-ink'], t.accent) >= 4.5, true);
    eq(`${label}: white on hero >= 7`, Math.min(ratio(WHITE, t.navy), ratio(WHITE, t.deep)) >= 7, true);
    const strokes = [1, 2, 3, 4].map((n) => triplet(block, `s${n}`));
    eq(`${label}: stroke colours readable on page, cards and their own chip >= 4.5`, strokes.every((c) => [...pages, ...pages.map((pg) => mix(pg, c, 0.12))].every((bg) => ratio(c, bg) >= 4.5)), true);
    eq(`${label}: the four stroke colours are told apart`, Math.min(...strokes.flatMap((a, i) => strokes.slice(i + 1).map((b) => deltaE(a, b)))) >= 22, true);
    eq(`${label}: white at 80% on hero >= 4.5`, Math.min(ratio(mix(t.navy, WHITE, 0.8), t.navy), ratio(mix(t.deep, WHITE, 0.8), t.deep)) >= 4.5, true);
  }
}
// Themes must look different from each other, not just share an accent.
const looks = PALETTES.map((p) => rule(`[data-palette='${p.id}']`));
eq('every theme has its own page colour', new Set(looks.map((b) => triplet(b, 'bg').join())).size, PALETTES.length);
for (const mode of ['light', 'dark']) {
  const blocks = PALETTES.map((p) => rule(mode === 'light' ? `[data-palette='${p.id}']` : `.dark[data-palette='${p.id}'], .dark [data-palette='${p.id}']`));
  for (const [token, min] of [['accent', 25], ['navy', 15]]) {
    const closest = Math.min(...blocks.flatMap((a, i) => blocks.slice(i + 1).map((b) => deltaE(triplet(a, token), triplet(b, token)))));
    eq(`${mode}: no two themes have a similar ${token === 'navy' ? 'hero panel' : 'accent'} (distance >= ${min})`, closest >= min, true);
  }
}
eq('every theme has its own accent', new Set(looks.map((b) => triplet(b, 'accent').join())).size, PALETTES.length);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
