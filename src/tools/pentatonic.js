// Pentatonic Shapes: the five pentatonic boxes, one tool each, so a shape is two taps from
// home. Each is the box on the neck, played up and back down on the clock. The boxes come
// from `pentShape` (core/theory.js), not from the CAGED positions the Scales area uses, so
// every shape in every key is the standard two notes per string.

import { pluck } from '../core/audio.js';
import { FINGER_KEY, fingerAt, handFret, positionFingers } from '../core/fingering.js';
import { COL, INT, STR_NAME, mod, noteName, pentShape, upDown } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

// A first: a dropdown opens on its first option, and A minor is where shape 1 is usually taught.
const KEY_ORDER = [9, 4, 2, 7, 0, 11, 6, 1, 8, 3, 10, 5];
const modeOf = s => (s.mode === 'maj' ? 'maj' : 'min');
const keyOf = s => mod(Math.round(+s.key) || 0);
// The major key whose notes these are, which decides sharps or flats in the note names.
const spellKey = (key, mode) => (mode === 'maj' ? key : mod(key + 3));
const scaleName = (key, mode) => `${noteName(key, spellKey(key, mode))} ${mode === 'maj' ? 'major' : 'minor'} pentatonic`;

const BLURBS = [
  'Starts on the root. The one to learn first',
  'Starts on note 2 of the scale',
  'Starts on note 3 of the scale',
  'Starts on note 4 of the scale',
  'Starts on note 5 of the scale',
];

const pentTool = n => ({
  id: `pent-${n}`,
  group: 'Pentatonic Shapes',
  title: `Shape ${n}`,
  blurb: BLURBS[n - 1],
  shared: { id: 'pent', keys: ['key', 'mode'] },
  defaults: { key: 9, mode: 'min', label: 'order' },
  subdiv: () => 1,

  controls: s => [
    { key: 'key', label: 'Key', type: 'select', options: KEY_ORDER.map(pc => [pc, noteName(pc, spellKey(pc, modeOf(s)))]) },
    { key: 'mode', label: 'Minor or Major', type: 'seg', options: [['min', 'Minor'], ['maj', 'Major']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['order', 'Order'], ['finger', 'Fingers'], ['int', 'Intervals'], ['note', 'Notes']] },
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
  ],

  tips: [
    'The five shapes are the same five notes in five places on the neck. Learn them one at a time.',
    'The red dots are the root, the home note. Find them first, and end on one.',
    'Play one note on every click, up and back down. To go faster, raise the tempo.',
    'Minor and Major use the same five shapes. Only the home note moves.',
    'Each shape joins the next one up the neck, and shape 5 joins back to shape 1 twelve frets higher.',
  ],

  build(s) {
    const key = keyOf(s), mode = modeOf(s), spell = spellKey(key, mode);
    const sh = pentShape(key, mode, n);
    const seq = upDown(sh.notes);
    const hand = handFret(sh.notes);
    const fingers = positionFingers(sh.notes, hand);
    const fing = s.label === 'finger';
    const name = pc => noteName(mod(pc), spell);
    const text = (x, i) => (fing ? fingerAt(fingers, x, hand) : s.label === 'int' ? INT[x.iv] : s.label === 'note' ? name(x.midi) : i + 1);

    return {
      length: seq.length,
      stepOn: 'tick',
      heading: `${scaleName(key, mode)}, shape ${n}`,
      legend: [[COL.root, `${name(key)}, the root`], ['ring', 'Play this one'],
        ...(mode === 'maj' ? [[null, `Same shape as ${scaleName(mod(key + 9), 'min')}`]] : []),
        ...(fing ? [[null, FINGER_KEY]] : [])],
      sound: (i, ev) => { if (s.sound) pluck(seq[i].midi, ev.time, ev.sub === 0 ? 0.38 : 0.28); },
      tap: midi => pluck(midi),
      draw(el, i, live) {
        const cur = seq[i].order;
        fretboard(el, {
          dots: sh.notes.map((x, k) => ({ s: x.s, f: x.f, text: text(x, k), color: k === cur && live ? COL.ring : x.iv === 0 ? COL.root : COL.other, ring: k === cur, big: k === cur && live })),
          regions: [{ from: sh.from, to: sh.to, label: `Shape ${n}`, color: COL.ring }],
          ...(live ? { from: Math.max(0, sh.from - 1), to: sh.to + 1 } : {}),
        });
      },
      now(i) {
        const x = seq[i];
        const g = fingerAt(fingers, x, hand);
        return { big: name(x.midi), line: `Note ${x.order + 1} of ${sh.notes.length}. ${x.iv === 0 ? 'Root' : `Scale note ${INT[x.iv]}`}, ${STR_NAME[x.s]} string, fret ${x.f}${fing ? (g ? `, finger ${g}` : ', open string') : ''}` };
      },
      strip(i) {
        return sh.notes.map((x, k) => ({ top: k + 1, main: name(x.midi), on: k === seq[i].order, root: x.iv === 0, step: seq.findIndex(y => y.order === k) }));
      },
    };
  },
});

export const pentTools = [1, 2, 3, 4, 5].map(pentTool);
