// App start-up: registers screens, draws the bottom navigation and handles all events
// through a few delegated listeners (no listener per button, so nothing leaks between screens).
import { registerRoute, startRouter, navigate, back, currentRoute, setRenderHook, TAB_OF } from './navigation.js';
import { icon } from './utilities.js';
import { closeSheet, sheetOpen, toast } from './ui/components.js';
import { setStorageErrorHandler } from './storage.js';
import { recordsChanged, settings } from './state.js';
import { home } from './ui/home.js';
import { generator } from './ui/generator.js';
import { workoutScreen } from './ui/workout.js';
import { statsScreen, rankingsScreen } from './ui/stats.js';
import { historyScreen } from './ui/history.js';
import { achievementsScreen } from './ui/achievementsScreen.js';
import { capsuleScreen } from './ui/capsule.js';
import { calendarScreen } from './ui/calendar.js';
import { settingsScreen, applyTheme, captureInstallPrompt } from './settings.js';

const SCREENS = {
  home, explore: generator, workout: workoutScreen, stats: statsScreen, rankings: rankingsScreen,
  history: historyScreen, achievements: achievementsScreen, capsule: capsuleScreen, calendar: calendarScreen, settings: settingsScreen,
};
Object.entries(SCREENS).forEach(([name, screen]) => registerRoute(name, screen));
const screen = () => SCREENS[currentRoute()];

const TABS = [
  { id: 'home', label: 'Home', iconName: 'home' },
  { id: 'stats', label: 'Stats', iconName: 'stats' },
  { id: 'explore', label: 'Explore', iconName: 'explore' },
  { id: 'settings', label: 'Settings', iconName: 'settings' },
];

function drawNav() {
  document.getElementById('nav').innerHTML = TABS.map((t) => `
    <a href="#/${t.id}" class="nav-item" data-tab="${t.id}" data-action="tab">
      ${icon(t.iconName, 'w-[1.375rem] h-[1.375rem]')}<span>${t.label}</span><span class="nav-dot"></span>
    </a>`).join('');
}

setRenderHook((route) => {
  closeSheet();
  const tab = TAB_OF[route];
  document.querySelectorAll('.nav-item').forEach((a) => {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
});

// Actions any screen can use.
const GLOBAL = {
  back: () => back(),
  'close-sheet': () => closeSheet(),
  go: (el) => navigate(el.dataset.route, { replace: Boolean(el.dataset.replace) }),
  tab: (el, e) => {
    e.preventDefault();
    navigate(el.dataset.tab);
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const name = el.dataset.action;
  const handler = screen()?.actions?.[name] || GLOBAL[name];
  if (handler) handler(el, e);
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  screen()?.forms?.[form.dataset.form]?.(form, e);
});

document.addEventListener('input', (e) => screen()?.onInput?.(e));
document.addEventListener('change', (e) => screen()?.onChange?.(e));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetOpen()) closeSheet();
});

setStorageErrorHandler(() => toast('Could not save. Your device storage may be full or blocked.', { iconName: 'info', tone: 'bad' }));

applyTheme(settings().theme);
captureInstallPrompt();
recordsChanged(); // make sure stored badges match the records on start-up
drawNav();
startRouter();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js').catch(() => {}));
}
