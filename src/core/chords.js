// Chord lookup: the usual ways to play a chord of any root and type. Pure functions.
// Grips come from two places: movable shapes with the root on the 6th, 5th or 4th string
// (at the nut these are the open chords A7, Em7, Dsus4 and so on), and a short table of
// open chords that are not one of those shapes moved (C, G, C7, B7 and so on).

import { MAXF, OPEN, chordRoot, mod, spellFrom } from './theory.js';

const n = null;

// ints: the notes of the chord, in frets above the root. shapes: fret offsets from the root's
// fret, one per string from low E to high e, keyed by the string the root is on.
export const CHORD_TYPES = {
  maj: { name: 'Major', suffix: '', ints: [0, 4, 7], what: 'Bright and settled. The root, the 3rd and the 5th.', shapes: { 0: [0, 2, 2, 1, 0, 0], 1: [n, 0, 2, 2, 2, 0], 2: [n, n, 0, 2, 3, 2] } },
  min: { name: 'Minor', suffix: 'm', ints: [0, 3, 7], what: 'Darker. The same as major with the 3rd one fret lower.', shapes: { 0: [0, 2, 2, 0, 0, 0], 1: [n, 0, 2, 2, 1, 0], 2: [n, n, 0, 2, 3, 1] } },
  7: { name: '7', suffix: '7', ints: [0, 4, 7, 10], what: 'A major chord with a b7 added. Bluesy, and it wants to move on to the next chord.', shapes: { 0: [0, 2, 0, 1, 0, 0], 1: [n, 0, 2, 0, 2, 0], 2: [n, n, 0, 2, 1, 2] } },
  maj7: { name: 'Major 7', suffix: 'maj7', ints: [0, 4, 7, 11], what: 'A major chord with the 7th added. Soft and dreamy.', shapes: { 0: [0, n, 1, 1, 0, n], 1: [n, 0, 2, 1, 2, 0], 2: [n, n, 0, 2, 2, 2] } },
  m7: { name: 'Minor 7', suffix: 'm7', ints: [0, 3, 7, 10], what: 'A minor chord with a b7 added. Mellow.', shapes: { 0: [0, 2, 0, 0, 0, 0], 1: [n, 0, 2, 0, 1, 0], 2: [n, n, 0, 2, 1, 1] } },
  sus4: { name: 'Sus4', suffix: 'sus4', ints: [0, 5, 7], what: 'The 3rd is swapped for the 4th. It sounds unfinished and usually goes back to the plain chord.', shapes: { 0: [0, 2, 2, 2, 0, 0], 1: [n, 0, 2, 2, 3, 0], 2: [n, n, 0, 2, 3, 3] } },
  sus2: { name: 'Sus2', suffix: 'sus2', ints: [0, 2, 7], what: 'The 3rd is swapped for the 2nd. Open and airy.', shapes: { 1: [n, 0, 2, 2, 0, 0], 2: [n, n, 0, 2, 3, 0] } },
  5: { name: 'Power chord (5)', suffix: '5', ints: [0, 7], what: 'Only the root and the 5th, so it is neither major nor minor. The rock chord.', shapes: { 0: [0, 2, 2, n, n, n], 1: [n, 0, 2, 2, n, n], 2: [n, n, 0, 2, 3, n] } },
  dim: { name: 'Diminished', suffix: 'dim', ints: [0, 3, 6], what: 'Tense. A minor chord with the 5th one fret lower.', shapes: { 1: [n, 0, 1, 2, 1, n], 2: [n, n, 0, 1, 3, 1] } },
};

// Open chords that are not a movable shape at the nut: [type, root, frets, fingers].
// x is a string that is not played.
const OPEN_EXTRA = [
  ['maj', 0, 'x32010'], ['maj', 7, '320003'], ['maj', 5, 'xx3211', 'xx3211'],
  ['7', 0, 'x32310', 'x32410'], ['7', 7, '320001', '320001'], ['7', 11, 'x21202', 'x21304'],
  ['maj7', 0, 'x32000', 'x32000'], ['maj7', 7, '320002', '320001'], ['maj7', 5, 'xx3210', 'xx3210'],
  ['sus4', 0, 'x33011', 'x34011'], ['sus4', 7, '3x0013', '3x0014'],
];
const parse = text => text.split('').map(c => (c === 'x' ? null : +c));

const ROOT_STRING = ['6th', '5th', '4th'];
const isMinor = type => ['min', 'm7', 'dim'].includes(type);

export const chordTypeOptions = () => Object.entries(CHORD_TYPES).map(([k, v]) => [k, v.name]);
export const chordLabel = (root, type) => chordRoot(root, isMinor(type) ? 'min' : 'maj') + (CHORD_TYPES[type] || CHORD_TYPES.maj).suffix;
// The notes of the chord by name, spelled from its root: the 3rd of C minor is Eb, not D#.
export const chordNotes = (root, type) => (CHORD_TYPES[type] || CHORD_TYPES.maj).ints.map(iv => spellFrom(chordRoot(root, isMinor(type) ? 'min' : 'maj'), iv));

function grip(frets, root, type, extra) {
  const used = frets.filter(f => f != null);
  const fretted = used.filter(f => f > 0);
  const open = used.some(f => f === 0);
  return { frets, root, q: isMinor(type) ? 'min' : 'maj', min: Math.min(...used), max: Math.max(...used), open, low: fretted.length ? Math.min(...fretted) : 0, ...extra };
}

// The ways to play a chord, nearest the nut first. Each is a grip for chordBox:
// { frets, root, q, min, max, open, label }, with `fingers` where the table gives them.
export function chordGrips(root, type) {
  const t = CHORD_TYPES[type] || CHORD_TYPES.maj;
  const key = CHORD_TYPES[type] ? String(type) : 'maj';
  const out = [];
  for (const [ty, r, frets, fingers] of OPEN_EXTRA) {
    if (ty === key && r === mod(root)) out.push(grip(parse(frets), mod(root), key, { label: 'Open chord', ...(fingers ? { fingers: parse(fingers) } : {}) }));
  }
  for (const [rs, off] of Object.entries(t.shapes)) {
    const base = mod(root - OPEN[rs]);
    const frets = off.map(o => (o == null ? null : base + o));
    if (frets.some(f => f != null && f > MAXF)) continue;
    const g = grip(frets, mod(root), key, {});
    const barre = !g.open && frets.filter(f => f === g.low).length > 1;
    out.push({ ...g, label: g.open ? 'Open chord' : `${barre ? 'Barre at' : 'At'} fret ${g.low}, root on the ${ROOT_STRING[rs]} string` });
  }
  return out.sort((a, b) => b.open - a.open || a.low - b.low);
}
