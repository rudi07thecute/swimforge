// Individual swimming ranks based on total completed distance. No leaderboard, no comparing people.
// All thresholds live here (metres).
export const RANKS = [
  { id: 'ripple', name: 'Ripple', min: 0, color: '#7AA7C7', note: 'Every swimmer starts here.' },
  { id: 'splash', name: 'Splash', min: 2000, color: '#4FB3BF', note: 'Your first couple of kilometres.' },
  { id: 'bronze', name: 'Bronze Level', min: 5000, color: '#B5794A', note: 'Training is becoming a habit.' },
  { id: 'silver', name: 'Silver Level', min: 15000, color: '#9AA6B2', note: 'A solid base of training.' },
  { id: 'gold', name: 'Gold Level', min: 30000, color: '#D4A72C', note: 'Serious distance in the pool.' },
  { id: 'platinum', name: 'Platinum Level', min: 60000, color: '#6FC3D8', note: 'Consistent, committed swimming.' },
  { id: 'openwater', name: 'Open Water', min: 100000, color: '#2E7FB8', note: 'One hundred kilometres swum.' },
  { id: 'legend', name: 'Ocean Legend', min: 200000, color: '#13315C', note: 'The highest rank.' },
];

export function rankFor(totalDistance) {
  let index = 0;
  RANKS.forEach((r, i) => { if (totalDistance >= r.min) index = i; });
  const current = RANKS[index];
  const next = RANKS[index + 1] || null;
  if (!next) return { current, next: null, index, remaining: 0, percent: 100 };
  const span = next.min - current.min;
  const done = totalDistance - current.min;
  return {
    current,
    next,
    index,
    remaining: next.min - totalDistance,
    // Share of the way from this rank's threshold to the next one, rounded down to 0.1%.
    percent: Math.min(100, Math.max(0, Math.floor((done / span) * 1000) / 10)),
  };
}
