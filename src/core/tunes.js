// Built-in songs. Every one is in the public domain: the melody is old enough
// that nobody owns it. They are written in the key of C in the open position,
// so they use the same notes as the C major scale from lessons.
//
// A tune is a list of bars. Each bar is [notes, chords]:
//   notes:  "E4:2 F4:2 r:4". A note name with its octave, then its length in
//           half clicks (2 is one click, 4 is two clicks, 1 is half a click).
//           "r" is a rest. Every bar must add up to exactly one bar.
//   chords: "C", or "G C" for two chords sharing the bar equally.
// Rhythms are kept simple on purpose. Pure data and functions, no DOM.

import { OPEN } from './theory.js';

const ODE_A = ['E4:2 E4:2 F4:2 G4:2', 'C'];
const ODE_B = ['G4:2 F4:2 E4:2 D4:2', 'G'];
const ODE_C = ['C4:2 C4:2 D4:2 E4:2', 'C'];
const ODE_END = ['D4:3 C4:1 C4:4', 'G C'];
const TW_1 = [['C3:2 C3:2 G3:2 G3:2', 'C'], ['A3:2 A3:2 G3:4', 'F C'], ['F3:2 F3:2 E3:2 E3:2', 'F C'], ['D3:2 D3:2 C3:4', 'G C']];
const TW_2 = [['G3:2 G3:2 F3:2 F3:2', 'C F'], ['E3:2 E3:2 D3:4', 'C G']];
const SUS_1 = [['E3:2 G3:2 G3:3 A3:1', 'C'], ['G3:2 E3:2 C3:3 D3:1', 'C']];
const SUS_END = [['E3:2 E3:2 D3:2 D3:2', 'C G'], ['C3:8', 'C']];

export const TUNES = [
  {
    id: 'ode-to-joy', title: 'Ode to Joy', by: 'Beethoven, 1824', beats: 4,
    about: 'Almost every note is next door to the one before, so it is a good first melody.',
    bars: [
      ODE_A, ODE_B, ODE_C, ['E4:3 D4:1 D4:4', 'G'],
      ODE_A, ODE_B, ODE_C, ODE_END,
      ['D4:2 D4:2 E4:2 C4:2', 'G C'], ['D4:2 E4:1 F4:1 E4:2 C4:2', 'G C'], ['D4:2 E4:1 F4:1 E4:2 D4:2', 'G C'], ['C4:2 D4:2 G3:4', 'C G'],
      ODE_A, ODE_B, ODE_C, ODE_END,
    ],
  },
  {
    id: 'twinkle', title: 'Twinkle, Twinkle', by: 'Traditional melody, 1761', beats: 4,
    about: 'Played low, on the thicker strings. Every note is a full click or two.',
    bars: [...TW_1, ...TW_2, ...TW_2, ...TW_1],
  },
  {
    id: 'amazing-grace', title: 'Amazing Grace', by: 'Traditional tune, 1829', beats: 3,
    about: 'Three beats in a bar. It only uses the five notes of the C major pentatonic scale.',
    bars: [
      ['r:4 G3:2', 'C'],
      ['C4:4 E4:1 C4:1', 'C'], ['E4:4 D4:2', 'C'], ['C4:4 A3:2', 'F'], ['G3:4 G3:2', 'C'],
      ['C4:4 E4:1 C4:1', 'C'], ['E4:4 D4:2', 'C'], ['G4:6', 'G'], ['G4:4 E4:2', 'G'],
      ['G4:4 E4:2', 'C'], ['C4:4 G3:2', 'C'], ['A3:4 C4:1 A3:1', 'F'], ['G3:4 G3:2', 'C'],
      ['C4:4 E4:1 C4:1', 'C'], ['E4:4 D4:2', 'G'], ['C4:6', 'C'], ['C4:4 r:2', 'C'],
    ],
  },
  {
    id: 'saints', title: 'When the Saints Go Marching In', by: 'Traditional, 1896', beats: 4,
    about: 'Three notes lead into each long one. Count the rest at the start of the bar.',
    bars: [
      ['r:2 C4:2 E4:2 F4:2', 'C'], ['G4:8', 'C'], ['r:2 C4:2 E4:2 F4:2', 'C'], ['G4:8', 'C'],
      ['r:2 C4:2 E4:2 F4:2', 'C'], ['G4:4 E4:4', 'C'], ['C4:4 E4:4', 'C'], ['D4:8', 'G'],
      ['r:2 E4:2 E4:2 D4:2', 'G'], ['C4:6 C4:2', 'C'], ['E4:4 G4:4', 'C'], ['G4:4 F4:4', 'F'],
      ['r:4 E4:2 F4:2', 'F'], ['G4:4 E4:4', 'C'], ['C4:4 D4:4', 'C G'], ['C4:8', 'C'],
    ],
  },
  {
    id: 'happy-birthday', title: 'Happy Birthday', by: 'Melody from 1893', beats: 3,
    about: 'Three beats in a bar, and one jump up to the high G in the third line.',
    bars: [
      ['r:4 G3:1 G3:1', 'C'],
      ['A3:2 G3:2 C4:2', 'C'], ['B3:4 G3:1 G3:1', 'G'], ['A3:2 G3:2 D4:2', 'G'], ['C4:4 G3:1 G3:1', 'C'],
      ['G4:2 E4:2 C4:2', 'C'], ['B3:2 A3:2 F4:1 F4:1', 'F'], ['E4:2 C4:2 D4:2', 'C G'], ['C4:6', 'C'],
    ],
  },
  {
    id: 'oh-susanna', title: 'Oh! Susanna', by: 'Stephen Foster, 1848', beats: 4,
    about: 'Played low, on the thicker strings. Watch for the quick pairs of half-click notes.',
    bars: [
      ['r:6 C3:1 D3:1', 'C'],
      ...SUS_1, ['E3:2 E3:2 D3:2 C3:2', 'C'], ['D3:6 C3:1 D3:1', 'G'],
      ...SUS_1, ...SUS_END,
      ['F3:4 F3:4', 'F'], ['A3:2 A3:4 A3:2', 'F'], ['G3:2 G3:2 E3:2 C3:2', 'C'], ['D3:6 C3:1 D3:1', 'G'],
      ...SUS_1, ...SUS_END,
    ],
  },
];

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Where a note sits in the open position: the thinnest string that can play it within the first four frets.
export function openSpot(midi) {
  for (let s = 5; s >= 0; s--) {
    const f = midi - OPEN[s];
    if (f >= 0 && f <= 4) return { s, f };
  }
  return null;
}

// "Am" to { name, root, q }.
export function parseChord(name) {
  const m = /^([A-G])(#|b)?(m)?$/.exec(name);
  if (!m) throw new Error(`Unknown chord "${name}"`);
  return { name, root: (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, q: m[3] ? 'min' : 'maj' };
}

// Lay a tune out on a grid of half clicks.
// Returns { ...tune, perBar, length, notes: [{ midi, s, f, start, len, bar }], chords: [{ name, root, q, start, bar }], at: [note index or -1 per tick] }.
export function layoutTune(tune) {
  const perBar = tune.beats * 2;
  const notes = [], chords = [], at = [];
  tune.bars.forEach(([line, harmony], bar) => {
    let t = bar * perBar;
    for (const token of line.split(/\s+/)) {
      const m = /^(?:r|([A-G])(#|b)?(\d)):(\d+)$/.exec(token);
      if (!m) throw new Error(`${tune.id}, bar ${bar + 1}: cannot read "${token}"`);
      const len = +m[4];
      if (m[1]) {
        const midi = 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
        const spot = openSpot(midi);
        if (!spot) throw new Error(`${tune.id}, bar ${bar + 1}: ${token} is outside the open position`);
        notes.push({ midi, ...spot, start: t, len, bar });
        for (let k = 0; k < len; k++) at[t + k] = notes.length - 1;
      } else {
        for (let k = 0; k < len; k++) at[t + k] = -1;
      }
      t += len;
    }
    if (t !== (bar + 1) * perBar) throw new Error(`${tune.id}, bar ${bar + 1}: adds up to ${t - bar * perBar} half clicks, not ${perBar}`);
    const names = harmony.split(/\s+/);
    names.forEach((name, k) => chords.push({ ...parseChord(name), start: bar * perBar + Math.round((k * perBar) / names.length), bar }));
  });
  return { ...tune, perBar, length: tune.bars.length * perBar, notes, chords, at };
}
