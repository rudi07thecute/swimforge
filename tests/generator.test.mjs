// Run: node tests/generator.test.mjs
// Test 1 from the report: 20 input combinations, plus a large random sweep.
import { generateWorkout, seededRandom } from '../src/js/workoutGenerator.js';
import { STROKES, LEVELS, GOALS } from '../src/js/exerciseLibrary.js';

const CASES = [
  [13, 'beginner', 20, 'freestyle', 'technique'],
  [14, 'beginner', 30, 'backstroke', 'endurance'],
  [15, 'beginner', 45, 'breaststroke', 'speed'],
  [16, 'beginner', 60, 'butterfly', 'technique'],
  [17, 'beginner', 25, 'butterfly', 'speed'],
  [13, 'intermediate', 20, 'breaststroke', 'endurance'],
  [14, 'intermediate', 40, 'freestyle', 'speed'],
  [15, 'intermediate', 60, 'backstroke', 'technique'],
  [16, 'intermediate', 90, 'butterfly', 'endurance'],
  [18, 'intermediate', 120, 'freestyle', 'endurance'],
  [17, 'intermediate', 35, 'breaststroke', 'technique'],
  [13, 'advanced', 30, 'butterfly', 'speed'],
  [14, 'advanced', 75, 'breaststroke', 'endurance'],
  [15, 'advanced', 120, 'backstroke', 'speed'],
  [16, 'advanced', 20, 'backstroke', 'endurance'],
  [17, 'advanced', 90, 'freestyle', 'technique'],
  [18, 'advanced', 120, 'butterfly', 'technique'],
  [18, 'advanced', 50, 'freestyle', 'speed'],
  [16, 'beginner', 120, 'freestyle', 'endurance'],
  [15, 'intermediate', 105, 'breaststroke', 'speed'],
];

const GOAL_CATS = {
  endurance: ['aerobic', 'threshold', 'pull'],
  speed: ['build', 'sprint', 'racepace'],
  technique: ['drill', 'controlled', 'kick'],
};

export function check(w, inp) {
  const problems = [];
  const keys = w.sections.map((s) => s.key).join(',');
  if (keys !== 'warmup,main,cooldown') problems.push('sections ' + keys);
  if (w.sections.some((s) => !s.items.length)) problems.push('empty section');
  for (const s of w.sections) for (const it of s.items) {
    if (it.stroke !== inp.stroke) problems.push(`wrong stroke ${it.name}`);
    if (it.totalDistance !== it.reps * it.distance) problems.push('bad rep maths');
    if (it.distance % inp.poolLength) problems.push(`distance ${it.distance} not whole lengths`);
  }
  const main = w.sections[1].items;
  if (main.some((it) => !GOAL_CATS[inp.goal].includes(it.category))) problems.push('main set does not match goal');
  const sum = w.sections.flatMap((s) => s.items).reduce((a, i) => a + i.totalDistance, 0);
  if (sum !== w.totalDistance) problems.push('total distance mismatch');
  const err = Math.abs(w.estimatedSeconds - inp.minutes * 60) / (inp.minutes * 60);
  if (err > 0.1) problems.push(`time off by ${(err * 100).toFixed(1)}%`);
  return { problems, err };
}

const rows = [];
let fails = 0;
CASES.forEach(([age, level, minutes, stroke, goal], i) => {
  const inp = { age, level, minutes, stroke, goal, poolLength: 25 };
  const w = generateWorkout(inp, { rng: seededRandom(i + 1) });
  const { problems, err } = check(w, inp);
  if (problems.length) fails++;
  rows.push({ '#': i + 1, input: `${age}y ${level} ${minutes}min ${stroke} ${goal}`, distance: w.totalDistance,
    est: `${(w.estimatedSeconds / 60).toFixed(1)} min`, off: `${(err * 100).toFixed(1)}%`, result: problems.length ? 'FAIL ' + problems.join('; ') : 'PASS' });
});
console.table(rows);

// Sweep every combination many times, both pool lengths, random ages/times.
let sweep = 0, sweepFails = 0, worst = 0;
const rng = seededRandom(99);
for (const stroke of STROKES) for (const level of LEVELS) for (const goal of GOALS) for (const poolLength of [25, 50]) {
  for (let k = 0; k < 40; k++) {
    const inp = { age: 13 + Math.floor(rng() * 6), level, goal, stroke, poolLength, minutes: 20 + Math.floor(rng() * 101) };
    const w = generateWorkout(inp, { rng });
    const { problems, err } = check(w, inp);
    worst = Math.max(worst, err);
    sweep++;
    if (problems.length) { sweepFails++; if (sweepFails < 6) console.log('sweep fail', inp, problems); }
  }
}
// Levels must differ: same inputs, beginner should be shorter than advanced.
const b = generateWorkout({ age: 16, level: 'beginner', minutes: 60, stroke: 'freestyle', goal: 'endurance', poolLength: 25 }, { rng: seededRandom(5) });
const a = generateWorkout({ age: 16, level: 'advanced', minutes: 60, stroke: 'freestyle', goal: 'endurance', poolLength: 25 }, { rng: seededRandom(5) });
const levelOk = b.totalDistance < a.totalDistance;

console.log(`20-case test: ${20 - fails}/20 passed`);
console.log(`Sweep: ${sweep - sweepFails}/${sweep} passed, worst time error ${(worst * 100).toFixed(1)}%`);
console.log(`Level check: beginner ${b.totalDistance} m < advanced ${a.totalDistance} m in 60 min: ${levelOk}`);
if (fails || sweepFails || !levelOk) process.exit(1);
