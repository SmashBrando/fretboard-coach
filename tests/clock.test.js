import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/core/audio.js', () => ({ audioTime: () => 0, click: () => {}, ensureAudio: () => {} }));
const { advance } = await import('../src/core/clock.js');

const run = (opts, seconds, startTick = 0) => {
  const pos = { tick: startTick, time: 0, bpm: opts.bpm, sinceStep: 0 };
  const out = [];
  // Call in small slices, the way the real scheduler does.
  for (let t = 0.1; t <= seconds; t += 0.025) out.push(...advance(pos, t, opts));
  return out;
};

describe('clock', () => {
  it('keeps ticks perfectly even at 200 BPM with 4 notes per click', () => {
    const evs = run({ bpm: 200, subdiv: 4 }, 30);
    const gap = 60 / (200 * 4);
    for (let i = 1; i < evs.length; i++) expect(evs[i].time - evs[i - 1].time).toBeCloseTo(gap, 9);
    expect(evs.length).toBeGreaterThan(390);
  });
  it('numbers subdivisions, beats and bars', () => {
    const evs = run({ bpm: 120, subdiv: 3 }, 5);
    expect(evs.slice(0, 4).map(e => [e.sub, e.beat, e.bar])).toEqual([[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0]]);
    expect(evs[12]).toMatchObject({ sub: 0, beat: 0, bar: 1 });
  });
  it('counts in with negative ticks and lands on beat 1 of bar 1', () => {
    const evs = run({ bpm: 120, subdiv: 2 }, 6, -2 * 4 * 2);
    expect(evs[0]).toMatchObject({ countIn: true, sub: 0, beat: 0 });
    const first = evs.find(e => !e.countIn);
    expect(first).toMatchObject({ tick: 0, sub: 0, beat: 0, bar: 0 });
    expect(evs.indexOf(first)).toBe(16);
  });
  it('speeds up every 5 bars when asked to', () => {
    const evs = run({ bpm: 80, subdiv: 1, auto: { inc: 5, bars: 5, max: 160 } }, 60);
    const at = bar => evs.find(e => e.bar === bar && e.beat === 0).bpm;
    expect([at(0), at(4), at(5), at(9), at(10), at(15)]).toEqual([80, 80, 85, 85, 90, 95]);
  });
  it('picks up a tempo change made while running', () => {
    const pos = { tick: 0, time: 0, bpm: 60, sinceStep: 0 };
    const a = advance(pos, 2.5, { bpm: 60, subdiv: 1 });
    pos.bpm = 120; // what clock.setBpm does
    const b = advance(pos, 5, { bpm: 60, subdiv: 1 });
    expect(a[2].time - a[1].time).toBeCloseTo(1, 9);
    expect(b[2].time - b[1].time).toBeCloseTo(0.5, 9);
    expect(b[1].tick).toBe(a[a.length - 1].tick + 2);
  });
  it('speeds up every N bars and stops at the target', () => {
    const evs = run({ bpm: 100, subdiv: 1, auto: { inc: 10, bars: 2, max: 120 } }, 40);
    const at = bar => evs.find(e => e.bar === bar && e.beat === 0).bpm;
    expect([at(0), at(1), at(2), at(3), at(4), at(8)]).toEqual([100, 100, 110, 110, 120, 120]);
  });
});
