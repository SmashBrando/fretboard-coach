import { afterEach, describe, expect, it, vi } from 'vitest';
import { INTERVALS, bShift, describeMove, fretFor, intervalSpots, nearestSpot } from '../src/core/intervals.js';
import { KEYS, MAXF, OPEN, SHAPES, keyChords, keyShapes, mod } from '../src/core/theory.js';
import { cagedAll, cagedOpen, cagedSlide, commonGrip, slideVoicing } from '../src/tools/caged.js';
import intervals, { parseRoot } from '../src/tools/intervals.js';
import keysChords, { dimVoicing, gripFor } from '../src/tools/keys-chords.js';
import neckNotes, { ROUND_SECONDS, nextQuestion, quizPool, roundLabel } from '../src/tools/neck-notes.js';

const SEMIS = INTERVALS.map(i => i.semis);

describe('interval spots', () => {
  it('every spot is exactly that interval from the root, on every string and fret', () => {
    for (let s = 0; s < 6; s++) for (let f = 0; f <= MAXF; f++) {
      for (const p of intervalSpots(s, f, { below: true })) {
        expect(OPEN[p.s] + p.f - (OPEN[s] + f)).toBe(p.semis + p.octave * 12);
        expect(Math.abs(p.f - f)).toBeLessThanOrEqual(4);
        expect(p.f).toBeGreaterThanOrEqual(0);
        expect(p.f).toBeLessThanOrEqual(MAXF);
        expect(SEMIS).toContain(p.semis);
        expect(p.ds).toBe(p.s - s);
        expect(p.df).toBe(p.f - f);
      }
    }
  });
  it('misses nothing inside the window', () => {
    for (let s = 0; s < 6; s++) for (let f = 0; f <= MAXF; f++) {
      const got = new Set(intervalSpots(s, f).map(p => `${p.s}:${p.f}`));
      let want = 0;
      for (let st = 0; st < 6; st++) for (let fr = Math.max(0, f - 4); fr <= Math.min(MAXF, f + 4); fr++) {
        const d = OPEN[st] + fr - (OPEN[s] + f);
        if (d >= 0 && d <= 12 && SEMIS.includes(d)) { want++; expect(got.has(`${st}:${fr}`)).toBe(true); }
      }
      expect(got.size).toBe(want);
    }
  });
  it('only shows notes below the root when asked', () => {
    expect(intervalSpots(3, 7).every(p => p.octave === 0)).toBe(true);
    expect(intervalSpots(3, 7, { below: true }).some(p => p.octave === -1)).toBe(true);
    // The root itself, plus the same pitch on the B string four frets back.
    expect(intervalSpots(3, 7).filter(p => p.semis === 0).map(p => [p.s, p.f])).toEqual([[3, 7], [4, 3]]);
  });
  const at = (s, f, semis) => intervalSpots(s, f).filter(p => p.semis === semis).map(p => [p.s, p.f]);
  it('finds the familiar shapes on the low strings', () => {
    expect(at(0, 5, 7)).toContainEqual([1, 7]); // 5th: next string, 2 frets up
    expect(at(0, 5, 12)).toContainEqual([2, 7]); // octave: 2 strings up, 2 frets up
    expect(at(0, 5, 4)).toContainEqual([1, 4]); // major 3rd: next string, 1 fret back
    expect(at(1, 5, 5)).toContainEqual([2, 5]); // 4th: next string, same fret
    expect(at(1, 3, 12)).toContainEqual([3, 5]);
  });
  it('moves shapes one fret higher across the G to B gap', () => {
    expect(at(3, 5, 7)).toContainEqual([4, 8]); // 5th from the G string
    expect(at(3, 5, 5)).toContainEqual([4, 6]); // 4th from the G string
    expect(at(3, 5, 4)).toContainEqual([4, 5]); // major 3rd from the G string
    expect(at(2, 5, 12)).toContainEqual([4, 8]); // octave from the D string
    expect(at(3, 5, 12)).toContainEqual([5, 8]); // octave from the G string
    expect(at(4, 5, 7)).toContainEqual([5, 7]); // B to high e is back to normal
  });
  it('bShift is 1 only when a move up crosses G to B, for every string pair', () => {
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) {
      const want = a <= 3 && b >= 4 ? 1 : b <= 3 && a >= 4 ? -1 : 0;
      expect(bShift(a, b)).toBe(want);
      for (const semis of SEMIS) {
        const f = fretFor(a, 5, b, semis);
        expect(OPEN[b] + f - (OPEN[a] + 5)).toBe(semis);
        expect(f).toBe(5 + semis - (b - a) * 5 + bShift(a, b));
      }
    }
  });
  it('picks the easiest reach and describes it', () => {
    const near = nearestSpot(intervalSpots(0, 5), 7);
    expect([near.s, near.f]).toEqual([1, 7]);
    expect(describeMove(near.ds, near.df)).toBe('next string up, 2 frets higher');
    expect(describeMove(0, 2)).toBe('same string, 2 frets higher');
    expect(describeMove(2, -1)).toBe('2 strings up, 1 fret lower');
    expect(describeMove(1, 0)).toBe('next string up, same fret');
    expect(nearestSpot(intervalSpots(5, 3), 7)).toBe(null); // nothing above the high e string
    const cross = nearestSpot(intervalSpots(3, 5), 7); // G string to B string
    expect([cross.s, cross.f, cross.shift]).toEqual([4, 8, 1]);
    const oct = nearestSpot(intervalSpots(0, 5), 12);
    expect([oct.s, oct.f]).toEqual([2, 7]);
  });
  it('reads a saved root and falls back when it is not on the neck', () => {
    expect(parseRoot('3:7')).toEqual({ s: 3, f: 7 });
    for (const bad of ['', null, '9:2', '2:99', 'x', '1']) expect(parseRoot(bad)).toEqual({ s: 1, f: 3 });
  });
});

describe('CAGED slide', () => {
  it('keeps the shape and moves the chord up one fret at a time', () => {
    for (const q of ['maj', 'min']) for (const shape of Object.keys(SHAPES[q])) {
      const home = slideVoicing(shape, q, 0);
      for (let n = 0; n <= 12; n++) {
        const v = slideVoicing(shape, q, n);
        const tones = (q === 'min' ? [0, 3, 7] : [0, 4, 7]).map(i => mod(v.root + i));
        expect(v.root).toBe(mod(home.root + n));
        v.frets.forEach((f, s) => {
          if (f == null) return expect(home.frets[s]).toBe(null);
          expect(f).toBe(home.frets[s] + n);
          expect(f).toBeLessThanOrEqual(MAXF);
          expect(tones).toContain(mod(OPEN[s] + f));
        });
        expect(mod(OPEN[SHAPES[q][shape].rs] + v.base)).toBe(v.root);
      }
    }
    expect(slideVoicing('E', 'maj', 1).frets).toEqual([1, 3, 3, 2, 1, 1]); // F barre chord
    expect(slideVoicing('A', 'min', 2).root).toBe(11); // Bm
  });
});

describe('chords of a key', () => {
  it('the diminished grip has only root, b3 and b5, on the neck', () => {
    for (let root = 0; root < 12; root++) for (const pos of ['open', 5, 9]) {
      const v = dimVoicing(root, pos);
      const tones = [0, 3, 6].map(i => mod(root + i));
      const got = new Set();
      v.frets.forEach((f, s) => {
        if (f == null) return;
        expect(f).toBeGreaterThanOrEqual(0);
        expect(f).toBeLessThanOrEqual(MAXF);
        expect(tones).toContain(mod(OPEN[s] + f));
        got.add(mod(OPEN[s] + f));
      });
      expect(got.size).toBe(3);
    }
    expect(dimVoicing(11).frets).toEqual([null, 2, 3, 4, 3, null]); // B dim
  });
  it('every chord of every key gets a grip made of its own notes', () => {
    for (const [, key] of KEYS) for (const pos of ['open', 5, 9]) for (const ch of keyChords(key)) {
      const v = gripFor(ch, pos);
      const tones = (ch.q === 'maj' ? [0, 4, 7] : ch.q === 'min' ? [0, 3, 7] : [0, 3, 6]).map(i => mod(ch.root + i));
      v.frets.forEach((f, s) => { if (f != null) expect(tones).toContain(mod(OPEN[s] + f)); });
    }
  });
});

describe('note quiz', () => {
  it('asks only the chosen strings, frets and notes', () => {
    expect(quizPool('E', 5, false).map(p => p.f)).toEqual([0, 1, 3, 5]); // E F G A
    expect(quizPool('E', 12, true).length).toBe(13);
    expect(quizPool('all', 12, false).every(p => [0, 2, 4, 5, 7, 9, 11].includes(p.pc))).toBe(true);
    expect(new Set(quizPool('EA', 12, false).map(p => p.s))).toEqual(new Set([0, 1]));
    for (const p of quizPool('all', 12, true)) expect(p.pc).toBe(mod(OPEN[p.s] + p.f));
  });
  it('never asks the same spot twice in a row', () => {
    const pool = quizPool('E', 5, false);
    let prev = null;
    for (let i = 0; i < 200; i++) {
      const q = nextQuestion(pool, prev);
      expect(pool).toContain(q);
      if (prev) expect(q).not.toBe(prev);
      prev = q;
    }
    expect(nextQuestion(pool, pool[0], () => 0.9999)).toBe(pool[pool.length - 1]);
  });
  it('labels a round by its settings', () => {
    expect(roundLabel({ strings: 'E', sharps: false, frets: 12 })).toBe('Low E string, natural notes, up to fret 12');
    expect(roundLabel({ strings: 'all', sharps: true, frets: 5 })).toBe('All strings, all notes, up to fret 5');
  });
});

/* ---------- every tool builds and draws ---------- */

const fakeEl = () => ({ clientWidth: 680, clientHeight: 440, innerHTML: '' });
function fakeApi() {
  const runs = [];
  return {
    runs,
    sets: [],
    toast: vi.fn(),
    redraw: vi.fn(),
    setStep: vi.fn(),
    set(key, value) { this.sets.push([key, value]); },
    log: vi.fn(run => { runs.push(run); return run; }),
    best: () => runs.reduce((m, r) => (!m || r.pace > m.pace ? r : m), null),
  };
}
const settings = (tool, extra = {}) => ({ ...tool.defaults, bpm: 70, sound: true, ...extra });

// Build, draw and poke a tool the way the stage does. Returns the runtime and what it drew.
function run(tool, extra, acts = []) {
  const api = fakeApi();
  const s = settings(tool, extra);
  const controls = tool.controls(s);
  expect(controls.length).toBeLessThanOrEqual(7); // 7 short controls were measured to fit at 1024x768
  const rt = tool.build(s, api);
  const el = fakeEl();
  rt.draw(el, 0, false);
  expect(el.innerHTML.length).toBeGreaterThan(200);
  rt.now(0);
  rt.strip?.(0);
  for (const [name, value] of acts) {
    rt.act(name, value);
    rt.draw(el, 0, false);
    expect(el.innerHTML).not.toMatch(/undefined|NaN|null/);
  }
  expect(el.innerHTML).not.toMatch(/undefined|NaN|null/);
  expect(el.innerHTML).not.toMatch(/—|→/);
  rt.tap?.(60);
  rt.destroy?.();
  return { rt, el, api, controls };
}

describe('tool objects', () => {
  it('meet the stage contract', () => {
    const ids = { 'caged-open': 'The Open Chords', 'caged-slide': 'One Shape at a Time', 'caged-all': 'The Whole Neck', 'keys-chords': 'The Chords of a Key', intervals: 'Intervals', 'neck-notes': 'Notes on the neck' };
    for (const tool of [cagedOpen, cagedSlide, cagedAll, keysChords, intervals, neckNotes]) {
      expect(ids[tool.id]).toBe(tool.title);
      expect(['CAGED', 'Chord Progressions', 'Chords', 'Scales', 'Theory']).toContain(tool.group);
      expect(tool.mode).toBe('explore');
      expect(tool.blurb.length).toBeGreaterThan(5);
      expect(tool.tips.length).toBeGreaterThan(1);
      for (const t of tool.tips) expect(t).not.toMatch(/—/);
    }
    expect(neckNotes.paceUnit).toBe('correct answers in a minute');
    expect(neckNotes.headline({ pace: 14 })).toEqual({ num: 14, unit: 'correct' });
  });
});

describe('CAGED shapes tool', () => {
  it('draws every step, shape, type and key', () => {
    for (const name of ['C', 'A', 'G', 'E', 'D']) run(cagedOpen, { shape: name }, [['hear'], ['pick', 'G']]);
    for (const [, key] of KEYS) for (const q of ['maj', 'min']) for (const label of ['int', 'finger', 'note']) {
      run(cagedSlide, { key, q, label }, [['move', 1], ['move', 1], ['move', -1], ['hear'], ...Array.from({ length: 7 }, () => ['move', 1]), ['go', 2], ['go', 99], ['move', -1]]);
    }
    for (const [, key] of KEYS) for (const q of ['maj', 'min']) for (const part of ['proper', 'common']) for (const label of ['int', 'finger', 'note']) for (const next of [true, false]) {
      run(cagedSlide, { key, q, part, label, next }, [['hear'], ...Array.from({ length: 6 }, () => ['move', 1])]);
    }
    for (const [, key] of KEYS) for (const q of ['maj', 'min']) for (const show of ['all', 'C', 'A', 'G', 'E', 'D']) {
      run(cagedAll, { key, q, show }, [['hear'], ['show', 'E']]);
    }
  });
  it('walks one chord through its shapes, low to high, and wraps round', () => {
    const api = fakeApi();
    const rt = cagedSlide.build(settings(cagedSlide, { key: 0 }), api);
    const el = fakeEl();
    const draw = () => { rt.draw(el, 0, false); return el.innerHTML; };
    expect(draw()).toContain('C with the C shape, 1 of 5');
    expect(draw()).toContain('open C chord you already know');
    expect(draw()).toContain('Next: A');
    rt.act('move', 1);
    expect(draw()).toContain('C with the A shape, 2 of 5');
    expect(draw()).toContain('open A chord shape moved up 3 frets');
    for (const shape of ['G', 'E', 'D']) { rt.act('move', 1); expect(draw()).toContain(`C with the ${shape} shape`); }
    expect(draw()).toContain('back at the bottom of the neck');
    rt.act('move', 1);
    expect(draw()).toContain('C with the C shape, 1 of 5');
    rt.act('go', 3);
    expect(draw()).toContain('C with the E shape, 4 of 5');
    const alone = cagedSlide.build(settings(cagedSlide, { key: 0, next: false }), api);
    alone.draw(el, 0, false);
    expect(el.innerHTML).not.toContain('Next: A');
    expect(el.innerHTML).toContain('Next is the A shape');
    const minor = cagedSlide.build(settings(cagedSlide, { key: 9, q: 'min' }), api);
    minor.draw(el, 0, false);
    expect(el.innerHTML).toContain('Am with the A shape, 1 of 3');
  });
  it('shows the grip most players use in place of each proper shape', () => {
    const api = fakeApi(), el = fakeEl();
    const rt = cagedSlide.build(settings(cagedSlide, { key: 0, part: 'common' }), api);
    const seen = ['C', 'A', 'G', 'E', 'D'].map(() => { rt.draw(el, 0, false); const h = el.innerHTML; rt.act('move', 1); return h; });
    expect(seen[0]).toContain('the common grip is the whole shape. It is the open C chord you already know.');
    expect(seen[1]).toContain('Most players leave the high e string out. One finger laid flat');
    expect(seen[2]).toContain('Most players play only this triad on the D, G and B strings');
    expect(seen[2]).toContain('Low to high: 5, R, 3. The 5th is lowest: the 2nd inversion. One flat finger plays all three.');
    expect(seen[3]).toContain('It is the standard barre chord, with its root on the 6th (low E) string at fret 8.');
    expect(seen[4]).toContain('Most players play only this triad on the G, B and e strings');
    const c = commonGrip;
    const of = (key, q) => Object.fromEntries(keyShapes(key, q).map(v => [v.shape, c(v).frets.map(f => (f == null ? 'x' : f)).join(' ')]));
    expect(of(0, 'maj')).toEqual({ C: 'x 3 2 0 1 0', A: 'x 3 5 5 5 x', G: 'x x 5 5 5 x', E: '8 10 10 9 8 8', D: 'x x x 12 13 12' });
    expect(of(2, 'maj').C).toBe('x 5 4 2 3 x');
    expect(of(11, 'min')).toEqual({ A: 'x 2 4 4 3 2', E: '7 9 9 7 7 7', D: 'x x x 11 12 10' });
  });
  it('step 4 is the timed drill, and the chord goes with you from step to step', async () => {
    const { default: drill } = await import('../src/tools/shape-changes.js');
    const { setTool, toolSettings } = await import('../src/core/store.js');
    setTool(cagedSlide, { key: 9, q: 'min', part: 'common', label: 'note' });
    expect(toolSettings(drill)).toMatchObject({ key: 9, q: 'min', part: 'common', label: 'int' });
    expect(toolSettings(cagedAll)).toMatchObject({ key: 9, q: 'min' });
    setTool(drill, { key: 4, bars: 1 });
    expect(toolSettings(cagedSlide)).toMatchObject({ key: 4, q: 'min', part: 'common', label: 'note' });
    expect(toolSettings(cagedSlide).bars).toBeUndefined();
    const rt = drill.build({ ...toolSettings(drill), key: 0, q: 'maj', part: 'common' }, fakeApi());
    const el = fakeEl();
    rt.draw(el, 2, true);
    expect(rt.heading).toBe('C in 5 places, in time');
    expect(el.innerHTML).toContain('G shape');
  });
  it('saves a picked shape through settings', () => {
    const { api } = run(cagedOpen, {}, [['pick', 'D']]);
    expect(api.sets).toContainEqual(['shape', 'D']);
    expect(run(cagedAll, {}, [['show', 'A']]).api.sets).toContainEqual(['show', 'A']);
  });
});

describe('Keys and chords tool', () => {
  it('draws every key, position and chord', () => {
    for (const [, key] of KEYS) for (const pos of ['open', 5, 9]) for (const label of ['int', 'finger', 'note']) {
      run(keysChords, { key, pos, label }, [...[0, 1, 2, 3, 4, 5, 6].map(i => ['deg', i]), ['scale']]);
    }
  });
  it('shows the seven chords and the relative minor', () => {
    const { el } = run(keysChords, { key: 0 }, [['deg', 5]]);
    for (const t of ['Dm', 'Em', 'Am', 'B°', 'vii°', 'relative minor of C']) expect(el.innerHTML).toContain(t);
    expect(el.innerHTML).toContain('<b>Am</b> chord 6 of the key, written vi. It is minor.');
    expect(el.innerHTML).toContain('every other note of the key: A, C, E');
    // The three notes of the chosen chord are tagged in the row of seven.
    expect(el.innerHTML).toContain('kc-root');
    expect(el.innerHTML).toContain('kc-3rd');
    expect(el.innerHTML).toContain('kc-5th');
  });
});

describe('Intervals tool', () => {
  it('draws for every root, with and without the octave below', () => {
    for (let s = 0; s < 6; s++) for (let f = 0; f <= MAXF; f++) for (const below of [false, true]) {
      for (const sel of [-1, 7, 12]) run(intervals, { root: `${s}:${f}`, below, sel, names: below });
    }
  });
  it('taps move the root and pick an interval', () => {
    const { api, el } = run(intervals, { root: '3:5', sel: 7 }, [['fret', '2:7'], ...SEMIS.map(n => ['iv', n])]);
    expect(api.sets).toContainEqual(['root', '2:7']);
    expect(api.sets).toContainEqual(['sel', 4]);
    expect(api.sets).toContainEqual(['sel', -1]); // tapping the chosen one again clears it
    expect(el.innerHTML).toContain('data-tool="fret"');
    expect(el.innerHTML).toContain('crosses onto the B string');
  });
});

describe('Notes on the neck tool', () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('draws learn and quiz for every setting', () => {
    for (const strings of ['all', 'EA', 'E', 'A', 'D', 'G', 'B', 'e']) for (const frets of [5, 12]) for (const sharps of [false, true]) {
      run(neckNotes, { mode: 'learn', strings, frets, sharps }, [['start'], ['answer', 0], ['stop']]);
      run(neckNotes, { mode: 'quiz', strings, frets, sharps }, [['answer', 0], ['start'], ['answer', 0], ['answer', 4], ['stop'], ['start']]);
    }
  });

  it('runs a 60 second round, counts right answers and saves the score', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const api = fakeApi();
    const s = settings(neckNotes, { mode: 'quiz', strings: 'E', frets: 5 });
    const rt = neckNotes.build(s, api);
    const el = fakeEl();
    const pool = quizPool('E', 5, false);
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('Start');

    rt.act('start');
    let q = nextQuestion(pool, null, () => 0);
    for (let i = 0; i < 5; i++) { rt.act('answer', q.pc); q = nextQuestion(pool, q, () => 0); } // 5 right
    rt.act('answer', mod(q.pc + 1)); // 1 wrong
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('<b>5</b>');
    expect(el.innerHTML).toContain('1 missed');
    expect(el.innerHTML).toContain('Not quite');
    expect(api.log).not.toHaveBeenCalled();

    vi.advanceTimersByTime(ROUND_SECONDS * 1000);
    expect(api.log).toHaveBeenCalledTimes(1);
    expect(api.log).toHaveBeenCalledWith({ pace: 5, label: 'Low E string, natural notes, up to fret 5', seconds: 60, clean: true });
    expect(api.redraw).toHaveBeenCalled();
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('Go again');
    expect(el.innerHTML).toContain('new best');
    expect(rt.act('answer', 0)).toBe(false); // answers after time is up do not count
    rt.destroy();
  });

  it('clears the round timer when the tool is torn down or stopped', () => {
    vi.useFakeTimers();
    const api = fakeApi();
    const rt = neckNotes.build(settings(neckNotes, { mode: 'quiz' }), api);
    rt.act('start');
    rt.destroy();
    vi.advanceTimersByTime(ROUND_SECONDS * 2000);
    expect(api.log).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    const rt2 = neckNotes.build(settings(neckNotes, { mode: 'quiz' }), api);
    rt2.act('start');
    rt2.act('stop');
    vi.advanceTimersByTime(ROUND_SECONDS * 2000);
    expect(api.log).not.toHaveBeenCalled();
    expect(api.toast).toHaveBeenCalled();
  });
});

describe('Chord finder', () => {
  it('every grip of every chord has exactly the notes of that chord and fits one hand', async () => {
    const { CHORD_TYPES, chordGrips, chordLabel, chordNotes } = await import('../src/core/chords.js');
    for (let root = 0; root < 12; root++) for (const [type, t] of Object.entries(CHORD_TYPES)) {
      const grips = chordGrips(root, type);
      expect(grips.length).toBeGreaterThan(0);
      for (const g of grips) {
        const ivs = new Set(g.frets.map((f, s) => (f == null ? null : (((40 + [0, 5, 10, 15, 19, 24][s] + f - root) % 12) + 12) % 12)).filter(x => x != null));
        // Only chord notes, and all of them. The one note a grip may leave out is the 5th (open C7 does).
        expect([...ivs].every(iv => t.ints.includes(iv))).toBe(true);
        expect(t.ints.filter(iv => iv !== 7).every(iv => ivs.has(iv))).toBe(true);
        const fretted = g.frets.filter(f => f != null && f > 0);
        if (fretted.length) expect(Math.max(...fretted) - Math.min(...fretted)).toBeLessThanOrEqual(3);
        expect(g.frets.every(f => f == null || (f >= 0 && f <= 15))).toBe(true);
        if (g.fingers) g.fingers.forEach((x, s) => expect(x == null).toBe(g.frets[s] == null));
        expect(g.label.length).toBeGreaterThan(3);
      }
      expect(grips.map(g => g.low)).toEqual([...grips].sort((a, b) => b.open - a.open || a.low - b.low).map(g => g.low));
    }
    const show = (root, type) => chordGrips(root, type).map(g => g.frets.map(f => (f == null ? 'x' : f)).join(' '));
    expect(show(0, 'maj')).toEqual(['x 3 2 0 1 0', 'x 3 5 5 5 3', '8 10 10 9 8 8', 'x x 10 12 13 12']);
    expect(show(0, '7')[0]).toBe('x 3 2 3 1 0');
    expect(show(9, '7')[0]).toBe('x 0 2 0 2 0');
    expect(show(4, 'm7')[0]).toBe('0 2 0 0 0 0');
    expect(show(2, 'sus4')[0]).toBe('x x 0 2 3 3');
    expect(show(5, 'maj')).toContain('1 3 3 2 1 1');
    expect(show(7, '5')).toContain('3 5 5 x x x');
    expect(chordGrips(5, 'maj')[1].label).toBe('Barre at fret 1, root on the 6th string');
    for (const ty of Object.values(CHORD_TYPES)) { expect(ty.about.length).toBeGreaterThan(60); expect(ty.about.length).toBeLessThan(230); expect(ty.about).not.toMatch(/—/); }
    const { commonChordGrip } = await import('../src/core/chords.js');
    const common = (root, type) => chordGrips(root, type).map(g => commonChordGrip(g, type).frets.map(f => (f == null ? 'x' : f)).join(' '));
    expect(common(0, 'maj')).toEqual(['x 3 2 0 1 0', 'x 3 5 5 5 x', '8 10 10 9 8 8', 'x x x 12 13 12']);
    expect(common(0, 'min')).toEqual(['x 3 5 5 4 3', '8 10 10 8 8 8', 'x x x 12 13 11']);
    expect(common(0, '7')).toEqual(show(0, '7'));
    expect(common(2, 'maj')[0]).toBe('x x 0 2 3 2'); // an open chord stays whole
    expect(chordLabel(1, 'm7')).toBe('C#m7');
    expect(chordLabel(1, 'maj7')).toBe('Dbmaj7');
    expect(chordNotes(0, '7')).toEqual(['C', 'E', 'G', 'Bb']);
    expect(chordNotes(0, 'min')).toEqual(['C', 'Eb', 'G']);
  });
  it('builds every chord up one string and ends on a shape with the same root and notes', async () => {
    const { CHORD_TYPES, chordBuild } = await import('../src/core/chords.js');
    for (let root = 0; root < 12; root++) for (const [type, t] of Object.entries(CHORD_TYPES)) {
      const { s, notes, grip } = chordBuild(root, type);
      expect(notes.map(n => mod(OPEN[s] + n.f - root))).toEqual(t.ints);
      expect(notes.slice(1).map((n, i) => n.f - notes[i].f)).toEqual(notes.slice(1).map(n => n.up));
      expect(grip.frets[s]).toBe(notes[0].f);
      expect(grip.frets.slice(0, s).every(f => f == null)).toBe(true);
      expect(notes.at(-1).f).toBeLessThanOrEqual(18);
    }
    expect(chordBuild(0, 'maj')).toMatchObject({ s: 1, notes: [{ f: 3, name: 'C' }, { f: 7, up: 4, name: 'E' }, { f: 10, up: 3, name: 'G' }] });
    expect(chordBuild(4, 'min')).toMatchObject({ s: 0, notes: [{ f: 0 }, { f: 3, up: 3, name: 'G' }, { f: 7, up: 4, name: 'B' }] });
  });
  it('How it is built steps through the notes, keeps its place when the type changes, and always opens closed', async () => {
    const { default: finder } = await import('../src/tools/chord-finder.js');
    const api = { ...fakeApi(), refresh: vi.fn() };
    const at = (type, a = api) => finder.build(settings(finder, { root: 0, type }), a);
    const next = type => finder.controls(settings(finder, { root: 0, type })).find(c => c.act === 'next')?.label;
    let rt = at('maj');
    expect(rt.now(0)).toBe(null);
    rt.act('open');
    expect(rt.now(0).line).toBe('Start on the root, C');
    rt.act('next');
    expect(rt.now(0).line).toBe('Up 4 frets: the 3, E');
    expect(next('maj')).toBe('Next note');
    rt = at('min'); // the dropdown rebuilds the tool
    expect(rt.now(0).line).toBe('Up 3 frets: the b3, Eb');
    rt.act('next');
    expect(rt.now(0).line).toBe('Up 4 more frets: the 5, G');
    const arrows = () => { const e = fakeEl(); rt.draw(e, 0, false); return [(e.innerHTML.match(/class="arrow"/g) || []).length, e.innerHTML]; };
    expect(arrows()[0]).toBe(2);
    expect(arrows()[1]).toContain('>3 frets<');
    expect(arrows()[1]).toContain('>4 frets<');
    expect(next('min')).toBe('Show the shape');
    expect(next('7')).toBe('Next note');
    rt.act('next');
    expect(rt.now(0).line).toContain('shape you can play');
    const el = fakeEl();
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('Guitar neck');
    expect(next('min')).toBe('Hear it again');
    rt = at('maj'); // open C: the E at fret 7 is the D string's fret 2, the G at fret 10 is the open G
    expect(arrows()[0]).toBe(2);
    expect(rt.legend.at(-1)[1]).toContain('same note');
    rt.act('again');
    rt.act('next'); rt.act('next');
    expect(at('5').now(0).line).toBe('Up 7 frets: the 5, G'); // a chord with fewer notes stops at its last one
    expect(api.sets).toEqual([]); // nothing saved
    expect(at('maj', { ...fakeApi(), refresh: vi.fn() }).now(0)).toBe(null); // a new visit
  });
  it('draws every chord, and a tap plays it', async () => {
    const { default: finder } = await import('../src/tools/chord-finder.js');
    const { CHORD_TYPES } = await import('../src/core/chords.js');
    for (let root = 0; root < 12; root++) for (const type of Object.keys(CHORD_TYPES)) for (const label of ['int', 'finger']) {
      const { el } = run(finder, { root, type, label }, [['hear', 0], ['hear', 99]]);
      expect(el.innerHTML).toContain('Chord diagram');
    }
  });
});

/* ---------- the instructor's exercises ---------- */

import { EXERCISES, exerciseSteps } from '../src/core/exercises.js';
import { exerciseTool, turnsAhead } from '../src/tools/exercise.js';
import * as tab from '../src/ui/tab.js';

describe('exercises', () => {
  const steps = id => exerciseSteps(EXERCISES.find(e => e.id === id)).map(n => `${n.s}:${n.f}`);

  it('reads the tabs as written', () => {
    expect(steps('pentatonic-1')).toEqual(['0:5', '0:8', '1:5', '1:7', '2:5', '2:7', '3:5', '3:7', '4:5', '4:8', '5:5', '5:8', '5:5', '4:8', '4:5', '3:7', '3:5', '2:7', '2:5', '1:7', '1:5', '0:8', '0:5']);
    expect(steps('segovia-c-major').slice(0, 9)).toEqual(['1:3', '1:5', '2:2', '2:3', '2:5', '3:2', '3:4', '3:5', '3:7']);
    expect(steps('segovia-c-major').slice(-2)).toEqual(['1:5', '1:3']);
    const shifts = id => exerciseSteps(EXERCISES.find(e => e.id === id)).map((n, i) => (n.shift ? `${i}:${n.f}` : '')).filter(Boolean);
    expect(shifts('segovia-c-major')).toEqual(['7:5', '22:4']); // the starred notes: the hand shifts there
    expect(shifts('string-arpeggios').slice(0, 4)).toEqual(['2:12', '5:9', '8:12', '11:9']);
    expect(shifts('pentatonic-1')).toEqual([]);
    expect(steps('odair-b-e').slice(0, 4)).toEqual(['4:1', '5:4', '4:2', '5:1']);
    expect(steps('odair-g-e').slice(0, 4)).toEqual(['3:1', '5:4', '3:2', '5:1']);
    expect(steps('pentatonic-5')[0]).toBe('0:15');
  });

  it('plays the two handwritten exercises up as written, then back down', () => {
    const threes = steps('pentatonic-threes');
    expect(threes.slice(0, 30)).toEqual([
      '0:5', '0:8', '1:5', '0:8', '1:5', '1:7', '1:5', '1:7', '2:5', '1:7', '2:5', '2:7', '2:5', '2:7', '3:5',
      '2:7', '3:5', '3:7', '3:5', '3:7', '4:5', '3:7', '4:5', '4:8', '4:5', '4:8', '5:5', '4:8', '5:5', '5:8',
    ]);
    expect(threes).toHaveLength(60);
    expect(threes.slice(30, 39)).toEqual(['5:8', '5:5', '4:8', '5:5', '4:8', '4:5', '4:8', '4:5', '3:7']); // still whole groups of three
    expect(threes.slice(-3)).toEqual(['1:5', '0:8', '0:5']);
    const skips = steps('string-skipping');
    expect(skips.slice(0, 14)).toEqual(['0:5', '2:7', '0:8', '3:5', '1:5', '3:7', '1:7', '4:5', '2:5', '4:8', '2:7', '5:5', '3:5', '5:8']);
    expect(skips.slice(14)).toEqual(['3:5', '5:5', '2:7', '4:8', '2:5', '4:5', '1:7', '3:7', '1:5', '3:5', '0:8', '2:7', '0:5']);
    // every move in it really jumps over at least one string
    skips.slice(1).forEach((x, i) => expect(Math.abs(+x[0] - +skips[i][0])).toBeGreaterThanOrEqual(2));
  });

  it('continues the patterns the sheet leaves open', () => {
    expect(steps('chromatic-vertical')).toHaveLength(24 + 3 + 20);
    expect(steps('chromatic-horizontal').slice(11, 14)).toEqual(['0:12', '1:12', '1:11']);
    expect(steps('chromatic-horizontal')).toHaveLength(72);
    expect(steps('bumblebee-up').slice(0, 17).map(x => +x.slice(2))).toEqual([1, 2, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 2]);
    expect(steps('bumblebee-down').slice(0, 17).map(x => +x.slice(2))).toEqual([12, 11, 12, 11, 10, 11, 12, 11, 10, 9, 10, 11, 12, 11, 10, 9, 11]);
    expect(Math.min(...steps('bumblebee-down').map(x => +x.slice(2)))).toBe(1);
    expect(steps('string-arpeggios').slice(12, 15)).toEqual(['5:5', '4:5', '4:9']);
  });

  it('a dot lists every time it is still to be played', () => {
    const penta = exerciseSteps(EXERCISES.find(e => e.id === 'pentatonic-1'));
    expect(turnsAhead(penta, 0).get('0:8')).toEqual([1, 21]); // notes 2 and 22
    expect(turnsAhead(penta, 2).get('0:8')).toEqual([21]); // note 2 has gone by
    expect(turnsAhead(penta, 22).get('0:8')).toEqual([1, 21]); // after the last note it starts over
    for (const id of ['pentatonic-1', 'chromatic-vertical']) {
      const { rt } = run(exerciseTool(EXERCISES.find(e => e.id === id)), { view: 'neck', order: true });
      const el = fakeEl();
      rt.draw(el, 0, false);
      const shown = [...el.innerHTML.matchAll(/data-nums="([\d ]+)"/g)].flatMap(m => m[1].split(' ').map(Number)).sort((x, y) => x - y);
      expect(shown).toEqual(Array.from({ length: rt.length }, (_, i) => i + 1)); // no number missing
    }
  });

  it('the handwritten exercises and the Bumblebees are tab only, whatever the others are set to', () => {
    for (const ex of EXERCISES) {
      const only = ['pentatonic-threes', 'string-skipping', 'bumblebee-up', 'bumblebee-down'].includes(ex.id);
      const tool = exerciseTool(ex);
      const { rt } = run(tool, { view: 'neck' });
      const el = fakeEl();
      rt.draw(el, 0, false);
      expect(el.innerHTML.includes('data-step="0"')).toBe(only);
      expect(tool.controls(tool.defaults).some(c => c.key === 'view')).toBe(!only);
      expect(tool.tips.join(' ').includes('neck')).toBe(!only);
    }
  });

  it('Bumblebee: each tab row is one hand position, and the slide to the next one is called out', () => {
    for (const [id, dir, first, second] of [['bumblebee-up', 'up', [1, 4], [2, 5]], ['bumblebee-down', 'down', [9, 12], [8, 11]]]) {
      const ex = EXERCISES.find(e => e.id === id);
      const steps = exerciseSteps(ex);
      expect(steps[0].hand).toEqual(first);
      expect(steps[16].hand).toEqual(second);
      steps.forEach((n, i) => {
        expect(n.f).toBeGreaterThanOrEqual(n.hand[0]);
        expect(n.f).toBeLessThanOrEqual(n.hand[1]);
        expect(n.slide).toBe(i > 0 && i % 16 === 0 ? dir : undefined);
      });
      for (const [w, h] of [[640, 500], [780, 560], [1140, 560]]) for (const i of [0, 15, 16, 143]) {
        const svg = tab.runTab(steps, i, w, h, { perRow: ex.perRow });
        const starts = [...svg.matchAll(/data-step="(\d+)"/g)].map(m => +m[1]);
        expect(starts[0] % 16).toBe(0); // rows never split a position
        expect(starts.length % 16).toBe(0);
        expect(starts).toContain(i);
      }
      const tool = exerciseTool(ex);
      expect(tool.controls(tool.defaults).some(c => c.key === 'order')).toBe(false);
      expect(tool.tips.join(' ')).not.toContain('Number the notes');
      const { rt } = run(tool, { order: true }); // left on in another exercise: no numbers here
      const el = fakeEl();
      rt.draw(el, 0, false);
      expect(JSON.stringify(rt.legend)).not.toContain('order');
      expect(rt.legend.at(-1)[1]).toBe(dir === 'up' ? 'Continue up to the 12th fret' : 'Continue down to the 1st fret');
      expect(steps.at(-1).f).toBe(dir === 'up' ? 12 : 1); // where the footnote says it ends
      const plain = fakeEl();
      run(tool, { order: false }).rt.draw(plain, 0, false);
      expect(el.innerHTML).toBe(plain.innerHTML);
      expect(el.innerHTML).toContain(`Frets ${first.join(' to ')}<`);
      expect(el.innerHTML).toContain(`Slide ${dir} to frets ${second.join(' to ')}<`);
      expect(rt.now(15).sub).toContain(`Slide ${dir} one fret on the next note`);
      expect(rt.now(16).sub).toContain(`Slide your hand ${dir} one fret`);
      expect(rt.now(143).sub).toBe('Note 144 of 144'); // back to the start, not a slide
    }
  });

  it('lays the tab out in rows that keep the note to play and the next row in view', () => {
    const { tabLayout } = tab;
    for (const n of [23, 27, 60, 144]) for (const group of [3, 4]) for (const [w, h] of [[648, 360], [984, 410], [300, 120]]) {
      for (let i = 0; i < n; i++) {
        const l = tabLayout(n, i, w, h, { group });
        expect(l.perRow % group).toBe(0);
        expect(i).toBeGreaterThanOrEqual(l.start);
        expect(i).toBeLessThan(l.start + l.perRow * l.rows);
        if (l.rows > 1 && i + l.perRow < n) expect(i + l.perRow).toBeLessThan(l.start + l.perRow * l.rows);
      }
    }
  });

  it('draws every exercise as tab, with or without the order', () => {
    for (const ex of EXERCISES) for (const order of [false, true]) {
      const { rt } = run(exerciseTool(ex), { view: 'tab', order });
      const el = fakeEl();
      for (let i = 0; i < rt.length; i++) {
        rt.draw(el, i, true);
        expect(el.innerHTML).not.toMatch(/undefined|NaN/);
        expect(el.innerHTML).toContain(`data-step="${i}"`);
        expect(el.innerHTML.match(/class="cur"/g)).toHaveLength(1);
      }
      expect(rt.strip(0)).toEqual([]); // the tab takes its place
    }
  });

  it('the view and the order are remembered across every exercise', () => {
    for (const ex of EXERCISES) expect(exerciseTool(ex).shared).toEqual({ id: 'exercises', keys: ['view', 'order'] });
  });

  it('every exercise builds, draws every step and stays on the neck', () => {
    expect(EXERCISES).toHaveLength(16);
    for (const ex of EXERCISES) {
      const tool = exerciseTool(ex);
      const { rt } = run(tool);
      expect(rt.length).toBeGreaterThan(8);
      const el = fakeEl();
      for (let i = 0; i < rt.length; i++) {
        rt.draw(el, i, true);
        expect(el.innerHTML).not.toMatch(/undefined|NaN/);
        expect(rt.now(i).big).toMatch(/^[EADGBe] \d+$/);
        expect(rt.strip(i).filter(c => c.on)).toHaveLength(ex.tabOnly ? 0 : 1); // the tab stands in for the strip
      }
      expect(ex.about.length).toBeLessThanOrEqual(200);
    }
  });
});
