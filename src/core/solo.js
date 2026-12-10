// Shared logic for the Solo tools (target notes over chords, phrase prompts):
// the chords of a progression, which scale notes fit the chord playing now,
// the strummed backing, and the shuffled phrase prompts.

import { bass, drum, pluck, strum, strumStrings } from './audio.js';
import { fingerAt, handFret, positionFingers } from './fingering.js';
import { COL, KEYS, MAXF, PROGS, SHAPE_COL, chordColor, chordName, chordTones, keyName, mod, noteName, pcAt, pickVoicing, progChords, regionOf, resolvePos, voicingMidis } from './theory.js';
import { posOptions, scaleLabel, scaleOf, scaleOptions } from './lead.js';

export const SOLO_DEFAULTS = { key: 0, prog: 0, scale: 'major', pos: 'C' };

// The four controls both Solo tools share.
export const soloControls = s => [
  { key: 'key', label: 'Key', type: 'select', options: KEYS.map(([n, pc]) => [pc, n]) },
  { key: 'prog', label: 'Chords', type: 'select', options: PROGS.map((p, i) => [i, p.name]) },
  { key: 'scale', label: 'Scale', type: 'select', options: scaleOptions() },
  { key: 'pos', label: 'Position', type: 'select', options: [...posOptions(mod(+s.key || 0)), ['all', 'Whole neck (busy)']] },
];

// Everything worked out from the settings, once per build.
export function soloContext(s) {
  const key = mod(+s.key || 0);
  const prog = PROGS[+s.prog] || PROGS[0];
  const sc = scaleOf(s.scale);
  const sroot = mod(key + sc.rel);
  const chords = progChords(key, prog).map(c => {
    const tones = chordTones(c);
    const v = pickVoicing(c, 'open');
    return { ...c, name: chordName(c, key), tones, toneNames: tones.map(pc => noteName(pc, key)), midis: v ? voicingMidis(v) : [] };
  });
  const pv = s.pos === 'all' ? null : resolvePos(s.pos, key);
  const g = pv ? regionOf(pv) : { from: 0, to: MAXF };
  // Fingers only make sense inside one position, so the whole neck has none.
  const inScale = [];
  if (pv) for (let st = 0; st < 6; st++) for (let f = g.from; f <= g.to; f++) if (sc.ints.includes(mod(pcAt(st, f) - sroot))) inScale.push({ s: st, f });
  const hand = pv ? handFret(inScale) : null;
  return {
    key, prog, sc, sroot, chords, pv, g, hand,
    fingers: pv ? positionFingers(inScale, hand) : null,
    scaleName: scaleLabel(key, s.scale),
    regions: pv ? [{ from: g.from, to: g.to, label: `${pv.shape} shape`, color: SHAPE_COL[pv.shape] }] : [],
    describe: `${keyName(key)}: ${prog.name}`,
  };
}

// Dots for the neck while `chord` is playing. Chord notes are ringed targets,
// coloured by their job in the chord. show 'targets' hides everything else.
// A chord note that is not in the scale is still shown: it always fits.
// label 'finger' writes the finger for each note in place of its name.
export function soloDots(ctx, chord, show = 'all', label) {
  const dots = [];
  for (let s = 0; s < 6; s++) for (let f = ctx.g.from; f <= ctx.g.to; f++) {
    const pc = pcAt(s, f);
    const iv = mod(pc - ctx.sroot);
    const target = chord.tones.includes(pc);
    if (!target && (show === 'targets' || !ctx.sc.ints.includes(iv))) continue;
    const text = label === 'finger' && ctx.fingers ? fingerAt(ctx.fingers, { s, f }, ctx.hand) : noteName(pc, ctx.key);
    dots.push(target
      ? { s, f, pc, target, text, color: chordColor(mod(pc - chord.root)), ring: true }
      : { s, f, pc, target, text, color: ctx.sc.blue === iv ? COL.blue : COL.other, small: true, op: 0.6 });
  }
  return dots;
}

// Options for fretboard(): zoomed to the position while playing.
export const soloNeck = (ctx, chord, show, live, label) => ({
  dots: soloDots(ctx, chord, show, label),
  regions: ctx.regions,
  ...(live && ctx.pv ? { from: ctx.g.from - 1, to: ctx.g.to + 1 } : {}),
});

export const soloLegend = (ctx, show, label) => [
  [COL.root, 'Root of the chord'], [COL.third, '3rd'], [COL.fifth, '5th'],
  ['ring', 'In the chord now, aim here'],
  ...(show === 'targets' ? [] : [[COL.other, 'Other scale notes']]),
  ...(show !== 'targets' && ctx.sc.blue != null ? [[COL.blue, 'Blue note']] : []),
  ...(label === 'finger' ? [[null, ctx.fingers ? `Numbers are fingers, first finger at fret ${ctx.hand}` : 'Pick one position to see fingers']] : []),
];

// The backing for one beat of a bar.
//   band:  drums, a bass guitar and a strummed guitar (see bandBeat).
//   strum: a full strum on beat 1, then a lighter strum of the top strings.
//   bass:  the lowest note of the chord on beats 1 and 3, the top strings on 2 and 4.
//   ring:  one strum on beat 1, left to ring.
export function strumChord(chord, time, beat = 0, feel = 'strum', bpm = 80) {
  if (!chord || !chord.midis.length) return;
  if (feel === 'band') { bandBeat(chord, time, beat, bpm).forEach(play); return; }
  const top = chord.midis.slice(-4);
  if (feel === 'ring') { if (beat === 0) strum(chord.midis, time); return; }
  if (feel === 'bass') {
    if (beat % 2 === 0) pluck(chord.midis[0], time, beat === 0 ? 0.42 : 0.34);
    else strum(top, time, 0.16);
    return;
  }
  if (beat === 0) strum(chord.midis, time);
  else strum(top, time, 0.12);
}

// What the band plays in one beat of a four-beat bar, as a list of events, so it can be
// tested without sound. Times are in seconds; `and` is the half beat.
//   drums:  kick on 1 and 3, snare on 2 and 4, hi-hat on every half beat.
//   bass:   the chord's root on 1 and on the "and" of 2, its 5th on 3, the root again on 4.
//   guitar: down, down up, up down up (strums on 1, 2, 2 and, 3 and, 4, 4 and).
export function bandBeat(chord, time, beat, bpm) {
  const half = 30 / bpm, and = time + half;
  const b = mod(beat, 4);
  const root = 28 + mod(chord.root - 4); // the low octave of a bass guitar, E1 upward
  const fifth = root + 7 > 40 ? root - 5 : root + 7;
  const top = chord.midis.slice(-4);
  const out = [
    { what: 'drum', kind: 'hat', time, vol: 1 }, { what: 'drum', kind: 'hat', time: and, vol: 0.6 },
    { what: 'drum', kind: b % 2 === 0 ? 'kick' : 'snare', time, vol: 1 },
  ];
  const down = (t, vol, midis = chord.midis) => out.push({ what: 'strum', midis, time: t, vol, up: false, seconds: Math.max(0.25, half * 2.2) });
  const up = t => out.push({ what: 'strum', midis: top, time: t, vol: 0.1, up: true, seconds: Math.max(0.2, half * 1.2) });
  const low = (midi, t, len) => out.push({ what: 'bass', midi, time: t, seconds: Math.max(0.2, half * len) });
  if (b === 0) { down(time, 0.17); low(root, time, 2.6); }
  if (b === 1) { down(time, 0.13, top); up(and); low(root, and, 0.9); }
  if (b === 2) { up(and); low(fifth, time, 1.8); }
  if (b === 3) { down(time, 0.13, top); up(and); low(root, time, 1.8); }
  return out;
}

function play(e) {
  if (e.what === 'drum') drum(e.kind, e.time, e.vol);
  else if (e.what === 'bass') bass(e.midi, e.time, e.seconds);
  else strumStrings(e.midis, e.time, e.vol, e.up, e.seconds);
}

/* ---------- phrase prompts ---------- */

// Ideas for shaping a phrase. Instructions only, never notes to play.
export const PROMPTS = [
  'Play 3 notes, then stop',
  'End on a ringed note',
  'Repeat one 2-note idea',
  'Leave a full bar empty',
  'Use one bend',
  'Play the same idea higher',
  'Start on a ringed note',
  'Use only 2 strings',
  'Hold one long note',
  'Slide into a ringed note',
  'Play it again, change the ending',
  'Start after beat 1',
  'Use a hammer-on or pull-off',
  'Play quietly, then louder',
  'Go up, then come back down',
  'Ask a question, then answer it',
];

// Small seeded random number generator (mulberry32), so a shuffle can be repeated.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The numbers 0 to n-1 in a shuffled order that is always the same for a seed.
export function promptOrder(seed, n = PROMPTS.length) {
  const rnd = seeded(seed);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// How long one loop of prompts is, in bars. It is a whole number of trips
// through the chords and a whole number of prompts, so "bar i of the loop"
// always says which chord and which prompt are up. Aims for about 12 prompts.
export function promptPlan(chordCount, barsPerPrompt, want = 12) {
  const unit = (chordCount * barsPerPrompt) / gcd(chordCount, barsPerPrompt);
  const length = unit * Math.max(1, Math.ceil((want * barsPerPrompt) / unit));
  return { length, slots: length / barsPerPrompt };
}

// Which prompt is showing in bar i.
export const promptAt = (order, i, barsPerPrompt) => order[Math.floor(i / barsPerPrompt) % order.length];
