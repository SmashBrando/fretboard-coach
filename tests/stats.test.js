import { describe, expect, it } from 'vitest';
import { fmtDuration, streak, toolStats, weekMinutes } from '../src/core/stats.js';

const day = n => new Date(2026, 10, n, 18, 0).getTime();
const now = day(21);
const runs = [
  { toolId: 'a', at: day(17), pace: 80, bpm: 80, seconds: 300, clean: true },
  { toolId: 'a', at: day(19), pace: 96, bpm: 96, seconds: 240, clean: false },
  { toolId: 'a', at: day(20), pace: 88, bpm: 88, seconds: 360, clean: true },
  { toolId: 'b', at: day(21), pace: 60, bpm: 60, seconds: 120, clean: null },
];

describe('practice log', () => {
  it('finds the best clean run, not the fastest run', () => {
    const st = toolStats(runs, 'a', now);
    expect(st.best.bpm).toBe(88);
    expect(st.count).toBe(3);
    expect(st.trend).toBe(1);
    expect(st.daysSince).toBe(1);
  });
  it('handles a drill with no runs', () => {
    expect(toolStats(runs, 'zzz', now)).toMatchObject({ count: 0, best: null, daysSince: null });
  });
  it('totals minutes per day for the last 7 days', () => {
    const w = weekMinutes(runs, now);
    expect(w.length).toBe(7);
    expect(w[6]).toMatchObject({ minutes: 2, today: true });
    expect(w[5].minutes).toBe(6);
    expect(w[2].minutes).toBe(5);
  });
  it('counts days in a row', () => {
    expect(streak(runs, now)).toBe(3);
    expect(streak([], now)).toBe(0);
  });
  it('formats durations', () => {
    expect([fmtDuration(42), fmtDuration(120), fmtDuration(135)]).toEqual(['42 sec', '2 min', '2 min 15 sec']);
  });
});
