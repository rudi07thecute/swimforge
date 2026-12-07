// Checks user input before it reaches the generator or storage.
import { STROKES, LEVELS, GOALS } from './exerciseLibrary.js';
import { isDayKey, dayKey } from './utilities.js';

export const LIMITS = { ageMin: 13, ageMax: 18, minutesMin: 20, minutesMax: 120 };

const isWhole = (n) => Number.isInteger(n);

export function validateAge(raw) {
  if (raw === '' || raw === null || raw === undefined) return 'Enter your age.';
  const age = Number(raw);
  if (!isWhole(age)) return 'Age must be a whole number.';
  if (age < LIMITS.ageMin || age > LIMITS.ageMax) return `This app is designed for swimmers aged ${LIMITS.ageMin} to ${LIMITS.ageMax}.`;
  return '';
}

// raw: { age, stroke, level, minutes, goal, poolLength } as strings or numbers from the form.
export function validateGeneratorInput(raw) {
  const errors = {};
  const ageError = validateAge(raw.age);
  if (ageError) errors.age = ageError;
  if (!STROKES.includes(raw.stroke)) errors.stroke = 'Choose your main stroke.';
  if (!LEVELS.includes(raw.level)) errors.level = 'Choose your experience level.';
  const minutes = Number(raw.minutes);
  if (!isWhole(minutes) || minutes < LIMITS.minutesMin || minutes > LIMITS.minutesMax) {
    errors.minutes = `Training time must be between ${LIMITS.minutesMin} and ${LIMITS.minutesMax} minutes.`;
  }
  if (!GOALS.includes(raw.goal)) errors.goal = 'Choose a training goal.';
  const poolLength = Number(raw.poolLength) === 50 ? 50 : 25;
  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    errors,
    value: valid ? { age: Number(raw.age), stroke: raw.stroke, level: raw.level, minutes, goal: raw.goal, poolLength } : null,
  };
}

// Used when completing or editing a history record.
export function validateRecordEdit({ distance, minutes, date }) {
  const errors = {};
  const d = Number(distance);
  if (!isWhole(d) || d < 25 || d > 20000) errors.distance = 'Distance must be a whole number between 25 and 20,000 m.';
  const m = Number(minutes);
  if (!isWhole(m) || m < 1 || m > 300) errors.minutes = 'Duration must be between 1 and 300 minutes.';
  if (!isDayKey(date)) errors.date = 'Choose a valid date.';
  else if (date > dayKey()) errors.date = 'The date cannot be in the future.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateProfile(p) {
  const errors = {};
  if (String(p.name || '').length > 40) errors.name = 'Keep the name under 40 characters.';
  if (p.age !== '' && p.age !== null && p.age !== undefined) {
    const e = validateAge(p.age);
    if (e) errors.age = e;
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

