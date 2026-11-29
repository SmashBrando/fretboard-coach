import { describe, expect, it } from 'vitest';
import { fingerAt, gripFingers, handFret, positionFingers } from '../src/core/fingering.js';
import { scaleInPosition } from '../src/core/lead.js';
import { powerShape } from '../src/core/rhythm.js';
import { KEYS, SCALES, SHAPES, keyShapes, pickVoicing, voicings } from '../src/core/theory.js';
import { dimVoicing } from '../src/tools/keys-chords.js';

const X = null;
const f = frets => gripFingers({ frets });

describe('chord fingers', () => {
  it('fingers the open chords the usual way', () => {
    expect(f([X, 3, 2, 0, 1, 0])).toEqual([X, 3, 2, 0, 1, 0]); // C
    expect(f([X, 0, 2, 2, 2, 0])).toEqual([X, 0, 2, 1, 3, 0]); // A, the owner's choice
    expect(f([3, 2, 0, 0, 0, 3])).toEqual([2, 1, 0, 0, 0, 3]); // G
    expect(f([0, 2, 2, 1, 0, 0])).toEqual([0, 2, 3, 1, 0, 0]); // E
    expect(f([X, X, 0, 2, 3, 2])).toEqual([X, X, 0, 1, 3, 2]); // D
    expect(f([X, 0, 2, 2, 1, 0])).toEqual([X, 0, 2, 3, 1, 0]); // Am
    expect(f([0, 2, 2, 0, 0, 0])).toEqual([0, 2, 3, 0, 0, 0]); // Em
    expect(f([X, X, 0, 2, 3, 1])).toEqual([X, X, 0, 2, 3, 1]); // Dm
  });

  it('fingers the barre chords with finger 1 across the lowest fret', () => {
    expect(f([1, 3, 3, 2, 1, 1])).toEqual([1, 3, 4, 2, 1, 1]); // F, E shape
    expect(f([X, 2, 4, 4, 4, 2])).toEqual([X, 1, 2, 3, 4, 1]); // B, A shape
    expect(f([X, 2, 4, 4, 3, 2])).toEqual([X, 1, 3, 4, 2, 1]); // Bm, A minor shape
    expect(f([2, 4, 4, 2, 2, 2])).toEqual([1, 3, 4, 1, 1, 1]); // F#m, E minor shape
    expect(f([X, 5, 4, 2, 3, 2])).toEqual([X, 4, 3, 1, 2, 1]); // D, C shape
    expect(f([5, 4, 2, 2, 2, 5])).toEqual([3, 2, 1, 1, 1, 4]); // A, G shape
    expect(f([X, X, 2, 4, 5, 4])).toEqual([X, X, 1, 2, 4, 3]); // E, D shape
    expect(f([X, X, 2, 4, 5, 3])).toEqual([X, X, 1, 3, 4, 2]); // Em, D minor shape
  });

  it('fingers power chords and the diminished grip', () => {
    expect(gripFingers(powerShape(0, 3, 3))).toEqual([1, 3, 4, X, X, X]);
    expect(gripFingers(powerShape(1, 5, 2))).toEqual([X, 1, 3, X, X, X]);
    expect(gripFingers(dimVoicing(11))).toEqual([X, 1, 2, 4, 3, X]); // B dim x2343x
  });

  it('gives every grip in the app a playable fingering', () => {
    const grips = [];
    for (const [, key] of KEYS) {
      for (const q of ['maj', 'min']) grips.push(...Object.keys(SHAPES[q]).flatMap(n => voicings(key, q, n)), ...keyShapes(key, q));
      for (const pos of ['open', 5, 9]) grips.push(pickVoicing({ root: key, q: 'maj' }, pos), pickVoicing({ root: key, q: 'min' }, pos), dimVoicing(key, pos));
      for (let fr = 0; fr <= 12; fr++) grips.push(powerShape(0, fr, 3), powerShape(1, fr, 2));
    }
    for (const v of grips) {
      const fg = gripFingers(v);
      v.frets.forEach((fr, s) => {
        if (fr == null) expect(fg[s]).toBe(null);
        else if (fr === 0) expect(fg[s]).toBe(0);
        else expect(fg[s]).toBeGreaterThanOrEqual(1), expect(fg[s]).toBeLessThanOrEqual(4);
      });
      // A higher fret never gets a lower finger, and one finger never holds two different frets.
      const held = v.frets.map((fr, s) => ({ fr, g: fg[s] })).filter(n => n.fr > 0);
      for (const a of held) for (const b of held) {
        if (a.fr < b.fr) expect(a.g).toBeLessThan(b.g);
        if (a.g === b.g) expect(a.fr).toBe(b.fr);
      }
    }
  });
});

describe('scale fingers', () => {
  it('uses one finger per fret inside the hand position', () => {
    const notes = [{ s: 0, f: 5 }, { s: 0, f: 8 }, { s: 1, f: 5 }, { s: 1, f: 7 }, { s: 2, f: 5 }, { s: 2, f: 7 }];
    expect(handFret(notes)).toBe(5);
    const m = positionFingers(notes);
    expect(notes.map(n => m.get(`${n.s}:${n.f}`))).toEqual([1, 4, 1, 3, 1, 3]);
  });

  it('marks open strings 0 and matches fingers to frets at the nut', () => {
    const notes = [{ s: 0, f: 0 }, { s: 0, f: 1 }, { s: 0, f: 3 }, { s: 1, f: 0 }, { s: 1, f: 2 }, { s: 1, f: 3 }];
    const m = positionFingers(notes);
    expect(notes.map(n => m.get(`${n.s}:${n.f}`))).toEqual([0, 1, 3, 0, 2, 3]);
  });

  it('never puts two notes on a string under one finger, in any key, scale or position', () => {
    for (const [, key] of KEYS) for (const id of Object.keys(SCALES)) for (const pos of ['C', 'A', 'G', 'E', 'D']) for (const r2r of [true, false]) {
      const { notes } = scaleInPosition(key, id, pos, r2r);
      const base = handFret(notes);
      const m = positionFingers(notes, base);
      for (let s = 0; s < 6; s++) {
        const on = notes.filter(n => n.s === s && n.f > 0).sort((a, b) => a.f - b.f).map(n => fingerAt(m, n, base));
        if (on.length > 4) continue;
        for (let i = 1; i < on.length; i++) expect(on[i]).toBeGreaterThan(on[i - 1]);
        for (const g of on) expect(g >= 1 && g <= 4).toBe(true);
      }
    }
  });
});
