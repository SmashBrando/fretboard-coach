// Backing tracks: a chord progression in any key, strummed in time, to improvise over.
// The scale is on the neck, and the scale notes that belong to the chord playing now
// are ringed as the notes to land on. (The id is from its first name, kept so history stays.)

import { SOLO_DEFAULTS, soloContext, soloControls, soloLegend, soloNeck, strumChord } from '../core/solo.js';
import { pluck } from '../core/audio.js';
import { SCALES_SHARED } from '../core/lead.js';
import { KEYS, PROGS } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

export default {
  id: 'solo-targets',
  noAuto: true, // improvising has no target speed, and the panel needs the room
  track: 'time', // improvising is logged as practice minutes, with no "was it clean" question
  group: 'Scales',
  title: 'Backing tracks',
  blurb: 'Improvise with the scale over chords in any key',
  shared: { ...SCALES_SHARED, keys: ['key', 'scale'] },
  paceUnit: 'BPM',
  defaults: { ...SOLO_DEFAULTS, show: 'all', label: 'note', feel: 'band' },
  subdiv: () => 1,
  pace: (s, bpm) => bpm,
  describe: s => `${soloContext(s).describe}, ${s.show === 'targets' ? 'targets only' : 'scale and targets'}`,

  controls: s => [
    { type: 'row', label: 'Key and chords', step: 'key', items: [
      { key: 'key', options: KEYS.map(([n, pc]) => [pc, n]) },
      { key: 'prog', options: PROGS.map((p, i) => [i, p.name]) },
    ] },
    ...soloControls(s).filter(c => c.key !== 'key' && c.key !== 'prog'),
    { key: 'feel', label: 'Backing', type: 'seg', options: [['band', 'Band'], ['strum', 'Strum'], ['ring', 'Let ring']] },
    { key: 'show', label: 'Show', type: 'seg', options: [['all', 'Scale and targets'], ['targets', 'Targets only']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['note', 'Notes'], ['finger', 'Fingers']] },
    { key: 'sound', label: 'Play the backing', type: 'toggle' },
  ],

  tips: [
    'Key and chords is two dropdowns: the key (all twelve are there, C first), then the progression. "I, IV, V, I" in C is C, F, G, C.',
    'Backing changes the feel: Band adds drums and a bass guitar under a strummed guitar, Strum is one plain guitar on every beat, Let ring strums once a bar.',
    'Learn the position in Scale positions first, so the dots feel familiar.',
    'Start with Targets only. Play one ringed note per bar and move when the chord changes.',
    'Then switch to Scale and targets. Wander through the small dots, but finish each phrase on a ringed note.',
    'Red is the root of the chord. It is the safest note to land on.',
    'Play short phrases of 3 to 5 notes, then rest. Silence is part of the solo.',
    'Get in the habit of ending on the chord. When the last bar comes round, land on a ringed note or strum the chord itself.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s) {
    const ctx = soloContext(s);
    const { chords } = ctx;
    const n = chords.length;
    const feel = ['band', 'strum', 'ring'].includes(s.feel) ? s.feel : 'band';
    return {
      length: n,
      stepOn: 'bar',
      barsPerStep: 1,
      heading: `Key of ${ctx.describe}. ${ctx.scaleName}`,
      legend: soloLegend(ctx, s.show, s.label),
      soundOn: 'beat', // the backing plays on every beat, not only when the chord changes
      sound: (i, ev) => { if (s.sound) strumChord(chords[i], ev.time, ev.beat, feel, ev.bpm); },
      tap: midi => pluck(midi),
      draw(el, i, live) {
        fretboard(el, soloNeck(ctx, chords[i], s.show, live, s.label));
      },
      now(i) {
        const c = chords[i], next = chords[(i + 1) % n];
        const last = i === n - 1;
        return { big: c.name, line: `Aim for: ${c.toneNames.join(', ')}`, sub: last ? `Last bar. End your phrase on one of these notes, or strum ${c.name}.` : `Next chord: ${next.name}` };
      },
      strip(i) {
        return chords.map((c, k) => ({ top: c.roman, main: c.name, on: k === i, step: k }));
      },
    };
  },
};
