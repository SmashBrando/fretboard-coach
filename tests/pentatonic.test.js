import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/core/audio.js', () => ({
  pluck: vi.fn(), strum: vi.fn(), chuck: vi.fn(), tone: vi.fn(), click: vi.fn(), ensureAudio: vi.fn(), audioTime: () => 0,
}));

import { pentShape } from '../src/core/theory.js';

const frets = sh => [0, 1, 2, 3, 4, 5].map(s => sh.notes.filter(x => x.s === s).map(x => x.f));

describe('pentShape', () => {
  it('A minor gives the five standard boxes', () => {
    expect(frets(pentShape(9, 'min', 1))).toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
    expect(frets(pentShape(9, 'min', 2))).toEqual([[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]]);
    expect(frets(pentShape(9, 'min', 3))).toEqual([[10, 12], [10, 12], [10, 12], [9, 12], [10, 13], [10, 12]]);
    expect(frets(pentShape(9, 'min', 4))).toEqual([[12, 15], [12, 15], [12, 14], [12, 14], [13, 15], [12, 15]]);
    expect(frets(pentShape(9, 'min', 5))).toEqual([[3, 5], [3, 5], [2, 5], [2, 5], [3, 5], [3, 5]]);
  });
  it('every key, mode and shape is two notes a string, rising, inside frets 0 to 15', () => {
    for (let key = 0; key < 12; key++) for (const mode of ['min', 'maj']) for (let n = 1; n <= 5; n++) {
      const sh = pentShape(key, mode, n);
      expect(frets(sh).every(f => f.length === 2)).toBe(true);
      expect(sh.notes.every((x, i) => i === 0 || x.midi > sh.notes[i - 1].midi)).toBe(true);
      expect(sh.from).toBeGreaterThanOrEqual(0);
      expect(sh.to).toBeLessThanOrEqual(15);
      const ints = mode === 'maj' ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10];
      expect(sh.notes.every(x => ints.includes(x.iv))).toBe(true);
    }
  });
  it('C major is the same frets as A minor, with C as the root', () => {
    for (let n = 1; n <= 5; n++) expect(frets(pentShape(0, 'maj', n))).toEqual(frets(pentShape(9, 'min', n)));
    expect(pentShape(0, 'maj', 1).root).toBe(0);
    expect(pentShape(9, 'min', 1).notes[0].iv).toBe(0);
  });
  it('bad input falls back, never throws', () => {
    expect(frets(pentShape(9, 'x', 9))).toEqual(frets(pentShape(9, 'min', 5)));
    expect(frets(pentShape(NaN, undefined, 0))).toEqual(frets(pentShape(0, 'min', 1)));
  });
});
