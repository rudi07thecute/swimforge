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
const base = { light: rule(':root'), dark: rule('.dark') };
for (const p of PALETTES) {
  for (const mode of ['light', 'dark']) {
    const block = p.id === 'lane' && !rule(mode === 'light' ? "[data-palette='lane']" : `.dark[data-palette='lane'], .dark [data-palette='lane']`)
      ? base[mode]
      : rule(mode === 'light' ? `[data-palette='${p.id}']` : `.dark[data-palette='${p.id}'], .dark [data-palette='${p.id}']`);
    const accent = triplet(block, 'accent'), ink = triplet(block, 'accent-ink'), navy = triplet(block, 'navy'), deep = triplet(block, 'deep');
    const surfaces = ['surface', 'bg', 'raised'].map((n) => triplet(base[mode], n));
    const accentText = Math.min(...surfaces.map((s) => ratio(accent, s)));
    eq(`${p.name} ${mode}: accent text on surfaces >= 4.5`, accentText >= 4.5, true);
    eq(`${p.name} ${mode}: text on accent buttons >= 4.5`, ratio(ink, accent) >= 4.5, true);
    eq(`${p.name} ${mode}: white on hero >= 7`, Math.min(ratio([255, 255, 255], navy), ratio([255, 255, 255], deep)) >= 7, true);
  }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
