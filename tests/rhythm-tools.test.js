import { afterEach, describe, expect, it, vi } from 'vitest';
import { BARRE_CHORDS, OPEN_CHORDS, STRUM_PRESETS, cycleSlot, gripDots, namedChord, nearestPower, powerChord, powerSeq, powerShape, strumPattern, strumSlots, strumStroke, strumText } from '../src/core/rhythm.js';
import { COMMON, MAXF, OPEN, PROGS, mod } from '../src/core/theory.js';
import chordChanges from '../src/tools/chord-changes.js';
import chordProgressions from '../src/tools/chord-progressions.js';
import powerChords from '../src/tools/power-chords.js';
import strumming from '../src/tools/strumming.js';

afterEach(() => { vi.useRealTimers(); });

describe('power chord shapes', () => {
  it('names the root correctly on both strings for all 12 notes', () => {
    // Fret of each note on the 6th and 5th strings, written out by hand.
    const sixth = { E: 0, F: 1, 'F#': 2, G: 3, Ab: 4, A: 5, Bb: 6, B: 7, C: 8, 'C#': 9, D: 10, Eb: 11 };
    const fifth = { A: 0, Bb: 1, B: 2, C: 3, 'C#': 4, D: 5, Eb: 6, E: 7, F: 8, 'F#': 9, G: 10, Ab: 11 };
    for (let pc = 0; pc < 12; pc++) {
      const n = COMMON[pc];
      const a = powerChord(pc, 0), b = powerChord(pc, 1);
      expect(a.name).toBe(`${n}5`);
      expect(b.name).toBe(`${n}5`);
      expect(a.fret).toBe(sixth[n]);
      expect(b.fret).toBe(fifth[n]);
      expect(a.root).toBe(pc);
      expect(b.root).toBe(pc);
      expect(a.frets).toEqual([sixth[n], sixth[n] + 2, sixth[n] + 2, null, null, null]);
      expect(b.frets).toEqual([null, fifth[n], fifth[n] + 2, fifth[n] + 2, null, null]);
    }
  });

  it('is root, 5th and octave, or just root and 5th with 2 notes', () => {
    for (const string of [0, 1]) for (let fret = 0; fret <= 12; fret++) {
      const three = powerShape(string, fret, 3), two = powerShape(string, fret, 2);
      const ivs = v => v.frets.map((f, s) => (f == null ? null : mod(OPEN[s] + f - v.root))).filter(x => x != null);
      expect(ivs(three)).toEqual([0, 7, 0]);
      expect(ivs(two)).toEqual([0, 7]);
      expect(gripDots(three).map(d => d.text)).toEqual(['R', '5', 'R']);
    }
  });

  it('finds the nearest shape on either string', () => {
    expect(nearestPower(7, 0)).toMatchObject({ string: 0, fret: 3, name: 'G5' });
    expect(nearestPower(0, 0)).toMatchObject({ string: 1, fret: 3, name: 'C5' });
    expect(nearestPower(4, 12)).toMatchObject({ string: 0, fret: 12, name: 'E5' });
  });

  it('builds sequences that stay on the neck for every root, string and size', () => {
    for (const seq of ['one', 'updown', '145']) for (let root = 0; root < 12; root++) for (const string of [6, 5, 'mix']) for (const notes of [2, 3]) {
      const list = powerSeq({ seq, root, string, notes });
      expect(list.length).toBeGreaterThan(0);
      for (const v of list) {
        expect(v.fret).toBeGreaterThanOrEqual(0);
        expect(v.max).toBeLessThanOrEqual(MAXF);
        expect(v.frets.filter(f => f != null)).toHaveLength(notes);
        if (string !== 'mix') expect(v.string).toBe(string === 6 ? 0 : 1);
      }
      expect(list[0].root).toBe(root);
    }
  });

  it('plays I, IV, V, IV with the right names', () => {
    expect(powerSeq({ seq: '145', root: 7, string: 'mix' }).map(v => [v.name, v.string, v.fret])).toEqual([['G5', 0, 3], ['C5', 1, 3], ['D5', 1, 5], ['C5', 1, 3]]);
    expect(powerSeq({ seq: '145', root: 6, string: 6 }).map(v => v.name)).toEqual(['F#5', 'B5', 'C#5', 'B5']);
    expect(powerSeq({ seq: 'updown', root: 7, string: 6 }).map(v => v.name)).toEqual(['G5', 'A5', 'B5', 'C5', 'D5', 'C5', 'B5', 'A5']);
  });
});

describe('strumming patterns', () => {
  it('presets are 8 valid slots', () => {
    for (const p of STRUM_PRESETS) expect(p.slots).toMatch(/^[DUX-]{8}$/);
    expect(strumPattern({ preset: 'ddu' })).toBe('D-DU-UDU');
    expect(strumPattern({ preset: 'custom', custom: 'DUXU' })).toBe('DUXUD-D-');
    expect(strumPattern({ preset: 'custom', custom: null })).toMatch(/^[DUX-]{8}$/);
    expect(strumSlots('zzzzzzzzzzzz')).toBe('D-D-D-D-');
    expect(strumText('D-DU-UDU')).toBe('D . D U . U D U');
  });

  it('tapping a slot cycles through all four values and comes back', () => {
    for (let i = 0; i < 8; i++) {
      let p = 'DUDUDUDU';
      const seen = new Set();
      for (let k = 0; k < 4; k++) { seen.add(p[i]); p = cycleSlot(p, i); expect(p).toHaveLength(8); }
      expect(seen.size).toBe(4);
      expect(p).toBe('DUDUDUDU');
    }
    expect(cycleSlot('D-D-D-D-', 99)).toBe('D-D-D-D-');
  });

  it('misses and mutes keep the hand direction of their slot', () => {
    expect(strumStroke('-', 0)).toMatchObject({ kind: 'miss', dir: 'down' });
    expect(strumStroke('-', 1)).toMatchObject({ kind: 'miss', dir: 'up' });
    expect(strumStroke('X', 3)).toMatchObject({ kind: 'mute', dir: 'up' });
    expect(strumStroke('D', 1)).toMatchObject({ kind: 'down', dir: 'down' });
    expect(strumStroke('U', 0)).toMatchObject({ kind: 'up', dir: 'up' });
  });
});

describe('named chords', () => {
  it('open chords use the usual open grips', () => {
    const x = null;
    const want = { G: [3, 2, 0, 0, 0, 3], C: [x, 3, 2, 0, 1, 0], D: [x, x, 0, 2, 3, 2], Em: [0, 2, 2, 0, 0, 0], Am: [x, 0, 2, 2, 1, 0], E: [0, 2, 2, 1, 0, 0], A: [x, 0, 2, 2, 2, 0], Dm: [x, x, 0, 2, 3, 1] };
    for (const c of OPEN_CHORDS) expect(namedChord(c.name).v.frets, c.name).toEqual(want[c.name]);
  });
  it('barre chords sit low on the neck', () => {
    const x = null;
    const want = { F: [1, 3, 3, 2, 1, 1], Bm: [x, 2, 4, 4, 3, 2], 'F#m': [2, 4, 4, 2, 2, 2], B: [x, 2, 4, 4, 4, 2] };
    for (const c of BARRE_CHORDS) expect(namedChord(c.name).v.frets, c.name).toEqual(want[c.name]);
    expect(namedChord('nope').name).toBe('G');
  });
});

/* ---------- smoke tests: run each tool the way the stage does ---------- */

function fakeApi(tool, settings, log = []) {
  const api = {
    sets: [],
    logged: log,
    redraws: 0,
    toast: () => {},
    redraw: () => { api.redraws++; },
    setStep: () => {},
    set: (k, v) => { api.sets.push([k, v]); settings[k] = v; },
    log: run => { log.push(run); return run; },
    best: () => log.reduce((m, r) => (!m || r.pace > m.pace ? r : m), null),
  };
  return api;
}
const fakeEl = () => ({ clientWidth: 680, clientHeight: 440, innerHTML: '' });
const settingsFor = (tool, extra = {}) => ({ ...tool.defaults, bpm: 70, sound: true, auto: false, ...extra });

function exercise(tool, extra, actions = []) {
  const s = settingsFor(tool, extra);
  const api = fakeApi(tool, s);
  const rt = tool.build(s, api);
  const steps = rt.length ? [0, 1, 2, rt.length - 1, rt.length] : [0];
  for (const i of steps) {
    const idx = rt.length ? i % rt.length : 0;
    for (const live of [true, false]) {
      const el = fakeEl();
      rt.draw(el, idx, live);
      expect(el.innerHTML.length).toBeGreaterThan(50);
      expect(el.innerHTML).not.toMatch(/undefined|NaN|—/);
    }
    const now = rt.now(idx);
    if (now) expect(JSON.stringify(now)).not.toMatch(/undefined|NaN|—/);
    const strip = rt.strip?.(idx) ?? [];
    if (strip.length) expect(strip.filter(c => c.on)).toHaveLength(1);
    expect(JSON.stringify(strip)).not.toMatch(/undefined|NaN/);
    rt.sound?.(idx, { time: 0, sub: 0, beat: 0, bar: 0, tick: idx, bpm: 70 });
    rt.sound?.(idx, { time: undefined, sub: 0, beat: 0, bar: 0, tick: idx });
  }
  for (const [name, value] of actions) rt.act?.(name, value, null);
  rt.tap?.(60);
  const el = fakeEl();
  rt.draw(el, 0, false);
  expect(el.innerHTML).not.toBe('');
  const controls = tool.controls(s);
  expect(controls.length).toBeGreaterThan(0);
  expect(controls.length).toBeLessThanOrEqual(6);
  for (const c of controls) if (c.options) expect(c.options.map(o => String(o[0]))).toContain(String(s[c.key]));
  expect(tool.describe(s)).not.toMatch(/undefined|NaN|—/);
  if (tool.pace) expect(tool.pace(s, 70)).toBe(70);
  rt.destroy?.();
  return { rt, api, s };
}

describe('tool objects', () => {
  it('have the fields the stage and home screen need', () => {
    const ids = { 'chord-progressions': chordProgressions, 'power-chords': powerChords, strumming, 'chord-changes': chordChanges };
    for (const [id, tool] of Object.entries(ids)) {
      expect(tool.id).toBe(id);
      expect(['Drills', 'Chords', 'Chord progressions']).toContain(tool.group);
      expect(tool.title && tool.blurb && tool.paceUnit).toBeTruthy();
      expect(tool.tips.length).toBeGreaterThan(0);
      expect(JSON.stringify([tool.title, tool.blurb, tool.tips])).not.toMatch(/—/);
    }
  });
});

describe('chord progressions tool', () => {
  it('runs every key, progression, position and chord type', () => {
    for (const key of [0, 1, 6, 7, 10]) for (let prog = 0; prog < PROGS.length; prog++) for (const pos of ['open', 3, 5, 7, 9, 12]) for (const type of ['full', 'power']) {
      const { rt } = exercise(chordProgressions, { key, prog, pos, type });
      expect(rt.stepOn).toBe('bar');
      expect(rt.length).toBe(PROGS[prog].degs.length);
    }
  });
  it('describes itself and shows the chords of the key', () => {
    expect(chordProgressions.describe(settingsFor(chordProgressions))).toBe('Key of G, I V vi IV, open chords');
    expect(chordProgressions.describe(settingsFor(chordProgressions, { type: 'power' }))).toBe('Key of G, I V vi IV, power chords');
    expect(chordProgressions.describe(settingsFor(chordProgressions, { pos: 5 }))).toBe('Key of G, I V vi IV, around fret 5');
    const rt = chordProgressions.build(settingsFor(chordProgressions), fakeApi());
    expect(rt.strip(2).map(c => c.main)).toEqual(['G', 'D', 'Em', 'C']);
    expect(rt.now(0).big).toBe('G');
    expect(rt.now(3).sub).toContain('Next is G');
    const power = chordProgressions.build(settingsFor(chordProgressions, { type: 'power' }), fakeApi());
    expect(power.strip(0).map(c => c.main)).toEqual(['G5', 'D5', 'E5', 'C5']);
  });
});

describe('power chords tool', () => {
  it('runs every sequence, root, string and size', () => {
    for (const seq of ['one', 'updown', '145']) for (let root = 0; root < 12; root++) for (const string of [6, 5, 'mix']) for (const notes of [2, 3]) {
      const { rt } = exercise(powerChords, { seq, root, string, notes });
      expect(rt.stepOn).toBe('bar');
    }
  });
  it('shows the chord name large and includes the muting tip', () => {
    const rt = powerChords.build(settingsFor(powerChords), fakeApi());
    expect(rt.now(0).big).toBe('G5');
    expect(JSON.stringify(powerChords.tips)).toMatch(/index finger lightly touch/i);
    expect(powerChords.describe(settingsFor(powerChords, { seq: '145', string: 'mix' }))).toBe('I IV V in G, both strings, 3 notes');
  });
});

describe('strumming tool', () => {
  it('runs every preset and chord over a whole bar', () => {
    expect(strumming.subdiv()).toBe(2);
    for (const preset of [...STRUM_PRESETS.map(p => p.id), 'custom']) for (const c of OPEN_CHORDS) {
      const s = settingsFor(strumming, { preset, chord: c.name });
      const rt = strumming.build(s, fakeApi(strumming, s));
      expect(rt.length).toBe(8);
      expect(rt.stepOn).toBe('tick');
      for (let i = 0; i < 8; i++) {
        for (const live of [true, false]) { const el = fakeEl(); rt.draw(el, i, live); expect(el.innerHTML).toContain('data-tool="slot"'); }
        rt.sound(i, { time: 0, sub: i % 2, beat: i >> 1, bar: 0, tick: i, bpm: 70 });
      }
      exercise(strumming, { preset, chord: c.name }, [['slot', 0]]);
    }
  });
  it('lights only the current slot, and only while playing', () => {
    const s = settingsFor(strumming, { preset: 'ddu' });
    const rt = strumming.build(s, fakeApi(strumming, s));
    const el = fakeEl();
    rt.draw(el, 3, true);
    expect(el.innerHTML.match(/ on"/g)).toHaveLength(1);
    expect(el.innerHTML).toContain('>Up</b>');
    rt.draw(el, 3, false);
    expect(el.innerHTML.match(/ on"/g)).toBeNull();
  });
  it('tapping a slot saves a custom pattern through api.set', () => {
    const s = settingsFor(strumming, { preset: 'eighths' });
    const api = fakeApi(strumming, s);
    const rt = strumming.build(s, api);
    expect(rt.act('slot', 1)).toBe(false);
    expect(api.sets).toEqual([['custom', 'D-DUDUDU'], ['preset', 'custom']]);
    expect(strumPattern(s)).toBe('D-DUDUDU');
    expect(rt.act('other', 1)).toBe(false);
  });
});

describe('one-minute changes tool', () => {
  it('is an explore tool with a headline', () => {
    expect(chordChanges.mode).toBe('explore');
    expect(chordChanges.headline({ pace: 31 })).toEqual({ num: 31, unit: 'changes' });
    exercise(chordChanges, {}, [['hear', 'a'], ['hear', 'b'], ['hit'], ['start'], ['hit'], ['cancel'], ['reset'], ['unknown']]);
    exercise(chordChanges, { a: 'F', b: 'Bm' }, [['start'], ['hit']]);
  });

  it('counts taps for 60 seconds, logs the score and compares it with the best', () => {
    vi.useFakeTimers();
    const s = settingsFor(chordChanges);
    const api = fakeApi(chordChanges, s, [{ pace: 5, label: 'Em to <D>', clean: true }]);
    const rt = chordChanges.build(s, api);
    const el = fakeEl();
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('Start round');
    expect(el.innerHTML).toContain('Em to &lt;D&gt;');
    rt.act('hit');
    rt.act('start');
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('>60</b>');
    for (let i = 0; i < 7; i++) rt.act('hit');
    vi.advanceTimersByTime(30000);
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('>30</b>');
    expect(el.innerHTML).toContain('>7</b>');
    expect(api.logged).toHaveLength(1);
    vi.advanceTimersByTime(30500);
    expect(api.logged).toHaveLength(2);
    expect(api.logged[1]).toEqual({ pace: 7, label: 'G to C', seconds: 60, clean: true });
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('New best');
    expect(el.innerHTML).toContain('>7</b>');
    const redraws = api.redraws;
    vi.advanceTimersByTime(5000);
    expect(api.redraws).toBe(redraws);
    expect(api.logged).toHaveLength(2);
  });

  it('updates the numbers in place while a round runs', () => {
    vi.useFakeTimers();
    const s = settingsFor(chordChanges);
    const rt = chordChanges.build(s, fakeApi(chordChanges, s));
    const secs = { textContent: '' }, num = { textContent: '' };
    const el = { ...fakeEl(), innerHTML: 'kept', querySelector: q => (q === '.chord-changes-secs' ? secs : num) };
    rt.act('start');
    rt.act('hit');
    rt.draw(el, 0, false);
    expect(el.innerHTML).toBe('kept');
    expect(secs.textContent).toBe(60);
    expect(num.textContent).toBe(1);
    rt.destroy();
  });

  it('destroy clears the timer, and the same chord twice cannot start', () => {
    vi.useFakeTimers();
    const s = settingsFor(chordChanges);
    const api = fakeApi(chordChanges, s);
    const rt = chordChanges.build(s, api);
    rt.act('start');
    rt.destroy();
    vi.advanceTimersByTime(70000);
    expect(api.logged).toHaveLength(0);
    expect(api.redraws).toBe(0);
    expect(vi.getTimerCount()).toBe(0);

    const s2 = settingsFor(chordChanges, { a: 'G', b: 'G' });
    const rt2 = chordChanges.build(s2, fakeApi(chordChanges, s2));
    rt2.act('start');
    expect(vi.getTimerCount()).toBe(0);
    const el = fakeEl();
    rt2.draw(el, 0, false);
    expect(el.innerHTML).toContain('disabled');
  });
});
