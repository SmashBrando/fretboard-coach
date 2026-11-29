// Rhythm tools maths: power chord shapes, strumming patterns and the short
// list of chords used for strumming and one-minute changes.
// Pure functions, no DOM and no app state.

import { gripFingers } from './fingering.js';
import { COMMON, INT, MAJ, OPEN, ROM, chordColor, mod, pcAt, pickVoicing, spellIn } from './theory.js';

/* ---------- drawing helper ---------- */

// Fretboard dots for any grip that has { frets, root }.
// label 'finger' writes the finger for each note on the dot, anything else the interval.
export function gripDots(v, label) {
  const fingers = label === 'finger' ? gripFingers(v) : null;
  return v.frets
    .map((f, s) => {
      if (f == null) return null;
      const iv = mod(pcAt(s, f) - v.root);
      return { s, f, color: chordColor(iv), text: fingers ? fingers[s] : INT[iv] };
    })
    .filter(Boolean);
}

/* ---------- power chords ---------- */

// A power chord is the root, the 5th (next string, 2 frets up) and, with
// 3 notes, the octave (the string after that, same fret as the 5th).
// string is 0 for a root on the 6th string (low E) or 1 for the 5th string (A).
export const POWER_STRING_NAME = ['6th', '5th'];

export function powerShape(string, fret, notes = 3) {
  const frets = [null, null, null, null, null, null];
  frets[string] = fret;
  frets[string + 1] = fret + 2;
  if (+notes === 3) frets[string + 2] = fret + 2;
  const root = mod(OPEN[string] + fret);
  return { string, fret, notes: +notes === 3 ? 3 : 2, frets, root, q: '5', name: `${COMMON[root]}5`, min: fret, max: fret + 2 };
}

// The lowest fret where a note sits on the 6th or 5th string (0 to 11).
export const powerFret = (pc, string) => mod(pc - OPEN[string]);

export const powerChord = (pc, string, notes = 3) => powerShape(string, powerFret(pc, string), notes);

// The power chord for a note whose root is closest to a fret, on either string.
export function nearestPower(pc, target = 0, notes = 3) {
  let best = null;
  for (const string of [0, 1]) {
    for (const fret of [powerFret(pc, string), powerFret(pc, string) + 12]) {
      if (fret > 12) continue;
      const d = Math.abs(fret - target);
      if (!best || d < best.d) best = { d, string, fret };
    }
  }
  return powerShape(best.string, best.fret, notes);
}

const RUN_UP = [0, 2, 4, 5, 7];
const RUN_DOWN = [0, -2, -4, -5, -7];
const UP_AND_BACK = [0, 1, 2, 3, 4, 3, 2, 1];

// The same shape moved along one string, away from the starting note and back.
function powerRun(pc, string, notes) {
  const f = powerFret(pc, string);
  const offs = f + 7 <= 13 ? RUN_UP : RUN_DOWN;
  return UP_AND_BACK.map(k => powerShape(string, f + offs[k], notes));
}

// The list of power chords to practise, one per step.
// seq: 'one' | 'updown' | '145'. string: 6, 5 or 'mix'. root is a pitch class (0 = C).
export function powerSeq({ seq = 'one', root = 7, string = 6, notes = 3 } = {}) {
  const pc = mod(+root);
  const mix = string === 'mix';
  const st = +string === 5 ? 1 : 0;
  if (seq === 'updown') return mix ? [...powerRun(pc, 0, notes), ...powerRun(pc, 1, notes)] : powerRun(pc, st, notes);
  if (seq === '145') {
    const home = mix ? nearestPower(pc, 3, notes) : powerChord(pc, st, notes);
    return [1, 4, 5, 4].map(d => {
      const dpc = mod(pc + MAJ[d - 1]);
      const v = d === 1 ? home : mix ? nearestPower(dpc, home.fret, notes) : powerChord(dpc, st, notes);
      return { ...v, name: `${spellIn(pc, d - 1)}5`, roman: ROM[d - 1] };
    });
  }
  return mix ? [powerChord(pc, 0, notes), powerChord(pc, 1, notes)] : [powerChord(pc, st, notes)];
}

/* ---------- strumming ---------- */

// A bar of eighth notes is 8 slots. Each slot is one letter:
// D down, U up, - miss (the hand moves but does not hit), X muted strum.
export const STRUM_COUNTS = ['1', '&', '2', '&', '3', '&', '4', '&'];
export const STRUM_DEFAULT = 'D-D-D-D-';
export const STRUM_PRESETS = [
  { id: 'downs', name: 'All downs', slots: 'D-D-D-D-' },
  { id: 'eighths', name: 'Down up eighths', slots: 'DUDUDUDU' },
  { id: 'ddu', name: 'D D U U D U', slots: 'D-DU-UDU' },
  { id: 'mute', name: 'Muted strum on 2 and 4', slots: 'D-XU-UXU' },
];

// Always 8 valid letters, whatever was saved.
export function strumSlots(text) {
  const t = String(text ?? '').toUpperCase();
  return Array.from({ length: 8 }, (_, i) => ('DUX-'.includes(t[i]) && t[i] ? t[i] : STRUM_DEFAULT[i])).join('');
}

// The pattern for a tool's settings: a preset, or the saved custom one.
export function strumPattern(s = {}) {
  const preset = STRUM_PRESETS.find(p => p.id === s.preset);
  return preset ? preset.slots : strumSlots(s.custom);
}

// Tapping a slot steps through: the natural stroke for that slot, miss, mute, the other stroke.
// The strumming hand goes down on the numbers and up on the "&"s.
export function cycleSlot(text, i) {
  const slots = strumSlots(text);
  if (!(i >= 0 && i < 8)) return slots;
  const order = i % 2 === 0 ? 'D-XU' : 'U-XD';
  const next = order[(order.indexOf(slots[i]) + 1) % 4];
  return slots.slice(0, i) + next + slots.slice(i + 1);
}

// What one slot means. dir is where the hand travels, even when it does not hit.
export function strumStroke(letter, i) {
  const natural = i % 2 === 0 ? 'down' : 'up';
  if (letter === 'D') return { kind: 'down', dir: 'down', word: 'Down' };
  if (letter === 'U') return { kind: 'up', dir: 'up', word: 'Up' };
  if (letter === 'X') return { kind: 'mute', dir: natural, word: 'Mute' };
  return { kind: 'miss', dir: natural, word: 'Miss' };
}

// "D . D U . U D U" for labels.
export const strumText = text => strumSlots(text).split('').map(c => (c === '-' ? '.' : c)).join(' ');

/* ---------- named chords ---------- */

export const OPEN_CHORDS = [
  { name: 'G', root: 7, q: 'maj' },
  { name: 'C', root: 0, q: 'maj' },
  { name: 'D', root: 2, q: 'maj' },
  { name: 'Em', root: 4, q: 'min' },
  { name: 'Am', root: 9, q: 'min' },
  { name: 'E', root: 4, q: 'maj' },
  { name: 'A', root: 9, q: 'maj' },
  { name: 'Dm', root: 2, q: 'min' },
];
export const BARRE_CHORDS = [
  { name: 'F', root: 5, q: 'maj' },
  { name: 'Bm', root: 11, q: 'min' },
  { name: 'F#m', root: 6, q: 'min' },
  { name: 'B', root: 11, q: 'maj' },
];

// A chord from the lists above by name, with its easiest grip.
export function namedChord(name) {
  const c = [...OPEN_CHORDS, ...BARRE_CHORDS].find(x => x.name === name) || OPEN_CHORDS[0];
  return { ...c, v: pickVoicing(c, 'open') };
}
