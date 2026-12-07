// Exercise library and training configuration.
// Every number the generator uses lives here so it can be tuned in one place.

export const STROKES = ['freestyle', 'backstroke', 'breaststroke', 'butterfly'];
export const LEVELS = ['beginner', 'intermediate', 'advanced'];
export const GOALS = ['endurance', 'speed', 'technique'];

export const STROKE_LABELS = {
  freestyle: 'Freestyle',
  backstroke: 'Backstroke',
  breaststroke: 'Breaststroke',
  butterfly: 'Butterfly',
};
export const LEVEL_LABELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
export const GOAL_LABELS = { endurance: 'Endurance', speed: 'Speed', technique: 'Technique' };

// Base swimming pace in seconds per 100 m of easy-steady freestyle.
export const BASE_PACE = { beginner: 150, intermediate: 115, advanced: 92 };

// Rest is multiplied by these, so beginners get more recovery.
export const LEVEL_REST = { beginner: 1.5, intermediate: 1.0, advanced: 0.75 };

// How each stroke changes pace, rest and the longest sensible repeat.
// easyMax: longest continuous easy swim; anything longer is broken into short repeats.
export const STROKE_RULES = {
  freestyle: { pace: 1.0, rest: 1.0, maxRep: { beginner: 100, intermediate: 200, advanced: 400 }, easyMax: { beginner: 300, intermediate: 600, advanced: 800 } },
  backstroke: { pace: 1.1, rest: 1.0, maxRep: { beginner: 100, intermediate: 200, advanced: 300 }, easyMax: { beginner: 200, intermediate: 400, advanced: 600 } },
  breaststroke: { pace: 1.25, rest: 1.1, maxRep: { beginner: 50, intermediate: 100, advanced: 200 }, easyMax: { beginner: 100, intermediate: 200, advanced: 400 } },
  butterfly: { pace: 1.22, rest: 1.35, maxRep: { beginner: 25, intermediate: 50, advanced: 100 }, easyMax: { beginner: 25, intermediate: 50, advanced: 100 } },
};
export const MAX_REST_SECONDS = 60;

// Younger swimmers swim a little slower, rest a little more and avoid very long repeats.
export function ageRules(age) {
  if (age <= 14) return { pace: 1.05, rest: 1.15, maxRep: 200, label: 'Volume adjusted for age 13 to 14' };
  if (age <= 16) return { pace: 1.02, rest: 1.05, maxRep: 300, label: 'Volume adjusted for age 15 to 16' };
  return { pace: 1.0, rest: 1.0, maxRep: 400, label: 'Full volume for age 17 to 18' };
}

export const TRANSITION_SECONDS = 30; // getting ready between exercises

// Share of the session for each section.
export const SECTION_SHARE = {
  endurance: { warmup: 0.2, main: 0.7, cooldown: 0.1 },
  speed: { warmup: 0.25, main: 0.63, cooldown: 0.12 },
  technique: { warmup: 0.2, main: 0.7, cooldown: 0.1 },
};

// Which kinds of main-set exercise each goal is built from, in order.
export const MAIN_SLOTS = {
  endurance: ['aerobic', 'threshold', 'pull', 'aerobic', 'threshold'],
  speed: ['build', 'sprint', 'racepace', 'sprint', 'build'],
  technique: ['drill', 'controlled', 'drill', 'kick', 'drill'],
};

// pace: multiplier on the swimmer's pace (higher = slower per 100 m, e.g. drills and kick).
// rest: base rest in seconds between repeats.
// dist: repeat distances per level. continuous: one swim whose length is fitted to the time.
// Text may use {stroke} which becomes the selected stroke name.
const GENERIC = [
  // Warm-up
  { id: 'wu-easy', section: 'warmup', category: 'easy', name: 'Easy {stroke}', continuous: true, pace: 1.15, rest: 0,
    dist: { beginner: [100, 200], intermediate: [200, 400], advanced: [300, 600] },
    description: 'Relaxed, smooth swimming. Focus on long strokes and steady breathing.' },
  { id: 'wu-build', section: 'warmup', category: 'build', name: '{stroke} build swims', pace: 1.05, rest: 15,
    dist: { beginner: [25, 50], intermediate: [50], advanced: [50, 100] },
    description: 'Start each repeat easy and gradually build to a moderate effort by the wall.' },
  { id: 'wu-kick', section: 'warmup', category: 'kick', name: '{stroke} kick', pace: 1.6, rest: 15,
    dist: { beginner: [25], intermediate: [25, 50], advanced: [50] },
    description: 'Kick with a board or arms extended. Keep the kick compact and continuous.' },
  // Endurance main sets
  { id: 'en-steady', section: 'main', category: 'aerobic', name: 'Steady aerobic {stroke}', pace: 1.0, rest: 15,
    dist: { beginner: [50, 100], intermediate: [100, 200], advanced: [200, 300, 400] }, goals: ['endurance'],
    description: 'Hold the same comfortable pace on every repeat. You should be able to keep going.' },
  { id: 'en-negative', section: 'main', category: 'threshold', name: '{stroke} negative splits', pace: 0.97, rest: 20,
    dist: { beginner: [50], intermediate: [100], advanced: [200] }, goals: ['endurance'],
    description: 'Swim the second half of each repeat slightly faster than the first half.' },
  { id: 'en-descend', section: 'main', category: 'threshold', name: '{stroke} descending set', pace: 0.95, rest: 20,
    dist: { beginner: [50], intermediate: [100], advanced: [100, 200] }, goals: ['endurance'],
    description: 'Get a little faster on each repeat in groups of three, then start again easy.' },
  { id: 'en-pace', section: 'main', category: 'aerobic', name: '{stroke} pace holds', pace: 0.98, rest: 15,
    dist: { beginner: [50], intermediate: [100], advanced: [100, 200] }, goals: ['endurance'],
    description: 'Pick a pace you can repeat and try to finish every repeat within two seconds of it.' },
  { id: 'en-pull', section: 'main', category: 'pull', name: '{stroke} pull', pace: 1.08, rest: 15,
    dist: { beginner: [50], intermediate: [100], advanced: [100, 200] }, goals: ['endurance'],
    description: 'Use a pull buoy if you have one. Focus on a strong catch and full arm pull.' },
  // Speed main sets
  { id: 'sp-build', section: 'main', category: 'build', name: '{stroke} build to fast', pace: 0.98, rest: 25,
    dist: { beginner: [25], intermediate: [50], advanced: [50] }, goals: ['speed'],
    description: 'Build from easy to fast across each repeat while keeping your stroke long.' },
  { id: 'sp-sprint', section: 'main', category: 'sprint', name: '{stroke} controlled sprints', pace: 0.85, rest: 40,
    dist: { beginner: [25], intermediate: [25, 50], advanced: [25, 50] }, goals: ['speed'],
    description: 'Fast but controlled. Stop the set if your technique falls apart. Use the full rest.' },
  { id: 'sp-race', section: 'main', category: 'racepace', name: '{stroke} race-pace repeats', pace: 0.9, rest: 35,
    dist: { beginner: [25], intermediate: [50], advanced: [50, 100] }, goals: ['speed'],
    description: 'Swim at the pace you would race at. Focus on fast turns and strong finishes.' },
  { id: 'sp-fastslow', section: 'main', category: 'sprint', name: '{stroke} fast/easy swims', pace: 0.92, rest: 30,
    dist: { beginner: [25, 50], intermediate: [50], advanced: [50, 100] }, goals: ['speed'],
    description: 'Each repeat: first half fast, second half easy. Keep the fast part sharp.' },
  { id: 'sp-turns', section: 'main', category: 'racepace', name: '{stroke} turn and finish speed', pace: 0.92, rest: 30,
    dist: { beginner: [25], intermediate: [25, 50], advanced: [50] }, goals: ['speed'],
    description: 'Fast into and out of every wall. Practise a quick turn and a strong push off.' },
  // Technique main sets
  { id: 'te-controlled', section: 'main', category: 'controlled', name: 'Controlled {stroke} stroke count', pace: 1.1, rest: 20,
    dist: { beginner: [25, 50], intermediate: [50], advanced: [50, 100] }, goals: ['technique'],
    description: 'Count your strokes each length and try to lower the count without slowing down.' },
  { id: 'te-perfect', section: 'main', category: 'controlled', name: 'Perfect-form {stroke}', pace: 1.08, rest: 20,
    dist: { beginner: [25, 50], intermediate: [50, 100], advanced: [100] }, goals: ['technique'],
    description: 'Swim slowly enough to make every stroke as clean as possible. Quality over speed.' },
  { id: 'te-kick', section: 'main', category: 'kick', name: '{stroke} technique kick', pace: 1.55, rest: 20,
    dist: { beginner: [25], intermediate: [25, 50], advanced: [50] }, goals: ['technique'],
    description: 'Kick with good body position. Keep the hips high and the kick from the hips.' },
  // Cool-down
  { id: 'cd-easy', section: 'cooldown', category: 'easy', name: 'Easy {stroke} cool-down', continuous: true, pace: 1.2, rest: 0,
    dist: { beginner: [100], intermediate: [100, 200], advanced: [200, 300] },
    description: 'Very easy swimming to let your heart rate come down. Stretch out each stroke.' },
  { id: 'cd-loose', section: 'cooldown', category: 'easy', name: 'Loosen-down {stroke}', continuous: true, pace: 1.25, rest: 0,
    dist: { beginner: [100], intermediate: [100, 200], advanced: [200] },
    description: 'Slow, relaxed swimming with long glides. Breathe out fully under water.' },
];

// Drills that only make sense for one stroke.
const DRILLS = {
  freestyle: [
    ['fr-catchup', 'Catch-up drill', 'One arm waits in front until the other arm touches it. Builds a long, balanced stroke.'],
    ['fr-fingertip', 'Fingertip drag drill', 'Drag your fingertips along the water as the arm recovers to keep a high elbow.'],
    ['fr-6kick', '6-kick switch drill', 'Kick on your side for six kicks, take one stroke, then switch sides.'],
    ['fr-fist', 'Fist swimming drill', 'Swim with closed fists to feel your forearm pulling water, then open for the last length.'],
  ],
  backstroke: [
    ['bk-single', 'Single-arm backstroke', 'One arm at your side, the other strokes. Focus on rotating the hips and shoulders.'],
    ['bk-double', 'Double-arm backstroke', 'Both arms recover together. Keeps the stroke symmetrical and the hips high.'],
    ['bk-6kick', '6-kick rotation drill', 'Kick on your side for six kicks, one stroke to rotate to the other side.'],
    ['bk-pinkie', 'Pinkie-first entry drill', 'Slow backstroke with the little finger entering first at shoulder width.'],
  ],
  breaststroke: [
    ['br-2k1p', '2 kicks, 1 pull drill', 'Two full kicks with arms extended, then one pull. Builds a strong streamlined glide.'],
    ['br-glide', 'Glide count drill', 'Hold a long streamline for a count of two after each kick.'],
    ['br-pullflutter', 'Breaststroke pull with flutter kick', 'Small flutter kick while doing breaststroke arms. Focuses on a quick, narrow pull.'],
    ['br-kickback', 'Breaststroke kick on back', 'Kick on your back with hands by your sides. Knees stay under the water.'],
  ],
  butterfly: [
    ['fl-single', 'Single-arm butterfly', 'One arm extended, the other strokes. Breathe to the side and keep the body wave.'],
    ['fl-333', '3-3-3 butterfly drill', 'Three right-arm strokes, three left-arm strokes, three full strokes.'],
    ['fl-dolphin', 'Body dolphin drill', 'Arms by your sides, move the whole body in a wave from the chest down to the feet.'],
    ['fl-2kick', 'Two-kick timing drill', 'Slow butterfly with a clear kick as the hands enter and a kick as they push back.'],
  ],
};

function drillEntries() {
  const out = [];
  for (const stroke of STROKES) {
    for (const [id, name, description] of DRILLS[stroke]) {
      // The same drill is offered as a warm-up primer and as a technique main set.
      out.push({ id, stroke, section: 'main', category: 'drill', name, pace: 1.3, rest: 20, goals: ['technique'],
        dist: { beginner: [25], intermediate: [25, 50], advanced: [50] }, description });
      out.push({ id: id + '-wu', stroke, section: 'warmup', category: 'drill', name, pace: 1.3, rest: 15,
        dist: { beginner: [25], intermediate: [25, 50], advanced: [50] }, description });
    }
  }
  return out;
}

// Final library: generic templates expanded for each stroke plus stroke-specific drills.
export const EXERCISES = [
  ...STROKES.flatMap((stroke) =>
    GENERIC.map((ex) => ({
      ...ex,
      id: `${ex.id}-${stroke}`,
      stroke,
      name: ex.name.replace('{stroke}', STROKE_LABELS[stroke]),
    }))
  ),
  ...drillEntries(),
].map((ex) => ({ goals: ['endurance', 'speed', 'technique'], levels: LEVELS, ...ex }));

export function exercisesFor({ stroke, section, category, level }) {
  return EXERCISES.filter(
    (ex) =>
      ex.stroke === stroke &&
      ex.section === section &&
      (!category || ex.category === category) &&
      ex.levels.includes(level)
  );
}
