// Browser test (Tests 2, 3, 6): run with the server up (`npm start`), then `node tests/e2e.mjs`.
// Drives the real app in Chromium: generates, saves, completes, edits and deletes workouts,
// checks persistence, theme, offline mode, console errors and sideways scrolling at each width.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // dev-only: uses the globally installed Playwright
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8080';
const SHOTS = process.env.SHOTS || 'tests/screenshots';
mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (label, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${extra ? ` (${extra})` : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));

const go = async (route) => { await page.evaluate((r) => { location.hash = `#/${r}`; }, route); await page.waitForTimeout(300); };
const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

await page.goto(BASE + '/index.html');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('text=Start Today\'s Workout');
ok('Home loads with main button', true);

// ---- Workout generation: validation, then a real generate
await page.click('text=Start Today\'s Workout');
await page.waitForSelector('#gen-form');
ok('Main button opens generator', page.url().includes('#/explore'));
ok('Safety note shown', await page.isVisible('text=It is not a substitute for advice from a qualified swimming coach'));
await page.click('button[type=submit]');
const shownErrors = await page.$$eval('.field-error:not(.hidden)', (els) => els.map((e) => e.textContent.trim()));
ok('Empty form blocked with messages', shownErrors.length === 4, shownErrors.join(' | '));
await page.fill('#age', '21');
await page.click('button[type=submit]');
ok('Age 21 rejected', (await page.textContent('#err-age')).includes('13 to 18'));
await page.fill('#age', '15');
await page.click('label.choice:has-text("Butterfly")');
await page.click('label.seg-item:has-text("Intermediate")');
await page.$eval('#minutes', (el) => { el.value = '40'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.click('label.choice:has-text("Speed")');
ok('Level description updates', (await page.textContent('#level-text')).includes('Established'));
// Inputs survive leaving and coming back
await go('home'); await go('explore');
ok('Form inputs preserved after navigation', (await page.inputValue('#age')) === '15' && (await page.isChecked('input[value=butterfly]')) && (await page.inputValue('#minutes')) === '40');
await page.screenshot({ path: `${SHOTS}/02-generator-375.png`, fullPage: true });
const t0 = Date.now();
await page.click('button[type=submit]');
await page.waitForSelector('text=Your Workout');
ok('Generates and opens workout screen', page.url().includes('#/workout'), `${Date.now() - t0} ms`);
const w = await page.evaluate(() => JSON.parse(localStorage.getItem('swim.currentWorkout')));
ok('Workout has warm-up, main set, cool-down', w.sections.map((s) => s.key).join() === 'warmup,main,cooldown');
ok('Workout uses butterfly', w.sections.every((s) => s.items.every((i) => i.stroke === 'butterfly')));
ok('Estimate within 10% of 40 min', Math.abs(w.estimatedSeconds - 2400) <= 240, `${(w.estimatedSeconds / 60).toFixed(1)} min`);
const shownTotal = await page.$eval('section.hero dd', (el) => el.textContent.replace(/\D/g, ''));
ok('Displayed distance equals sum of exercises', Number(shownTotal) === w.sections.flatMap((s) => s.items).reduce((a, i) => a + i.reps * i.distance, 0));
await page.screenshot({ path: `${SHOTS}/03-workout-375.png`, fullPage: true });

// Generate again gives a new plan
await page.click('text=Generate Again');
await page.waitForTimeout(300);
const w2 = await page.evaluate(() => JSON.parse(localStorage.getItem('swim.currentWorkout')));
ok('Generate Again creates a different workout', w2.id !== w.id && JSON.stringify(w2.sections) !== JSON.stringify(w.sections));

// Save does not count as completed
await page.click('button:has-text("Save Workout")');
await page.waitForTimeout(200);
const savedCount = await page.evaluate(() => JSON.parse(localStorage.getItem('swim.savedWorkouts')).length);
const histCount = await page.evaluate(() => JSON.parse(localStorage.getItem('swim.workoutHistory') || '[]').length);
ok('Saved workout stored but not in history', savedCount === 1 && histCount === 0);
await go('stats');
ok('Stats still zero after saving', (await page.textContent('section[aria-label="Main statistics"]')).includes('0'));

// Complete it with a changed distance
await go('explore');
await page.click('[data-action=open-saved]');
await page.waitForSelector('text=Mark as Completed');
await page.click('text=Mark as Completed');
await page.fill('#c-distance', '1500');
await page.fill('#c-minutes', '42');
await page.click('text=Save completed session');
await page.waitForSelector('text=Badge unlocked');
ok('Completion shows First Splash badge toast', await page.isVisible('text=First Splash'));
ok('Complete button now disabled', await page.isDisabled('button:has-text("Completed")'));
ok('Saved plan removed after completion', (await page.evaluate(() => JSON.parse(localStorage.getItem('swim.savedWorkouts')).length)) === 0);
await page.evaluate(() => { document.querySelector('[data-action=complete]').disabled = false; }); // try to force a duplicate
await page.click('[data-action=complete]');
ok('Duplicate completion prevented', (await page.evaluate(() => JSON.parse(localStorage.getItem('swim.workoutHistory')).length)) === 1);

// ---- Test 3 in the browser: load 10 known workouts and compare with hand totals
const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
await page.evaluate((today) => {
  const add = (n) => { const [y, m, d] = today.split('-').map(Number); const x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const strokes = ['freestyle', 'backstroke', 'breaststroke', 'butterfly', 'freestyle', 'freestyle', 'backstroke', 'freestyle', 'freestyle', 'breaststroke'];
  const offsets = [-40, -35, -34, -12, -4, -3, -2, -1, -1, 0];
  const dists = [2000, 1500, 1800, 2500, 1200, 3000, 1600, 1400, 900, 2100];
  const recs = offsets.map((o, i) => ({ id: `t${i}`, planId: `p${i}`, date: add(o), completedAt: `${add(o)}T0${i}:00:00Z`, stroke: strokes[i], goal: 'endurance', level: 'intermediate', plannedDistance: dists[i], distance: dists[i], plannedMinutes: 50, minutes: 50, exercises: [] }));
  localStorage.setItem('swim.workoutHistory', JSON.stringify(recs));
}, today);
await page.reload();
await go('stats');
// Hand: 2000+1500+1800+2500+1200+3000+1600+1400+900+2100 = 18,000 m; 10 sessions; streak days -4..0 = 5
const stats = await page.textContent('section[aria-label="Main statistics"]');
ok('Browser total 18.0 km', stats.includes('18.0'), stats.replace(/\s+/g, ' '));
ok('Browser sessions 10', /Sessions\s*10/.test(stats.replace(/\s+/g, ' ')));
ok('Browser streak 5', /Streak\s*5/.test(stats.replace(/\s+/g, ' ')));
await page.screenshot({ path: `${SHOTS}/05-progress-375.png`, fullPage: true });
await page.click('[role=tab]:has-text("Rankings")');
await page.waitForTimeout(300);
// 18,000 m -> Silver (15 km). Next Gold 30 km: 12,000 m left, (18000-15000)/15000 = 20%
const rk = (await page.textContent('section.hero')).replace(/\s+/g, ' ');
ok('Rank Silver Level, 20%, 12,000 m to go', rk.includes('Silver Level') && rk.includes('20%') && rk.includes('12,000 m to go'), rk.slice(0, 160));
await page.screenshot({ path: `${SHOTS}/05-rankings-375.png`, fullPage: true });
// Badges: 10 sessions, 10 km, all 4 strokes, 3,000 m session, 5-day streak (3 yes, 7 no)
await go('achievements');
const unlocked = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('swim.achievements'))).sort());
ok('Correct badges unlocked', JSON.stringify(unlocked) === JSON.stringify(['all-rounder', 'big-session', 'consistency', 'distance-explorer', 'distance-milestone', 'first-splash', 'getting-started', 'streak-starter']), unlocked.join(','));
await page.screenshot({ path: `${SHOTS}/achievements-375.png`, fullPage: true });

// Edit and delete recalculate everything
await go('history');
await page.click('[data-action=open] >> nth=0'); // newest: today 2100 m
await page.click('text=Edit');
await page.fill('#e-distance', '5100');
await page.click('text=Save changes');
await page.waitForTimeout(300);
await go('stats');
ok('Edit updates total to 21.0 km', (await page.textContent('section[aria-label="Main statistics"]')).includes('21.0'));
await go('history');
await page.click('[data-action=open] >> nth=0');
await page.click('text=Delete');
await page.click('[data-action=delete]');
await page.waitForTimeout(300);
await go('stats');
const after = (await page.textContent('section[aria-label="Main statistics"]')).replace(/\s+/g, ' ');
ok('Delete: 15.9 km, 9 sessions, streak 4', after.includes('15.9') && /Sessions\s*9/.test(after) && /Streak\s*4/.test(after), after);

// Persistence after reload
await page.reload();
await go('stats');
ok('Data still there after reload', (await page.textContent('section[aria-label="Main statistics"]')).includes('15.9'));

// Swim Capsule screens
await go('capsule');
await page.screenshot({ path: `${SHOTS}/04-capsule-375.png`, fullPage: true });
ok('Capsule renders a month', await page.isVisible('text=Swim Capsule'));

// Settings: theme persists
await go('settings');
await page.click('[data-action=theme][data-theme=dark]');
await page.reload();
ok('Dark theme persists after reload', await page.evaluate(() => document.documentElement.classList.contains('dark')));
await page.screenshot({ path: `${SHOTS}/06-settings-dark-375.png`, fullPage: true });

// Every screen, both themes, required widths: no sideways scrolling
const routes = ['home', 'explore', 'workout', 'stats', 'rankings', 'history', 'capsule', 'achievements', 'settings'];
for (const width of [375, 390, 430, 768, 1366]) {
  await page.setViewportSize({ width, height: width > 800 ? 900 : 860 });
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.classList.toggle('dark', t === 'dark'), theme);
    const bad = [];
    for (const r of routes) { await go(r); if (!(await noSideScroll())) bad.push(r); }
    ok(`No sideways scroll at ${width}px (${theme})`, bad.length === 0, bad.join(','));
  }
}
await page.evaluate(() => document.documentElement.classList.remove('dark'));
await page.setViewportSize({ width: 1366, height: 900 });
for (const r of ['home', 'explore', 'workout', 'stats']) { await go(r); await page.screenshot({ path: `${SHOTS}/desktop-${r}-1366.png` }); }
await page.setViewportSize({ width: 375, height: 812 });
for (const r of ['home', 'explore', 'workout', 'stats', 'rankings', 'history', 'capsule', 'achievements', 'settings']) { await go(r); await page.screenshot({ path: `${SHOTS}/light-${r}-375.png`, fullPage: true }); }
await page.evaluate(() => document.documentElement.classList.add('dark'));
for (const r of ['home', 'explore', 'workout', 'capsule']) { await go(r); await page.screenshot({ path: `${SHOTS}/dark-${r}-375.png`, fullPage: true }); }
await page.evaluate(() => document.documentElement.classList.remove('dark'));

// Back button returns to previous screen
await go('stats'); await page.click('text=Workout history'); await page.waitForTimeout(250);
await page.click('[data-action=back]'); await page.waitForTimeout(300);
ok('Back button returns to Stats', page.url().endsWith('#/stats'));

// Offline: service worker serves the app shell
await page.goto(BASE + '/index.html');
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload();
await page.waitForTimeout(500);
await ctx.setOffline(true);
await page.reload();
ok('App opens offline after first visit', await page.isVisible('text=Start Today\'s Workout'));
await page.click('text=Start Today\'s Workout');
ok('Generator works offline', Boolean(await page.waitForSelector('#gen-form', { timeout: 3000 }).catch(() => null)));
await page.click('button[type=submit]');
ok('Workout generates offline', Boolean(await page.waitForSelector('text=Your Workout', { timeout: 3000 }).catch(() => null)));
await ctx.setOffline(false);

// Manifest is valid
const manifest = await (await page.request.get(BASE + '/manifest.webmanifest')).json();
ok('Manifest standalone with 192 and 512 icons', manifest.display === 'standalone' && manifest.icons.some((i) => i.sizes === '192x192') && manifest.icons.some((i) => i.sizes === '512x512'));

// Corrupted storage does not crash the app
await page.evaluate(() => { localStorage.setItem('swim.workoutHistory', '{not json'); localStorage.setItem('swim.settings', '"oops"'); location.hash = '#/home'; });
await page.reload();
ok('Corrupted storage handled', Boolean(await page.waitForSelector('text=Start Today\'s Workout', { timeout: 3000 }).catch(() => null)));
await go('stats');
ok('Stats show zero with corrupted history', (await page.textContent('section[aria-label="Main statistics"]')).replace(/\s+/g, ' ').includes('Sessions 0'));

ok('No console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
if (fail) process.exit(1);
