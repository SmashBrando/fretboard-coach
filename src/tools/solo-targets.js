// Backing tracks: a chord progression in any key, strummed in time, to improvise over.
// The scale is on the neck, and the scale notes that belong to the chord playing now
// are ringed as the notes to land on. (The id is from its first name, kept so history stays.)

import { SOLO_DEFAULTS, soloContext, soloControls, soloLegend, soloNeck, strumChord } from '../core/solo.js';
import './scale-positions.css'; // the row of key buttons is the same one
import { pluck } from '../core/audio.js';
import { neckHtml } from '../core/lead.js';
import { KEYS } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

export default {
  id: 'solo-targets',
  noAuto: true, // improvising has no target speed, and the panel needs the room
  track: 'time', // improvising is logged as practice minutes, with no "was it clean" question
  group: 'Songs',
  title: 'Backing tracks',
  blurb: 'Chords in any key to improvise over',
  paceUnit: 'BPM',
  defaults: { ...SOLO_DEFAULTS, show: 'all', label: 'note', feel: 'strum' },
  subdiv: () => 1,
  pace: (s, bpm) => bpm,
  describe: s => `${soloContext(s).describe}, ${s.show === 'targets' ? 'targets only' : 'scale and targets'}`,

  controls: s => [
    ...soloControls(s).filter(c => c.key !== 'key'), // the key is picked from the row above the neck
    { key: 'feel', label: 'Backing', type: 'seg', options: [['strum', 'Strum'], ['bass', 'Bass + strum'], ['ring', 'Let ring']] },
    { key: 'show', label: 'Show', type: 'seg', options: [['all', 'Scale and targets'], ['targets', 'Targets only']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['note', 'Notes'], ['finger', 'Fingers']] },
    { key: 'sound', label: 'Play the backing', type: 'toggle' },
  ],

  tips: [
    'Pick the key from the row above the neck. There is a backing track for all twelve keys: C and A are the first and fourth buttons.',
    'Chords picks the progression. "I, IV, V, I" in C is C, F, G, C.',
    'Backing changes the feel: Strum plays every beat, Bass + strum plays a low note then the chord, Let ring strums once a bar.',
    'Learn the position in Scale positions first, so the dots feel familiar.',
    'Start with Targets only. Play one ringed note per bar and move when the chord changes.',
    'Then switch to Scale and targets. Wander through the small dots, but finish each phrase on a ringed note.',
    'Red is the root of the chord. It is the safest note to land on.',
    'Play short phrases of 3 to 5 notes, then rest. Silence is part of the solo.',
    'Get in the habit of ending on the chord. When the last bar comes round, land on a ringed note or strum the chord itself.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s, api) {
    const ctx = soloContext(s);
    const { chords } = ctx;
    const n = chords.length;
    const keyRow = `<div class="scale-positions-keys" role="group" aria-label="Key">${KEYS.map(([name, pc]) =>
      `<button type="button" data-tool="key" data-v="${pc}" aria-pressed="${pc === ctx.key}">${name}</button>`).join('')}</div>`;
    return {
      length: n,
      stepOn: 'bar',
      barsPerStep: 1,
      heading: `Key of ${ctx.describe}. ${ctx.scaleName}`,
      legend: soloLegend(ctx, s.show, s.label),
      soundOn: 'beat', // the backing plays on every beat, not only when the chord changes
      sound: (i, ev) => { if (s.sound) strumChord(chords[i], ev.time, ev.beat, s.feel); },
      tap: midi => pluck(midi),
      act(name, value) {
        if (name === 'key') api.set('key', value); // rebuilds and redraws
        return false;
      },
      draw(el, i, live) {
        const opts = soloNeck(ctx, chords[i], s.show, live, s.label);
        if (live) fretboard(el, opts);
        else el.innerHTML = keyRow + neckHtml(el.clientWidth || 800, (el.clientHeight || 300) - 54, opts);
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
