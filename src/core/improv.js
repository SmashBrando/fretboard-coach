// Makes up a short solo that fits a backing track's chords, for the Backing Tracks screen.
// Pure functions: no DOM, no sound.
//
// How it is put together, so the result sounds like phrases and not like dice:
//  - It only uses the notes of the track's scale in one position on the top four strings.
//  - Each bar has eight slots (eighth notes). A bar's rhythm comes from a small set of
//    patterns. Bars 1 and 3 of every four share a pattern and bar 4 ends on a long note,
//    so there is a phrase, the phrase again, and an ending.
//  - The first note of a bar, the first note after a chord change inside a bar, and the long
//    note that ends a bar are always notes of the chord being played. The notes between
//    walk up or down the scale.
//  - The very last note is a note of the last chord: the root of the scale when that fits.
//  - Then hammer-ons, pull-offs, slides and whole-step bends are added where the fingers allow.
// The same seed always gives the same solo.

import { chordLine } from './backing.js';
import { scaleInPosition } from './lead.js';
import { FLAT, SHARP, keyShapes, mod } from './theory.js';

export const SLOTS = 8; // eighth notes in a bar

// "F#m7", "A/C#", "GMaj9#11" to { name, root, type, pcs }. type is one of the chord
// finder's types (core/chords.js), the nearest one when the written chord is fancier.
export function parseChord(text) {
  const m = String(text).replace(/[()]/g, '').match(/^([A-G][#b]?)([^/]*)/);
  if (!m) return null;
  const root = Math.max(SHARP.indexOf(m[1]), FLAT.indexOf(m[1]));
  const q = m[2];
  const maj7 = /maj/i.test(q);
  const minor = /^m(?!aj)/.test(q);
  const seven = !maj7 && /7|9/.test(q);
  const type = q === '5' ? '5' : maj7 ? 'maj7' : minor ? (seven ? 'm7' : 'min') : seven ? '7' : /sus4/.test(q) ? 'sus4' : /sus2/.test(q) ? 'sus2' : 'maj';
  const ints = type === '5' ? [0, 7] : [0, minor ? 3 : 4, 7, ...(seven ? [10] : []), ...(maj7 ? [11] : [])];
  return { name: String(text).replace(/[()]/g, ''), root, type, pcs: ints.map(i => mod(root + i)) };
}

// Every different chord a track uses, in the order they first appear.
export function trackChords(track) {
  const seen = new Map();
  for (const [, ...lines] of track.progression) for (const line of lines) for (const bar of chordLine(line).bars) for (const word of bar.split(' ')) {
    const c = parseChord(word);
    if (c && !seen.has(`${c.root}:${c.type}`)) seen.set(`${c.root}:${c.type}`, c);
  }
  return [...seen.values()];
}

// The bars to solo over: the track's sections one after another, each line once, repeated
// until there are about 16 bars. A 12-bar blues stays 12. Each bar is { chords, section }.
// A track with no chords listed gets 16 bars of its home chord.
export function songBars(track) {
  const cycle = [];
  for (const [label, ...lines] of track.progression) lines.forEach((line, li) => chordLine(line).bars.forEach((bar, bi) => {
    const chords = bar.split(' ').map(parseChord).filter(Boolean);
    if (chords.length) cycle.push({ chords: chords.slice(0, 2), section: li === 0 && bi === 0 ? label : '' });
  }));
  if (!cycle.length) {
    const home = parseChord(track.root + (track.kind === 'minor' ? 'm' : ''));
    return home ? Array.from({ length: 16 }, () => ({ chords: [home], section: '' })) : [];
  }
  const n = cycle.length >= 12 ? Math.min(16, cycle.length) : Math.floor(16 / cycle.length) * cycle.length;
  return Array.from({ length: n }, (_, i) => cycle[i % cycle.length]);
}

// The position to solo in when none is chosen: the one with the scale's root as its lowest
// note on the 6th string (the box most players learn first), away from the open strings if possible.
export function soloPosition({ id, key }) {
  const shapes = keyShapes(key);
  const rootLow = shapes.map((v, i) => {
    const low = scaleInPosition(key, id, v.shape).notes[0];
    return low && low.s === 0 && low.iv === 0 ? { i, f: low.f } : null;
  }).filter(Boolean);
  const pick = rootLow.find(p => p.f > 0) || rootLow[0];
  return pick ? pick.i : Math.min(1, shapes.length - 1);
}

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Which slots of a bar get a note. Phrases, and ways to end one on a long note.
const PHRASES = [[0, 2, 3, 4], [0, 1, 2, 4], [0, 3, 4, 6], [1, 2, 3, 4, 6], [0, 2, 4, 5, 6], [0, 1, 2, 3, 4], [2, 3, 4, 6, 7], [0, 2, 3, 6]];
const ENDINGS = [[0], [0, 2], [0, 1, 2], [0, 3]];

// scale: { id, key } (one of a track's scales). pos: 0 to 4, lowest position first.
// Gives { bars: [{ chords, section, notes: [{ slot, s, f, tech, bend }] }], pos }.
// tech is how the note is reached from the one before: 'h' hammer-on, 'p' pull-off,
// '/' slide up, '\\' slide down. bend: true means push the string up until it sounds two frets higher.
export function makeSolo(track, scale, pos, seed = 1) {
  const bars = songBars(track);
  const shapes = keyShapes(scale.key);
  const p = Math.max(0, Math.min(shapes.length - 1, pos == null ? soloPosition(scale) : +pos || 0));
  const every = scaleInPosition(scale.key, scale.id, shapes[p].shape).notes;
  const top = every.filter(n => n.s >= 2);
  const pool = top.length >= 6 ? top : every;
  const rand = rng(seed);
  const one = arr => arr[Math.floor(rand() * arr.length)];
  if (!bars.length || !pool.length) return { bars: [], pos: p };

  // The nearest note in the pool that passes `ok`, looking outwards from i, in direction dir first.
  const nearest = (i, ok, dir, notHere = false) => {
    for (let d = notHere ? 1 : 0; d < pool.length; d++) {
      for (const j of dir > 0 ? [i + d, i - d] : [i - d, i + d]) if (j >= 0 && j < pool.length && ok(pool[j])) return j;
    }
    return -1;
  };

  let i = Math.floor(pool.length * (0.35 + rand() * 0.4));
  let dir = rand() < 0.5 ? 1 : -1;
  let phrases = [];
  const out = bars.map((bar, b) => {
    if (b % 8 === 0) phrases = [one(PHRASES), one(PHRASES)];
    const lastBar = b === bars.length - 1;
    const slots = lastBar || b % 4 === 3 ? one(ENDINGS) : phrases[b % 4 === 1 ? 1 : 0];
    const notes = slots.map((slot, k) => {
      const chord = bar.chords.length > 1 && slot >= SLOTS / 2 ? bar.chords[1] : bar.chords[0];
      const first = k === 0;
      const last = k === slots.length - 1;
      const change = bar.chords.length > 1 && slot >= SLOTS / 2 && (k === 0 || slots[k - 1] < SLOTS / 2);
      if (lastBar && last) {
        // End on the root of the scale if the last chord has it, or else on a note of that chord.
        let j = nearest(i, n => n.iv === 0 && chord.pcs.includes(mod(n.midi)), dir);
        if (j < 0) j = nearest(i, n => chord.pcs.includes(mod(n.midi)), dir);
        if (j < 0) j = nearest(i, n => n.iv === 0, dir);
        if (j >= 0) i = j;
      } else if (first || last || change) {
        // A chord note. Now and then stay put; mostly move to a new one.
        let j = nearest(i, n => chord.pcs.includes(mod(n.midi)), dir, rand() < 0.7);
        if (j < 0) j = nearest(i, n => chord.pcs.includes(mod(n.midi)), dir);
        if (j < 0) j = nearest(i, n => n.iv === 0, dir);
        if (j >= 0) i = j;
      } else {
        if (rand() < 0.25) dir = -dir;
        let j = i + dir * (rand() < 0.2 ? 2 : 1);
        if (j < 0 || j >= pool.length) { dir = -dir; j = i + dir; }
        i = Math.max(0, Math.min(pool.length - 1, j));
      }
      return { slot, s: pool[i].s, f: pool[i].f, midi: pool[i].midi, tech: '', bend: false };
    });
    return { chords: bar.chords, section: bar.section, notes };
  });

  // Hammer-ons, pull-offs, slides and bends, at most two to a bar.
  for (const bar of out) {
    let used = 0;
    bar.notes.forEach((n, k) => {
      const prev = bar.notes[k - 1];
      const next = bar.notes[k + 1];
      const gap = (next ? next.slot : SLOTS) - n.slot;
      if (used >= 2) return;
      if (prev && n.slot === prev.slot + 1 && prev.s === n.s && prev.f !== n.f && !prev.bend && rand() < 0.5) {
        const far = Math.abs(n.f - prev.f) > 3 || rand() < 0.2;
        n.tech = n.f > prev.f ? (far ? '/' : 'h') : (far ? '\\' : 'p');
        used++;
        return;
      }
      // A long note on a thin string: fret the scale note two frets below it and bend up to it.
      const below = pool.find(x => x.s === n.s && x.f === n.f - 2);
      if (gap >= 2 && n.s >= 3 && below && below.f >= 4 && !n.tech && rand() < 0.4) {
        n.f = below.f;
        n.bend = true;
        used++;
      }
    });
  }
  return { bars: out, pos: p };
}
