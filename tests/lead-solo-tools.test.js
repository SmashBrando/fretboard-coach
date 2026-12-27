import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/core/audio.js', () => ({
  pluck: vi.fn(),
  strum: vi.fn(),
  strumStrings: vi.fn(),
  string: vi.fn(),
  bass: vi.fn(),
  drum: vi.fn(),
  chuck: vi.fn(),
  tone: vi.fn(),
  click: vi.fn(),
  ensureAudio: vi.fn(),
  audioTime: () => 0,
}));

import { chuck, pluck, strum } from '../src/core/audio.js';
import { TECHNIQUES, TECH_FRETS, connectData, connectOptions, posOptions, scaleInPosition, techniqueSteps } from '../src/core/lead.js';
import { PROMPTS, promptAt, promptOrder, promptPlan, soloContext, soloDots } from '../src/core/solo.js';
import { KEYS, MAXF, OPEN, PROGS, SCALES, mod, pcAt, upDown } from '../src/core/theory.js';
import connectPositions from '../src/tools/connect-positions.js';
import phrasePrompts from '../src/tools/phrase-prompts.js';
import scalePositions, { scaleAll } from '../src/tools/scale-positions.js';
import scaleChord from '../src/tools/scale-chord.js';
import backingTracks from '../src/tools/backing-tracks.js';
import { BPM_RANGE, GENRES, TRACKS, embedUrl, trackKeys, tracksFor } from '../src/core/backing.js';
import soloTargets from '../src/tools/solo-targets.js';
import techniques from '../src/tools/techniques.js';

const ALL_KEYS = KEYS.map(k => k[1]);
const SCALE_IDS = Object.keys(SCALES);
const SHAPES5 = ['C', 'A', 'G', 'E', 'D'];

beforeEach(() => vi.clearAllMocks());

describe('scale positions', () => {
  it('every note is in the scale, inside the position, and the walk rises then falls', () => {
    for (const key of ALL_KEYS) for (const id of SCALE_IDS) for (const pos of SHAPES5) for (const r2r of [true, false]) {
      const { sc, sroot, g, notes } = scaleInPosition(key, id, pos, r2r);
      for (const iv of sc.ints) expect(notes.map(n => n.iv)).toContain(iv);
      for (const n of notes) {
        expect(sc.ints).toContain(mod(n.midi - sroot));
        expect(n.midi).toBe(OPEN[n.s] + n.f);
        expect(n.f).toBeGreaterThanOrEqual(g.from);
        expect(n.f).toBeLessThanOrEqual(g.to);
      }
      const seq = upDown(notes);
      const top = seq.findIndex(n => n.order === notes.length - 1);
      for (let i = 1; i < seq.length; i++) {
        if (i <= top) expect(seq[i].midi).toBeGreaterThan(seq[i - 1].midi);
        else expect(seq[i].midi).toBeLessThan(seq[i - 1].midi);
      }
      const full = scaleInPosition(key, id, pos, false).notes;
      if (r2r && notes.length < full.length) { expect(notes[0].iv).toBe(0); expect(notes[notes.length - 1].iv).toBe(0); }
    }
  });
  it('offers five positions in every key', () => {
    for (const key of ALL_KEYS) expect(posOptions(key).map(o => o[0]).sort()).toEqual([...SHAPES5].sort());
  });
});

describe('connecting two positions', () => {
  it('shared notes are in both positions and the path rises through a shared note', () => {
    for (const key of ALL_KEYS) for (const id of SCALE_IDS) for (const [pair] of connectOptions(key)) {
      const d = connectData(key, id, pair);
      const at = n => `${n.s}:${n.f}`;
      const low = new Set(d.low.map(at)), high = new Set(d.high.map(at));
      expect(d.gb.from).toBeGreaterThanOrEqual(d.ga.from);
      expect(d.shared.length).toBeGreaterThan(0);
      for (const n of d.shared) { expect(low.has(at(n))).toBe(true); expect(high.has(at(n))).toBe(true); }
      for (const n of d.onlyLow) expect(high.has(at(n))).toBe(false);
      for (const n of d.onlyHigh) expect(low.has(at(n))).toBe(false);
      expect(d.shared.length + d.onlyLow.length).toBe(d.low.length);
      for (let i = 1; i < d.path.length; i++) expect(d.path[i].midi).toBeGreaterThan(d.path[i - 1].midi);
      const cross = d.path.filter(n => n.part === 'cross');
      expect(cross).toHaveLength(1);
      expect(at(cross[0])).toBe(at(d.pivot));
      const parts = d.path.map(n => n.part).join(' ');
      expect(parts).toMatch(/^(low )*cross( high)*$/);
      for (const n of d.path) expect((n.part === 'high' ? high : low).has(at(n))).toBe(true);
    }
  });
  it('has four pairs in every key', () => {
    for (const key of ALL_KEYS) expect(connectOptions(key).map(o => o[0])).toEqual([0, 1, 2, 3]);
  });
});

describe('technique exercises', () => {
  it('stay on one string within frets 0 to 15 and always say what to do', () => {
    for (const id of Object.keys(TECHNIQUES)) for (const fret of TECH_FRETS) for (let string = 0; string < 6; string++) {
      const ex = techniqueSteps(id, fret, string);
      expect(ex.steps.length).toBeGreaterThanOrEqual(4);
      expect(ex.lo).toBeGreaterThanOrEqual(0);
      expect(ex.hi).toBeLessThanOrEqual(MAXF);
      for (const st of ex.steps) {
        expect(st.s).toBe(string);
        for (const f of [st.f, ...(st.also ? [st.also.f] : [])]) { expect(f).toBeGreaterThanOrEqual(0); expect(f).toBeLessThanOrEqual(MAXF); }
        expect(st.line.length).toBeGreaterThan(5);
        expect(st.line).not.toMatch(/—|undefined|NaN/);
        expect(String(st.mark).length).toBeGreaterThan(0);
        for (const p of st.plays) { expect(p.midi).toBeGreaterThanOrEqual(OPEN[string]); expect(p.midi).toBeLessThanOrEqual(OPEN[string] + MAXF); }
      }
      expect(ex.steps.some(st => st.mark === ex.tech.mark)).toBe(true);
    }
  });
  it('clamps settings that are out of range', () => {
    const ex = techniqueSteps('nope', 99, 12);
    expect(ex.id).toBe('hammer');
    expect(ex.hi).toBeLessThanOrEqual(MAXF);
    expect(ex.string).toBe(5);
  });
  it('bends play the target pitch for reference', () => {
    for (const [id, semis] of [['bendHalf', 1], ['bendWhole', 2]]) {
      const ex = techniqueSteps(id, 5, 3);
      const bent = OPEN[3] + 7, target = bent + semis;
      expect(ex.steps[0].plays.map(p => p.midi)).toEqual([target]);
      const bendStep = ex.steps.find(st => st.big === 'b');
      expect(bendStep.f).toBe(7);
      expect(bendStep.plays.map(p => p.midi)).toEqual([bent, target]);
      expect(bendStep.plays[1].beats).toBeGreaterThan(0);
    }
  });
  it('hammer-ons go up and pull-offs come down', () => {
    const h = techniqueSteps('hammer', 5, 3).steps, p = techniqueSteps('pull', 5, 3).steps;
    for (let i = 0; i < h.length; i += 2) { expect(h[i + 1].f).toBeGreaterThan(h[i].f); expect(p[i + 1].f).toBeLessThan(p[i].f); }
    expect(h[0].line).toBe('Pick fret 5, then hammer on to fret 6');
  });
  it('the tool plays the bend reference a little after the picked note', () => {
    const rt = techniques.build({ ...techniques.defaults, technique: 'bendWhole', bpm: 60, sound: true }, {});
    rt.sound(1, { time: 10, sub: 0, beat: 1, bar: 0, tick: 1, bpm: 60 });
    expect(pluck.mock.calls.map(c => [c[0], c[1]])).toEqual([[OPEN[3] + 7, 10], [OPEN[3] + 9, 10.5]]);
    const pm = techniques.build({ ...techniques.defaults, technique: 'palm', bpm: 60, sound: true }, {});
    pm.sound(0, { time: 0, sub: 0, beat: 0, bar: 0, tick: 0, bpm: 60 });
    expect(chuck).toHaveBeenCalledTimes(1);
  });
});

describe('solo targets', () => {
  // Hundreds of thousands of notes: mismatches are collected and asserted once per setup,
  // because an expect() per note took 30 seconds on a slow build machine.
  it('every target is a chord tone, every chord tone in range is a target, and the rest are scale notes', () => {
    for (const key of ALL_KEYS) for (let prog = 0; prog < PROGS.length; prog++) for (const scale of SCALE_IDS) for (const pos of [...SHAPES5, 'all']) {
      const wrong = [];
      const check = (ok, what) => { if (!ok) wrong.push(what); };
      const ctx = soloContext({ key, prog, scale, pos });
      check(ctx.chords.length === PROGS[prog].degs.length, 'number of chords');
      for (const chord of ctx.chords) {
        check(chord.tones.length === 3, 'three chord tones');
        check(chord.midis.length >= 3, 'at least three notes in the chord');
        for (const m of chord.midis) check(chord.tones.includes(mod(m)), `chord note ${m}`);
        for (const show of ['all', 'targets']) {
          const dots = soloDots(ctx, chord, show);
          check(dots.some(d => d.target), 'a target is shown');
          for (const d of dots) {
            const at = `${show} ${d.s}:${d.f}`;
            check(pcAt(d.s, d.f) === d.pc, `${at} note`);
            check(d.target === chord.tones.includes(d.pc), `${at} target`);
            check(!!d.ring === d.target, `${at} ring`);
            if (!d.target) { check(show === 'all', `${at} shown`); check(ctx.sc.ints.includes(mod(d.pc - ctx.sroot)), `${at} in the scale`); }
          }
          const shown = new Set(dots.map(d => `${d.s}:${d.f}`));
          for (let s = 0; s < 6; s++) for (let f = ctx.g.from; f <= ctx.g.to; f++) if (chord.tones.includes(pcAt(s, f))) check(shown.has(`${s}:${f}`), `${show} ${s}:${f} missing`);
        }
      }
      expect(wrong, `key ${key}, progression ${prog}, ${scale}, ${pos}`).toEqual([]);
    }
  }, 20000);
  it('names the chords and their notes', () => {
    const ctx = soloContext({ key: 0, prog: 1, scale: 'majpent', pos: 'C' });
    expect(ctx.chords.map(c => c.name)).toEqual(['C', 'G', 'Am', 'F']);
    expect(ctx.chords[2].toneNames).toEqual(['A', 'C', 'E']);
  });
  it('strums the chord of the bar, only when sound is on', () => {
    const s = { ...soloTargets.defaults, bpm: 70, sound: true, auto: false, prog: 1, feel: 'strum' };
    const rt = soloTargets.build(s, {});
    const ctx = soloContext(s);
    rt.sound(2, { time: 3, sub: 0, beat: 0, bar: 2, tick: 8, bpm: 70 });
    expect(strum).toHaveBeenCalledWith(ctx.chords[2].midis, 3);
    strum.mockClear();
    soloTargets.build({ ...s, sound: false }, {}).sound(2, { time: 3, bar: 2 });
    expect(strum).not.toHaveBeenCalled();
  });
});

describe('phrase prompts', () => {
  it('the order is a shuffle that is the same every time for a seed', () => {
    for (const seed of [0, 1, 42, 123456789, 2 ** 32 - 1]) {
      const a = promptOrder(seed), b = promptOrder(seed);
      expect(a).toEqual(b);
      expect([...a].sort((x, y) => x - y)).toEqual(PROMPTS.map((_, i) => i));
    }
    expect(promptOrder(1)).not.toEqual(promptOrder(2));
  });
  it('the loop is whole trips through the chords, with no prompt twice in a row', () => {
    for (const p of PROGS) for (const bars of [2, 4]) {
      const { length, slots } = promptPlan(p.degs.length, bars);
      expect(length % p.degs.length).toBe(0);
      expect(length % bars).toBe(0);
      expect(slots).toBeGreaterThanOrEqual(8);
      for (const seed of [3, 77, 2024]) {
        const order = promptOrder(seed);
        const at = i => promptAt(order, mod(i, length), bars);
        for (let i = 0; i < length; i++) {
          if (i % bars) expect(at(i)).toBe(at(i - 1));
          else expect(at(i)).not.toBe(at(i - 1));
        }
      }
    }
  });
  it('prompts are short, plain instructions', () => {
    expect(PROMPTS.length).toBeGreaterThanOrEqual(12);
    for (const p of PROMPTS) { expect(p.length).toBeLessThanOrEqual(34); expect(p).not.toMatch(/—|→/); expect(p[0]).toBe(p[0].toUpperCase()); }
  });
  it('keeps its prompts through redraws in one run, and strums the chord of every bar', () => {
    const s = { ...phrasePrompts.defaults, bpm: 70, sound: true, auto: false, bars: 4 };
    const rt = phrasePrompts.build(s, {});
    expect(rt.barsPerStep).toBe(1);
    const el = { clientWidth: 990, clientHeight: 420, innerHTML: '' };
    const said = html => html.match(/phrase-prompts-say[^>]*>([^<]+)</)[1];
    rt.draw(el, 0, true);
    const first = said(el.innerHTML);
    expect(PROMPTS).toContain(first);
    for (let bar = 0; bar < 4; bar++) for (let again = 0; again < 3; again++) { rt.draw(el, bar, true); expect(said(el.innerHTML)).toBe(first); }
    rt.draw(el, 4, true);
    expect(said(el.innerHTML)).not.toBe(first);
    rt.draw({ ...el, clientWidth: 700 }, 0, true);
    rt.draw(el, 0, true);
    expect(said(el.innerHTML)).toBe(first);
    const ctx = soloContext(s);
    for (let bar = 0; bar < rt.length; bar++) rt.sound(bar, { time: bar, sub: 0, beat: 0, bar, tick: bar * 4, bpm: 70 });
    expect(strum).toHaveBeenCalledTimes(rt.length);
    strum.mock.calls.forEach((c, bar) => expect(c[0]).toEqual(ctx.chords[bar % ctx.chords.length].midis));
    expect(rt.now(5).big).toBe(ctx.chords[1].name);
  });
});

/* ---------- smoke tests: every tool, every key, every option ---------- */

const TOOLS = [
  { tool: scalePositions, group: 'Lead', acts: [] },
  { tool: connectPositions, group: 'Lead', acts: [['play', ''], ['other', '']] },
  { tool: techniques, group: 'Lead', acts: [] },
  { tool: soloTargets, group: 'Solo', acts: [] },
  { tool: phrasePrompts, group: 'Solo', acts: [] },
];

function exercise(tool, settings, acts) {
  const api = { log: vi.fn(), best: () => null, toast: vi.fn(), redraw: vi.fn(), setStep: vi.fn(), set: vi.fn() };
  const rt = tool.build(settings, api);
  const el = { clientWidth: 680, clientHeight: 440, innerHTML: '' };
  expect(rt.length).toBeGreaterThan(0);
  const steps = [...new Set([0, 1, 2, 3, 5, Math.floor(rt.length / 2), rt.length - 1].filter(i => i < rt.length))];
  for (const i of steps) {
    for (const live of [true, false]) {
      el.innerHTML = '';
      rt.draw(el, i, live);
      expect(el.innerHTML.length).toBeGreaterThan(200);
      expect(el.innerHTML).toContain('<svg');
      expect(el.innerHTML).not.toMatch(/NaN|undefined|—/);
    }
    const now = rt.now(i);
    if (now) for (const v of [now.big, now.line, now.sub]) expect(String(v ?? '')).not.toMatch(/NaN|undefined|—/);
    const strip = rt.strip?.(i) ?? [];
    for (const c of strip) { expect(c.step).toBeGreaterThanOrEqual(0); expect(c.step).toBeLessThan(rt.length); }
    const ev = { time: 0, sub: 0, beat: 0, bar: i, tick: i, bpm: 70 };
    rt.sound?.(i, ev);
    rt.sound?.(i, { time: undefined, sub: 0, beat: 0, bar: 0, tick: i }); // a tap on a step button
    rt.onTick?.(ev);
  }
  rt.tap?.(60);
  for (const [name, value] of acts) {
    rt.act(name, value, null);
    rt.draw(el, 0, false);
    expect(el.innerHTML).toContain('<svg');
    expect(rt.now(0)).toBeTruthy();
  }
  rt.destroy?.();
  expect(String(rt.heading)).not.toMatch(/NaN|undefined|—/);
  for (const [, t] of rt.legend || []) expect(t).not.toMatch(/NaN|undefined|—/);
  return rt;
}

describe.each(TOOLS)('$tool.id', ({ tool, group, acts }) => {
  const base = { ...tool.defaults, bpm: 70, sound: true, auto: false };

  it('meets the tool contract', () => {
    expect(['Drills', 'Chords', 'Scales', 'Songs', 'Lead', 'Solo']).toContain(tool.group);
    expect(tool.title).toBeTruthy();
    expect(tool.blurb).toBeTruthy();
    expect(tool.tips.length).toBeGreaterThan(0);
    for (const t of [tool.title, tool.blurb, ...tool.tips]) expect(t).not.toMatch(/—|→/);
    if (tool.mode !== 'explore') {
      expect(tool.pace(base, 70)).toBeGreaterThan(0);
      expect(tool.paceUnit).toBeTruthy();
      expect(tool.describe(base)).not.toMatch(/NaN|undefined|—/);
      expect([1, 2, 3, 4]).toContain(tool.subdiv(base));
    }
  });

  // 7 short controls were measured to fit the side panel at 1024x768.
  it('never shows more than 7 controls, and each setting has a default', () => {
    for (const key of ALL_KEYS) {
      const controls = tool.controls({ ...base, key });
      expect(controls.filter(c => c.type !== 'note').length).toBeLessThanOrEqual(7);
      for (const c of controls) {
        if (c.key && c.key !== 'sound') expect(tool.defaults).toHaveProperty(c.key);
        if (c.options) expect(c.options.map(o => String(o[0]))).toContain(String({ ...base, key }[c.key]));
        if (c.label) expect(c.label).not.toMatch(/—|→/);
      }
    }
  });

  it('draws and plays in all 12 keys with every option of every control', () => {
    for (const key of ALL_KEYS) {
      const s0 = 'key' in tool.defaults ? { ...base, key } : base;
      exercise(tool, s0, acts);
      exercise(tool, { ...s0, sound: false }, acts);
      for (const c of tool.controls(s0)) {
        if (c.type === 'toggle') { exercise(tool, { ...s0, [c.key]: !s0[c.key] }, acts); continue; }
        if (!c.options) continue;
        for (const [value] of c.options) {
          const s = { ...s0, [c.key]: value };
          // The controls shown can depend on the settings, so walk those too.
          const changed = tool.controls(s).map(x => x.key).join() !== tool.controls(s0).map(x => x.key).join() || tool.id === 'techniques';
          if (changed) for (const c2 of tool.controls(s)) if (c2.options && c2.key !== c.key) {
            for (const [v2] of c2.options) exercise(tool, { ...s, [c2.key]: v2 }, acts);
          }
          exercise(tool, s, acts);
          if (tool.describe) expect(tool.describe(s)).not.toMatch(/NaN|undefined|—/);
          if (tool.subdiv) expect(tool.pace(s, 70)).toBe(70 * (tool.paceUnit === 'BPM' ? 1 : tool.subdiv(s)));
        }
      }
      if (!('key' in tool.defaults)) break;
    }
  });

  it('copes with settings saved by an older version', () => {
    exercise(tool, { ...base, key: 99, scale: 'gone', pos: 'Z', pair: 9, prog: 99, technique: 'gone', fret: 40, string: 9, bars: 3, show: 'x', label: 'x' }, acts);
  });
});

describe('the Scales steps', () => {
  const el = () => ({ clientWidth: 680, clientHeight: 440, innerHTML: '' });
  it('step 1 shows the chord inside every scale position', () => {
    for (const [, key] of KEYS) for (const scale of ['major', 'majpent', 'minpent', 'blues']) for (const pos of ['C', 'A', 'G', 'E', 'D']) for (const show of ['both', 'scale', 'chord']) for (const label of ['int', 'finger', 'note']) {
      const rt = scaleChord.build({ ...scaleChord.defaults, key, scale, pos, show, label }, {});
      const box = el();
      rt.draw(box, 0, false);
      expect(box.innerHTML).toContain('<svg');
      expect(box.innerHTML).not.toMatch(/NaN|undefined|null|—/);
      expect(rt.act('scale')).toBe(false);
      expect(rt.act('chord')).toBe(false);
    }
    const box = el();
    scaleChord.build({ ...scaleChord.defaults, key: 0, scale: 'major', pos: 'A' }, {}).draw(box, 0, false);
    expect(box.innerHTML).toContain('C major scale in the A shape area. Its chord is C');
    expect(box.innerHTML).toContain('C (R), E (3), G (5)');
    // Root to root in the open position is the scale as it is first taught: x 3, 0 2 3, 0 2, 0 1.
    const octave = scaleChord.build({ ...scaleChord.defaults, key: 0, scale: 'major', pos: 'C', show: 'scale' }, {});
    pluck.mockClear();
    octave.act('scale');
    expect(pluck.mock.calls.slice(0, 8).map(c => c[0])).toEqual([48, 50, 52, 53, 55, 57, 59, 60]);
    expect(pluck).toHaveBeenCalledTimes(15);
    const off = vi.fn();
    pluck.mockReturnValue(off);
    octave.act('scale');
    octave.act('scale');
    expect(off).toHaveBeenCalledTimes(15);
    pluck.mockReset();
    const whole = scaleChord.build({ ...scaleChord.defaults, key: 0, scale: 'major', pos: 'C', show: 'scale', rootToRoot: false }, {});
    whole.act('scale');
    expect(pluck.mock.calls.length).toBeGreaterThan(15);
    scaleChord.build({ ...scaleChord.defaults, key: 0, scale: 'minpent', pos: 'G' }, {}).draw(box, 0, false);
    expect(box.innerHTML).toContain('Its chord is Am');
    expect(box.innerHTML).toContain('A (R), C (b3), E (5)');
  });
  it('step 3 walks every position low to high, each ending on its chord', () => {
    for (const [, key] of KEYS) for (const scale of ['major', 'minpent']) for (const endChord of [true, false]) {
      const rt = scaleAll.build({ ...scaleAll.defaults, key, scale, endChord, sound: true, bpm: 70 }, {});
      const strip = rt.strip(0);
      expect(strip).toHaveLength(5);
      expect(strip.map(c => c.step)).toEqual([...strip.map(c => c.step)].sort((a, b) => a - b));
      for (let i = 0; i < rt.length; i++) {
        const box = el();
        rt.draw(box, i, true);
        expect(box.innerHTML).toContain('<svg');
        const now = rt.now(i);
        for (const v of [now.big, now.line, now.sub]) expect(String(v ?? '')).not.toMatch(/NaN|undefined|—/);
        rt.sound(i, { time: 1, sub: 0 });
        expect(rt.strip(i).filter(c => c.on).length).toBeLessThanOrEqual(1);
      }
    }
    const rt = scaleAll.build({ ...scaleAll.defaults, key: 0, scale: 'major', endChord: true, bpm: 70 }, {});
    expect(rt.strip(0).map(c => c.main)).toEqual(['C', 'A', 'G', 'E', 'D']);
    const second = rt.strip(0)[1].step;
    expect(rt.now(second - 1)).toMatchObject({ big: 'C', sub: expect.stringContaining('Next: the A shape area') });
    expect(rt.now(second).line).toMatch(/^A shape\. Note 1 of/);
    const plain = scaleAll.build({ ...scaleAll.defaults, key: 0, scale: 'major', endChord: false, bpm: 70 }, {});
    expect(plain.now(plain.strip(0)[1].step - 1).line).toContain('Move to the A shape area');
    expect(scaleAll.controls(scaleAll.defaults).some(c => c.key === 'pos')).toBe(false);
    expect(scaleAll.describe({ key: 0, scale: 'major' })).toBe('C major scale, every position');
  });
  it('the scale picked in one step is there in the next', async () => {
    const { setTool, toolSettings } = await import('../src/core/store.js');
    setTool(scaleChord, { key: 2, scale: 'minpent', pos: 'E', label: 'note' });
    expect(toolSettings(scalePositions)).toMatchObject({ key: 2, scale: 'minpent', pos: 'E', label: 'order' });
    expect(toolSettings(scaleAll)).toMatchObject({ key: 2, scale: 'minpent' });
    expect(toolSettings(soloTargets)).toMatchObject({ key: 2, scale: 'minpent', pos: 'C' });
  });
});

describe('Backing tracks', () => {
  it('reads every track title into a key, type, tempo and a scale to play', () => {
    expect(TRACKS).toHaveLength(115);
    expect(new Set(TRACKS.map(t => t.id)).size).toBe(115);
    for (const t of TRACKS) {
      expect(t.id).toMatch(/^\d+$/);
      expect(['major', 'minor', 'drums']).toContain(t.kind);
      expect([...GENRES, 'Drums']).toContain(t.genre);
      if (t.kind !== 'drums') expect(trackKeys()).toContain(t.root);
      expect(t.scale.length).toBeGreaterThan(5);
    }
    const no = n => TRACKS.find(t => t.no === n);
    expect(no('0069')).toMatchObject({ root: 'E', kind: 'minor', bpm: 100, chords: 'Em G D C', keyName: 'E Minor', genre: 'Pop Rock', scale: 'E minor pentatonic' });
    expect(no('0070')).toMatchObject({ root: 'E', kind: 'major', blues: true, genre: 'Blues', keyName: 'E Major', scale: 'E minor pentatonic or the E blues scale' });
    expect(no('0026')).toMatchObject({ root: 'A', kind: 'minor' });
    expect(no('0073')).toMatchObject({ kind: 'major', keyName: 'A Mixolydian', scale: 'A major pentatonic' });
    expect(no('0117')).toMatchObject({ kind: 'drums', keyName: 'Drums Only' });
    expect(no('0119').genre).toBe('Ballad');
    expect(no('0060').genre).toBe('Southern and Country');
    expect(tracksFor('A', 'all', 'Blues').length).toBeGreaterThan(2);
    expect(tracksFor('A', 'all', 'Blues').every(t => t.blues && t.root === 'A')).toBe(true);
    for (const g of GENRES) expect(TRACKS.some(t => t.genre === g)).toBe(true);
    expect(BPM_RANGE).toEqual([50, 150]);
    expect(tracksFor('A', 'all', 'all', [50, 80]).every(t => t.bpm <= 80)).toBe(true);
    expect(tracksFor('A', 'all', 'all', [105, 150]).every(t => t.bpm >= 105)).toBe(true);
    expect(tracksFor('A', 'major').some(t => t.bpm == null)).toBe(true);
    expect(tracksFor('A', 'major', 'all', [50, 145]).some(t => t.bpm == null)).toBe(false);
    expect(tracksFor('C', 'major').every(t => t.root === 'C' && t.kind === 'major')).toBe(true);
    const tempos = tracksFor('C').filter(t => t.kind !== 'drums').map(t => t.bpm || 999);
    expect(tempos).toEqual([...tempos].sort((a, b) => a - b));
    expect(tracksFor('C').at(-1).kind).toBe('drums');
    expect(embedUrl('123')).toContain('https://bandcamp.com/EmbeddedPlayer/track=123/');
  });
  it('shows the tracks of a key and only rebuilds the player when the track changes', () => {
    const sets = [];
    const rt = backingTracks.build({ ...backingTracks.defaults, root: 'A', track: '315389385' }, { set: (k, v) => sets.push([k, v]) });
    expect(rt.heading).toBeUndefined();
    expect(rt.act('pick', '282966944')).toBe(false);
    expect(sets).toEqual([['track', '282966944']]);
    expect(backingTracks.controls().find(c => c.key === 'root').options[0][0]).toBe('C');
  });
});

describe('choosing what to play', () => {
  it('keeps the key next to the scale in the side panel, with no pickers in the main area', () => {
    for (const tool of [scalePositions, soloTargets]) {
      const s = { ...tool.defaults, bpm: 70, sound: true };
      const row = tool.controls(s).find(c => c.type === 'row');
      expect(row.items[0].key).toBe('key');
      expect(row.items[0].options).toHaveLength(12);
      expect(row.items.every(i => i.key in tool.defaults)).toBe(true);
      const rt = tool.build(s, {});
      const el = { clientWidth: 680, clientHeight: 440, innerHTML: '' };
      rt.draw(el, 0, false);
      expect(el.innerHTML).not.toContain('data-tool="key"');
    }
    expect(scalePositions.build({ ...scalePositions.defaults, bpm: 70 }, {}).now(0).line).toMatch(/^Note 1 of 8\. Root/);
  });
});

describe('ending a scale on the chord', () => {
  const base = { ...scalePositions.defaults, bpm: 70, sound: true, scale: 'major' };
  it('goes up, back down to the bottom note, waits a bar, then holds the chord for a bar', () => {
    const rt = scalePositions.build({ ...base, endChord: true }, {});
    const plain = scalePositions.build({ ...base, endChord: false }, {});
    expect(rt.length).toBe(plain.length + 1 + 4 + 4);
    expect(rt.now(rt.length - 4).line).toContain('End on the chord. Strum C');
    expect([8, 7, 6, 5].map(k => rt.now(rt.length - k).line)).toEqual([4, 3, 2, 1].map(n => `Get your fingers on C. Strum it in ${n}.`));
    expect(rt.now(rt.length - 9).line).toContain('Root');
    expect(rt.strip(0).at(-1)).toMatchObject({ top: 'End', main: 'C', step: rt.length - 8 });
    expect(plain.strip(0).at(-1).top).not.toBe('End');
  });
  it('strums the chord once, on the first beat of that bar', () => {
    const rt = scalePositions.build({ ...base, endChord: true }, {});
    strum.mockClear();
    for (let k = 8; k >= 1; k--) rt.sound(rt.length - k, { time: 9, sub: 0 });
    expect(strum).toHaveBeenCalledTimes(1);
  });
  it('ignores an old notes-per-click setting, and uses a minor chord for a minor scale', () => {
    expect(scalePositions.subdiv({ subdiv: 3 })).toBe(1);
    expect(scalePositions.pace({ subdiv: 3 }, 80)).toBe(80);
    expect(scalePositions.controls({ ...base, subdiv: 2 }).some(c => c.key === 'subdiv')).toBe(false);
    expect(scalePositions.build({ ...base, endChord: true, subdiv: 2 }, {}).length).toBe(scalePositions.build({ ...base, endChord: false }, {}).length + 1 + 8);
    const minor = scalePositions.build({ ...base, scale: 'minpent', endChord: true }, {});
    expect(minor.now(minor.length - 1).big).toBe('Am');
    for (const [, key] of KEYS) for (const scale of Object.keys(SCALES)) for (const pos of ['C', 'A', 'G', 'E', 'D']) {
      const rt = scalePositions.build({ ...base, key, scale, pos, endChord: true }, {});
      const el = { clientWidth: 800, clientHeight: 400, innerHTML: '' };
      rt.draw(el, rt.length - 1, true);
      expect(el.innerHTML).toContain('chord');
    }
  });
});

describe('open position scales as the instructor writes them', () => {
  const S = ['E', 'A', 'D', 'G', 'B', 'e'];
  const tab = (key, scale, pos, r2r = true) => scaleInPosition(key, scale, pos, r2r).notes.map(n => S[n.s] + n.f).join(' ');
  it('C major: 3 on A, 0 2 3 on D, 0 2 on G, 0 1 on B', () => {
    expect(tab(0, 'major', 'C')).toBe('A3 D0 D2 D3 G0 G2 B0 B1');
  });
  it('A major reaches fret 4 and uses open strings', () => {
    expect(tab(9, 'major', 'A')).toBe('A0 A2 A4 D0 D2 D4 G1 G2');
  });
  it('A minor pentatonic at fret 5 is the usual two-notes-a-string box', () => {
    expect(tab(0, 'minpent', 'G', false)).toBe('E5 E8 A5 A7 D5 D7 G5 G7 B5 B8 e5 e8');
  });
  it('never gives the same pitch twice, and lists the major scale first', () => {
    for (const [, key] of KEYS) for (const id of Object.keys(SCALES)) for (const pos of ['C', 'A', 'G', 'E', 'D']) {
      const midis = scaleInPosition(key, id, pos, false).notes.map(n => n.midi);
      expect(new Set(midis).size).toBe(midis.length);
      expect([...midis].sort((a, b) => a - b)).toEqual(midis);
    }
    expect(Object.keys(SCALES)[0]).toBe('major');
  });
});

describe('band backing', () => {
  it('plays drums, bass and guitar in time, with the bass on the root and 5th of the chord', async () => {
    const { bandBeat, soloContext: ctxOf } = await import('../src/core/solo.js');
    const { mod: m } = await import('../src/core/theory.js');
    for (const key of [0, 9, 4, 6]) for (const chord of ctxOf({ key, prog: 0, scale: 'major', pos: 'C' }).chords) {
      const bar = [0, 1, 2, 3].flatMap(b => bandBeat(chord, b * 0.75, b, 80));
      const drums = bar.filter(e => e.what === 'drum');
      expect(drums.filter(e => e.kind === 'kick').map(e => e.time)).toEqual([0, 1.5]);
      expect(drums.filter(e => e.kind === 'snare').map(e => e.time)).toEqual([0.75, 2.25]);
      expect(drums.filter(e => e.kind === 'hat')).toHaveLength(8);
      const low = bar.filter(e => e.what === 'bass');
      expect(low.map(e => m(e.midi - chord.root))).toEqual([0, 0, 7, 0]);
      for (const e of low) { expect(e.midi).toBeGreaterThanOrEqual(23); expect(e.midi).toBeLessThanOrEqual(40); }
      const strums = bar.filter(e => e.what === 'strum');
      expect(strums.map(e => e.up)).toEqual([false, false, true, true, false, true]);
      for (const e of strums) for (const midi of e.midis) expect(chord.midis).toContain(midi);
      for (const e of bar) { expect(e.time).toBeGreaterThanOrEqual(0); expect(e.time).toBeLessThan(3); }
    }
  });
});

describe('backing track chords', () => {
  it('gives each track its progression, from the description or else the title', async () => {
    const { TRACKS, chordLine } = await import('../src/core/backing.js');
    const by = no => TRACKS.find(t => t.no === no).progression;
    expect(by('0001')).toEqual([['Verse', 'A - D - A - E x3', 'A - D - E - E x1'], ['Chorus', 'D A - E F#m - D A - E x3', 'D A - E F#m - D E - A x1']]);
    expect(by('0015')).toEqual([['', 'F - Dm - Bb - C']]); // only in the title
    expect(by('0010')).toEqual([]); // the artist does not list them
    expect(chordLine('D A - E F#m - D E - A x3')).toEqual({ bars: ['D A', 'E F#m', 'D E', 'A'], times: '3 times' });
    expect(chordLine('A - D - E - E x1').times).toBe('once');
    expect(chordLine('C - G - Am - F')).toEqual({ bars: ['C', 'G', 'Am', 'F'], times: '' });
    const listed = TRACKS.filter(t => t.kind !== 'drums' && t.progression.length);
    expect(listed.length).toBeGreaterThan(105);
    for (const t of listed) for (const [, ...lines] of t.progression) {
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.length).toBeLessThanOrEqual(3); // what fits above the track list
    }
  });
});

describe('backing track scales on the neck', () => {
  it('turns the scale advice into scales the app can draw', async () => {
    const { TRACKS, scaleOnNeck } = await import('../src/core/backing.js');
    const names = no => TRACKS.find(t => t.no === no).scales.map(x => scaleOnNeck(x).name);
    expect(names('0001')).toEqual(['A major pentatonic', 'A major scale']);
    expect(names('0012')).toEqual(['A minor pentatonic']);
    expect(names('0038')).toEqual(['A minor pentatonic', 'A blues scale']);
    expect(names('0070')).toEqual(['E minor pentatonic', 'E blues scale']); // a blues in a major key
    expect(names('0003')).toEqual(['C major pentatonic']);
    expect(names('0117')).toEqual([]); // drums only
    // What the panel says matches the Play line on every track.
    for (const t of TRACKS) for (const x of t.scales) expect(t.scale).toContain(scaleOnNeck(x).name.replace(/ scale$/, ''));
  });

  it('lays a scale over the whole neck or one of five positions', async () => {
    const { TRACKS, scaleOnNeck } = await import('../src/core/backing.js');
    const am = TRACKS.find(t => t.no === '0012').scales[0];
    const all = scaleOnNeck(am);
    expect(all.notes).toEqual(['A', 'C', 'D', 'E', 'G']);
    expect(all.root).toBe('A');
    expect(all.positions).toHaveLength(5);
    expect(all.spots.every(n => n.on)).toBe(true);
    expect(all.spots.filter(n => n.s === 0).map(n => n.f)).toEqual([0, 3, 5, 8, 10, 12, 15]);
    for (let p = 0; p < 5; p++) {
      const one = scaleOnNeck(am, p);
      const on = one.spots.filter(n => n.on);
      expect(on.length).toBeGreaterThanOrEqual(10);
      expect(on.length).toBeLessThan(all.spots.length);
      const g = one.positions[p];
      for (const n of on) expect(n.f >= g.from && n.f <= g.to).toBe(true);
    }
    // The familiar box at fret 5 is one of them.
    expect(all.positions.some(g => g.from <= 5 && g.to >= 8)).toBe(true);
  });

  it('opens and closes the panel, and says why when it cannot', () => {
    const calls = [], toasts = [];
    const api = { set: (k, v) => calls.push([k, v]), toast: t => toasts.push(t) };
    backingTracks.build({ ...backingTracks.defaults }, api).act('view', 'scale');
    expect(toasts).toEqual(['Tap a track first.']);
    const drum = TRACKS.find(t => t.kind === 'drums');
    backingTracks.build({ ...backingTracks.defaults, track: drum.id }, api).act('view', 'solo');
    expect(toasts).toHaveLength(2);
    const rt = backingTracks.build({ ...backingTracks.defaults, track: '315389385' }, api);
    rt.act('view', 'scale');
    rt.act('scalePos', 2);
    rt.act('scalePos', 'all');
    rt.act('scaleIx', 1);
    rt.act('view', 'solo');
    rt.act('soloPos', 3);
    rt.act('view', '');
    expect(calls).toEqual([['view', 'scale'], ['scalePos', 2], ['scalePos', 'all'], ['scaleIx', 1], ['view', 'solo'], ['soloPos', 3], ['view', '']]);
    // The same button again closes the view.
    const openRt = backingTracks.build({ ...backingTracks.defaults, track: '315389385', view: 'chords' }, api);
    openRt.act('view', 'chords');
    expect(calls.at(-1)).toEqual(['view', '']);
    openRt.act('tab', 'chords');
    expect(calls.at(-1)).toEqual(['view', 'chords']);
    openRt.act('big');
    expect(calls.at(-1)).toEqual(['big', true]);
    openRt.act('newSolo');
    expect(calls.at(-1)[0]).toBe('soloSeed');
  });
});

describe('made-up solos', () => {
  it('reads chord names', async () => {
    const { parseChord } = await import('../src/core/improv.js');
    expect(parseChord('F#m7')).toMatchObject({ root: 6, type: 'm7', pcs: [6, 9, 1, 4] });
    expect(parseChord('A/C#')).toMatchObject({ root: 9, type: 'maj', pcs: [9, 1, 4] });
    expect(parseChord('B7')).toMatchObject({ root: 11, type: '7' });
    expect(parseChord('GMaj9#11')).toMatchObject({ root: 7, type: 'maj7' });
    expect(parseChord('Bb')).toMatchObject({ root: 10, type: 'maj' });
    expect(parseChord('(/B)')).toBe(null);
  });

  it('lays out about 16 bars from the track, and keeps a 12-bar blues at 12', async () => {
    const { songBars, trackChords } = await import('../src/core/improv.js');
    const by = no => TRACKS.find(t => t.no === no);
    expect(songBars(by('0016')).map(b => b.chords[0].name).join(' ')).toBe('C G Am F C G Am F C G Am F C G Am F');
    expect(songBars(by('0070'))).toHaveLength(12);
    expect(songBars(by('0001'))).toHaveLength(16);
    expect(songBars(by('0001'))[8]).toMatchObject({ section: 'Chorus' });
    expect(songBars(by('0001'))[8].chords.map(c => c.name)).toEqual(['D', 'A']);
    expect(songBars(by('0010')).map(b => b.chords[0].name)).toEqual(Array(16).fill('Bm')); // no chords listed
    expect(songBars(by('0117'))).toEqual([]); // drums
    expect(trackChords(by('0001')).map(c => c.name)).toEqual(['A', 'D', 'E', 'F#m']);
    for (const t of TRACKS) { const n = songBars(t).length; expect(n === 0 || (n >= 12 && n <= 16)).toBe(true); }
  });

  it('writes a solo for every track that fits its chords and its scale position', async () => {
    const { makeSolo, soloPosition, SLOTS } = await import('../src/core/improv.js');
    const { scaleOnNeck } = await import('../src/core/backing.js');
    const { tabSvg, tabText } = await import('../src/ui/tab.js');
    const pc = n => (n.midi + 1200) % 12;
    let techs = 0, bends = 0;
    for (const t of TRACKS) for (const scale of t.scales) for (const seed of [1, 2, 3]) {
      const solo = makeSolo(t, scale, null, seed);
      expect(solo.pos).toBe(soloPosition(scale));
      expect(solo.bars.length).toBeGreaterThanOrEqual(12);
      const neck = scaleOnNeck(scale, solo.pos);
      const g = neck.positions[solo.pos];
      const inScale = new Set(neck.spots.map(n => `${n.s}:${n.f}`));
      solo.bars.forEach((bar, b) => {
        expect(bar.notes.length).toBeGreaterThan(0);
        bar.notes.forEach((n, k) => {
          expect(n.slot >= 0 && n.slot < SLOTS).toBe(true);
          if (k) expect(n.slot).toBeGreaterThan(bar.notes[k - 1].slot);
          expect(inScale.has(`${n.s}:${n.f}`)).toBe(true); // the fretted note is in the scale
          expect(n.f >= g.from && n.f <= g.to).toBe(true); // and in the chosen frets
          if (n.tech) techs++;
          if (n.bend) bends++;
          if (n.tech === 'h' || n.tech === '/') expect(n.f).toBeGreaterThan(bar.notes[k - 1].f);
          if (n.tech) expect(n.s).toBe(bar.notes[k - 1].s);
        });
        // A bar starts on a note of its chord whenever the position has one.
        const first = bar.notes[0];
        const reach = neck.spots.some(x => x.on && x.s >= 2 && bar.chords[0].pcs.includes((40 + [0, 5, 10, 15, 19, 24][x.s] + x.f) % 12));
        expect(bar.chords[0].pcs.includes(pc(first)) || !reach).toBe(true);
      });
      // It ends on the root when the last chord has it, and otherwise on a note of that chord.
      const last = solo.bars.at(-1).notes.at(-1);
      const end = solo.bars.at(-1).chords.at(solo.bars.at(-1).chords.length > 1 && last.slot >= SLOTS / 2 ? 1 : 0);
      const rootPc = (scale.key + ({ minpent: 9, blues: 9 }[scale.id] || 0)) % 12;
      const canEnd = neck.spots.some(x => x.on && x.s >= 2 && end.pcs.includes((40 + [0, 5, 10, 15, 19, 24][x.s] + x.f) % 12));
      if (end.pcs.includes(rootPc)) expect(pc(last)).toBe(rootPc);
      else if (canEnd) expect(end.pcs.includes(pc(last))).toBe(true);
      if (seed === 1) {
        const svg = tabSvg(solo, 584, 400);
        expect(svg).not.toMatch(/undefined|NaN/);
        expect(tabText(solo).split('\n')).toHaveLength(6);
      }
    }
    expect(techs).toBeGreaterThan(100);
    expect(bends).toBeGreaterThan(20);
  });

  it('gives the same solo for the same seed and a different one for another', async () => {
    const { makeSolo } = await import('../src/core/improv.js');
    const { tabText } = await import('../src/ui/tab.js');
    const t = TRACKS.find(x => x.no === '0038');
    expect(tabText(makeSolo(t, t.scales[0], 2, 5))).toBe(tabText(makeSolo(t, t.scales[0], 2, 5)));
    expect(tabText(makeSolo(t, t.scales[0], 2, 5))).not.toBe(tabText(makeSolo(t, t.scales[0], 2, 6)));
  });
});
