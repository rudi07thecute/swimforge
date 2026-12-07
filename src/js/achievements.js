// Achievement badges. Unlocks are worked out by replaying completed records in date order,
// so each badge unlocks once, never early, and is recalculated if a record is edited or deleted.
import { streaks } from './progress.js';

const km = (n) => n * 1000;

// stat(s) returns the current value; target is the milestone.
export const ACHIEVEMENTS = [
  { id: 'first-splash', name: 'First Splash', description: 'Complete your first workout.', icon: 'drop', target: 1, stat: (s) => s.sessions, unit: 'session' },
  { id: 'getting-started', name: 'Getting Started', description: 'Complete 5 workouts.', icon: 'play', target: 5, stat: (s) => s.sessions, unit: 'sessions' },
  { id: 'consistency', name: 'Consistency', description: 'Complete 10 workouts.', icon: 'layers', target: 10, stat: (s) => s.sessions, unit: 'sessions' },
  { id: 'dedicated', name: 'Dedicated Swimmer', description: 'Complete 25 workouts.', icon: 'shield', target: 25, stat: (s) => s.sessions, unit: 'sessions' },
  { id: 'distance-explorer', name: 'Distance Explorer', description: 'Reach 5 km total distance.', icon: 'wave', target: km(5), stat: (s) => s.distance, unit: 'm' },
  { id: 'distance-milestone', name: 'Distance Milestone', description: 'Reach 10 km total distance.', icon: 'trend', target: km(10), stat: (s) => s.distance, unit: 'm' },
  { id: 'long-haul', name: 'Long Haul', description: 'Reach 25 km total distance.', icon: 'target', target: km(25), stat: (s) => s.distance, unit: 'm' },
  { id: 'streak-starter', name: 'Streak Starter', description: 'Swim on 3 days in a row.', icon: 'flame', target: 3, stat: (s) => s.longestStreak, unit: 'days' },
  { id: 'streak-master', name: 'Streak Master', description: 'Swim on 7 days in a row.', icon: 'bolt', target: 7, stat: (s) => s.longestStreak, unit: 'days' },
  { id: 'all-rounder', name: 'All-Rounder', description: 'Complete a workout in all four strokes.', icon: 'medal', target: 4, stat: (s) => s.strokes, unit: 'strokes' },
  { id: 'big-session', name: 'Big Session', description: 'Complete a single workout of 3,000 m or more.', icon: 'trophy', target: 3000, stat: (s) => s.biggest, unit: 'm' },
];

function statsOf(records) {
  return {
    sessions: records.length,
    distance: records.reduce((sum, r) => sum + r.distance, 0),
    longestStreak: streaks(records).longest,
    strokes: new Set(records.map((r) => r.stroke)).size,
    biggest: records.reduce((max, r) => Math.max(max, r.distance), 0),
  };
}

/**
 * records: completed records (any order). previous: stored map { id: date } from last time.
 * Returns the badge list, the new map to store and which badges were just unlocked.
 */
export function evaluateAchievements(records, previous = {}) {
  const ordered = [...records].sort((a, b) => a.date.localeCompare(b.date) || String(a.completedAt).localeCompare(String(b.completedAt)));
  const unlocks = {};
  // Replay: the unlock date is the date of the session that first met the condition.
  for (let i = 0; i < ordered.length; i++) {
    const pending = ACHIEVEMENTS.filter((a) => !unlocks[a.id]);
    if (!pending.length) break;
    const s = statsOf(ordered.slice(0, i + 1));
    for (const a of pending) if (a.stat(s) >= a.target) unlocks[a.id] = ordered[i].date;
  }
  const now = statsOf(records);
  const list = ACHIEVEMENTS.map((a) => ({
    ...a,
    unlocked: Boolean(unlocks[a.id]),
    date: unlocks[a.id] || null,
    value: Math.min(a.stat(now), a.target),
  }));
  const newly = list.filter((a) => a.unlocked && !previous[a.id]);
  return { list, unlocks, newly };
}
