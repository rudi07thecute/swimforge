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

const SECTION_ICON = { warmup: 'sun', main: 'clock', cooldown: 'moon' };

function setLine(item) {
  return item.reps > 1 ? `${item.reps} × ${item.distance} m` : `${item.distance} m`;
}

function itemRow(item, pool) {
  return `
    <li class="py-4 first:pt-1 last:pb-1">
      <div class="flex items-baseline justify-between gap-3">
        <p class="text-xl font-medium tabular">${setLine(item)}</p>
        ${item.reps > 1 ? `<p class="text-sm text-muted tabular shrink-0">= ${formatMetres(item.totalDistance)}</p>` : ''}
      </div>
      <p class="font-medium mt-0.5">${escapeHtml(item.name)}</p>
      <p class="text-sm text-muted mt-1 leading-relaxed">${escapeHtml(item.description)}</p>
      <p class="text-sm text-muted mt-2 tabular">${[
        `<span class="text-ink">${item.reps > 1 ? formatRest(item.rest) : strokeName(item.stroke)}</span>`,
        item.reps > 1 ? strokeName(item.stroke) : '',
        `${formatNumber(item.totalDistance / pool)} length${item.totalDistance / pool === 1 ? '' : 's'}`,
        `about ${formatDuration(item.seconds)}`,
      ].filter(Boolean).join(' · ')}</p>
    </li>`;
}

function section(s, pool) {
  return `
    <section class="card p-4" aria-labelledby="sec-${s.key}">
      <div class="flex items-center gap-3 pb-3 border-b border-line/70">
        <span class="row-icon">${icon(SECTION_ICON[s.key])}</span>
        <h2 id="sec-${s.key}" class="font-medium text-lg flex-1">${s.title}</h2>
        <p class="text-sm text-muted tabular text-right">${formatMetres(s.distance)}<br>${formatDuration(s.seconds)}</p>
      </div>
      <ul class="divide-y divide-line/70">${s.items.map((i) => itemRow(i, pool)).join('')}</ul>
    </section>`;
}

export const workoutScreen = {
  render() {
    const w = current();
    if (!w) {
      return `<div class="screen">${header({ title: 'Your workout', back: true })}
        <div class="card">${emptyState({ iconName: 'explore', title: 'No workout yet', text: 'Fill in the generator to build a session.',
          cta: '<button class="btn-primary" data-action="go" data-route="explore">Open generator</button>' })}</div></div>`;
    }
    const done = isCompleted(w.id);
    const saved = isSaved(w.id);
    const pool = w.input.poolLength;
    return `
    <div class="screen">
      ${header({ title: 'Your workout', eyebrow: `${LEVEL_LABELS[w.input.level]} · Age ${w.input.age}`, back: true })}

      <section class="hero p-5 mb-5">
        <p class="text-sm text-white/80">${strokeName(w.input.stroke)} · ${GOAL_LABELS[w.input.goal]} · ${w.input.minutes} min available</p>
        <h2 class="text-2xl font-medium mt-1" style="letter-spacing:-0.01em">${escapeHtml(w.title)}</h2>
        ${done || saved ? `<p class="flex items-center gap-1.5 text-sm mt-2">${icon(done ? 'check' : 'bookmark', 'w-4 h-4')} ${done ? 'Completed' : 'Saved'}</p>` : ''}
        <dl class="grid grid-cols-4 gap-3 mt-6">
          ${[
            ['Distance', `${formatNumber(w.totalDistance)}`, 'm'],
            ['Time', `${w.estimatedMinutes}`, 'min'],
            ['Exercises', `${w.exerciseCount}`, 'in 3 parts'],
            ['Lengths', `${formatNumber(w.lengths)}`, `× ${pool} m`],
          ].map(([k, v, u]) => `<div><dt class="text-xs text-white/80">${k}</dt>
            <dd class="text-xl font-medium tabular mt-1">${v}</dd><dd class="text-xs text-white/80">${u}</dd></div>`).join('')}
        </dl>
        <p class="text-xs text-white/80 mt-4">${escapeHtml(w.ageNote)}. Estimate includes swimming, rest and changeovers.</p>
      </section>

      <div class="space-y-4">${w.sections.map((s) => section(s, pool)).join('')}</div>

      <p class="text-xs text-muted mt-4 leading-relaxed">Swim within your ability and follow pool safety rules. ${SAFETY_NOTE}</p>

      <div class="grid grid-cols-2 gap-3 mt-6">
        <button class="btn-secondary px-3 whitespace-nowrap text-[0.9375rem]" data-action="regenerate">${icon('refresh', 'w-4 h-4')} Generate again</button>
        <button class="btn-secondary px-3 whitespace-nowrap text-[0.9375rem]" data-action="save" ${saved || done ? 'disabled' : ''}>${icon('bookmark', 'w-4 h-4')} ${saved ? 'Saved' : 'Save workout'}</button>
      </div>
      <button class="btn-primary w-full mt-3 min-h-[52px]" data-action="complete" ${done ? 'disabled' : ''}>
        ${done ? 'Completed' : 'Mark as completed'}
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
      if (res.ok) toast('Saved. Find it under Explore', { iconName: 'bookmark' });
      navigate('workout');
    },
    complete() {
      const w = current();
      if (isCompleted(w.id)) return;
      openSheet(`
        ${sheetHeader('Log this swim', 'Change the numbers if you swam more or less than planned')}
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
          <button class="btn-primary w-full" type="submit">Save completed session</button>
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
