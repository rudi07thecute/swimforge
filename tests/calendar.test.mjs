// Run: node tests/calendar.test.mjs
// The month grid behind the workout calendar, checked against calendars worked out by hand.
import { monthDays } from '../src/js/workoutCalendar.js';

let pass = 0, fail = 0;
const eq = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: got ${JSON.stringify(actual)}${ok ? '' : ` expected ${JSON.stringify(expected)}`}`);
};
let n = 0;
const rec = (date, distance) => ({ id: `r${++n}`, date, distance });

// December 2026 starts on a Tuesday and has 31 days; 28 Dec is a Monday.
const list = [rec('2026-11-30', 900), rec('2026-12-01', 1000), rec('2026-12-05', 1500), rec('2026-12-05', 500), rec('2026-12-31', 2000), rec('2027-01-01', 700)];
const dec = monthDays(list, { year: 2026, month: 11 });
eq('Dec 2026 has 31 days', dec.days.length, 31);
eq('Dec 2026 starts on Tuesday, so one blank cell (Monday-first)', dec.lead, 1);
eq('Workouts in the month (two on 5 Dec, neighbours excluded)', dec.workouts, 4);
eq('Distance in the month', dec.distance, 5000);
eq('Days with a swim', dec.days.filter((d) => d.sessions.length).map((d) => d.day), [1, 5, 31]);
eq('A day adds up its distance', dec.days[4].distance, 2000);
eq('Two sessions on one day stay together', dec.days[4].sessions.map((r) => r.distance), [1500, 500]);
eq('A day without a swim is empty', dec.days[1].sessions, []);
eq('Day keys are zero padded', [dec.days[0].key, dec.days[30].key], ['2026-12-01', '2026-12-31']);

// February 2026 starts on a Sunday (the last column, so six blanks); 2028 is a leap year.
eq('Feb 2026: 28 days, six blanks before the 1st', [monthDays([], { year: 2026, month: 1 }).days.length, monthDays([], { year: 2026, month: 1 }).lead], [28, 6]);
eq('Feb 2028 has 29 days', monthDays([], { year: 2028, month: 1 }).days.length, 29);
eq('Empty month has no workouts and no distance', [monthDays([], { year: 2026, month: 5 }).workouts, monthDays([], { year: 2026, month: 5 }).distance], [0, 0]);
eq('January 2027 only sees its own swim', monthDays(list, { year: 2027, month: 0 }).workouts, 1);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
