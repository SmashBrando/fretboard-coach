import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/core/audio.js', () => ({
  ensureAudio: vi.fn(() => null),
  audioContext: vi.fn(() => null),
  audioTime: vi.fn(() => 0),
  pluck: vi.fn(),
  strum: vi.fn(),
  tone: vi.fn(),
}));

import { pluck, strum } from '../src/core/audio.js';
import { INTERVALS, chordQuestion, createRound, intervalQuestion, levelIntervals, percentRight } from '../src/core/ear.js';
import { TUNINGS, detectPitch, nearestString } from '../src/core/pitch.js';
import { OPEN, STR_SHORT, midiHz, mod } from '../src/core/theory.js';
import earChords from '../src/tools/ear-chords.js';
import earIntervals from '../src/tools/ear-intervals.js';
import tuner, { reading } from '../src/tools/tuner.js';

const cents = (a, b) => 1200 * Math.log2(a / b);

// A repeatable random number generator, so failures can be reproduced.
function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wave(hz, sampleRate, n, harmonics = [1], phase = 0.3) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let v = 0;
    harmonics.forEach((amp, h) => { v += amp * Math.sin(2 * Math.PI * hz * (h + 1) * (i / sampleRate) + phase * (h + 1)); });
    out[i] = 0.3 * v;
  }
  return out;
}

/* ---------- pitch ---------- */

describe('detectPitch', () => {
  const setups = [[44100, 2048], [44100, 4096], [48000, 2048], [48000, 4096]];
  const shapes = {
    'a sine': [1],
    'a sine plus harmonics': [1, 0.6, 0.4, 0.25, 0.15],
    'a weak fundamental with strong harmonics': [0.4, 1, 0.7, 0.3],
  };
  for (const [name, harmonics] of Object.entries(shapes)) {
    for (const [rate, size] of setups) {
      it(`finds every open string from ${name} within 3 cents (${rate} Hz, ${size} samples)`, () => {
        OPEN.forEach(midi => {
          for (const off of [0, 20, -20]) {
            const hz = midiHz(midi) * Math.pow(2, off / 1200);
            const got = detectPitch(wave(hz, rate, size, harmonics), rate);
            expect(got, `${hz.toFixed(2)} Hz`).not.toBeNull();
            expect(Math.abs(cents(got, hz)), `${hz.toFixed(2)} Hz gave ${got}`).toBeLessThan(3);
          }
        });
      });
    }
  }

  it('does not depend on where in the wave the buffer starts', () => {
    for (let k = 0; k < 12; k++) {
      const hz = midiHz(40);
      const got = detectPitch(wave(hz, 48000, 4096, [1, 0.5, 0.3], k * 0.5), 48000);
      expect(Math.abs(cents(got, hz))).toBeLessThan(3);
    }
  });

  it('still finds the note with some noise on top', () => {
    const rng = seeded(7);
    OPEN.forEach(midi => {
      const hz = midiHz(midi);
      const buf = wave(hz, 48000, 4096, [1, 0.5, 0.3]);
      for (let i = 0; i < buf.length; i++) buf[i] += (rng() * 2 - 1) * 0.02;
      expect(Math.abs(cents(detectPitch(buf, 48000), hz))).toBeLessThan(5);
    });
  });

  it('returns null for silence', () => {
    expect(detectPitch(new Float32Array(4096), 48000)).toBeNull();
    expect(detectPitch(new Float32Array(2048), 44100)).toBeNull();
    expect(detectPitch(new Float32Array(4096).fill(0.2), 48000)).toBeNull(); // a constant offset is not sound
    expect(detectPitch(wave(110, 48000, 4096).map(v => v * 0.001), 48000)).toBeNull(); // far too quiet
    expect(detectPitch(new Float32Array(0), 48000)).toBeNull();
  });

  it('returns null for white noise', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = seeded(seed);
      for (const [rate, size] of setups) {
        const buf = Float32Array.from({ length: size }, () => (rng() * 2 - 1) * 0.5);
        expect(detectPitch(buf, rate), `seed ${seed}, ${rate}, ${size}`).toBeNull();
      }
    }
  });
});

describe('nearestString', () => {
  it('names each open string with zero cents', () => {
    OPEN.forEach((midi, i) => {
      const r = nearestString(midiHz(midi));
      expect(r.string).toBe(i);
      expect(r.name).toBe(STR_SHORT[i]);
      expect(Math.abs(r.cents)).toBeLessThan(1e-6);
    });
  });
  it('reports flat as negative and sharp as positive', () => {
    OPEN.forEach((midi, i) => {
      const flat = nearestString(midiHz(midi) * Math.pow(2, -20 / 1200));
      const sharp = nearestString(midiHz(midi) * Math.pow(2, 35 / 1200));
      expect(flat.string).toBe(i);
      expect(flat.cents).toBeCloseTo(-20, 6);
      expect(sharp.string).toBe(i);
      expect(sharp.cents).toBeCloseTo(35, 6);
    });
  });
  it('picks the closer string for a note between two', () => {
    expect(nearestString(midiHz(42)).name).toBe('E'); // F#, 2 frets above low E, 3 below A
    expect(nearestString(midiHz(43)).name).toBe('A');
    expect(nearestString(0)).toBeNull();
  });
});

describe('tuner reading', () => {
  it('says in tune within 5 cents, and which way to turn otherwise', () => {
    const a = midiHz(45);
    expect(reading(a)).toMatchObject({ name: 'A', ok: true, state: 'ok', amount: 'In tune', pos: 50 });
    expect(reading(a * Math.pow(2, 4 / 1200)).ok).toBe(true);
    expect(reading(a * Math.pow(2, -20 / 1200))).toMatchObject({ name: 'A', ok: false, cents: -20, amount: '20 cents flat', advice: 'Tune up', pos: 30 });
    expect(reading(a * Math.pow(2, 12 / 1200))).toMatchObject({ cents: 12, amount: '12 cents sharp', advice: 'Tune down', pos: 62 });
    expect(reading(a * Math.pow(2, 90 / 1200)).pos).toBe(100); // pinned at the edge
    expect(reading(null)).toBeNull();
    // Drop D: the thickest string is D. Locked to it, a low E reads as two frets sharp.
    const dropd = TUNINGS.dropd;
    expect(reading(midiHz(38), dropd)).toMatchObject({ name: 'D', string: 0, ok: true });
    expect(reading(midiHz(40), dropd, 0)).toMatchObject({ name: 'D', string: 0, cents: 200, amount: 'A long way sharp', advice: 'Tune down', pos: 100 });
    expect(reading(midiHz(40), TUNINGS.standard, 1)).toMatchObject({ name: 'A', string: 1, state: 'flat', advice: 'Tune up' });
    for (const tu of Object.values(TUNINGS)) {
      expect(tu.midi).toHaveLength(6);
      tu.midi.forEach((m, i) => expect(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][m % 12]).toBe({ Eb: 'D#', Ab: 'G#', Db: 'C#', Gb: 'F#', Bb: 'A#' }[tu.notes[i]] || tu.notes[i]));
    }
  });
});

/* ---------- quiz logic ---------- */

describe('interval questions', () => {
  it('levels add intervals in the planned order', () => {
    const shorts = l => levelIntervals(l).map(x => x.short).sort();
    expect(shorts(1)).toEqual(['3rd', '5th', 'Octave'].sort());
    expect(shorts(2)).toEqual(['2nd', '3rd', '4th', '5th', 'Octave'].sort());
    expect(shorts(3)).toEqual(['2nd', '3rd', '4th', '5th', '6th', '7th', 'Octave', 'b3', 'b7'].sort());
    expect(levelIntervals(3)).toHaveLength(INTERVALS.length);
  });

  it('only asks intervals from the chosen level, and uses all of them', () => {
    for (const level of [1, 2, 3]) {
      const rng = seeded(level);
      const allowed = levelIntervals(level).map(x => x.semis);
      const seen = new Set();
      let last = null;
      for (let i = 0; i < 600; i++) {
        const q = intervalQuestion(level, rng, last);
        expect(allowed).toContain(q.answer);
        expect(q.midis).toEqual([q.root, q.root + q.answer]);
        expect(q.root).toBeGreaterThanOrEqual(45);
        expect(q.root).toBeLessThanOrEqual(57);
        if (last) expect(q.answer === last.answer && q.root === last.root).toBe(false);
        seen.add(q.answer);
        last = q;
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(allowed);
    }
  });
});

describe('chord questions', () => {
  it('are real major or minor grips for the named chord', () => {
    const rng = seeded(3);
    const seen = new Set();
    let last = null;
    for (let i = 0; i < 400; i++) {
      const q = chordQuestion(rng, last);
      expect(['maj', 'min']).toContain(q.answer);
      const tones = (q.answer === 'min' ? [0, 3, 7] : [0, 4, 7]).map(x => mod(q.root + x));
      expect(q.midis.length).toBeGreaterThanOrEqual(4);
      q.midis.forEach(m => expect(tones).toContain(mod(m)));
      expect(new Set(q.midis.map(m => mod(m))).size).toBe(3); // root, 3rd and 5th are all there
      expect(q.text).toMatch(/ (major|minor)$/);
      seen.add(q.answer);
      last = q;
    }
    expect(seen.size).toBe(2);
  });
});

describe('a round', () => {
  it('scores right and wrong answers and reports once', () => {
    const done = vi.fn();
    let n = 0;
    const played = [];
    let time = 1000;
    const round = createRound({ total: 10, make: () => ({ answer: n++ % 2 ? 'a' : 'b', text: 'x' }), play: q => played.push(q), onDone: done, clock: () => time, autoNextMs: 0 });
    expect(round.state.phase).toBe('ready');
    expect(round.answer('a')).toBe(false); // nothing asked yet
    round.start();
    for (let i = 0; i < 10; i++) {
      expect(round.state.phase).toBe('ask');
      expect(round.state.asked).toBe(i + 1);
      time += 2000;
      // 7 right, then 3 wrong
      const right = round.state.question.answer;
      round.answer(i < 7 ? right : right === 'a' ? 'b' : 'a');
      expect(round.state.wasRight).toBe(i < 7);
      expect(round.answer(right)).toBe(false); // a second tap does not count
      round.next();
    }
    expect(round.state.phase).toBe('done');
    expect(round.state.right).toBe(7);
    expect(round.state.missed).toHaveLength(3);
    expect(played).toHaveLength(10);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith({ right: 7, total: 10, percent: 70, seconds: 20 });
    round.start();
    expect(round.state).toMatchObject({ phase: 'ask', asked: 1, right: 0 });
  });

  it('percentRight rounds to a whole percent', () => {
    expect(percentRight(0, 10)).toBe(0);
    expect(percentRight(8, 10)).toBe(80);
    expect(percentRight(2, 3)).toBe(67);
    expect(percentRight(0, 0)).toBe(0);
  });
});

/* ---------- tools on a fake stage ---------- */

const fakeEl = () => ({ clientWidth: 680, clientHeight: 440, innerHTML: '', querySelector: () => null });
const fakeApi = (best = null) => ({ log: vi.fn(), best: vi.fn(() => best), toast: vi.fn(), redraw: vi.fn(), setStep: vi.fn(), set: vi.fn() });
const values = html => [...html.matchAll(/data-tool="answer" data-v="([^"]*)"/g)].map(m => m[1]);

// Play one full round. right(i) says whether to answer question i correctly.
function playRound(tool, settings, api, right) {
  const rt = tool.build({ ...tool.defaults, ...settings }, api);
  const el = fakeEl();
  const draw = () => { rt.draw(el, 0, false); rt.now(0); rt.strip(0); return el.innerHTML; };
  expect(draw()).toContain('data-tool="start"');
  expect(rt.act('replay', '')).toBe(false); // nothing to replay yet, must not throw
  rt.act('start', '');
  for (let i = 0; i < 10; i++) {
    const html = draw();
    expect(rt.now(0).line).toBe(`Question ${i + 1} of 10`);
    expect(html).toContain('data-tool="replay"');
    expect(rt.act('replay', '')).toBe(false);
    const q = rt.round.state.question;
    const opts = values(html);
    expect(opts).toContain(String(q.answer));
    const pickValue = right(i) ? String(q.answer) : opts.find(v => v !== String(q.answer));
    rt.act('answer', isNaN(pickValue) ? pickValue : +pickValue); // the stage parses numbers
    const after = draw();
    expect(after).toContain(right(i) ? 'Right.' : 'Not quite.');
    expect(after).toContain(q.text);
    expect(after).toContain('ear-is-right');
    expect(api.log).toHaveBeenCalledTimes(i === 9 ? 1 : 0);
    rt.act('next', '');
  }
  const end = draw();
  expect(rt.now(0)).toBeNull();
  rt.destroy();
  return { rt, end, el };
}

describe('ear tools', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); });
  afterEach(() => { vi.useRealTimers(); });

  it('have the fields the stage and home screen need', () => {
    for (const [tool, id] of [[earChords, 'ear-major-minor'], [earIntervals, 'ear-intervals']]) {
      expect(tool).toMatchObject({ id, group: 'Ear', mode: 'explore', paceUnit: 'percent correct' });
      expect(tool.headline({ pace: 80 })).toEqual({ num: 80, unit: '% right' });
      expect(tool.controls({ ...tool.defaults }).length).toBeLessThanOrEqual(4);
      expect(tool.tips.length).toBeGreaterThan(0);
    }
    expect(tuner).toMatchObject({ id: 'tuner', group: 'Tools', mode: 'explore', history: false });
    for (const tool of [earChords, earIntervals, tuner]) expect(JSON.stringify([tool.title, tool.blurb, tool.tips])).not.toMatch(/—|→/);
  });

  it('major or minor: a full round logs the score once', () => {
    const api = fakeApi({ pace: 60 });
    const { end } = playRound(earChords, {}, api, i => i < 8);
    expect(strum).toHaveBeenCalled();
    expect(api.log).toHaveBeenCalledTimes(1);
    const run = api.log.mock.calls[0][0];
    expect(run).toMatchObject({ pace: 80, label: '10 questions', clean: true });
    expect(run.seconds).toBeGreaterThanOrEqual(0);
    expect(end).toContain('80');
    expect(end).toContain('8 out of 10');
    expect(end).toContain('A new best. Your best before was 60%.');
    expect(end).toContain('Play another round');
  });

  it('major or minor: all wrong is 0 percent, all right is 100', () => {
    const a = fakeApi();
    playRound(earChords, {}, a, () => false);
    expect(a.log.mock.calls[0][0].pace).toBe(0);
    const b = fakeApi({ pace: 100 });
    const { end } = playRound(earChords, {}, b, () => true);
    expect(b.log.mock.calls[0][0].pace).toBe(100);
    expect(end).toContain('That matches your best of 100%.');
    expect(end).toContain('Nothing missed.');
  });

  it('name the interval: offers only the intervals of the level, and logs the level', () => {
    for (const level of [1, 2, 3]) {
      const api = fakeApi();
      const rt = earIntervals.build({ level }, api);
      const el = fakeEl();
      rt.act('start', '');
      rt.draw(el, 0, false);
      expect(values(el.innerHTML).map(Number)).toEqual(levelIntervals(level).map(x => x.semis));
      rt.destroy();

      const { end } = playRound(earIntervals, { level }, api, i => i < 9);
      expect(pluck).toHaveBeenCalled();
      expect(api.log).toHaveBeenCalledTimes(1);
      expect(api.log.mock.calls[0][0]).toMatchObject({ pace: 90, label: `Level ${level}, 10 questions`, clean: true });
      expect(end).toContain(level < 3 ? `You are ready for level ${level + 1}` : 'That is every interval in this tool');
      expect(api.set).not.toHaveBeenCalled(); // the level is never changed for the player
    }
  });

  it('name the interval: 80 percent is ready for the next level, 70 is not', () => {
    const a = fakeApi();
    expect(playRound(earIntervals, { level: 1 }, a, i => i < 8).end).toContain('You are ready for level 2');
    const b = fakeApi();
    const { end } = playRound(earIntervals, { level: 1 }, b, i => i < 7);
    expect(end).not.toContain('You are ready');
    expect(b.log.mock.calls[0][0].pace).toBe(70);
  });

  it('moves on by itself after a right answer, and waits after a wrong one', () => {
    const api = fakeApi();
    const rt = earChords.build({}, api);
    rt.act('start', '');
    const st = rt.round.state;
    rt.act('answer', st.question.answer);
    expect(st.phase).toBe('answered');
    vi.advanceTimersByTime(2000);
    expect(st).toMatchObject({ phase: 'ask', asked: 2 });
    expect(api.redraw).toHaveBeenCalledTimes(1);
    rt.act('answer', st.question.answer === 'maj' ? 'min' : 'maj');
    vi.advanceTimersByTime(10000);
    expect(st).toMatchObject({ phase: 'answered', asked: 2 });
    // leaving the screen cancels the wait
    rt.act('next', '');
    rt.act('answer', st.question.answer);
    rt.destroy();
    vi.advanceTimersByTime(5000);
    expect(st.asked).toBe(3);
    expect(api.redraw).toHaveBeenCalledTimes(1);
  });
});

describe('tuner tool', () => {
  beforeEach(() => vi.clearAllMocks());

  it('draws, plays reference notes, and explains itself when there is no microphone', () => {
    const api = fakeApi();
    const rt = tuner.build({ ...tuner.defaults }, api);
    const el = fakeEl();
    rt.draw(el, 0, false);
    expect(rt.now(0)).toBeNull();
    expect(el.innerHTML).toContain('Turn on microphone');
    expect(el.innerHTML).toContain('secure address');
    expect([...el.innerHTML.matchAll(/data-tool="ref" data-v="(\d)"/g)].map(m => +m[1])).toEqual([0, 1, 2, 3, 4, 5]);
    for (let i = 0; i < 6; i++) {
      expect(rt.act('ref', i)).toBe(false);
      expect(pluck).toHaveBeenLastCalledWith(OPEN[i], undefined, expect.any(Number));
    }
    // No AudioContext and no navigator.mediaDevices here, so the microphone is refused.
    rt.act('mic', '');
    expect(rt.status()).toBe('blocked');
    rt.draw(el, 0, false);
    rt.destroy();
    expect(rt.status()).toBe('off');
    expect(api.log).not.toHaveBeenCalled();
  });

  it('updates the readout in place and releases the microphone on destroy', async () => {
    // A stand-in browser: a microphone stream, an analyser that hears a slightly flat A string, and a tiny DOM.
    const rate = 48000;
    const heard = wave(midiHz(45) * Math.pow(2, -12 / 1200), rate, 4096, [1, 0.5, 0.3]);
    const track = { stop: vi.fn() };
    const analyser = { fftSize: 0, connect: vi.fn(() => gain), disconnect: vi.fn(), getFloatTimeDomainData: buf => buf.set(heard) };
    const gain = { gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() };
    const source = { connect: vi.fn(), disconnect: vi.fn() };
    const ctx = { sampleRate: rate, state: 'running', destination: {}, createAnalyser: () => analyser, createGain: () => gain, createMediaStreamSource: vi.fn(() => source) };
    const audio = await import('../src/core/audio.js');
    audio.ensureAudio.mockReturnValue(ctx);
    audio.audioContext.mockReturnValue(ctx);
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [track] }));
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    let frames = [];
    vi.stubGlobal('requestAnimationFrame', fn => frames.push(fn));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const nodes = {};
    const node = () => ({ textContent: '', hidden: false, style: {}, dataset: {}, classList: { toggle: vi.fn() } });
    let built = 0;
    const el = {
      clientWidth: 1000, clientHeight: 560,
      set innerHTML(v) { built++; for (const k of Object.keys(nodes)) delete nodes[k]; nodes['.tuner'] = node(); },
      get innerHTML() { return ''; },
      querySelector: sel => (built ? (nodes[sel] ??= node()) : null),
      querySelectorAll: () => [],
    };

    const rt = tuner.build({}, fakeApi());
    rt.draw(el, 0, false);
    rt.act('mic', '');
    expect(getUserMedia).toHaveBeenCalledWith({ audio: { echoCancellation: false, noiseSuppression: false } });
    await Promise.resolve(); await Promise.resolve();
    expect(rt.status()).toBe('on');
    expect(source.connect).toHaveBeenCalledWith(analyser);
    expect(gain.gain.value).toBe(0); // the microphone is never heard
    expect(frames).toHaveLength(1);
    frames.shift()(1000);
    rt.draw(el, 0, false); // a resize must not rebuild the screen
    expect(built).toBe(1);
    expect(nodes['.tuner-letter'].textContent).toBe('A');
    expect(nodes['.tuner-cents'].textContent).toBe('12 cents flat');
    expect(nodes['.tuner-advice'].textContent).toBe('Tune up');
    expect(nodes['.tuner-marker'].style.left).toBe('38%');
    expect(nodes['.tuner'].dataset.state).toBe('flat');

    // An iPad hears a guitar at about a thousandth of full volume. After a moment of room hiss
    // (quieter still), a note that quiet is read; the hiss by itself is not.
    const hiss = Float32Array.from({ length: 4096 }, (_, i) => 0.00005 * Math.sin(i * 12.9898) * Math.cos(i * 78.233));
    const faint = heard.map((v, i) => v * 0.0004 + hiss[i]);
    let now = hiss;
    analyser.getFloatTimeDomainData = buf => buf.set(now);
    for (let k = 0; k < 40; k++) frames.shift()(3000 + k * 50);
    expect(nodes['.tuner-letter'].textContent).toBe('');
    now = faint;
    for (let k = 0; k < 4; k++) frames.shift()(6000 + k * 50);
    expect(nodes['.tuner-letter'].textContent).toBe('A');

    rt.destroy();
    await new Promise(r => setTimeout(r, 260)); // the microphone is let go a moment after leaving
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(cancelAnimationFrame).toHaveBeenCalled();
    const pending = frames.length;
    frames.forEach(fn => fn(2000)); // a frame that was already queued does nothing
    expect(frames).toHaveLength(pending);
    vi.unstubAllGlobals();
  });

  it('shows the message when permission is refused', async () => {
    const audio = await import('../src/core/audio.js');
    audio.ensureAudio.mockReturnValue({ sampleRate: 48000 });
    const track = { stop: vi.fn() };
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn(() => Promise.reject(new Error('NotAllowedError'))) } });
    const rt = tuner.build({}, fakeApi());
    rt.draw(fakeEl(), 0, false);
    rt.act('mic', '');
    expect(rt.status()).toBe('asking');
    await Promise.resolve(); await Promise.resolve();
    expect(rt.status()).toBe('blocked');
    expect(track.stop).not.toHaveBeenCalled();
    rt.destroy();
    vi.unstubAllGlobals();
    audio.ensureAudio.mockReturnValue(null);
  });
});
