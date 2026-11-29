// Target notes over chords: the chord changes every bar, and the scale notes
// that belong to the chord playing now are ringed as the notes to land on.

import { SOLO_DEFAULTS, soloContext, soloControls, soloLegend, soloNeck, strumChord } from '../core/solo.js';
import { pluck } from '../core/audio.js';
import { fretboard } from '../ui/fretboard.js';

export default {
  id: 'solo-targets',
  track: 'time', // improvising is logged as practice minutes, with no "was it clean" question
  group: 'Scales',
  title: 'Play a scale over chords',
  blurb: 'Which scale notes fit the chord playing now',
  paceUnit: 'BPM',
  defaults: { ...SOLO_DEFAULTS, show: 'all', label: 'note' },
  subdiv: () => 1,
  pace: (s, bpm) => bpm,
  describe: s => `${soloContext(s).describe}, ${s.show === 'targets' ? 'targets only' : 'scale and targets'}`,

  controls: s => [
    ...soloControls(s),
    { key: 'show', label: 'Show', type: 'seg', options: [['all', 'Scale and targets'], ['targets', 'Targets only']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['note', 'Notes'], ['finger', 'Fingers']] },
    { key: 'sound', label: 'Strum the chords', type: 'toggle' },
  ],

  tips: [
    'Learn the position in Scale positions first, so the dots feel familiar.',
    'Start with Targets only. Play one ringed note per bar and move when the chord changes.',
    'Then switch to Scale and targets. Wander through the small dots, but finish each phrase on a ringed note.',
    'Red is the root of the chord. It is the safest note to land on.',
    'Play short phrases of 3 to 5 notes, then rest. Silence is part of the solo.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s) {
    const ctx = soloContext(s);
    const { chords } = ctx;
    const n = chords.length;
    return {
      length: n,
      stepOn: 'bar',
      barsPerStep: 1,
      heading: `Key of ${ctx.describe}. ${ctx.scaleName}`,
      legend: soloLegend(ctx, s.show, s.label),
      sound: (i, ev) => { if (s.sound) strumChord(chords[i], ev.time); },
      tap: midi => pluck(midi),
      draw(el, i, live) {
        fretboard(el, soloNeck(ctx, chords[i], s.show, live, s.label));
      },
      now(i) {
        const c = chords[i], next = chords[(i + 1) % n];
        return { big: c.name, line: `Aim for: ${c.toneNames.join(', ')}`, sub: `Next chord: ${next.name}` };
      },
      strip(i) {
        return chords.map((c, k) => ({ top: c.roman, main: c.name, on: k === i, step: k }));
      },
    };
  },
};
