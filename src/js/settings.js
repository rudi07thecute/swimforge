// Screen 6: Settings. Profile, appearance, notifications, help, about, install and reset.
import { icon, escapeHtml, formatKm } from './utilities.js';
import { header, openSheet, closeSheet, sheetHeader, toast, APP_NAME, strokeName } from './ui/components.js';
import { STROKES, LEVELS, LEVEL_LABELS } from './exerciseLibrary.js';
import { KEYS, saveData, loadData, clearUserData } from './storage.js';
import { validateProfile } from './validation.js';
import { profile, settings, recordsChanged, refreshPalette, summary } from './state.js';
import { PALETTES, isUnlocked, resolvePalette } from './themes.js';
import { navigate } from './navigation.js';
import { openHelp } from './ui/guide.js';
import { dropdown, stepper } from './ui/widgets.js';

export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#061221' : '#f3f6f9');
}

let installEvent = null;
export function captureInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
  window.addEventListener('appinstalled', () => { installEvent = null; toast('App installed on your home screen'); });
}
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

function row({ action, iconName, title, sub = '', right = icon('right', 'w-4 h-4'), tone = '' }) {
  return `
    <button class="row-link" data-action="${action}">
      <span class="w-9 h-9 rounded-xl flex items-center justify-center ${tone || 'bg-accent/10 text-accent'}">${icon(iconName, 'w-[1.125rem] h-[1.125rem]')}</span>
      <span class="flex-1 min-w-0"><span class="block font-semibold">${title}</span>${sub ? `<span class="block text-sm text-muted truncate">${sub}</span>` : ''}</span>
      <span class="text-muted">${right}</span>
    </button>`;
}

function toggle(name, label, desc, checked) {
  return `
    <label class="flex items-start gap-4 py-3.5 cursor-pointer">
      <span class="flex-1"><span class="block font-semibold">${label}</span><span class="block text-sm text-muted">${desc}</span></span>
      <span class="relative inline-flex shrink-0 mt-0.5">
        <input type="checkbox" name="${name}" class="peer sr-only" ${checked ? 'checked' : ''} />
        <span class="w-12 h-7 rounded-full bg-line peer-checked:bg-accent transition peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2"></span>
        <span class="absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition peer-checked:translate-x-5"></span>
      </span>
    </label>`;
}

export const settingsScreen = {
  render() {
    const p = profile();
    const s = settings();
    const sub = [p.name, p.age ? `Age ${p.age}` : '', LEVEL_LABELS[p.experienceLevel], p.preferredStroke ? strokeName(p.preferredStroke) : ''].filter(Boolean).join(' · ');
    return `
    <div class="screen">
      ${header({ title: 'Settings' })}
      <section class="card flex items-center gap-4 p-4 mb-6">
        <span class="w-14 h-14 rounded-2xl bg-navy text-white flex items-center justify-center text-xl font-bold">${escapeHtml((p.name || 'S')[0].toUpperCase())}</span>
        <div class="min-w-0"><p class="font-bold text-lg truncate">${escapeHtml(p.name || 'Swimmer')}</p><p class="text-sm text-muted truncate">${escapeHtml(sub || 'Add your details to prefill the generator')}</p></div>
      </section>

      <div class="card divider overflow-hidden mb-6">
        ${row({ action: 'profile', iconName: 'user', title: 'Account Profile', sub: 'Name, age, level, stroke, pool' })}
        <div class="row-link cursor-default">
          <span class="w-9 h-9 rounded-xl flex items-center justify-center bg-accent/10 text-accent">${icon('palette', 'w-[1.125rem] h-[1.125rem]')}</span>
          <span class="flex-1 font-semibold">App Appearance</span>
          <div class="seg grid-cols-2 w-[9.5rem]" role="group" aria-label="Theme">
            <button class="seg-btn !min-h-[34px] text-xs" aria-pressed="${s.theme !== 'dark'}" data-action="theme" data-theme="light">${icon('sun', 'w-3.5 h-3.5 mr-1')}Light</button>
            <button class="seg-btn !min-h-[34px] text-xs" aria-pressed="${s.theme === 'dark'}" data-action="theme" data-theme="dark">${icon('moon', 'w-3.5 h-3.5 mr-1')}Dark</button>
          </div>
        </div>
        ${row({ action: 'themes', iconName: 'trophy', title: 'Rank Themes', sub: `${PALETTES.find((p) => p.id === resolvePalette(s.palette, summary().distance)).name} theme · unlock more by ranking up` })}
        ${row({ action: 'notifications', iconName: 'bell', title: 'Notifications', sub: 'Preferences saved on this device' })}
        ${row({ action: 'help', iconName: 'help', title: 'Help & Support' })}
        ${row({ action: 'about', iconName: 'info', title: `About ${APP_NAME}` })}
        ${isStandalone() ? '' : row({ action: 'install', iconName: 'download', title: 'Install app', sub: 'Add to your home screen' })}
      </div>

      <div class="card overflow-hidden">
        ${row({ action: 'ask-reset', iconName: 'reset', title: 'Reset all data', sub: 'Delete workouts, badges and settings on this device', tone: 'bg-bad/10 text-bad', right: '' })}
      </div>
      <p class="text-xs text-muted text-center mt-6">No account needed. Everything is stored only on this device.</p>
    </div>`;
  },

  actions: {
    theme(el) {
      const s = settings();
      saveData(KEYS.settings, { ...s, theme: el.dataset.theme });
      applyTheme(el.dataset.theme);
      navigate('settings');
    },
    themes() {
      const distance = summary().distance;
      const active = resolvePalette(settings().palette, distance);
      openSheet(`
        ${sheetHeader('Rank Themes', 'Each rank unlocks a colour theme for the whole app.')}
        <ul class="grid grid-cols-2 gap-3">
          ${PALETTES.map((p) => {
            const open = isUnlocked(p.id, distance);
            return `<li><button class="theme-card" data-action="palette" data-palette-id="${p.id}" ${open ? '' : 'disabled'} aria-pressed="${p.id === active}">
              <span class="swatch" data-palette="${p.id}" aria-hidden="true"><span class="swatch-accent"></span>${open ? '' : `<span class="swatch-lock">${icon('lock', 'w-4 h-4')}</span>`}</span>
              <span class="block font-semibold mt-2.5">${p.name}</span>
              <span class="block text-xs text-muted tabular">${open ? (p.id === active ? 'In use' : 'Unlocked') : `Unlocks at ${formatKm(p.min)}`}</span>
            </button></li>`;
          }).join('')}
        </ul>
        <p class="text-sm text-muted mt-4">Themes follow your total distance. If you delete swims and drop a rank, a locked theme goes back to Lane.</p>`, { label: 'Rank themes' });
    },
    palette(el) {
      const id = el.dataset.paletteId;
      if (!isUnlocked(id, summary().distance)) return;
      saveData(KEYS.settings, { ...settings(), palette: id });
      refreshPalette();
      closeSheet();
      toast(`${PALETTES.find((p) => p.id === id).name} theme applied`);
      navigate('settings');
    },
    profile() {
      const p = profile();
      openSheet(`
        ${sheetHeader('Account Profile', 'Used to prefill the workout generator.')}
        <form data-form="profile" novalidate class="space-y-4">
          <div><label class="label" for="p-name">Display name</label><input class="field" id="p-name" name="name" maxlength="40" autocomplete="nickname" value="${escapeHtml(p.name)}" placeholder="Swimmer"/></div>
          <div><label class="label" for="p-age">Age</label>${stepper({ id: 'p-age', name: 'age', min: 13, max: 18, value: p.age ?? '', placeholder: '13 to 18' })}</div>
          ${dropdown({ id: 'p-level', name: 'experienceLevel', label: 'Experience level', value: p.experienceLevel || '',
            options: [{ value: '', label: 'Not set' }, ...LEVELS.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))] })}
          ${dropdown({ id: 'p-stroke', name: 'preferredStroke', label: 'Preferred stroke', value: p.preferredStroke || '',
            options: [{ value: '', label: 'Not set' }, ...STROKES.map((s) => ({ value: s, label: strokeName(s) }))] })}
          <fieldset><legend class="label">Pool length</legend>
            <div class="seg grid-cols-2">${[25, 50].map((n) => `<label class="seg-item"><input type="radio" name="poolLength" value="${n}" ${Number(p.poolLength) === n ? 'checked' : ''}/><span>${n} metres</span></label>`).join('')}</div></fieldset>
          <p class="field-error hidden" id="p-error" role="alert"></p>
          <button class="btn-primary w-full" type="submit">Save profile</button>
        </form>`, { label: 'Account profile' });
    },
    notifications() {
      const n = settings().notifications;
      openSheet(`
        ${sheetHeader('Notifications')}
        <form data-form="notifications" class="divide-y divide-line/70">
          ${toggle('achievements', 'Badge alerts', 'Show a message in the app when you unlock a badge.', n.achievements)}
          ${toggle('reminders', 'Training reminders', 'Remember that you would like reminders.', n.reminders)}
          ${toggle('weekly', 'Weekly summary', 'Remember that you would like a weekly summary.', n.weekly)}
        </form>
        <p class="text-sm text-muted mt-4 rounded-2xl bg-raised p-3">Push notifications need an online server, which this app does not use. Badge alerts work inside the app. Reminder and summary choices are saved so they can be used if notifications are added later.</p>
        <button class="btn-primary w-full mt-5" data-action="close-sheet">Done</button>`, { label: 'Notifications' });
    },
    help: () => openHelp(),
    about() {
      openSheet(`
        ${sheetHeader(`About ${APP_NAME}`)}
        <div class="space-y-3 text-[0.9375rem] leading-relaxed">
          <p>${APP_NAME} creates swimming workouts for recreational and club swimmers aged 13 to 18, based on age, experience, available time, main stroke and training goal.</p>
          <p class="text-muted">Features: a workout generator with warm-up, main set and cool-down; progress tracking with total distance, sessions and streaks; swimming ranks; achievement badges; and a monthly Swim Capsule.</p>
          <p class="text-muted">Built with HTML, Tailwind CSS and JavaScript as an IB MYP Personal Project. All data stays on this device.</p>
          <p class="text-sm rounded-2xl bg-warn/10 p-3">The app only provides general swimming training suggestions. It is not a substitute for advice from a qualified swimming coach or health professional.</p>
        </div>
        <p class="text-xs text-muted mt-4">Version 1.0</p>`, { label: 'About' });
    },
    async install() {
      if (installEvent) {
        installEvent.prompt();
        await installEvent.userChoice;
        installEvent = null;
        return;
      }
      openSheet(`
        ${sheetHeader('Install the app')}
        <div class="space-y-4 text-[0.9375rem]">
          <div><p class="font-semibold">Android (Chrome)</p><p class="text-muted">Open the browser menu (⋮) and choose <b>Install app</b> or <b>Add to Home screen</b>.</p></div>
          <div><p class="font-semibold">iPhone (Safari)</p><p class="text-muted">Tap the Share button, then <b>Add to Home Screen</b>. iOS support has not been fully tested.</p></div>
          <p class="text-sm text-muted">The app needs to be opened from a web address (https or localhost) to be installable.</p>
        </div>`, { label: 'Install' });
    },
    'ask-reset'() {
      openSheet(`
        ${sheetHeader('Reset all data?')}
        <p class="text-muted mb-4">This permanently deletes your completed workouts, saved workouts, badges, profile and settings from this device.</p>
        <label class="block label" for="reset-confirm">Type RESET to confirm</label>
        <input class="field mb-5" id="reset-confirm" autocomplete="off" autocapitalize="characters" />
        <div class="grid grid-cols-2 gap-3"><button class="btn-secondary" data-action="close-sheet">Cancel</button>
        <button class="btn bg-bad text-white" data-action="reset">Delete everything</button></div>`, { label: 'Confirm reset' });
    },
    reset() {
      const input = document.getElementById('reset-confirm');
      if (input.value.trim().toUpperCase() !== 'RESET') { input.focus(); input.classList.add('!border-bad'); return; }
      clearUserData();
      recordsChanged();
      applyTheme('light');
      closeSheet();
      toast('All data deleted');
      navigate('home');
    },
  },

  onChange(e) {
    const form = e.target.form;
    if (form?.dataset.form !== 'notifications') return;
    const s = settings();
    saveData(KEYS.settings, { ...s, notifications: { ...s.notifications, [e.target.name]: e.target.checked } });
  },

  forms: {
    profile(form) {
      const data = Object.fromEntries(new FormData(form));
      const check = validateProfile(data);
      const box = form.querySelector('#p-error');
      if (!check.valid) { box.textContent = Object.values(check.errors)[0]; box.classList.remove('hidden'); return; }
      const next = { ...loadData(KEYS.profile), name: data.name.trim(), age: data.age ? Number(data.age) : null,
        experienceLevel: data.experienceLevel, preferredStroke: data.preferredStroke, poolLength: Number(data.poolLength) === 50 ? 50 : 25 };
      saveData(KEYS.profile, next);
      // New profile values prefill the generator next time it opens.
      const draft = loadData(KEYS.draft);
      if (draft) saveData(KEYS.draft, { ...draft, age: next.age ?? draft.age, level: next.experienceLevel || draft.level, stroke: next.preferredStroke || draft.stroke, poolLength: next.poolLength });
      closeSheet();
      toast('Profile saved');
      navigate('settings');
    },
  },
};
