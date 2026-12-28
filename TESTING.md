# Testing against the success criteria

Automated results below were produced by the scripts in `tests/`. Tests that need real people (expert review, five swimmers, a real phone) **have not been done yet**. They are marked **TO DO**, with what to record. Do not fill those in until they have actually happened.

| Script | What it covers | Result |
|---|---|---|
| `node tests/generator.test.mjs` | Test 1: 20 input combinations + 2,880-case sweep | 20/20, 2,880/2,880 pass, worst time error 4.6 % |
| `node tests/stats.test.mjs` | Tests 3 and 4: totals, streaks, ranks, badges, capsule vs hand calculations | 55/55 pass |
| `node tests/e2e.mjs` (server running) | Tests 2, 3, 6 in real Chromium: full user flow, widths, themes, offline, persistence | 47/47 pass, no console errors |
| `node tests/widgets.mjs` (server running) | Custom dropdown, stepper, time slider and rank theme picker, by mouse and keyboard | 23/23 pass, no console errors |
| `node tests/themes.test.mjs` | Rank theme unlocking, fallback to Lane, and text contrast of every theme in light and dark | 164/164 pass |
| `node tests/calendar.test.mjs` | Workout calendar month grid: days, Monday-first blanks, leap years, two swims on one day | 13/13 pass |
| `node tests/calendar.mjs` (server running) | Workout calendar screen: coloured swim days, blank days, picking a day, months, theme colour | 22/22 pass, no console errors |

## Test 1: Personalised workout generation

Full table: `docs/test1-output.txt`. Each case checks: three sections, every exercise in the chosen stroke, main set built from the goal's exercise types, distances in whole pool lengths, displayed total = sum of exercises, estimate within 10 %.

| # | Input (age, level, time, stroke, goal) | Distance | Estimate | Off by | Result |
|---|---|---|---|---|---|
| 1 | 13y beginner 20min freestyle technique | 425 m | 19.9 min | 0.6% | Pass |
| 2 | 14y beginner 30min backstroke endurance | 800 m | 29.4 min | 2.2% | Pass |
| 3 | 15y beginner 45min breaststroke speed | 850 m | 45.3 min | 0.6% | Pass |
| 4 | 16y beginner 60min butterfly technique | 900 m | 58.5 min | 2.5% | Pass |
| 5 | 17y beginner 25min butterfly speed | 425 m | 25.1 min | 0.3% | Pass |
| 6 | 13y intermediate 20min breaststroke endurance | 675 m | 20.5 min | 2.5% | Pass |
| 7 | 14y intermediate 40min freestyle speed | 1425 m | 40.7 min | 1.8% | Pass |
| 8 | 15y intermediate 60min backstroke technique | 1750 m | 60.3 min | 0.5% | Pass |
| 9 | 16y intermediate 90min butterfly endurance | 2325 m | 88.9 min | 1.2% | Pass |
| 10 | 18y intermediate 120min freestyle endurance | 5025 m | 117.1 min | 2.4% | Pass |
| 11 | 17y intermediate 35min breaststroke technique | 950 m | 34.7 min | 0.9% | Pass |
| 12 | 13y advanced 30min butterfly speed | 1100 m | 31.1 min | 3.5% | Pass |
| 13 | 14y advanced 75min breaststroke endurance | 3250 m | 76.1 min | 1.4% | Pass |
| 14 | 15y advanced 120min backstroke speed | 4900 m | 116.8 min | 2.7% | Pass |
| 15 | 16y advanced 20min backstroke endurance | 1050 m | 21.0 min | 5.1% | Pass |
| 16 | 17y advanced 90min freestyle technique | 3775 m | 87.8 min | 2.4% | Pass |
| 17 | 18y advanced 120min butterfly technique | 4200 m | 122.2 min | 1.8% | Pass |
| 18 | 18y advanced 50min freestyle speed | 2050 m | 48.6 min | 2.7% | Pass |
| 19 | 16y beginner 120min freestyle endurance | 3350 m | 115.9 min | 3.4% | Pass |
| 20 | 15y intermediate 105min breaststroke speed | 2975 m | 105.7 min | 0.7% | Pass |

Also checked: with the same inputs, a beginner gets less distance than an advanced swimmer (1,725 m vs 3,150 m in 60 min). Beginner butterfly never gets repeats longer than 25 m.

- [ ] **TO DO: expert review.** Show `docs/expert-review-workouts.md` to an experienced swimmer. Record their verdict for each of the 5 (target: at least 4 appropriate).

## Test 2: User-friendly and responsive UI

- [x] No sideways scrolling on any of the 9 screens at 375, 390, 430, 768 and 1366 px, light and dark (automated).
- [x] Screenshots checked by eye at 375 and 1366 px (`tests/screenshots/`). Overlapping text found on the stroke cards was fixed.
- [x] Navigation works on every screen; the back button returns to the previous screen; form inputs are kept when leaving the generator.
- [ ] **TO DO: real phone.** Open on an actual phone and check every screen.
- [ ] **TO DO: 5 swimmers.** Time each one generating a workout without help (target: 4 of 5 under 1 minute). Collect a 1 to 5 ease rating (target: average ≥ 4).

## Test 3: Progress tracking and rankings

Hand-calculated set of 10 workouts (`tests/stats.test.mjs`), including two swims on one day and a month boundary:

| Check | By hand | App |
|---|---|---|
| Total distance | 14,000 m | 14,000 m |
| Sessions | 10 | 10 |
| Current streak (28 Nov to 2 Dec, 28 Nov twice) | 5 | 5 |
| Rank | Bronze Level | Bronze Level |
| Remaining to Silver | 1,000 m | 1,000 m |
| Progress bar | (14000 − 5000) / 10000 = 90 % | 90 % |
| 29,999 m / 30,000 m | Silver / Gold | Silver / Gold |
| Streak across 31 Dec to 1 Jan | 3 | 3 |

In the browser: a second set totalling 18,000 m showed 18.0 km, 10 sessions, streak 5, Silver Level, 20 %, 12,000 m to go. Editing one record and deleting another updated all figures. Data was still there after reload.

## Test 4: Achievements and monthly summary

- [x] All 11 badges unlock on the expected date in a test set; none unlock early (4 sessions does not give "5 workouts"); none unlock twice; deleting records re-locks them.
- [x] Three monthly data sets checked by hand: distance, sessions, most-used stroke, comparison with the previous month (including a year boundary, an equal month, and an empty earlier month showing no percentage).
- [x] Empty states: "Your Swim Capsule is waiting for your first session." with no data; a "No swims in …" message for empty months.

## Test 5: Functionality and user testing

- [ ] **TO DO.** Five swimmers each try: generate a workout, save/complete it, view progress. Record errors, whether help was needed (target: 80 % of tasks without help) and at least 3 improvements made from feedback.

## Test 6: PWA and data persistence

- [x] Manifest valid (standalone, 192 and 512 icons, maskable icon).
- [x] Offline: after the first visit the app opens and generates a workout with the network off (Chromium).
- [x] LocalStorage and theme persist after reload; corrupted storage values do not crash the app.
- [ ] **TO DO:** install on an Android phone over HTTPS and launch from the home screen. iPhone not tested.

## Final checklist

- [x] All six wireframe screens implemented (plus Achievements and History)
- [x] App name is "SwimForge"
- [x] Workout generator uses all five inputs; 4 strokes, 3 levels, 3 goals
- [x] Duration within 10 % in all 20 cases (and the 2,880-case sweep)
- [x] Warm-up, main set and cool-down in every workout
- [x] Estimated time includes swimming, rest and changeovers
- [x] Saved workouts are not counted as completed
- [x] Totals, sessions, streak, rank and progress bar correct
- [x] 11 achievements with correct unlocking
- [x] Swim Capsule uses real data; comparisons correct; empty states work
- [x] Settings, dark mode on every screen, PWA install support, offline cache
- [x] No horizontal scrolling at required widths; no console errors
- [ ] Runs smoothly on a real smartphone (to do by hand)
- [ ] Expert review and user testing (to do by hand)
