// Chord progressions: one chord per bar, changing on beat 1.

import './chord-progressions.css';
import { strum } from '../core/audio.js';
import { FINGER_KEY } from '../core/fingering.js';
import { POWER_STRING_NAME, gripDots, nearestPower } from '../core/rhythm.js';
import { COL, KEYS, PROGS, SHAPE_COL, chordName, keyName, pickVoicing, progChords, spellIn, voicingMidis } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { fretboard } from '../ui/fretboard.js';

const POS_OPTS = [['open', 'Easiest (open chords first)'], [3, 'Around fret 3'], [5, 'Around fret 5'], [7, 'Around fret 7'], [9, 'Around fret 9'], [12, 'Around fret 12']];
const progOf = s => PROGS[+s.prog] || PROGS[0];
const isPower = s => s.type === 'power';

export default {
  id: 'chord-progressions',
  group: 'Chord progressions',
  title: 'Progressions in time',
  blurb: 'Change chords with the click, one per bar',
  paceUnit: 'BPM',
  defaults: { key: 7, prog: 1, pos: 'open', type: 'full', label: 'int' },
  subdiv: () => 1,
  pace: (s, bpm) => bpm,
  describe: s => `Key of ${keyName(+s.key)}, ${progOf(s).name.replace(/,/g, '')}, ${isPower(s) ? 'power chords' : s.pos === 'open' ? 'open chords' : `around fret ${s.pos}`}`,

  controls: () => [
    { key: 'key', label: 'Key', type: 'select', options: KEYS.map(([n, pc]) => [pc, n]) },
    { key: 'prog', label: 'Progression', type: 'select', options: PROGS.map((p, i) => [i, p.name]) },
    { key: 'pos', label: 'Where on the neck', type: 'select', options: POS_OPTS },
    { key: 'type', label: 'Chord type', type: 'seg', options: [['full', 'Full chords'], ['power', 'Power chords']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers']] },
    { key: 'sound', label: 'Strum each chord', type: 'toggle' },
  ],

  tips: [
    'Change chords on beat 1, the gold light. Strum once and let it ring, or strum on every beat.',
    'On beat 4, look at the next chord and start moving your fingers early.',
    'Start slow, around 60 BPM. Speed up only when every change lands on time.',
    'The numbers (I, IV, V) are the chords built on notes 1, 4 and 5 of the key. Change the key and the numbers stay the same.',
    'Try "Around fret 5" to play the same progression with shapes higher up the neck.',
    'Full chords too hard for now? Switch to power chords and keep the changes in time.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s) {
    const key = +s.key;
    const prog = progOf(s);
    const power = isPower(s);
    const fing = s.label === 'finger';
    const chords = progChords(key, prog).map(c => {
      const v = power ? nearestPower(c.root, s.pos === 'open' ? 0 : +s.pos, 3) : pickVoicing(c, s.pos);
      return { ...c, v, name: power ? `${spellIn(key, c.deg - 1)}5` : chordName(c, key) };
    });
    const at = i => chords[i % chords.length];
    const where = v => (power
      ? `root on the ${POWER_STRING_NAME[v.string]} string, ${v.fret === 0 ? 'open' : `fret ${v.fret}`}`
      : `${v.shape} shape${v.max <= 3 ? '' : `, frets ${v.min} to ${v.max}`}`);
    return {
      length: chords.length,
      stepOn: 'bar',
      barsPerStep: 1,
      heading: `Key of ${keyName(key)}: ${[...new Set(chords.map(c => c.name))].join(', ')}`,
      legend: [[COL.root, 'Root'], ...(power ? [] : [[COL.third, '3rd']]), [COL.fifth, '5th'], ...(fing ? [[null, FINGER_KEY]] : [])],
      sound: (i, ev) => { if (s.sound) strum(voicingMidis(at(i).v), ev.time); },
      tap: () => {},
      draw(el, i) {
        const c = at(i);
        fretboard(el, {
          dots: gripDots(c.v, s.label),
          regions: [{ from: c.v.min, to: c.v.max, label: c.name, color: power ? COL.root : SHAPE_COL[c.v.shape] }],
        });
      },
      now(i) {
        const c = at(i), next = at(i + 1);
        return {
          big: c.name,
          line: `${c.roman} chord, ${where(c.v)}`,
          sub: `Next is ${next.name}, ${where(next.v)}`,
          aside: `<figure class="chord-progressions-now">${chordBox(c.v, 1.15, fing)}<figcaption>Now</figcaption></figure>`
            + `<figure class="chord-progressions-next"><b>${next.name}</b>${chordBox(next.v, 0.8, fing)}<figcaption>Next</figcaption></figure>`,
        };
      },
      strip(i) {
        return chords.map((c, k) => ({ top: c.roman, main: c.name, on: k === i % chords.length, step: k }));
      },
    };
  },
};
