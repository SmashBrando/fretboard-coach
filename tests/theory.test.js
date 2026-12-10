import { describe, expect, it } from 'vitest';
import { KEYS, MAJ, MAXF, OPEN, SHAPES, keyShapes, mod, positionNotes, regionOf, shapeSeq, spellIn, trimRoots, tripletSeq, upDown, voicings, triadsIn } from '../src/core/theory.js';

describe('voicings', () => {
  it('every shape of every chord has only chord tones, within the neck', () => {
    for (let root = 0; root < 12; root++) for (const q of ['maj', 'min']) {
      const tones = (q === 'min' ? [0, 3, 7] : [0, 4, 7]).map(i => mod(root + i));
      const vs = voicings(root, q);
      expect(vs.length).toBeGreaterThanOrEqual(Object.keys(SHAPES[q]).length);
      for (const v of vs) v.frets.forEach((f, s) => {
        if (f == null) return;
        expect(f).toBeGreaterThanOrEqual(0);
        expect(f).toBeLessThanOrEqual(MAXF);
        expect(tones).toContain(mod(OPEN[s] + f));
      });
    }
  });
  it('gives the standard open chords', () => {
    expect(voicings(0, 'maj', 'C')[0].frets).toEqual([null, 3, 2, 0, 1, 0]);
    expect(voicings(9, 'maj', 'A')[0].frets).toEqual([null, 0, 2, 2, 2, 0]);
    expect(voicings(7, 'maj', 'G')[0].frets).toEqual([3, 2, 0, 0, 0, 3]);
    expect(voicings(4, 'maj', 'E')[0].frets).toEqual([0, 2, 2, 1, 0, 0]);
    expect(voicings(2, 'maj', 'D')[0].frets).toEqual([null, null, 0, 2, 3, 2]);
    expect(voicings(9, 'min', 'A')[0].frets).toEqual([null, 0, 2, 2, 1, 0]);
    expect(voicings(4, 'min', 'E')[0].frets).toEqual([0, 2, 2, 0, 0, 0]);
    expect(voicings(2, 'min', 'D')[0].frets).toEqual([null, null, 0, 2, 3, 1]);
  });
});

describe('spelling', () => {
  const scale = key => MAJ.map((_, i) => spellIn(key, i)).join(' ');
  it('spells major keys with one of each letter', () => {
    expect(scale(0)).toBe('C D E F G A B');
    expect(scale(9)).toBe('A B C# D E F# G#');
    expect(scale(6)).toBe('F# G# A# B C# D# E#');
    expect(scale(1)).toBe('Db Eb F Gb Ab Bb C');
    for (const [, pc] of KEYS) expect(new Set(scale(pc).split(' ').map(n => n[0])).size).toBe(7);
  });
});

describe('scale positions', () => {
  it('rise in pitch with no repeats, in every key and position', () => {
    for (const [, key] of KEYS) for (const v of keyShapes(key)) {
      const g = regionOf(v);
      const notes = positionNotes(key, MAJ, g.from, g.to);
      expect(notes.length).toBeGreaterThan(7);
      for (let i = 1; i < notes.length; i++) expect(notes[i].midi).toBeGreaterThan(notes[i - 1].midi);
      for (const n of notes) expect(MAJ).toContain(n.iv);
      const t = trimRoots(notes);
      expect(t[0].iv).toBe(0);
      expect(t[t.length - 1].iv).toBe(0);
    }
  });
  it('up and down does not repeat the top or bottom note', () => {
    const seq = upDown([{ midi: 1 }, { midi: 2 }, { midi: 3 }, { midi: 4 }]);
    expect(seq.map(n => n.midi)).toEqual([1, 2, 3, 4, 3, 2]);
    expect(seq.map(n => n.order)).toEqual([0, 1, 2, 3, 2, 1]);
  });
});

describe('picking triplets', () => {
  it('plays fingers 1-4-2-1-3-2-4-3, lower string then high e', () => {
    const seq = tripletSeq({ strings: '4', fret: 5 });
    expect(seq.map(n => n.finger)).toEqual([1, 4, 2, 1, 3, 2, 4, 3]);
    expect(seq.map(n => n.s)).toEqual([4, 5, 4, 5, 4, 5, 4, 5]);
    expect(seq.map(n => n.f)).toEqual([5, 8, 6, 5, 7, 6, 8, 7]);
    expect(seq.map(n => n.down)).toEqual([true, false, true, false, true, false, true, false]);
  });
  it('walks B, G, D, A, low E when set to all strings', () => {
    const seq = tripletSeq({ strings: 'all', fret: 3, reps: 2 });
    expect(seq.length).toBe(5 * 2 * 8);
    expect([...new Set(seq.map(n => n.pairS))]).toEqual([4, 3, 2, 1, 0]);
  });
});

describe('shape changes', () => {
  it('goes up the neck and back without repeating the ends', () => {
    const { order, seq } = shapeSeq(0, 'maj');
    expect(order.map(v => v.shape)).toEqual(['C', 'A', 'G', 'E', 'D']);
    expect(seq).toEqual([0, 1, 2, 3, 4, 3, 2, 1]);
  });
});

describe('note spelling', async () => {
  const { noteName, spellFrom, chordRoot, SCALES } = await import('../src/core/theory.js');
  const scale = (key, id) => SCALES[id].ints.map(iv => noteName(key + SCALES[id].rel + iv, key)).join(' ');
  it('spells scales by letter, with no letter used twice in a major scale', () => {
    expect(scale(6, 'major')).toBe('F# G# A# B C# D# E#');
    expect(scale(0, 'major')).toBe('C D E F G A B');
    expect(scale(5, 'major')).toBe('F G A Bb C D E');
    for (const [, key] of KEYS) expect(new Set(scale(key, 'major').split(' ').map(n => n[0])).size).toBe(7);
  });
  it('writes the blue note as a flat 5th', () => {
    expect(scale(0, 'blues')).toBe('A C D Eb E G');
    expect(scale(7, 'blues')).toBe('E G A Bb B D');
    expect(scale(2, 'blues')).toBe('B D E F F# A');
  });
  it('spells chord notes from the chord root', () => {
    const chord = (pc, q) => (q === 'min' ? [0, 3, 7] : [0, 4, 7]).map(iv => spellFrom(chordRoot(pc, q), iv)).join(' ');
    expect(chord(0, 'min')).toBe('C Eb G');
    expect(chord(7, 'min')).toBe('G Bb D');
    expect(chord(1, 'min')).toBe('C# E G#');
    expect(chord(8, 'min')).toBe('G# B D#');
    expect(chord(1, 'maj')).toBe('Db F Ab');
    expect(chord(6, 'maj')).toBe('F# A# C#');
    expect(chord(4, 'maj')).toBe('E G# B');
    for (let pc = 0; pc < 12; pc++) for (const q of ['maj', 'min']) expect(new Set(chord(pc, q).split(' ').map(n => n[0])).size).toBe(3);
  });
});

describe('triads inside a shape', () => {
  it('finds root position and both inversions in the open chords', () => {
    const of = (root, shape) => triadsIn(voicings(root, 'maj', shape)[0]).map(t => [t.strings.join(''), t.inv]);
    expect(of(0, 'C')).toEqual([['123', 0], ['234', 1], ['345', 2]]);
    expect(of(9, 'A')).toEqual([['234', 2], ['345', 0]]);
    expect(of(7, 'G')).toEqual([['012', 0], ['123', 1], ['234', 2]]);
    expect(of(4, 'E')).toEqual([['123', 2], ['234', 0], ['345', 1]]);
    expect(of(2, 'D')).toEqual([['345', 2]]);
  });
  it('gives every shape in every key at least one triad of three different notes', () => {
    for (const [, key] of KEYS) for (const q of ['maj', 'min']) for (const v of keyShapes(key, q)) {
      const ts = triadsIn(v);
      expect(ts.length).toBeGreaterThan(0);
      for (const t of ts) {
        expect(t.frets.filter(f => f != null).length).toBe(3);
        expect([...t.ivs].sort((a, b) => a - b)).toEqual(q === 'min' ? [0, 3, 7] : [0, 4, 7]);
      }
    }
  });
});
