// Custom form controls: a dropdown that replaces the native select, and a joined age stepper.
// Both keep a real <input name> inside the form, so FormData and validation work unchanged.
import { icon, escapeHtml } from '../utilities.js';

// ---------- Dropdown ----------
export function dropdown({ id, name, label, value = '', options }) {
  const current = options.find((o) => o.value === value) || options[0];
  return `
    <div class="dd" data-dd>
      <span class="label" id="${id}-label">${escapeHtml(label)}</span>
      <input type="hidden" name="${name}" value="${escapeHtml(current.value)}" />
      <button type="button" id="${id}" class="dd-btn" data-dd-toggle aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${id}-label ${id}">
        <span class="dd-value ${current.value ? '' : 'text-muted'}">${escapeHtml(current.label)}</span>${icon('down', 'w-4 h-4 text-muted dd-chevron')}
      </button>
      <ul class="dd-list" role="listbox" tabindex="-1" aria-labelledby="${id}-label" hidden>
        ${options.map((o, i) => `<li role="option" id="${id}-o${i}" data-value="${escapeHtml(o.value)}" aria-selected="${o.value === current.value}">
          <span class="flex-1">${escapeHtml(o.label)}</span>${icon('check', 'w-4 h-4 dd-tick')}</li>`).join('')}
      </ul>
    </div>`;
}

const openList = () => document.querySelector('[data-dd] .dd-list:not([hidden])');
const rootOf = (el) => el.closest('[data-dd]');

function setOpen(root, open) {
  const list = root.querySelector('.dd-list');
  const btn = root.querySelector('.dd-btn');
  list.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  if (open) {
    const chosen = list.querySelector('[aria-selected="true"]') || list.firstElementChild;
    setActive(root, chosen);
    chosen.scrollIntoView({ block: 'nearest' });
  } else btn.removeAttribute('aria-activedescendant');
}

function setActive(root, option) {
  root.querySelectorAll('[role=option]').forEach((o) => o.classList.toggle('dd-active', o === option));
  root.querySelector('.dd-btn').setAttribute('aria-activedescendant', option.id);
}

function choose(root, option) {
  const input = root.querySelector('input[type=hidden]');
  input.value = option.dataset.value;
  root.querySelectorAll('[role=option]').forEach((o) => o.setAttribute('aria-selected', String(o === option)));
  const text = root.querySelector('.dd-value');
  text.textContent = option.firstElementChild.textContent;
  text.classList.toggle('text-muted', !option.dataset.value);
  setOpen(root, false);
  root.querySelector('.dd-btn').focus();
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

document.addEventListener('click', (e) => {
  const toggle = e.target.closest('[data-dd-toggle]');
  const option = e.target.closest('[data-dd] [role=option]');
  document.querySelectorAll('[data-dd] .dd-list:not([hidden])').forEach((l) => {
    if (!toggle || rootOf(toggle) !== rootOf(l)) setOpen(rootOf(l), false);
  });
  if (option) choose(rootOf(option), option);
  else if (toggle) setOpen(rootOf(toggle), rootOf(toggle).querySelector('.dd-list').hidden);
});

// Registered before the app's own Escape handler (imports run first), so Escape closes the list and not the whole sheet.
document.addEventListener('keydown', (e) => {
  const root = e.target.closest?.('[data-dd]');
  if (!root) return;
  const list = root.querySelector('.dd-list');
  const options = [...list.children];
  const at = options.findIndex((o) => o.classList.contains('dd-active'));
  if (list.hidden) {
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); setOpen(root, true); }
    return;
  }
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); setOpen(root, false); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const next = options[Math.min(options.length - 1, Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)))];
    setActive(root, next);
    next.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault();
    setActive(root, e.key === 'Home' ? options[0] : options[options.length - 1]);
  } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(root, options[Math.max(0, at)]); }
  else if (e.key === 'Tab') setOpen(root, false);
});

// ---------- Stepper ----------
export function stepper({ id, name, min, max, value = '', placeholder = '', describedBy = '' }) {
  return `
    <div class="stepper" data-stepper>
      <button type="button" class="stepper-btn" data-step="-1" aria-label="Decrease ${name}">${icon('minus', 'w-4 h-4')}</button>
      <input id="${id}" name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" placeholder="${placeholder}"
        value="${escapeHtml(value)}" class="stepper-input tabular" ${describedBy ? `aria-describedby="${describedBy}"` : ''} />
      <button type="button" class="stepper-btn" data-step="1" aria-label="Increase ${name}">${icon('plus', 'w-4 h-4')}</button>
    </div>`;
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-stepper] [data-step]');
  if (!btn) return;
  const input = btn.closest('[data-stepper]').querySelector('input');
  const min = Number(input.min), max = Number(input.max);
  const now = Number(input.value) || Math.floor((min + max) / 2);
  input.value = Math.min(max, Math.max(min, now + Number(btn.dataset.step)));
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
