// Browser test for the workout calendar screen. Run with the server up (`npm start`), then `node tests/calendar.mjs`.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8080';
const SHOTS = process.env.SHOTS || 'tests/screenshots';
mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (label, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${extra ? ` (${extra})` : ''}`); };

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, hasTouch: true })).newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const go = async (r) => { await page.evaluate((x) => { location.hash = `#/${x}`; }, r); await page.waitForTimeout(300); };

await page.goto(BASE + '/index.html');
// Swims on the 1st (one), the 2nd (two, the longer one 2,000 m) and the 10th of the current month.
const month = await page.evaluate(() => {
  const d = new Date(); const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const mk = (day, i, stroke, distance) => ({ id: `c${i}`, planId: `p${i}`, date: `${ym}-${day}`, completedAt: `${ym}-${day}T0${i}:00:00Z`, stroke, goal: 'endurance', level: 'intermediate', plannedDistance: distance, distance, plannedMinutes: 45, minutes: 45 });
  localStorage.clear();
  localStorage.setItem('swim.workoutHistory', JSON.stringify([mk('01', 1, 'freestyle', 1000), mk('02', 2, 'backstroke', 800), mk('02', 3, 'butterfly', 1200), mk('10', 4, 'breaststroke', 2400)]));
  return { ym, name: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) };
});
await page.reload();

// ---- Entry point and layout
await go('stats');
await page.click('[data-route=calendar]');
await page.waitForSelector('.cal-day');
ok('Stats has a Workout calendar card that opens the screen', (await page.textContent('h1')).trim() === 'Workout Calendar');
const days = await page.$$eval('.cal-day', (d) => d.length);
const expected = await page.evaluate(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); });
ok('One cell for every day of the month', days === expected, `${days} of ${expected}`);
ok('Title shows the current month', (await page.textContent('.screen h2')).trim().replace(/\s+/g, ' ') === month.name.replace(/\s+/g, ' '), month.name);
ok('Summary counts workouts and distance', /4 workouts · 5\.4 km/.test(await page.textContent('.screen section p.text-sm')));
ok('Week starts on Monday, labels under the grid', (await page.$$eval('.screen section .grid-cols-7:last-of-type span', (s) => s.map((x) => x.textContent).join())) === 'Mon,Tue,Wed,Thu,Fri,Sat,Sun');
ok('Tapping a month does not leave the page scrolled sideways', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

// ---- Swim days are coloured, other days are just the date
const dot = (key) => page.$eval(`[data-key$="-${key}"] .cal-dot`, (el) => ({ bg: getComputedStyle(el).backgroundColor, w: el.getBoundingClientRect().width }));
const swumDays = await page.$$eval('.cal-day[data-swum=true]', (d) => d.map((x) => x.textContent.trim().replace(/\s+/g, '')));
ok('Exactly the swim days are marked (1, 2 and 10; 2 shows a count of 2)', swumDays.join() === '1,22,10', swumDays.join());
const accent = await page.evaluate(() => { const [r, g, b] = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().split(/\s+/); return `rgb(${r}, ${g}, ${b})`; });
ok('A swim day uses the theme accent colour', (await dot('01')).bg === accent, `${(await dot('01')).bg} vs ${accent}`);
const blank = await dot('05');
ok('A day without a swim has no fill', blank.bg === 'rgba(0, 0, 0, 0)');
ok('A day without a swim shows only its date', (await page.textContent('[data-key$="-05"]')).trim() === '5');
ok('Longer swims get bigger circles (10th > 2nd > 1st)', (await dot('10')).w > (await dot('02')).w && (await dot('02')).w > (await dot('01')).w);

// ---- Selecting days
await page.click('[data-key$="-10"]');
await page.waitForSelector('#day-panel .card');
const panel = await page.textContent('#day-panel');
ok('Tapping a swim day shows its workout', /Breaststroke/.test(panel) && /2,400 m/.test(panel), panel.replace(/\s+/g, ' ').slice(0, 80));
ok('The tapped day is marked pressed and keeps keyboard focus', (await page.getAttribute('[data-key$="-10"]', 'aria-pressed')) === 'true' && (await page.evaluate(() => document.activeElement?.dataset.key?.endsWith('-10'))));
await page.click('[data-key$="-02"]');
await page.waitForSelector('#day-panel .card');
const two = await page.$$eval('#day-panel section.card', (c) => c.map((x) => x.textContent));
ok('A day with two swims lists both', two.length === 2 && /Backstroke/.test(two[0] + two[1]) && /Butterfly/.test(two[0] + two[1]));
await page.click('[data-key$="-05"]');
ok('A day with no swim says so', /No workout on this day/.test(await page.textContent('#day-panel')));
await page.click('[data-key$="-05"]');
ok('Tapping the selected day again clears it', /Tap a day/.test(await page.textContent('#day-panel')));
await page.click('[data-key$="-10"]');
await page.waitForTimeout(250);
await page.screenshot({ path: `${SHOTS}/08-calendar-375.png` });

// ---- Months and themes
ok('Next month is disabled on the current month', await page.isDisabled('[data-action=month][data-step="1"]'));
await page.click('[data-action=month][data-step="-1"]');
ok('Previous month changes the title and clears the selection', !(await page.textContent('.screen h2')).includes(month.name) && /Tap a day/.test(await page.textContent('#day-panel')));
ok('An empty month says so and has no marked days', /No workouts/.test(await page.textContent('.screen section p.text-sm')) && (await page.$$eval('.cal-day[data-swum=true]', (d) => d.length)) === 0);
await page.click('[data-action=month][data-step="1"]');
ok('Next month brings the swims back', (await page.$$eval('.cal-day[data-swum=true]', (d) => d.length)) === 3);
await page.evaluate(() => { document.documentElement.dataset.palette = 'copper'; document.documentElement.classList.add('dark'); });
const copper = await page.evaluate(() => { const [r, g, b] = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().split(/\s+/); return `rgb(${r}, ${g}, ${b})`; });
ok('Another theme recolours the swim days (Copper, dark)', (await dot('01')).bg === copper && copper !== accent, copper);
await page.waitForTimeout(500); // let the colour transition finish
await page.screenshot({ path: `${SHOTS}/09-calendar-copper-dark-375.png` });

ok('No console errors', errors.length === 0, errors.join(' | ').slice(0, 200));
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
