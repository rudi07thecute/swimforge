// Hash-based navigation: one screen at a time, no page reloads, works with the phone's back button.
const routes = new Map();
let current = null;
let pendingDepth = null; // depth is kept in history.state so the hardware back button stays in sync
const depth = () => history.state?.d || 0;

// Which bottom-nav tab each screen belongs to.
export const TAB_OF = {
  home: 'home', achievements: 'home',
  explore: 'explore', workout: 'explore',
  stats: 'stats', rankings: 'stats', history: 'stats', capsule: 'stats', calendar: 'stats',
  settings: 'settings',
};
export const PARENT = { workout: 'explore', rankings: 'stats', history: 'stats', capsule: 'stats', calendar: 'stats', achievements: 'home' };

export function registerRoute(name, screen) {
  routes.set(name, screen);
}

export function parseHash() {
  const name = location.hash.replace(/^#\/?/, '').split('?')[0];
  return routes.has(name) ? name : 'home';
}

export function navigate(name, { replace = false } = {}) {
  const hash = `#/${name}`;
  if (location.hash === hash) return render(); // re-render, never stack a duplicate screen
  if (replace) location.replace(hash);
  else { pendingDepth = depth() + 1; location.hash = hash; }
}

export function back() {
  if (depth() > 0) history.back();
  else navigate(PARENT[current] || 'home', { replace: true });
}

let onRender = () => {};
export const setRenderHook = (fn) => { onRender = fn; };

export function render({ animate = true } = {}) {
  const name = parseHash();
  const screen = routes.get(name);
  const view = document.getElementById('view');
  const changed = name !== current;
  current = name;
  view.innerHTML = screen.render();
  if (changed && animate) {
    view.classList.remove('screen-enter');
    void view.offsetWidth; // restart the animation
    view.classList.add('screen-enter');
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }
  screen.mount?.(view);
  onRender(name);
}

export const currentRoute = () => current;

export function startRouter() {
  window.addEventListener('hashchange', () => {
    if (pendingDepth !== null) { history.replaceState({ d: pendingDepth }, ''); pendingDepth = null; }
    render();
  });
  render();
}
