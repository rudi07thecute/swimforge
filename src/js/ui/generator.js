// Screen 2: Workout Generator (Explore tab).
import { icon, escapeHtml, formatMetres, formatDate, dayKey } from '../utilities.js';
import { header, strokeBadge, strokeName, toast } from './components.js';
import { STROKES, LEVELS, GOALS, LEVEL_LABELS, GOAL_LABELS } from '../exerciseLibrary.js';
import { validateGeneratorInput, LIMITS } from '../validation.js';
import { generateWorkout } from '../workoutGenerator.js';
import { KEYS, loadData, saveData } from '../storage.js';
import { getSaved, removeSaved } from '../workoutHistory.js';
import { profile } from '../state.js';
import { navigate } from '../navigation.js';

export const LEVEL_TEXT = {
  beginner: 'Still developing confidence, technique and basic endurance.',
  intermediate: 'Established swimming ability and can complete varied sessions.',
  advanced: 'Experienced club-level swimmer ready for structured, challenging sessions.',
};
export const GOAL_TEXT = {
  endurance: 'Longer sets, steady pacing',
  speed: 'Short fast repeats, full recovery',
  technique: 'Drills and controlled swimming',
};
const GOAL_ICON = { endurance: 'wave', speed: 'bolt', technique: 'target' };

export const SAFETY_NOTE = 'The app only provides general swimming training suggestions. It is not a substitute for advice from a qualified swimming coach or health professional.';

// Form values survive navigation and reloads. First visit: prefill from the profile.
function draft() {
  const saved = loadData(KEYS.draft);
  if (saved) return saved;
  const p = profile();
  return { age: p.age ?? '', stroke: p.preferredStroke || '', level: p.experienceLevel || '', minutes: 45, goal: '', poolLength: p.poolLength || 25 };
}
let errors = {};

const fill = (m) => `${((m - LIMITS.minutesMin) / (LIMITS.minutesMax - LIMITS.minutesMin)) * 100}%`;
const err = (key) => `<p class="field-error ${errors[key] ? '' : 'hidden'}" id="err-${key}" role="alert">${icon('info', 'w-4 h-4')}<span>${escapeHtml(errors[key] || '')}</span></p>`;

function savedPlans() {
  const list = getSaved();
  if (!list.length) return '';
  return `
    <section class="mt-10" aria-labelledby="saved-h">
      <h2 id="saved-h" class="section-title mb-1">Saved workouts</h2>
      <p class="text-sm text-muted mb-3">Plans you saved for later. They count once you mark them as completed.</p>
      <ul class="card divider overflow-hidden">${list.map((w) => `
        <li class="flex items-center gap-3 pl-4 pr-2 py-2.5">
          ${strokeBadge(w.input.stroke)}
          <button class="flex-1 min-w-0 text-left py-1" data-action="open-saved" data-id="${w.id}">
            <span class="block font-semibold truncate">${escapeHtml(w.title)}</span>
            <span class="block text-sm text-muted">${formatMetres(w.totalDistance)} · ${w.estimatedMinutes} min · saved ${formatDate(dayKey(new Date(w.savedAt || w.createdAt)))}</span>
          </button>
          <button class="icon-btn w-10 h-10 border-0 bg-transparent text-muted" data-action="remove-saved" data-id="${w.id}" aria-label="Remove saved workout ${escapeHtml(w.title)}">${icon('trash', 'w-4 h-4')}</button>
        </li>`).join('')}</ul>
    </section>`;
}

export const generator = {
  render() {
    errors = {}; // fresh screen, no stale messages
    const d = draft();
    return `
    <div class="screen">
      ${header({ title: 'Workout Generator', eyebrow: 'Explore' })}
      <p class="text-muted -mt-3 mb-6">Tell us about your swim and we will build a session that fits your time.</p>

      <form id="gen-form" data-form="generate" novalidate class="space-y-7">
        <div>
          <label for="age" class="label">Age</label>
          <div class="flex items-center gap-2">
            <button type="button" class="icon-btn shrink-0" data-action="age-step" data-step="-1" aria-label="Decrease age">−</button>
            <input id="age" name="age" type="number" inputmode="numeric" min="${LIMITS.ageMin}" max="${LIMITS.ageMax}" placeholder="13 to 18"
              value="${escapeHtml(d.age)}" class="field text-center text-lg font-semibold tabular" aria-describedby="err-age" />
            <button type="button" class="icon-btn shrink-0" data-action="age-step" data-step="1" aria-label="Increase age">+</button>
          </div>
          ${err('age')}
        </div>

        <fieldset aria-describedby="err-stroke">
          <legend class="label">Main stroke</legend>
          <div class="grid grid-cols-2 gap-3">
            ${STROKES.map((s) => `
              <label class="choice">
                <input type="radio" name="stroke" value="${s}" ${d.stroke === s ? 'checked' : ''} />
                <span class="choice-body flex flex-col items-start gap-2.5">${strokeBadge(s)}<span class="font-semibold">${strokeName(s)}</span></span>
                <span class="choice-check">${icon('check', 'w-3 h-3')}</span>
              </label>`).join('')}
          </div>
          ${err('stroke')}
        </fieldset>

        <fieldset aria-describedby="level-text err-level">
          <legend class="label">Experience level</legend>
          <div class="seg grid-cols-3">
            ${LEVELS.map((l) => `<label class="seg-item"><input type="radio" name="level" value="${l}" ${d.level === l ? 'checked' : ''}/><span>${LEVEL_LABELS[l]}</span></label>`).join('')}
          </div>
          <p id="level-text" class="text-sm text-muted mt-2.5 min-h-[2.5rem]">${d.level ? LEVEL_TEXT[d.level] : 'Choose the level that matches how you swim today.'}</p>
          ${err('level')}
        </fieldset>

        <div>
          <div class="flex items-end justify-between">
            <label for="minutes" class="label mb-0">Available time</label>
            <p class="tabular"><output id="minutes-out" for="minutes" class="text-3xl font-bold">${d.minutes}</output> <span class="text-muted font-medium">min</span></p>
          </div>
          <input id="minutes" name="minutes" type="range" class="slider" min="${LIMITS.minutesMin}" max="${LIMITS.minutesMax}" step="5"
            value="${d.minutes}" style="--fill:${fill(d.minutes)}" aria-describedby="err-minutes" />
          <div class="flex justify-between text-xs text-muted -mt-1 tabular"><span>20 min</span><span>120 min</span></div>
          ${err('minutes')}
        </div>

        <fieldset aria-describedby="err-goal">
          <legend class="label">Training goal</legend>
          <div class="grid grid-cols-3 gap-2.5">
            ${GOALS.map((g) => `
              <label class="choice">
                <input type="radio" name="goal" value="${g}" ${d.goal === g ? 'checked' : ''} />
                <span class="choice-body flex flex-col items-start gap-2 !px-3">
                  <span class="text-accent">${icon(GOAL_ICON[g])}</span>
                  <span class="font-semibold text-[0.9375rem]">${GOAL_LABELS[g]}</span>
                  <span class="text-xs text-muted leading-snug">${GOAL_TEXT[g]}</span>
                </span>
              </label>`).join('')}
          </div>
          ${err('goal')}
        </fieldset>

        <fieldset>
          <legend class="label">Pool length <span class="normal-case tracking-normal font-normal">(optional)</span></legend>
          <div class="seg grid-cols-2">
            ${[25, 50].map((p) => `<label class="seg-item"><input type="radio" name="poolLength" value="${p}" ${Number(d.poolLength) === p ? 'checked' : ''}/><span>${p} metres</span></label>`).join('')}
          </div>
        </fieldset>

        <div class="flex gap-3 rounded-2xl bg-warn/10 text-ink p-4 text-sm leading-relaxed" role="note">
          <span class="text-warn shrink-0 mt-0.5">${icon('shield', 'w-5 h-5')}</span>
          <p>${SAFETY_NOTE}</p>
        </div>

        <button type="submit" class="btn-primary w-full min-h-[56px] text-base">${icon('refresh', 'w-5 h-5')} Generate My Workout</button>
      </form>

      ${savedPlans()}
    </div>`;
  },

  // Keep the draft and the live labels in sync without re-rendering the whole form.
  onInput(e) {
    const form = e.target.form;
    if (!form || form.id !== 'gen-form') return;
    const data = Object.fromEntries(new FormData(form));
    const d = { ...draft(), ...data, minutes: Number(data.minutes), poolLength: Number(data.poolLength) || 25 };
    saveData(KEYS.draft, d);
    if (e.target.name === 'minutes') {
      form.querySelector('#minutes-out').textContent = d.minutes;
      e.target.style.setProperty('--fill', fill(d.minutes));
    }
    if (e.target.name === 'level') form.querySelector('#level-text').textContent = LEVEL_TEXT[d.level];
    if (errors[e.target.name]) {
      delete errors[e.target.name];
      form.querySelector(`#err-${e.target.name}`)?.classList.add('hidden');
    }
  },

  forms: {
    generate(form) {
      const raw = { ...Object.fromEntries(new FormData(form)) };
      const result = validateGeneratorInput(raw);
      errors = result.errors;
      for (const key of ['age', 'stroke', 'level', 'minutes', 'goal']) {
        const el = form.querySelector(`#err-${key}`);
        el.classList.toggle('hidden', !errors[key]);
        el.querySelector('span').textContent = errors[key] || '';
      }
      if (!result.valid) {
        form.querySelector(`#err-${Object.keys(errors)[0]}`)?.closest('div, fieldset')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const workout = generateWorkout(result.value);
      saveData(KEYS.current, workout);
      navigate('workout');
    },
  },

  actions: {
    'age-step'(el) {
      const input = document.getElementById('age');
      const now = Number(input.value) || 15;
      input.value = Math.min(LIMITS.ageMax, Math.max(LIMITS.ageMin, now + Number(el.dataset.step)));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    },
    'open-saved'(el) {
      const w = getSaved().find((x) => x.id === el.dataset.id);
      if (!w) return;
      saveData(KEYS.current, w);
      navigate('workout');
    },
    'remove-saved'(el) {
      removeSaved(el.dataset.id);
      toast('Saved workout removed', { iconName: 'trash' });
      navigate('explore');
    },
  },
};
