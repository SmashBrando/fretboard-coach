// Power chords: root, 5th and octave, with the root on the 6th or 5th string.

import './power-chords.css';
import { strum } from '../core/audio.js';
import { FINGER_KEY } from '../core/fingering.js';
import { POWER_STRING_NAME, gripDots, powerSeq } from '../core/rhythm.js';
import { COL, COMMON, KEYS, keyName, voicingMidis } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { fretboard } from '../ui/fretboard.js';

const MUTE_TIP = 'Let your index finger lightly touch the strings you are not playing, so they stay quiet if you hit them.';
const stringText = s => (s.string === 'mix' ? 'both strings' : `root on the ${+s.string === 5 ? '5th' : '6th'} string`);

export default {
  id: 'power-chords',
  group: 'Chords',
  title: 'Power chords',
  blurb: 'Two shapes that move anywhere on the neck',
  paceUnit: 'BPM',
  defaults: { seq: 'one', root: 7, string: 6, notes: 3, label: 'int' },
  subdiv: () => 1,
  pace: (s, bpm) => bpm,
  describe: s => {
    const n = `${+s.notes === 2 ? '2' : '3'} notes`;
    if (s.seq === '145') return `I IV V in ${keyName(+s.root)}, ${stringText(s)}, ${n}`;
    if (s.seq === 'updown') return `Up and down from ${COMMON[+s.root]}5, ${stringText(s)}, ${n}`;
    return `${COMMON[+s.root]}5, ${stringText(s)}, ${n}`;
  },

  controls: s => [
    { key: 'seq', label: 'What to practise', type: 'select', options: [['one', 'One chord'], ['updown', 'Up and down the neck'], ['145', 'I, IV, V in a key']] },
    { key: 'root', label: s.seq === '145' ? 'Key' : s.seq === 'updown' ? 'Start on' : 'Root note', type: 'select', options: KEYS.map(([n, pc]) => [pc, s.seq === '145' ? n : COMMON[pc]]) },
    { key: 'string', label: 'Root on string', type: 'seg', options: [[6, '6th'], [5, '5th'], ['mix', 'Mixed']] },
    { key: 'notes', label: 'Notes in the chord', type: 'seg', options: [[3, '3 notes'], [2, '2 notes']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers']] },
    { key: 'sound', label: 'Strum each chord', type: 'toggle' },
  ],

  tips: [
    'Index finger on the root (the red dot). Ring finger two frets up on the next string. With 3 notes, the little finger sits under it on the string after that.',
    MUTE_TIP,
    'Strum only the two or three strings in the shape, with short down strokes.',
    'The chord is named after its root. Move the same shape to another fret and you have a new chord.',
    'Keep your hand in the same shape as you slide. Loosen your grip, move, then press again.',
    'With "Mixed", the root swaps between the 6th and 5th strings so your hand travels less.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s) {
    const chords = powerSeq(s);
    const fing = s.label === 'finger';
    const at = i => chords[i % chords.length];
    const where = v => `Root on the ${POWER_STRING_NAME[v.string]} string, ${v.fret === 0 ? 'open' : `fret ${v.fret}`}`;
    return {
      length: chords.length,
      stepOn: 'bar',
      barsPerStep: 1,
      heading: [...new Set(chords.map(c => c.name))].join(', '),
      legend: [[COL.root, 'Root'], [COL.fifth, '5th'], ...(fing ? [[null, FINGER_KEY]] : [])],
      sound: (i, ev) => { if (s.sound) strum(voicingMidis(at(i)), ev.time, 0.26); },
      tap: () => {},
      draw(el, i) {
        const v = at(i);
        fretboard(el, { dots: gripDots(v, s.label), regions: [{ from: v.min, to: v.max, label: v.name, color: COL.root }] });
      },
      now(i) {
        const v = at(i), next = at(i + 1);
        const same = next.string === v.string && next.fret === v.fret;
        return {
          big: v.name,
          line: `${v.roman ? `${v.roman} chord. ` : ''}${where(v)}`,
          sub: same ? 'Stay on this chord. Keep the other strings quiet.' : `Next is ${next.name}. ${where(next)}`,
          aside: `<figure>${chordBox(v, 1.15, fing)}<figcaption>Now</figcaption></figure>`
            + (same ? '' : `<figure class="power-chords-next"><b>${next.name}</b>${chordBox(next, 0.8, fing)}<figcaption>Next</figcaption></figure>`),
        };
      },
      strip(i) {
        if (chords.length < 2) return [];
        return chords.map((v, k) => ({ top: v.roman || `${POWER_STRING_NAME[v.string]}, fr ${v.fret}`, main: v.name, on: k === i % chords.length, step: k }));
      },
    };
  },
};
