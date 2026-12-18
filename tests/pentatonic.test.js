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

import { whatFor, wordsFor } from '../src/core/glossary.js';
import { GROUPS, stepOf, toolById } from '../src/tools/index.js';
import { pentTools } from '../src/tools/pentatonic.js';

describe('pentatonic shape tools', () => {
  it('five tools in their own list on the home screen', () => {
    expect(pentTools.map(t => t.id)).toEqual(['pent-1', 'pent-2', 'pent-3', 'pent-4', 'pent-5']);
    expect(GROUPS.find(g => g.id === 'Pentatonic Shapes')).toMatchObject({ unit: 'shape' });
    expect(stepOf(pentTools[1])).toMatchObject({ n: 2, of: 5, next: pentTools[2], unit: 'shape' });
    expect(toolById('pent-5')).toBe(pentTools[4]);
    for (const t of pentTools) { expect(whatFor(t.id)).not.toBe(''); expect(wordsFor(t.id).length).toBeGreaterThan(0); }
  });
  it('starts in A minor, shares key and mode, has no scale or position control', () => {
    const t = pentTools[0];
    expect(t.defaults).toMatchObject({ key: 9, mode: 'min', label: 'order' });
    expect(t.shared).toEqual({ id: 'pent', keys: ['key', 'mode'] });
    const c = t.controls(t.defaults);
    expect(c.map(x => x.key)).toEqual(['key', 'mode', 'label', 'sound']);
    expect(c[0].options[0]).toEqual([9, 'A']);
    expect(t.subdiv()).toBe(1);
  });
  it('plays up and back down, one note a step, and draws without a clock', () => {
    for (const t of pentTools) for (const s of [t.defaults, { ...t.defaults, mode: 'maj', label: 'finger', sound: true }, { key: 'zz', mode: null }]) {
      const rt = t.build(s, {});
      expect(rt.length).toBe(22); // 12 up, 10 back down
      expect(rt.stepOn).toBe('tick');
      const el = { clientWidth: 680, clientHeight: 400, innerHTML: '' };
      for (let i = 0; i < rt.length; i++) { rt.draw(el, i, true); expect(el.innerHTML).toContain('<svg'); expect(rt.now(i).big).toBeTruthy(); rt.sound(i, { time: 0, sub: 0 }); }
      expect(rt.strip(0)).toHaveLength(12);
    }
  });
  it('names Eb minor with flats, and blurbs do not depend on minor or major', () => {
    const t = pentTools[0];
    const keys = mode => t.controls({ ...t.defaults, mode })[0].options.map(o => o[1]);
    expect(keys('min')).toEqual(['A', 'E', 'D', 'G', 'C', 'B', 'F#', 'C#', 'G#', 'Eb', 'Bb', 'F']);
    expect(keys('maj')).toEqual(['A', 'E', 'D', 'G', 'C', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F']);
    const rt = t.build({ ...t.defaults, key: 3 }, {});
    expect([...new Set(rt.strip(0).map(c => c.main))].sort()).toEqual(['Ab', 'Bb', 'Db', 'Eb', 'Gb']);
    expect(rt.legend[0][1]).toBe('Eb, the root');
    const maj = t.build({ ...t.defaults, key: 6, mode: 'maj' }, {});
    expect(maj.legend.map(l => l[1])).toContain('Same shape as D# minor pentatonic');
    for (const x of pentTools) expect(x.blurb).not.toMatch(/root|note \d/);
  });
});
