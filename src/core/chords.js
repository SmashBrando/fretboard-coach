// Chord lookup: the usual ways to play a chord of any root and type. Pure functions.
// Grips come from two places: movable shapes with the root on the 6th, 5th or 4th string
// (at the nut these are the open chords A7, Em7, Dsus4 and so on), and a short table of
// open chords that are not one of those shapes moved (C, G, C7, B7 and so on).

import { MAXF, OPEN, chordRoot, mod, spellFrom } from './theory.js';

const n = null;

// ints: the notes of the chord, in frets above the root. about: what the type means, for the side panel. shapes: fret offsets from the root's
// fret, one per string from low E to high e, keyed by the string the root is on.
export const CHORD_TYPES = {
  maj: { name: 'Major', suffix: '', ints: [0, 4, 7], about: "A major chord is three notes: the root, the 3rd and the 5th. It sounds bright and settled. When a chord is written as only a letter, like C, it is major.", what: 'Bright and settled. The root, the 3rd and the 5th.', shapes: { 0: [0, 2, 2, 1, 0, 0], 1: [n, 0, 2, 2, 2, 0], 2: [n, n, 0, 2, 3, 2] } },
  min: { name: 'Minor', suffix: 'm', ints: [0, 3, 7], about: "A minor chord is a major chord with the 3rd one fret lower (the b3). That one note makes it sound darker or sadder. Written with a small m, like Am.", what: 'Darker. The same as major with the 3rd one fret lower.', shapes: { 0: [0, 2, 2, 0, 0, 0], 1: [n, 0, 2, 2, 1, 0], 2: [n, n, 0, 2, 3, 1] } },
  7: { name: '7', suffix: '7', ints: [0, 4, 7, 10], about: "The 7 means one more note is added to a major chord: the b7, two frets below the root. It sounds bluesy and restless, as if it wants to move to the next chord. Common in blues.", what: 'A major chord with a b7 added. Bluesy, and it wants to move on to the next chord.', shapes: { 0: [0, 2, 0, 1, 0, 0], 1: [n, 0, 2, 0, 2, 0], 2: [n, n, 0, 2, 1, 2] } },
  maj7: { name: 'Major 7', suffix: 'maj7', ints: [0, 4, 7, 11], about: "A major chord with the 7th added, the note one fret below the root. It sounds soft and dreamy. Written maj7, so it is not mixed up with the plain 7.", what: 'A major chord with the 7th added. Soft and dreamy.', shapes: { 0: [0, n, 1, 1, 0, n], 1: [n, 0, 2, 1, 2, 0], 2: [n, n, 0, 2, 2, 2] } },
  m7: { name: 'Minor 7', suffix: 'm7', ints: [0, 3, 7, 10], about: "A minor chord with the b7 added, the note two frets below the root. It sounds mellow, smoother than plain minor. Written m7, like Am7.", what: 'A minor chord with a b7 added. Mellow.', shapes: { 0: [0, 2, 0, 0, 0, 0], 1: [n, 0, 2, 0, 1, 0], 2: [n, n, 0, 2, 1, 1] } },
  sus4: { name: 'Sus4', suffix: 'sus4', ints: [0, 5, 7], about: "Sus is short for suspended. The 3rd is taken out and the 4th, one fret above it, is played in its place. It sounds unfinished, so it usually goes straight back to the plain chord.", what: 'The 3rd is swapped for the 4th. It sounds unfinished and usually goes back to the plain chord.', shapes: { 0: [0, 2, 2, 2, 0, 0], 1: [n, 0, 2, 2, 3, 0], 2: [n, n, 0, 2, 3, 3] } },
  sus2: { name: 'Sus2', suffix: 'sus2', ints: [0, 2, 7], about: "Sus is short for suspended. The 3rd is taken out and the 2nd, two frets above the root, is played in its place. It sounds open and airy, neither major nor minor.", what: 'The 3rd is swapped for the 2nd. Open and airy.', shapes: { 1: [n, 0, 2, 2, 0, 0], 2: [n, n, 0, 2, 3, 0] } },
  5: { name: 'Power chord (5)', suffix: '5', ints: [0, 7], about: "A power chord is only the root and the 5th. With no 3rd it is neither major nor minor, and it stays clear with a distorted sound. Written with a 5, like G5.", what: 'Only the root and the 5th, so it is neither major nor minor. The rock chord.', shapes: { 0: [0, 2, 2, n, n, n], 1: [n, 0, 2, 2, n, n], 2: [n, n, 0, 2, 3, n] } },
  dim: { name: 'Diminished', suffix: 'dim', ints: [0, 3, 6], about: "Dim is short for diminished: a minor chord with the 5th one fret lower. It sounds tense and unsettled, and normally passes quickly to another chord.", what: 'Tense. A minor chord with the 5th one fret lower.', shapes: { 1: [n, 0, 1, 2, 1, n], 2: [n, n, 0, 1, 3, 1] } },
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
    const g = grip(frets, mod(root), key, { rs: +rs });
    const barre = !g.open && frets.filter(f => f === g.low).length > 1;
    out.push({ ...g, label: g.open ? 'Open chord' : `${barre ? 'Barre at' : 'At'} fret ${g.low}, root on the ${ROOT_STRING[rs]} string` });
  }
  return out.sort((a, b) => b.open - a.open || a.low - b.low);
}

// How a chord is built, for the "How it's built" view: its notes one after another up a single
// string, and the grip that has its root in the same place, so the two can be matched up.
// Returns { s, notes: [{ iv, f, up, name }], grip }. s is the string (0 or 1), up is how many
// frets a note is above the one before it.
export function chordBuild(root, type) {
  const ints = (CHORD_TYPES[type] || CHORD_TYPES.maj).ints;
  const names = chordNotes(root, type);
  // Grips whose lowest note is the root on the 6th or 5th string. The lowest on the neck wins.
  const [best] = chordGrips(root, type)
    .map(grip => ({ grip, s: grip.frets.findIndex(f => f != null) }))
    .filter(({ grip, s }) => s <= 1 && mod(OPEN[s] + grip.frets[s]) === mod(root))
    .sort((a, b) => a.grip.frets[a.s] - b.grip.frets[b.s]);
  const { grip, s } = best;
  return { s, grip, notes: ints.map((iv, i) => ({ iv, f: grip.frets[s] + iv, up: i ? iv - ints[i - 1] : 0, name: names[i] })) };
}

// The part of a grip most players really play, by the same rule as the CAGED steps. Open
// chords and barres with the root on the 6th string are played in full. A major barre with
// the root on the 5th string leaves out the high e string. A major or minor grip with the
// root on the 4th string is played on the top three strings. Everything else is unchanged
// (the same object comes back), because leaving a string out would lose a note of the chord.
export function commonChordGrip(g, type) {
  if (g.open || g.rs == null) return g;
  const cut = (keep, extra) => {
    const frets = g.frets.map((f, s) => (keep(s) ? f : null));
    const used = frets.filter(f => f != null);
    return { ...g, frets, min: Math.min(...used), max: Math.max(...used), low: Math.min(...used), ...extra };
  };
  if (g.rs === 1 && type === 'maj') return cut(s => s !== 5, { fingers: [null, 1, 3, 3, 3, null], label: `At fret ${g.low}, without the high e string` });
  if (g.rs === 2 && (type === 'maj' || type === 'min')) return cut(s => s >= 3, { label: `Top three strings, from fret ${Math.min(...g.frets.slice(3))}` });
  return g;
}
