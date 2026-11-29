// Where intervals sit on the neck around a root. Pure functions, no DOM.
// Strings are indexed 0 (low E) to 5 (high e), the same as theory.js.

import { MAXF, OPEN } from './theory.js';

// The intervals a beginner meets first. semis is the distance above the root in frets.
export const INTERVALS = [
  { semis: 0, name: 'R', long: 'Root' },
  { semis: 2, name: '2', long: 'Major 2nd' },
  { semis: 3, name: 'b3', long: 'Minor 3rd' },
  { semis: 4, name: '3', long: 'Major 3rd' },
  { semis: 5, name: '4', long: 'Perfect 4th' },
  { semis: 7, name: '5', long: 'Perfect 5th' },
  { semis: 9, name: '6', long: 'Major 6th' },
  { semis: 10, name: 'b7', long: 'Minor 7th' },
  { semis: 11, name: '7', long: 'Major 7th' },
  { semis: 12, name: 'R', long: 'Octave' },
];
const BY_SEMIS = new Map(INTERVALS.map(i => [i.semis, i]));

// How many frets higher a note sits on string toS than the same shape would
// put it if every string were tuned 5 frets apart. Only the G to B gap is
// 4 frets, so this is 1 when the two strings are on opposite sides of that
// gap going up, -1 going down, and 0 otherwise.
export function bShift(fromS, toS) {
  const even = (toS - fromS) * 5;
  return even - (OPEN[toS] - OPEN[fromS]);
}

// The fret on string toS that is `semis` above the note at (s, f). May be off the neck.
export const fretFor = (s, f, toS, semis) => f + semis - (OPEN[toS] - OPEN[s]);

// Every place within `reach` frets of the root where one of INTERVALS sits.
//   octave 0:  the notes from the root up to the octave above it
//   octave -1: the same notes one octave lower (only when below is true)
// Returns [{ s, f, semis, name, long, octave, ds, df, shift }] where ds and df
// are the string and fret distance from the root, and shift is bShift.
export function intervalSpots(s, f, { reach = 4, maxFret = MAXF, below = false } = {}) {
  const root = OPEN[s] + f;
  const lo = Math.max(0, f - reach), hi = Math.min(maxFret, f + reach);
  const out = [];
  for (let st = 0; st < 6; st++) {
    for (let fr = lo; fr <= hi; fr++) {
      const d = OPEN[st] + fr - root;
      let octave = 0, semis = d;
      if (d < 0) {
        if (!below || d < -12) continue;
        octave = -1;
        semis = d + 12;
      }
      const iv = BY_SEMIS.get(semis);
      if (!iv || semis > 12) continue;
      out.push({ s: st, f: fr, semis, name: iv.name, long: iv.long, octave, ds: st - s, df: fr - f, shift: bShift(s, st) });
    }
  }
  return out;
}

// The easiest place to reach an interval above the root: the shortest move
// counting strings and frets together, then the one that crosses fewest strings.
export function nearestSpot(spots, semis) {
  return spots
    .filter(p => p.octave === 0 && p.semis === semis)
    .sort((a, b) => Math.abs(a.df) + Math.abs(a.ds) - Math.abs(b.df) - Math.abs(b.ds) || Math.abs(a.ds) - Math.abs(b.ds))[0] || null;
}

// "next string up, 2 frets higher"
export function describeMove(ds, df) {
  const str = ds === 0 ? 'same string' : `${Math.abs(ds) === 1 ? 'next string' : `${Math.abs(ds)} strings`} ${ds > 0 ? 'up' : 'down'}`;
  const fr = df === 0 ? 'same fret' : `${Math.abs(df)} ${Math.abs(df) === 1 ? 'fret' : 'frets'} ${df > 0 ? 'higher' : 'lower'}`;
  return `${str}, ${fr}`;
}
