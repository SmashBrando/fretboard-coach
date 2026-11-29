import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/core/audio.js', () => ({ pluck: vi.fn(), strum: vi.fn() }));

import { pluck, strum } from '../src/core/audio.js';
import { TUNES, layoutTune, openSpot, parseChord } from '../src/core/tunes.js';
import { OPEN, pickVoicing } from '../src/core/theory.js';
import { tuneTool } from '../src/tools/tune.js';

describe('built-in songs', () => {
  it('every bar adds up, and every note sits in the open position', () => {
    for (const tune of TUNES) {
      const t = layoutTune(tune);
      expect(t.length).toBe(tune.bars.length * tune.beats * 2);
      expect(t.at).toHaveLength(t.length);
      for (const n of t.notes) {
        expect(OPEN[n.s] + n.f).toBe(n.midi);
        expect(n.f).toBeLessThanOrEqual(3);
      }
      for (const c of t.chords) expect(pickVoicing(c, 'open')).toBeTruthy();
    }
  });

  it('stays in the key of C and ends on C', () => {
    for (const tune of TUNES) {
      const t = layoutTune(tune);
      for (const n of t.notes) expect([0, 2, 4, 5, 7, 9, 11]).toContain(n.midi % 12);
      expect(t.notes.at(-1).midi % 12).toBe(0);
      expect(t.chords.at(-1).name).toBe('C');
      for (const c of t.chords) expect(['C', 'F', 'G']).toContain(c.name);
    }
  });

  it('reads notes, rests and chords', () => {
    expect(openSpot(64)).toEqual({ s: 5, f: 0 });
    expect(openSpot(48)).toEqual({ s: 1, f: 3 });
    expect(parseChord('Am')).toEqual({ name: 'Am', root: 9, q: 'min' });
    const t = layoutTune({ id: 'x', beats: 4, bars: [['r:2 C4:2 E4:3 F4:1', 'G C']] });
    expect(t.at).toEqual([-1, -1, 0, 0, 1, 1, 1, 2]);
    expect(t.chords.map(c => [c.name, c.start])).toEqual([['G', 0], ['C', 4]]);
    expect(() => layoutTune({ id: 'x', beats: 4, bars: [['C4:2', 'C']] })).toThrow(/adds up/);
    expect(() => layoutTune({ id: 'x', beats: 4, bars: [['C6:8', 'C']] })).toThrow(/open position/);
  });

  it('plays as a tool: one pluck per note, a strum per chord, nothing undefined on screen', () => {
    for (const tune of TUNES) {
      const tool = tuneTool(tune);
      const t = layoutTune(tune);
      const s = { ...tool.defaults, bpm: 70, sound: true };
      const rt = tool.build(s, {});
      pluck.mockClear(); strum.mockClear();
      const el = { clientWidth: 800, clientHeight: 400, innerHTML: '' };
      for (let i = 0; i < rt.length; i++) {
        rt.sound(i, { time: i, sub: i % 2 });
        const now = rt.now(i);
        expect(`${now.big}${now.line}${now.sub}`).not.toMatch(/undefined|NaN/);
        for (const c of rt.strip(i)) expect(`${c.top}${c.main}${c.bottom}`).not.toMatch(/undefined|NaN/);
        rt.draw(el, i, i % 3 === 0);
      }
      expect(pluck).toHaveBeenCalledTimes(t.notes.length);
      expect(strum).toHaveBeenCalledTimes(t.chords.length);
      expect(tool.controls(s).length).toBeLessThanOrEqual(6);
      expect(tool.subdiv(s)).toBe(2);
      expect(tool.beats(s)).toBe(tune.beats);
    }
    const quiet = tuneTool(TUNES[0]).build({ label: 'finger', chords: false, sound: false }, {});
    pluck.mockClear(); strum.mockClear();
    quiet.sound(0, { time: 0 });
    expect(pluck).not.toHaveBeenCalled();
    expect(strum).not.toHaveBeenCalled();
  });

  it('opens Ode to Joy on the right notes', () => {
    const t = layoutTune(TUNES[0]);
    expect(t.notes.slice(0, 8).map(n => n.midi)).toEqual([64, 64, 65, 67, 67, 65, 64, 62]);
  });
});

describe('Amazing Grace', () => {
  it('is 16 bars, and its third line starts high and falls like the first', () => {
    const tune = TUNES.find(x => x.id === 'amazing-grace');
    expect(tune.bars).toHaveLength(16);
    const t = layoutTune(tune);
    const line = bar => t.notes.filter(n => n.bar === bar).map(n => n.midi);
    expect(line(9)).toEqual([67, 64, 60]); // once (G), was (E C)
    expect(line(10)).toEqual([64, 62]); // lost (E), but (D)
    expect(line(11)).toEqual([60, 57]); // now (C), am (A)
    expect(line(12)).toEqual([55, 55]); // found (G), was (G)
  });
});
