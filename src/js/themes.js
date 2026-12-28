// Rank themes: each rank unlocks one colour theme. The colours live in src/input.css
// ([data-palette='id'] rules); this file only decides which themes are unlocked.
// Unlocks come from total distance, like ranks, so deleting swims can lock a theme again.
import { RANKS } from './rankings.js';

const THEME_NAMES = ['Lane', 'Shallow', 'Copper', 'Steel', 'Gold', 'Ice', 'Deep', 'Abyss'];
export const DEFAULT_PALETTE = 'lane';

export const PALETTES = RANKS.map((rank, i) => ({
  id: THEME_NAMES[i].toLowerCase(),
  name: THEME_NAMES[i],
  rank: rank.name,
  min: rank.min,
}));

export const isUnlocked = (id, distance) => PALETTES.some((p) => p.id === id && distance >= p.min);

// The chosen palette if it exists and is unlocked, otherwise the default.
export const resolvePalette = (id, distance) => (isUnlocked(id, distance) ? id : DEFAULT_PALETTE);

// Palettes that are unlocked at `after` but were not at `before`.
export const newlyUnlocked = (before, after) => PALETTES.filter((p) => after >= p.min && before < p.min);

// The phone's address bar takes the page colour of the current theme and mode.
export function syncThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `rgb(${bg.split(' ').join(',')})`);
}

export function applyPalette(id) {
  if (id === DEFAULT_PALETTE) document.documentElement.removeAttribute('data-palette');
  else document.documentElement.dataset.palette = id;
  syncThemeColor();
}
