// Screen 3: Generated workout, with Generate Again, Save and Mark as Completed.
import { icon, escapeHtml, formatMetres, formatDuration, formatRest, formatNumber, dayKey } from '../utilities.js';
import { header, emptyState, strokeName, openSheet, closeSheet, sheetHeader, toast } from './components.js';
import { LEVEL_LABELS, GOAL_LABELS } from '../exerciseLibrary.js';
import { generateWorkout } from '../workoutGenerator.js';
import { KEYS, loadData, saveData } from '../storage.js';
import { saveWorkout, isSaved, isCompleted, completeWorkout } from '../workoutHistory.js';
import { validateRecordEdit } from '../validation.js';
import { recordsChanged, settings, summary } from '../state.js';
import { newlyUnlocked } from '../themes.js';
import { navigate } from '../navigation.js';
import { SAFETY_NOTE } from './generator.js';

const current = () => loadData(KEYS.current);

const SECTION_STYLE = {
  warmup: { iconName: 'sun', tone: 'text-sky-600 dark:text-sky-300 bg-sky-500/10' },
  main: { iconName: 'bolt', tone: 'text-accent bg-accent/10' },
  cooldown: { iconName: 'moon', tone: 'text-indigo-600 dark:text-indigo-300 bg-indigo-500/10' },
};

function setLine(item) {
  return item.reps > 1 ? `${item.reps} × ${item.distance} m` : `${item.distance} m`;
}

function itemRow(item, pool) {
  return `
    <li class="py-4 first:pt-1 last:pb-1">
      <div class="flex items-baseline justify-between gap-3">
        <p class="text-xl font-bold tabular tracking-tight">${setLine(item)}</p>
        ${item.reps > 1 ? `<p class="text-sm text-muted tabular shrink-0">= ${formatMetres(item.totalDistance)}</p>` : ''}
      </div>
      <p class="font-semibold mt-0.5">${escapeHtml(item.name)}</p>
      <p class="text-sm text-muted mt-1 leading-relaxed">${escapeHtml(item.description)}</p>
      <div class="flex flex-wrap gap-1.5 mt-2.5">
        <span class="chip">${strokeName(item.stroke)}</span>
        ${item.reps > 1 ? `<span class="chip">${icon('clock', 'w-3.5 h-3.5')} ${formatRest(item.rest)}</span>` : ''}
        <span class="chip">${formatNumber(item.totalDistance / pool)} lengths</span>
        <span class="chip">≈ ${formatDuration(item.seconds)}</span>
      </div>
    </li>`;
}

function section(s, pool) {
  const st = SECTION_STYLE[s.key];
  const isMain = s.key === 'main';
  return `
    <section class="card ${isMain ? 'ring-1 ring-accent/30' : ''} p-4 pb-3" aria-labelledby="sec-${s.key}">
      <div class="flex items-center gap-3 pb-3 border-b border-line/70">
        <span class="w-9 h-9 rounded-xl flex items-center justify-center ${st.tone}">${icon(st.iconName, 'w-[1.125rem] h-[1.125rem]')}</span>
        <h2 id="sec-${s.key}" class="font-bold text-lg flex-1">${s.title}</h2>
        <p class="text-sm text-muted tabular text-right">${formatMetres(s.distance)}<br>${formatDuration(s.seconds)}</p>
      </div>
      <ul class="divide-y divide-line/70">${s.items.map((i) => itemRow(i, pool)).join('')}</ul>
    </section>`;
}

export const workoutScreen = {
  render() {
    const w = current();
    if (!w) {
      return `<div class="screen">${header({ title: 'Your Workout', back: true })}
        <div class="card">${emptyState({ iconName: 'explore', title: 'No workout yet', text: 'Fill in the generator to get a session built for you.',
          cta: '<button class="btn-primary" data-action="go" data-route="explore">Open generator</button>' })}</div></div>`;
    }
    const done = isCompleted(w.id);
    const saved = isSaved(w.id);
    const pool = w.input.poolLength;
    return `
    <div class="screen">
      ${header({ title: 'Your Workout', eyebrow: `${LEVEL_LABELS[w.input.level]} · Age ${w.input.age}`, back: true })}

      <section class="hero p-5 mb-5">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="chip bg-white/15 text-white">${strokeName(w.input.stroke)}</span>
          <span class="chip bg-white/15 text-white">${GOAL_LABELS[w.input.goal]}</span>
          <span class="chip bg-white/15 text-white">${w.input.minutes} min available</span>
          ${done ? `<span class="chip bg-emerald-400/25 text-white">${icon('check', 'w-3.5 h-3.5')} Completed</span>` : saved ? `<span class="chip bg-white/25 text-white">${icon('bookmark', 'w-3.5 h-3.5')} Saved</span>` : ''}
        </div>
        <h2 class="text-2xl font-bold mt-3">${escapeHtml(w.title)}</h2>
        <dl class="grid grid-cols-4 gap-2 mt-5 text-center">
          ${[
            ['Distance', `${formatNumber(w.totalDistance)}`, 'm'],
            ['Time', `${w.estimatedMinutes}`, 'min'],
            ['Exercises', `${w.exerciseCount}`, ''],
            ['Lengths', `${formatNumber(w.lengths)}`, `× ${pool} m`],
          ].map(([k, v, u]) => `<div class="rounded-2xl bg-white/10 py-2.5 px-1"><dt class="text-[0.6875rem] text-white/70 font-medium">${k}</dt>
            <dd class="text-xl font-bold tabular leading-tight mt-0.5">${v}</dd><dd class="text-[0.6875rem] text-white/60">${u}</dd></div>`).join('')}
        </dl>
        <p class="text-xs text-white/60 mt-3">${escapeHtml(w.ageNote)}. Estimate includes swimming, rest and changeovers.</p>
      </section>

      <div class="space-y-4">${w.sections.map((s) => section(s, pool)).join('')}</div>

      <p class="text-xs text-muted mt-4 leading-relaxed">Swim within your ability and follow pool safety rules. ${SAFETY_NOTE}</p>

      <div class="grid grid-cols-2 gap-3 mt-6">
        <button class="btn-secondary px-3 whitespace-nowrap text-[0.9375rem]" data-action="regenerate">${icon('refresh', 'w-4 h-4')} Generate Again</button>
        <button class="btn-secondary px-3 whitespace-nowrap text-[0.9375rem]" data-action="save" ${saved || done ? 'disabled' : ''}>${icon('bookmark', 'w-4 h-4')} ${saved ? 'Saved' : 'Save Workout'}</button>
      </div>
      <button class="btn-primary w-full mt-3 min-h-[56px]" data-action="complete" ${done ? 'disabled' : ''}>
        ${icon('check', 'w-5 h-5')} ${done ? 'Completed' : 'Mark as Completed'}
      </button>
    </div>`;
  },

  actions: {
    regenerate() {
      const w = current();
      const avoid = w.sections.flatMap((s) => s.items.map((i) => i.exerciseId));
      saveData(KEYS.current, generateWorkout(w.input, { avoid }));
      navigate('workout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast('New workout generated', { iconName: 'refresh' });
    },
    save() {
      const res = saveWorkout(current());
      if (res.ok) toast('Saved. Find it under Explore.', { iconName: 'bookmark' });
      navigate('workout');
    },
    complete() {
      const w = current();
      if (isCompleted(w.id)) return;
      openSheet(`
        ${sheetHeader('Nice swim!', 'Confirm what you actually swam. Change it if it was different from the plan.')}
        <form data-form="complete" novalidate class="space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div><label class="label" for="c-distance">Distance (m)</label>
              <input class="field tabular" id="c-distance" name="distance" type="number" inputmode="numeric" value="${w.totalDistance}" /></div>
            <div><label class="label" for="c-minutes">Time (min)</label>
              <input class="field tabular" id="c-minutes" name="minutes" type="number" inputmode="numeric" value="${w.estimatedMinutes}" /></div>
          </div>
          <div><label class="label" for="c-date">Date</label>
            <input class="field" id="c-date" name="date" type="date" value="${dayKey()}" max="${dayKey()}" /></div>
          <p class="field-error hidden" id="c-error" role="alert"></p>
          <button class="btn-primary w-full" type="submit">${icon('check', 'w-5 h-5')} Save completed session</button>
        </form>`, { label: 'Complete workout' });
    },
  },

  forms: {
    complete(form) {
      const data = Object.fromEntries(new FormData(form));
      const check = validateRecordEdit(data);
      const box = form.querySelector('#c-error');
      if (!check.valid) {
        box.textContent = Object.values(check.errors)[0];
        box.classList.remove('hidden');
        return;
      }
      const distanceBefore = summary().distance;
      const res = completeWorkout(current(), data);
      if (!res.ok) {
        box.textContent = res.reason === 'duplicate' ? 'This workout is already completed.' : 'Could not save. Your device storage may be full.';
        box.classList.remove('hidden');
        return;
      }
      closeSheet();
      const newly = recordsChanged();
      toast(`Session saved: ${formatMetres(res.record.distance)} added to your progress`, { tone: 'good' });
      if (settings().notifications.achievements) {
        newly.forEach((a, i) => setTimeout(() => toast(`Badge unlocked: <b>${escapeHtml(a.name)}</b>`, { iconName: 'trophy', timeout: 4200 }), 500 + i * 700));
      }
      newlyUnlocked(distanceBefore, summary().distance).forEach((t, i) => setTimeout(() => toast(`Theme unlocked: <b>${t.name}</b>. Choose it in Settings`, { iconName: 'palette', timeout: 4200 }), 1200 + i * 700));
      navigate('workout');
    },
  },
};
