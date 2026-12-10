// CAGED chords, step 4: the same chord in five places, changing on beat 1.

import { strum } from '../core/audio.js';
import { CAGED_SHARED, commonGrip } from './caged.js';
import { FINGER_KEY, gripFingers } from '../core/fingering.js';
import { COL, INT, KEYS, OPEN, SHAPE_COL, chordColor, chordRoot, mod, pcAt, shapeSeq, suffix } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { fretboard } from '../ui/fretboard.js';

export default {
  id: 'shape-changes',
  group: 'CAGED Chords',
  title: 'Shape Changes in Time',
  blurb: 'The walk from step 2, with the click',
  shared: CAGED_SHARED,
  paceUnit: 'changes per minute',
  defaults: { key: 0, q: 'maj', part: 'proper', bars: 2, subdiv: 1, label: 'int', next: true },
  subdiv: () => 1,
  pace: (s, bpm) => Math.round((bpm / (4 * s.bars)) * 10) / 10,
  describe: s => `${chordRoot(+s.key, s.q)}${suffix(s.q)}, ${s.bars} ${s.bars === 1 ? 'bar' : 'bars'} per shape`,

  controls: () => [
    { type: 'row', items: [{ key: 'key', label: 'Key', options: KEYS.map(([n, pc]) => [pc, n]) }, { key: 'q', label: 'Major or minor', options: [['maj', 'Major'], ['min', 'Minor']] }] },
    { key: 'part', label: 'Play', type: 'seg', options: [['proper', 'Proper shape'], ['common', 'Common grip']] },
    { key: 'bars', label: 'Bars per shape', type: 'seg', options: [[1, '1'], [2, '2'], [4, '4']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers']] },
    { key: 'next', label: 'Show the next shape', type: 'toggle' },
    { key: 'sound', label: 'Strum each new shape', type: 'toggle' },
  ],

  tips: [
    'This is the walk from step 2, in time with the click. Tap Start and change shape when the screen does.',
    'The next shape is shown faded so you can aim for it. Turn off Show the next shape to see one shape at a time.',
    'Start with 2 bars per shape so you have time to look ahead.',
    'Find the red root of the next shape first, then build the shape around it.',
    'Full grips too hard? Set Play to Common grip. It shows the part of each shape most players really use.',
    'When it is smooth, go to 1 bar per shape and turn on Speed up as I play.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s) {
    const key = +s.key;
    const { order, seq } = shapeSeq(key, s.q);
    const name = chordRoot(key, s.q) + suffix(s.q);
    const grip = v => (s.part === 'common' ? commonGrip(v) : v);
    const at = i => grip(order[seq[i]]);
    const fing = s.label === 'finger';
    const ghost = s.next !== false; // off: only the shape being played is drawn
    const midis = v => v.frets.map((f, st) => (f == null ? null : OPEN[st] + f)).filter(m => m != null);
    return {
      length: seq.length,
      stepOn: 'bar',
      barsPerStep: +s.bars,
      heading: `${name} in ${order.length} places, in time`,
      legend: [[COL.root, 'Root'], [COL.third, '3rd'], [COL.fifth, '5th'], ...(ghost ? [['#6f8279', 'Faded dots are the next shape']] : []), ...(fing ? [[null, FINGER_KEY]] : [])],
      sound: (i, ev) => { if (s.sound) strum(midis(at(i)), ev.time); },
      tap: () => {},
      draw(el, i) {
        const v = at(i), next = at((i + 1) % seq.length);
        const fingers = g => (fing ? g.fingers || gripFingers(g) : null);
        const fv = fingers(v), fn = fingers(next);
        const dot = (g, f, st, fg, extra) => ({ s: st, f, color: chordColor(mod(pcAt(st, f) - g.root)), text: fg ? fg[st] : INT[mod(pcAt(st, f) - g.root)], ...extra });
        const now = v.frets.map((f, st) => (f == null ? null : dot(v, f, st, fv))).filter(Boolean);
        // The next shape, faded, so you can see where your hand is going. Notes the two shapes share stay solid.
        const coming = !ghost ? [] : next.frets.map((f, st) => (f == null || v.frets[st] === f ? null : dot(next, f, st, fn, { op: 0.38, small: true }))).filter(Boolean);
        fretboard(el, {
          dots: [...coming, ...now],
          regions: [
            ...(ghost ? [{ from: next.min, to: next.max, label: `Next: ${next.shape}`, color: '#9db3a8' }] : []),
            { from: v.min, to: v.max, label: `${v.shape} shape`, color: SHAPE_COL[v.shape] },
          ],
        });
      },
      now(i) {
        const v = at(i), next = at((i + 1) % seq.length);
        return {
          big: v.shape,
          color: SHAPE_COL[v.shape],
          line: `${v.shape} shape of ${name}, frets ${v.min} to ${v.max}`,
          sub: `Next is the ${next.shape} shape, frets ${next.min} to ${next.max}`,
          aside: `<figure>${chordBox(v, 1.15, fing)}<figcaption>Now</figcaption></figure><figure class="next">${chordBox(next, 0.85, fing)}<figcaption>Next</figcaption></figure>`,
        };
      },
      strip(i) {
        return order.map(grip).map((o, k) => ({ top: `fr ${o.min} to ${o.max}`, main: o.shape, on: k === seq[i], color: SHAPE_COL[o.shape], step: seq.indexOf(k) }));
      },
    };
  },
};
