import { describe, expect, it } from 'vitest';
import { cleanNote, cleanRun } from '../src/core/store.js';

const run = { id: 'abc-123', at: 1700000000000, toolId: 'song:x1-y2', label: 'C, 2 bars', settings: { bpm: 70, sound: true, pos: 'C' }, startBpm: 60, bpm: 70, subdiv: 1, pace: 70, seconds: 42, clean: true };

describe('backup import', () => {
  it('keeps a normal run and note as they are', () => {
    expect(cleanRun(run)).toEqual(run);
    expect(cleanNote({ id: 'n-1', date: '2026-11-20', text: 'Slow down <b>', at: 5 })).toEqual({ id: 'n-1', date: '2026-11-20', text: 'Slow down <b>', at: 5 });
  });

  it('drops records whose ids or dates could carry markup', () => {
    expect(cleanRun({ ...run, id: '"><img src=x onerror=alert(1)>' })).toBe(null);
    expect(cleanRun({ ...run, toolId: '<script>' })).toBe(null);
    expect(cleanRun({ ...run, at: 'now' })).toBe(null);
    expect(cleanRun(null)).toBe(null);
    expect(cleanNote({ id: 'n-1', date: '"><script>', text: '' })).toBe(null);
    expect(cleanNote({ id: '<i>', date: '2026-11-20', text: '' })).toBe(null);
  });

  it('forces every other field to a safe type', () => {
    const r = cleanRun({ ...run, pace: '<img>', bpm: {}, seconds: NaN, clean: 'yes', label: 7, settings: { ok: 1, 'bad key': 2, obj: { a: 1 }, html: '<b>' }, extra: '<script>' });
    expect(r).toMatchObject({ pace: 0, bpm: null, seconds: 0, clean: null, label: '' });
    expect(r.settings).toEqual({ ok: 1, html: '<b>' });
    expect(r).not.toHaveProperty('extra');
  });
});
