// Builds a personalised workout that fits the swimmer's available time.
// Pure functions only (no DOM, no storage) so it can be tested in Node.
import {
  BASE_PACE, LEVEL_REST, STROKE_RULES, ageRules, TRANSITION_SECONDS,
  SECTION_SHARE, MAIN_SLOTS, exercisesFor, STROKE_LABELS, MAX_REST_SECONDS,
} from './exerciseLibrary.js';

const TOLERANCE = 0.04; // aim well inside the required 10 percent

const roundTo = (value, step) => Math.max(step, Math.round(value / step) * step);
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

// Seconds per 100 m for one exercise for this swimmer.
export function paceFor(exercise, input) {
  const age = ageRules(input.age);
  return BASE_PACE[input.level] * STROKE_RULES[input.stroke].pace * exercise.pace * age.pace;
}

export function restFor(exercise, input) {
  const age = ageRules(input.age);
  const raw = exercise.rest * LEVEL_REST[input.level] * STROKE_RULES[input.stroke].rest * age.rest;
  return raw === 0 ? 0 : Math.min(MAX_REST_SECONDS, Math.max(10, Math.round(raw / 5) * 5));
}

// Time for one exercise: swimming + rest between repeats + one transition.
export function exerciseSeconds(item) {
  const swim = (item.reps * item.distance * item.pacePer100) / 100;
  const rest = (item.reps - 1) * item.rest;
  return swim + rest + TRANSITION_SECONDS;
}

// Repeat distances this swimmer may use for an exercise.
function allowedDistances(exercise, input) {
  const pool = input.poolLength;
  const cap = Math.min(STROKE_RULES[input.stroke].maxRep[input.level], ageRules(input.age).maxRep);
  const list = exercise.dist[input.level]
    .filter((d) => exercise.continuous || d <= cap)
    .map((d) => roundTo(d, pool));
  return [...new Set(list.length ? list : [pool])];
}

// Turn a library exercise into a concrete item that fills roughly `budget` seconds.
function sizeExercise(exercise, input, budget, rng) {
  const pacePer100 = paceFor(exercise, input);
  const rest = restFor(exercise, input);
  const pool = input.poolLength;
  const base = { exerciseId: exercise.id, name: exercise.name, stroke: exercise.stroke,
    category: exercise.category, description: exercise.description, pacePer100, rest };

  if (exercise.continuous) {
    const list = exercise.dist[input.level];
    const easyMax = STROKE_RULES[input.stroke].easyMax[input.level];
    const max = Math.min(roundTo(Math.max(...list), pool), roundTo(easyMax, pool));
    const min = Math.min(max, roundTo(Math.min(...list) / 2, pool));
    const fit = roundTo(((budget - TRANSITION_SECONDS) / pacePer100) * 100, pool);
    if (fit <= max || max >= Math.max(...list)) {
      return { ...base, reps: 1, distance: Math.min(max, Math.max(min, fit)), continuous: true, min, max };
    }
    // Too long to swim this stroke continuously (e.g. beginner butterfly): short easy repeats instead.
    const shortRest = restFor({ rest: 15 }, input);
    const repTime = (max * pacePer100) / 100;
    const reps = Math.round((budget - TRANSITION_SECONDS + shortRest) / (repTime + shortRest));
    return { ...base, rest: shortRest, reps: Math.min(16, Math.max(2, reps)), distance: max, maxReps: 16, minReps: 2,
      name: `${base.name} (broken)`,
      description: `${base.description} Split into short repeats so the stroke stays smooth and relaxed.` };
  }

  const distance = pick(allowedDistances(exercise, input), rng);
  const repTime = (distance * pacePer100) / 100;
  const reps = Math.round((budget - TRANSITION_SECONDS + rest) / (repTime + rest));
  return { ...base, reps: Math.min(16, Math.max(1, reps)), distance, maxReps: 16 };
}

// Choose exercises without repeats; prefer ones not in `avoid` (used by Generate Again).
function choose(candidates, used, avoid, rng) {
  const fresh = candidates.filter((ex) => !used.has(ex.id));
  const preferred = fresh.filter((ex) => !avoid.has(ex.id));
  const list = preferred.length ? preferred : fresh;
  if (!list.length) return null;
  const ex = pick(list, rng);
  used.add(ex.id);
  return ex;
}

function plan(input) {
  const m = input.minutes;
  return {
    warmup: m <= 30 ? 1 : 2,
    main: m <= 30 ? 2 : m <= 50 ? 3 : m <= 90 ? 4 : 5,
    cooldown: 1,
  };
}

export const totalSeconds = (sections) =>
  sections.flatMap((s) => s.items).reduce((sum, item) => sum + exerciseSeconds(item), 0);

// Nudge repeats and continuous distances until the estimate sits within tolerance.
function fitToTime(sections, target) {
  const items = sections.flatMap((s) => s.items.map((item) => ({ item, section: s.key })));
  for (let i = 0; i < 400; i++) {
    const now = totalSeconds(sections);
    if (Math.abs(now - target) <= target * TOLERANCE) return;
    const growing = now < target;
    const options = [];
    for (const { item, section } of items) {
      const step = item.continuous ? { distance: item.distance + (growing ? 1 : -1) * stepOf(item) } : { reps: item.reps + (growing ? 1 : -1) };
      if (item.continuous && (step.distance < item.min || step.distance > item.max)) continue;
      if (!item.continuous && (step.reps < (item.minReps || 1) || step.reps > item.maxReps)) continue;
      const after = now - exerciseSeconds(item) + exerciseSeconds({ ...item, ...step });
      // Prefer changing the main set so warm-up and cool-down stay modest.
      const bias = section === 'main' ? 0 : target * 0.01;
      options.push({ item, step, gap: Math.abs(after - target), score: Math.abs(after - target) + bias });
    }
    if (!options.length) return;
    options.sort((a, b) => a.score - b.score);
    const best = options[0];
    if (best.gap >= Math.abs(now - target)) return; // no change gets closer
    Object.assign(best.item, best.step);
  }
}
const stepOf = (item) => item.poolLength;

/**
 * Generate a workout.
 * input: { age, level, minutes, stroke, goal, poolLength }
 * options: { rng, avoid } rng defaults to Math.random, avoid is a list of exercise ids to skip if possible.
 */
export function generateWorkout(input, options = {}) {
  const rng = options.rng || Math.random;
  const avoid = new Set(options.avoid || []);
  const used = new Set();
  const target = input.minutes * 60;
  const share = SECTION_SHARE[input.goal];
  const counts = plan(input);
  const key = { stroke: input.stroke, level: input.level };

  // Warm-up: always starts with easy swimming, then a build, kick or drill primer.
  const warmupEx = [choose(exercisesFor({ ...key, section: 'warmup', category: 'easy' }), used, avoid, rng)];
  if (counts.warmup > 1) {
    const primers = exercisesFor({ ...key, section: 'warmup' }).filter((ex) => ex.category !== 'easy');
    const goalPrimer = input.goal === 'technique' ? primers.filter((ex) => ex.category === 'drill') : primers;
    warmupEx.push(choose(goalPrimer, used, avoid, rng));
  }

  // Main set: slots depend on the goal; each slot draws from a matching category.
  const mainEx = [];
  for (const category of MAIN_SLOTS[input.goal].slice(0, counts.main)) {
    const ex = choose(exercisesFor({ ...key, section: 'main', category }).filter((e) => e.goals.includes(input.goal)), used, avoid, rng)
      || choose(exercisesFor({ ...key, section: 'main' }).filter((e) => e.goals.includes(input.goal)), used, avoid, rng);
    if (ex) mainEx.push(ex);
  }

  const cooldownEx = [choose(exercisesFor({ ...key, section: 'cooldown' }), used, avoid, rng)];

  // Each section gets its share of the time; budgets include transitions.
  const build = (list, part) =>
    list.map((ex) => ({ ...sizeExercise(ex, input, (target * part) / list.length, rng), poolLength: input.poolLength }));

  const sections = [
    { key: 'warmup', title: 'Warm-up', items: build(warmupEx, share.warmup) },
    { key: 'main', title: 'Main Set', items: build(mainEx, share.main) },
    { key: 'cooldown', title: 'Cool-down', items: build(cooldownEx, share.cooldown) },
  ];

  fitToTime(sections, target);
  return summarise(input, sections);
}

// Adds the totals the display and history need. Also used after edits.
export function summarise(input, sections) {
  for (const s of sections) {
    for (const item of s.items) {
      item.totalDistance = item.reps * item.distance;
      item.seconds = Math.round(exerciseSeconds(item));
    }
    s.distance = s.items.reduce((sum, i) => sum + i.totalDistance, 0);
    s.seconds = s.items.reduce((sum, i) => sum + i.seconds, 0);
  }
  const seconds = sections.reduce((sum, s) => sum + s.seconds, 0);
  const totalDistance = sections.reduce((sum, s) => sum + s.distance, 0);
  return {
    id: `w-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    createdAt: new Date().toISOString(),
    input: { ...input },
    title: `${STROKE_LABELS[input.stroke]} ${input.goal[0].toUpperCase()}${input.goal.slice(1)}`,
    ageNote: ageRules(input.age).label,
    sections,
    totalDistance,
    estimatedSeconds: seconds,
    estimatedMinutes: Math.round(seconds / 60),
    exerciseCount: sections.reduce((n, s) => n + s.items.length, 0),
    lengths: totalDistance / input.poolLength,
  };
}

// Mulberry32: small seeded random generator for repeatable tests.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
