// Swim Guide: built-in help. This is written content, not a connected AI assistant.
import { openSheet, sheetHeader } from './components.js';
import { icon } from '../utilities.js';
import { RANKS } from '../rankings.js';
import { formatKm } from '../utilities.js';

const SECTIONS = {
  features: ['App features', `
    <p><b>Workout generator.</b> Enter your age, stroke, level, time and goal and the app builds a warm-up, main set and cool-down that fits your time.</p>
    <p><b>Progress.</b> Mark a workout as completed and your total distance, sessions and streak update.</p>
    <p><b>Ranks and badges.</b> Ranks grow with your total distance. Badges unlock once for milestones.</p>
    <p><b>Swim Capsule.</b> A short look back at last month, compared with the month before.</p>`],
  terms: ['Workout terms', `
    <p><b>4 × 50 m</b> means swim 50 metres four times, so 200 m in total.</p>
    <p><b>Rest</b> is the break at the wall between repeats.</p>
    <p><b>Warm-up</b> gets your body ready. <b>Main set</b> is the hardest part. <b>Cool-down</b> lets your heart rate come down.</p>
    <p><b>Drill</b>: an exercise that works on one part of the stroke. <b>Kick</b>: legs only.</p>
    <p><b>Negative split</b>: the second half is faster than the first. <b>Descending</b>: each repeat gets a little faster.</p>
    <p><b>Lengths</b>: how many times you swim the pool. 100 m is 4 lengths of a 25 m pool.</p>`],
  strokes: ['The four strokes', `
    <p><b>Freestyle (FR)</b>: front crawl. The fastest stroke and the base of most training.</p>
    <p><b>Backstroke (BK)</b>: on your back with alternating arms. Keep the hips high and rotate.</p>
    <p><b>Breaststroke (BR)</b>: a pull, breathe, kick, glide rhythm. Timing matters more than strength.</p>
    <p><b>Butterfly (FL)</b>: both arms together with a dolphin kick. Demanding, so the app keeps repeats short.</p>`],
  goals: ['Training goals', `
    <p><b>Endurance</b>: longer repeats at a steady pace with short rests. Builds your aerobic base.</p>
    <p><b>Speed</b>: short, fast repeats with longer rests so every repeat is quality.</p>
    <p><b>Technique</b>: drills and slow, controlled swimming to make your stroke more efficient.</p>`],
  personal: ['How workouts are personalised', `
    <p>Your <b>level</b> sets your pace and rest: beginners get shorter repeats and more rest, advanced swimmers longer sets with less rest.</p>
    <p>Your <b>stroke</b> chooses the drills and changes pace and limits. Butterfly repeats are kept short with extra rest.</p>
    <p>Your <b>goal</b> decides what the main set is made of. Your <b>age</b> keeps the volume sensible for younger swimmers.</p>
    <p>The app works out the time of every repeat, rest and changeover, then adjusts the set until the estimate is within a few minutes of your time.</p>`],
  complete: ['Saving and completing', `
    <p><b>Save workout</b> keeps a plan to swim later. Saved plans do not count as training.</p>
    <p><b>Mark as completed</b> records the session. You can change the distance and time if you swam more or less than planned.</p>
    <p>Each plan can only be completed once. You can edit or delete records in your workout history.</p>`],
  progress: ['How progress is calculated', `
    <p><b>Total distance</b> and <b>sessions</b> add up your completed workouts only.</p>
    <p><b>Streak</b> counts days in a row with at least one session. Two swims on one day still count as one day. Missing a whole day resets it.</p>
    <p><b>Ranks</b> come from total distance: ${RANKS.map((r) => `${r.name} (${r.min ? formatKm(r.min) : 'start'})`).join(', ')}.</p>
    <p><b>Badges</b> unlock automatically the first time you reach the milestone, and stay unlocked unless the records behind them are deleted.</p>
    <p><b>Swim Capsule</b> shows last month by default and compares it with the month before. With no swims in the earlier month it shows the change in metres rather than a misleading percentage.</p>`],
  safety: ['Safety', `
    <p>The app only provides general swimming training suggestions. It is not a substitute for advice from a qualified swimming coach or health professional.</p>
    <p>Train within your ability, follow pool rules and lifeguard instructions, and stop if you feel unwell.</p>`],
};

function accordion(keys) {
  return `<div class="card divider overflow-hidden">${keys.map((k, i) => `
    <details class="group" ${i === 0 ? 'open' : ''}>
      <summary class="row-link cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
        <span class="flex-1">${SECTIONS[k][0]}</span>
        <span class="text-muted transition-transform group-open:rotate-90">${icon('right', 'w-4 h-4')}</span>
      </summary>
      <div class="px-4 pb-4 -mt-1 text-[0.9375rem] leading-relaxed text-muted space-y-2.5 [&_b]:text-ink">${SECTIONS[k][1]}</div>
    </details>`).join('')}</div>`;
}

export function openGuide() {
  openSheet(`
    ${sheetHeader('Swim Guide', 'Strokes, terms and how the app works. Available offline')}
    ${accordion(['features', 'terms', 'strokes', 'goals', 'progress', 'safety'])}
    <p class="text-xs text-muted mt-4 mb-2">This guide is written help, not an AI chatbot. A live assistant would need an online service, which this app deliberately does not use.</p>`, { label: 'Swim Guide' });
}

export function openHelp() {
  openSheet(`
    ${sheetHeader('Help and support')}
    ${accordion(['features', 'personal', 'complete', 'progress', 'terms', 'safety'])}
    <div class="h-2"></div>`, { label: 'Help and support' });
}
