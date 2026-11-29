// Alternate picking triplets: fingers 1-4-2-1-3-2-4-3, swapping between a
// lower string and the high e on every note.

import { pluck } from '../core/audio.js';
import { COL, STR_NAME, STR_SHORT, TER_ORDER, TER_PAT, tripletSeq } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const STRING_OPTS = [['all', 'B to low E'], ['4', 'B'], ['3', 'G'], ['2', 'D'], ['1', 'A'], ['0', 'E']];

export default {
  id: 'picking-triplets',
  group: 'Drills',
  title: 'Alternate picking',
  blurb: 'Fingers 1-4-2-1-3-2-4-3 against the high e',
  paceUnit: 'notes per minute',
  defaults: { strings: 'all', fret: 5, reps: 2, subdiv: 1, label: 'order' },
  subdiv: s => s.subdiv,
  pace: (s, bpm) => bpm * s.subdiv,
  describe: s => `${s.strings === 'all' ? 'All strings' : `${STR_SHORT[+s.strings]} and e`}, fret ${s.fret}, ${s.subdiv} per click`,

  controls: s => [
    { key: 'strings', label: 'Lower string', type: 'seg', options: STRING_OPTS },
    { key: 'fret', label: 'First finger at', type: 'select', options: Array.from({ length: 12 }, (_, i) => [i + 1, `Fret ${i + 1} (covers ${i + 1} to ${i + 4})`]) },
    ...(s.strings === 'all' ? [{ key: 'reps', label: 'Times on each string', type: 'seg', options: [[1, '1'], [2, '2'], [4, '4']] }] : []),
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['order', 'Order'], ['finger', 'Fingers'], ['pick', 'Picking']] },
    { key: 'subdiv', label: 'Notes per click', type: 'seg', options: [[1, '1'], [2, '2'], [3, '3'], [4, '4']] },
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
  ],

  tips: [
    'Show on dots switches what the dots say: Order is the sequence to play them in (1 to 8), Fingers is which finger to use, Picking is the pick direction. The row above the neck always shows all three.',
    'One finger per fret. Finger 1 stays at the starting fret and your hand does not move.',
    'Alternate picking: down, up, down, up. Here the lower string is always a downstroke and the high e is always an upstroke.',
    'Start with 1 note per click so every note lands on the metronome. When that is easy, try 2, then 3 (triplets).',
    'At 3 notes per click, count "1 trip let, 2 trip let". The finger pattern is 8 notes long, so it will not line up with the count: its first note lands on a different beat each time. That is expected.',
    'Start slow enough to stay clean. If it starts to feel tense, drop 10 BPM.',
  ],

  build(s) {
    const fret = +s.fret;
    const seq = tripletSeq({ strings: s.strings, fret, reps: +s.reps });
    const pairs = s.strings === 'all' ? TER_ORDER.length : 1;
    const pairNotes = ls => TER_PAT.map(([onHighE, finger], j) => ({ s: onHighE ? 5 : ls, f: fret + finger - 1, finger, j }));
    // What each dot says: its place in the sequence, the finger, or the pick direction.
    const dotText = n => (s.label === 'finger' ? n.finger : s.label === 'pick' ? (n.j % 2 ? '↑' : '↓') : n.j + 1);
    const HEADINGS = {
      order: 'Dots show the order to play them in, 1 to 8',
      finger: 'Dots show fingers: 1 index, 2 middle, 3 ring, 4 pinky',
      pick: 'Dots show pick direction: down on the lower string, up on the high e',
    };
    return {
      length: seq.length,
      stepOn: 'tick',
      heading: HEADINGS[s.label] || HEADINGS.order,
      legend: [[COL.third, 'High e string'], [COL.other, 'Lower string'], ['ring', 'Play this one']],
      sound: (i, ev) => { if (s.sound) pluck(seq[i].midi, ev.time, ev.sub === 0 ? 0.38 : 0.28); },
      tap: midi => pluck(midi),
      draw(el, i, live) {
        const c = seq[i];
        fretboard(el, {
          dots: pairNotes(c.pairS).map(n => ({ s: n.s, f: n.f, text: dotText(n), color: n.j === c.j && live ? COL.ring : n.s === 5 ? COL.third : COL.other, ring: n.j === c.j, big: n.j === c.j && live })),
          regions: [{ from: fret, to: fret + 3, label: '', color: COL.ring }],
          ...(live ? { from: fret - 1, to: fret + 4 } : {}),
        });
      },
      now(i) {
        const c = seq[i];
        const place = pairs > 1 ? `Strings ${STR_SHORT[c.pairS]} and e, ${c.pair + 1} of ${pairs}, round ${c.rep + 1} of ${s.reps}` : `Strings ${STR_SHORT[c.pairS]} and e`;
        const where = `Note ${c.j + 1} of 8. ${place}`;
        return { big: `${STR_SHORT[c.s]} ${c.finger}`, line: `Finger ${c.finger}, ${STR_NAME[c.s]} string, fret ${c.f}, pick ${c.down ? 'down' : 'up'}`, sub: where };
      },
      strip(i) {
        const c = seq[i];
        const base = i - c.j;
        // Each cell is the full instruction for one note: order on top, string and finger, pick direction.
        return pairNotes(c.pairS).map(n => ({ top: n.j + 1, main: `${STR_SHORT[n.s]} ${n.finger}`, bottom: n.j % 2 ? '↑' : '↓', on: n.j === c.j, step: base + n.j }));
      },
    };
  },
};
