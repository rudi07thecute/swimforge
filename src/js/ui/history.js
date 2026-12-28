// Workout history: every completed session, newest first, with edit and delete.
import { icon, escapeHtml, formatDate, formatMetres, MONTHS, fromDayKey, dayKey } from '../utilities.js';
import { header, emptyState, strokeBadge, strokeName, openSheet, closeSheet, sheetHeader, toast } from './components.js';
import { GOAL_LABELS, LEVEL_LABELS } from '../exerciseLibrary.js';
import { records, recordsChanged, summary } from '../state.js';
import { updateRecord, deleteRecord } from '../workoutHistory.js';
import { validateRecordEdit } from '../validation.js';
import { navigate } from '../navigation.js';

const find = (id) => records().find((r) => r.id === id);

function groups(list) {
  const map = new Map();
  for (const r of list) {
    const d = fromDayKey(r.date);
    const key = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  }
  return [...map.entries()];
}

// The figures and exercise list of one session, shared with the workout calendar.
export function sessionBody(r) {
  return `
    <dl class="grid grid-cols-2 gap-2.5 mb-4">
      ${[['Swum', formatMetres(r.distance)], ['Planned', formatMetres(r.plannedDistance || r.distance)], ['Time', `${r.minutes} min`], ['Level', LEVEL_LABELS[r.level] || '-']]
        .map(([k, v]) => `<div class="rounded-2xl bg-raised p-3"><dt class="text-xs text-muted">${k}</dt><dd class="font-semibold tabular mt-0.5">${v}</dd></div>`).join('')}
    </dl>
    ${(r.exercises || []).map((s) => `
      <p class="eyebrow mt-3 mb-1">${escapeHtml(s.title)}</p>
      <ul class="text-sm space-y-1">${s.items.map((i) => `<li class="flex gap-2"><span class="font-semibold tabular w-24 shrink-0">${i.reps > 1 ? `${i.reps} × ${i.distance} m` : `${i.distance} m`}</span><span class="text-muted">${escapeHtml(i.name)}</span></li>`).join('')}</ul>`).join('')}`;
}

function detail(r) {
  return `
    ${sheetHeader(`${strokeName(r.stroke)} · ${GOAL_LABELS[r.goal]}`, formatDate(r.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}
    ${sessionBody(r)}
    <div class="grid grid-cols-2 gap-3 mt-6">
      <button class="btn-secondary" data-action="edit" data-id="${r.id}">${icon('edit', 'w-4 h-4')} Edit</button>
      <button class="btn-danger" data-action="ask-delete" data-id="${r.id}">${icon('trash', 'w-4 h-4')} Delete</button>
    </div>`;
}

// Edits/deletes change totals, streak, rank, badges and Swim Capsule: all are recalculated from records.
function afterChange(message) {
  const before = summary().rank.current.id;
  recordsChanged();
  closeSheet();
  const after = summary().rank.current.id;
  toast(message + (before !== after ? `. Rank is now ${summary().rank.current.name}` : ''), { iconName: 'check' });
  navigate('history');
}

export const historyScreen = {
  render() {
    const list = records();
    return `
    <div class="screen">
      ${header({ title: 'Workout History', eyebrow: 'Stats', back: true })}
      ${list.length ? groups(list).map(([month, items]) => `
        <section class="mb-6">
          <div class="flex justify-between items-end mb-2 px-1">
            <h2 class="font-bold">${month}</h2>
            <p class="text-sm text-muted tabular">${items.length} session${items.length === 1 ? '' : 's'} · ${formatMetres(items.reduce((a, r) => a + r.distance, 0))}</p>
          </div>
          <ul class="card divider overflow-hidden">${items.map((r) => `
            <li><button class="row-link" data-action="open" data-id="${r.id}">
              ${strokeBadge(r.stroke)}
              <span class="flex-1 min-w-0"><span class="block font-semibold truncate">${strokeName(r.stroke)} <span class="font-normal text-muted">· ${GOAL_LABELS[r.goal]}</span></span>
                <span class="block text-sm text-muted">${formatDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${r.minutes} min</span></span>
              <span class="font-semibold tabular">${formatMetres(r.distance)}</span>
            </button></li>`).join('')}
          </ul>
        </section>`).join('') : `<div class="card">${emptyState({ iconName: 'history', title: 'No completed workouts', text: 'When you mark a workout as completed it is stored here. Saved plans are not counted until completed.',
          cta: '<button class="btn-primary" data-action="go" data-route="explore">Generate a workout</button>' })}</div>`}
    </div>`;
  },
  actions: {
    open(el) { const r = find(el.dataset.id); if (r) openSheet(detail(r), { label: 'Workout details' }); },
    edit(el) {
      const r = find(el.dataset.id);
      openSheet(`
        ${sheetHeader('Edit session', 'Correct the distance, time or date. Your stats update straight away.')}
        <form data-form="edit" data-id="${r.id}" novalidate class="space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div><label class="label" for="e-distance">Distance (m)</label><input class="field tabular" id="e-distance" name="distance" type="number" inputmode="numeric" value="${r.distance}"/></div>
            <div><label class="label" for="e-minutes">Time (min)</label><input class="field tabular" id="e-minutes" name="minutes" type="number" inputmode="numeric" value="${r.minutes}"/></div>
          </div>
          <div><label class="label" for="e-date">Date</label><input class="field" id="e-date" name="date" type="date" value="${r.date}" max="${dayKey()}"/></div>
          <p class="field-error hidden" id="e-error" role="alert"></p>
          <button class="btn-primary w-full" type="submit">Save changes</button>
        </form>`, { label: 'Edit session' });
    },
    'ask-delete'(el) {
      const r = find(el.dataset.id);
      openSheet(`
        ${sheetHeader('Delete this session?')}
        <p class="text-muted mb-6">${formatMetres(r.distance)} of ${strokeName(r.stroke)} on ${formatDate(r.date, { day: 'numeric', month: 'long' })} will be removed. Your totals, streak, rank and badges will be recalculated. This cannot be undone.</p>
        <div class="grid grid-cols-2 gap-3"><button class="btn-secondary" data-action="close-sheet">Cancel</button>
        <button class="btn bg-bad text-white" data-action="delete" data-id="${r.id}">Delete</button></div>`, { label: 'Confirm delete' });
    },
    delete(el) {
      if (deleteRecord(el.dataset.id)) afterChange('Session deleted');
    },
  },
  forms: {
    edit(form) {
      const data = Object.fromEntries(new FormData(form));
      const check = validateRecordEdit(data);
      const box = form.querySelector('#e-error');
      if (!check.valid) { box.textContent = Object.values(check.errors)[0]; box.classList.remove('hidden'); return; }
      if (updateRecord(form.dataset.id, data)) afterChange('Session updated');
    },
  },
};
