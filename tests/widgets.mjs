// Browser test for the custom controls: dropdown, stepper, time slider and the theme picker.
// Run with the server up (`npm start`), then `node tests/widgets.mjs`.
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
await page.evaluate(() => localStorage.clear());
await page.reload();

// ---- Generator: stepper and time slider
await go('explore');
await page.click('[data-stepper] [data-step="1"]');
ok('Stepper starts at 15 and goes up to 16', (await page.inputValue('#age')) === '16');
await page.click('[data-stepper] [data-step="-1"]');
await page.click('[data-stepper] [data-step="-1"]');
ok('Stepper goes down to 14', (await page.inputValue('#age')) === '14');
for (let i = 0; i < 4; i++) await page.click('[data-stepper] [data-step="-1"]');
ok('Stepper stops at 13', (await page.inputValue('#age')) === '13');
for (let i = 0; i < 8; i++) await page.click('[data-stepper] [data-step="1"]');
ok('Stepper stops at 18', (await page.inputValue('#age')) === '18');
ok('Draft keeps the stepper value', (await page.evaluate(() => JSON.parse(localStorage.getItem('swim.generatorDraft') || localStorage.getItem('swim.draft') || '{}').age)) == 18);
const ticks = await page.$$eval('.time-scale .tick', (t) => t.length);
const labels = await page.$$eval('.time-scale .tick i', (t) => t.map((x) => x.textContent));
ok('21 ticks, a label every 20 minutes', ticks === 21 && labels.join() === '20,40,60,80,100,120', `${ticks} ${labels}`);
await page.$eval('#minutes', (el) => { el.value = '90'; el.dispatchEvent(new Event('input', { bubbles: true })); });
ok('Slider updates the readout', (await page.textContent('#minutes-out')) === '90');
await page.addStyleTag({ content: '.bottom-nav{display:none!important}' }); // the fixed nav would cover the element in the shot
await page.locator('#minutes').locator('xpath=..').screenshot({ path: `${SHOTS}/07-widgets-generator-375.png` });

// ---- Profile sheet: dropdowns
await go('settings');
await page.click('[data-action=profile]');
await page.waitForSelector('#p-level');
ok('Level starts as Not set', (await page.textContent('#p-level .dd-value')).trim() === 'Not set');
await page.click('#p-level');
ok('Click opens the list', await page.isVisible('#p-level ~ .dd-list') && (await page.getAttribute('#p-level', 'aria-expanded')) === 'true');
await page.waitForTimeout(400);
await page.screenshot({ path: `${SHOTS}/08-widgets-dropdown-375.png` });
await page.click('#p-level ~ .dd-list [data-value=intermediate]');
ok('Choosing sets the label and the list closes', (await page.textContent('#p-level .dd-value')).trim() === 'Intermediate' && !(await page.isVisible('#p-level ~ .dd-list')));
ok('Hidden input carries the value', (await page.inputValue('input[name=experienceLevel]')) === 'intermediate');
await page.focus('#p-stroke');
await page.keyboard.press('ArrowDown');
ok('ArrowDown opens the list', await page.isVisible('#p-stroke ~ .dd-list'));
await page.keyboard.press('ArrowDown');
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
ok('Keyboard choice is Backstroke', (await page.inputValue('input[name=preferredStroke]')) === 'backstroke', await page.textContent('#p-stroke .dd-value'));
await page.click('#p-stroke');
await page.keyboard.press('Escape');
ok('Escape closes the list but keeps the sheet', !(await page.isVisible('#p-stroke ~ .dd-list')) && (await page.isVisible('.sheet')));
await page.click('#p-level');
await page.click('.sheet h2'); // click outside
ok('Click outside closes the list', !(await page.isVisible('#p-level ~ .dd-list')));
await page.click('[data-stepper] [data-step="1"]');
ok('Profile stepper works', (await page.inputValue('#p-age')) === '16');
await page.fill('input[name=name]', 'Maya');
await page.click('button[type=submit]');
await page.waitForTimeout(300);
const prof = await page.evaluate(() => JSON.parse(localStorage.getItem('swim.userProfile')));
ok('Profile saved from the custom controls', prof.experienceLevel === 'intermediate' && prof.preferredStroke === 'backstroke' && prof.age === 16, JSON.stringify(prof));

// ---- Theme picker: locked at zero distance, unlockable with distance
await page.click('[data-action=themes]');
const locked = await page.$$eval('.theme-card:disabled', (c) => c.length);
ok('Seven themes locked at 0 km', locked === 7, String(locked));
await page.waitForTimeout(400);
await page.screenshot({ path: `${SHOTS}/09-themes-locked-375.png` });
await page.click('[data-action=close-sheet] >> nth=1');
await page.evaluate(() => {
  const d = new Date(); const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const recs = Array.from({ length: 6 }, (_, i) => ({ id: `w${i}`, planId: `p${i}`, date: day, completedAt: `${day}T0${i}:00:00Z`, stroke: 'freestyle', goal: 'endurance', level: 'intermediate', plannedDistance: 3000, distance: 3000, plannedMinutes: 50, minutes: 50 }));
  localStorage.setItem('swim.workoutHistory', JSON.stringify(recs));
});
await page.reload();
await go('settings');
await page.click('[data-action=themes]');
ok('Steel unlocked at 18 km, Gold still locked', !(await page.isDisabled('[data-palette-id=steel]')) && (await page.isDisabled('[data-palette-id=gold]')));
await page.click('[data-palette-id=steel]');
await page.waitForTimeout(300);
ok('Choosing Steel sets the palette', (await page.evaluate(() => document.documentElement.dataset.palette)) === 'steel');
await go('home');
await page.screenshot({ path: `${SHOTS}/10-theme-steel-home-375.png`, fullPage: true });
await page.reload();
ok('Theme survives a reload', (await page.evaluate(() => document.documentElement.dataset.palette)) === 'steel');
await go('settings');
await page.click('[data-action=theme][data-theme=dark]');
await page.click('[data-action=themes]');
await page.screenshot({ path: `${SHOTS}/11-themes-dark-375.png` });
ok('No sideways scroll on the settings screen', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
ok('No console errors', errors.length === 0, errors.join(' | '));

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
