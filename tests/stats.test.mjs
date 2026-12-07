// Run: node tests/stats.test.mjs
// Tests 3 and 4 from the report: totals, streaks, ranks, achievements and Swim Capsule
// compared against values worked out by hand (written next to each check).
import { totals, streaks, distanceSeries } from '../src/js/progress.js';
import { rankFor } from '../src/js/rankings.js';
import { evaluateAchievements } from '../src/js/achievements.js';
import { monthStats, compare, previousMonth } from '../src/js/swimCapsule.js';

let pass = 0, fail = 0;
const eq = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: got ${JSON.stringify(actual)}${ok ? '' : ` expected ${JSON.stringify(expected)}`}`);
};
let n = 0;
const rec = (date, distance, stroke = 'freestyle', minutes = 45) => ({ id: `r${++n}`, date, distance, stroke, minutes, completedAt: `${date}T10:00:${String(n).padStart(2, '0')}` });

// ---- Test 3: 10 workouts with known dates/distances. "Today" is 2026-12-02.
// Crosses a month boundary (Nov -> Dec) and has two swims on 28 Nov.
const ten = [
  rec('2026-11-20', 1200), rec('2026-11-21', 1500), rec('2026-11-22', 800),   // run of 3
  rec('2026-11-25', 2000),                                                    // gap
  rec('2026-11-28', 1000), rec('2026-11-28', 600, 'backstroke'),              // same day twice
  rec('2026-11-29', 1800), rec('2026-11-30', 1400), rec('2026-12-01', 2200, 'butterfly'),
  rec('2026-12-02', 1500),
];
const today = '2026-12-02';
// Hand: 1200+1500+800+2000+1000+600+1800+1400+2200+1500 = 14,000 m
eq('T3 total distance', totals(ten).distance, 14000);
eq('T3 sessions', totals(ten).sessions, 10);
// Active days 28,29,30 Nov, 1,2 Dec = 5 in a row (28 Nov counted once)
eq('T3 current streak', streaks(ten, today).current, 5);
eq('T3 longest streak', streaks(ten, today).longest, 5);
// If today is 3 Dec and no swim yet, streak still 5; on 4 Dec it is broken.
eq('T3 streak kept until day missed', streaks(ten, '2026-12-03').current, 5);
eq('T3 streak broken after missed day', streaks(ten, '2026-12-04').current, 0);
// Year boundary: 30 Dec, 31 Dec, 1 Jan = 3
eq('T3 streak across new year', streaks([rec('2026-12-30', 500), rec('2026-12-31', 500), rec('2027-01-01', 500)], '2027-01-01').current, 3);
// 14,000 m: Silver (15 km) not reached -> Bronze Level (5 km). Next Silver at 15,000: 1,000 m left.
// Progress = (14000-5000)/(15000-5000) = 90%
const r = rankFor(14000);
eq('T3 rank', r.current.name, 'Bronze Level');
eq('T3 next rank', r.next.name, 'Silver Level');
eq('T3 remaining', r.remaining, 1000);
eq('T3 percent', r.percent, 90);
// Thresholds: exactly 30,000 is Gold; 29,999 is Silver.
eq('T3 rank at 29,999', rankFor(29999).current.name, 'Silver Level');
eq('T3 rank at 30,000', rankFor(30000).current.name, 'Gold Level');
eq('T3 spec example 4,000 m -> remaining to 5,000', rankFor(4000).remaining, 1000);
eq('T3 percent at 4,000 (2k..5k band = 66.6%)', rankFor(4000).percent, 66.6);
eq('T3 top rank', rankFor(250000).percent, 100);
// 7-day chart: 26 Nov..2 Dec. 28 Nov bucket = 1600.
const s7 = distanceSeries(ten, '7d', today);
eq('T3 7-day buckets', s7.map((b) => b.value), [0, 0, 1600, 1800, 1400, 2200, 1500]);

// ---- Test 4: achievements on the 10 workouts.
const a = evaluateAchievements(ten);
const got = Object.fromEntries(a.list.map((x) => [x.id, x.date]));
eq('T4 first splash on first swim', got['first-splash'], '2026-11-20');
eq('T4 5 workouts on 5th record (20,21,22,25 Nov, then 28 Nov)', got['getting-started'], '2026-11-28');
eq('T4 10 workouts on 10th (2 Dec)', got['consistency'], '2026-12-02');
eq('T4 25 workouts locked', got['dedicated'], null);
// running distance: 1200,2700,3500,5500 -> 5 km reached 25 Nov; 10 km: 5500+1000+600+1800=8900,+1400=10300 on 30 Nov
eq('T4 5 km on 25 Nov', got['distance-explorer'], '2026-11-25');
eq('T4 10 km on 30 Nov', got['distance-milestone'], '2026-11-30');
eq('T4 25 km locked', got['long-haul'], null);
eq('T4 3-day streak on 22 Nov', got['streak-starter'], '2026-11-22');
eq('T4 7-day streak locked (longest 5)', got['streak-master'], null);
eq('T4 all-rounder locked (3 strokes)', got['all-rounder'], null);
eq('T4 big session locked (max 2200)', got['big-session'], null);
// No repeat unlock: evaluating again with stored map gives no "new" badges.
eq('T4 no repeat unlocks', evaluateAchievements(ten, a.unlocks).newly.length, 0);
// Not early: 4 records = no "Getting Started"
eq('T4 not early', evaluateAchievements(ten.slice(0, 4)).list.find((x) => x.id === 'getting-started').unlocked, false);
// Deleting records re-locks badges that are no longer earned
eq('T4 delete re-locks', evaluateAchievements(ten.slice(0, 1)).list.filter((x) => x.unlocked).map((x) => x.id), ['first-splash']);
// 7-day streak, 4 strokes, 3,000 m session, 25 sessions, 25 km
const big = [];
['freestyle', 'backstroke', 'breaststroke', 'butterfly', 'freestyle', 'freestyle', 'freestyle'].forEach((s, i) => big.push(rec(`2026-10-0${i + 1}`, i === 6 ? 3000 : 1000, s)));
for (let i = 0; i < 18; i++) big.push(rec(`2026-10-${10 + i}`, 1000));
const b = Object.fromEntries(evaluateAchievements(big).list.map((x) => [x.id, x.date]));
eq('T4 streak master on 7 Oct', b['streak-master'], '2026-10-07');
eq('T4 all-rounder on 4 Oct', b['all-rounder'], '2026-10-04');
eq('T4 big session on 7 Oct', b['big-session'], '2026-10-07');
// 25 sessions: 7 + 18 = 25 -> 27 Oct. distance 9000 + 18000 = 27000; 25 km reached at session 23 (9000+16000) = 25 Oct
eq('T4 dedicated on 27 Oct', b['dedicated'], '2026-10-27');
eq('T4 long haul on 25 Oct', b['long-haul'], '2026-10-25');
eq('T4 all 11 badges unlocked in set', evaluateAchievements(big).list.every((x) => x.unlocked), true);

// ---- Test 4: Swim Capsule, three monthly data sets.
// Set A: the 10 workouts. Previous month for 2 Dec = November 2026.
eq('Capsule previous month', previousMonth(today), { year: 2026, month: 10 });
const nov = monthStats(ten, { year: 2026, month: 10 });
// Nov: 1200+1500+800+2000+1000+600+1800+1400 = 10,300 m, 8 sessions, 8*45 = 360 min, most freestyle
eq('A Nov distance', nov.distance, 10300);
eq('A Nov sessions', nov.sessions, 8);
eq('A Nov minutes', nov.minutes, 360);
eq('A Nov top stroke', nov.topStroke, 'freestyle');
eq('A Nov backstroke distance', nov.byStroke.backstroke, 600);
const oct = monthStats(ten, { year: 2026, month: 9 });
eq('A Oct empty', [oct.distance, oct.sessions, oct.topStroke], [0, 0, null]);
eq('A vs empty month gives no percentage', compare(nov.distance, oct.distance), { diff: 10300, direction: 'up', percent: null });

// Set B: Sep 3 swims breaststroke-heavy, Aug 2 swims. Sep: 1000+1500(breast)+500(breast)=3000; Aug: 2000+2000=4000
const setB = [rec('2026-09-02', 1000), rec('2026-09-10', 1500, 'breaststroke'), rec('2026-09-20', 500, 'breaststroke'), rec('2026-08-05', 2000), rec('2026-08-06', 2000)];
const sep = monthStats(setB, { year: 2026, month: 8 }), aug = monthStats(setB, { year: 2026, month: 7 });
eq('B Sep distance', sep.distance, 3000);
eq('B Sep sessions', sep.sessions, 3);
eq('B Sep top stroke breaststroke', sep.topStroke, 'breaststroke');
eq('B distance change -25%', compare(sep.distance, aug.distance), { diff: -1000, direction: 'down', percent: -25 });
eq('B sessions change +50%', compare(sep.sessions, aug.sessions), { diff: 1, direction: 'up', percent: 50 });

// Set C: Jan 2027 vs Dec 2026 equal distance, crossing a year. Jan: 1500+1500 butterfly-tie broken by distance
const setC = [rec('2027-01-03', 2000, 'butterfly'), rec('2027-01-09', 1000, 'backstroke'), rec('2026-12-15', 3000)];
const jan = monthStats(setC, previousMonth('2027-02-10')), dec = monthStats(setC, { year: 2026, month: 11 });
eq('C previous month across year', previousMonth('2027-01-15'), { year: 2026, month: 11 });
eq('C Jan distance', jan.distance, 3000);
eq('C Jan top stroke (tie on sessions, butterfly more metres)', jan.topStroke, 'butterfly');
eq('C same distance', compare(jan.distance, dec.distance), { diff: 0, direction: 'same', percent: 0 });
eq('C daily graph day 3 = 2000', jan.daily[2], 2000);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
