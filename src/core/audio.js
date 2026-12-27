// Web Audio only. Sound must be unlocked by a tap (ensureAudio).
// Every sound takes a start time on the audio clock so the master clock
// can schedule it ahead.

import { midiHz } from './theory.js';

let ctx = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // On iPad, keep sound playing even when the device is set to silent.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch {
    ctx = null;
  }
  return ctx;
}

export const audioTime = () => (ctx ? ctx.currentTime : performance.now() / 1000);

// How long sound takes to leave the speaker (larger on Bluetooth). Capped so a bad report cannot freeze the display.
export const outputLatency = () => (ctx ? Math.min(0.4, (ctx.outputLatency || 0) + (ctx.baseLatency || 0)) : 0);

// A plain sine tone, for ear training and tuning references.
export function tone(hz, time, seconds = 1, vol = 0.2) {
  if (!ctx) return;
  const t = time ?? ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + seconds + 0.05);
}
export const audioContext = () => ctx;

export function click(time, accent, countIn) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'square';
  o.frequency.value = countIn ? (accent ? 1320 : 880) : accent ? 1760 : 1100;
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(accent ? 0.22 : 0.12, time + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
  o.connect(g).connect(ctx.destination);
  o.start(time);
  o.stop(time + 0.07);
}

// Returns a function that silences this note, whether or not it has started yet.
export function pluck(midi, time, vol = 0.35) {
  if (!ctx) return () => {};
  const t = time ?? ctx.currentTime;
  const f = midiHz(midi);
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(f * 6, t);
  lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  for (const [type, mult, amp] of [['triangle', 1, 1], ['sine', 2, 0.25]]) {
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = type;
    o.frequency.value = f * mult;
    og.gain.value = amp;
    o.connect(og).connect(lp);
    o.start(t);
    o.stop(t + 1.3);
  }
  lp.connect(g).connect(ctx.destination);
  return () => { g.gain.cancelScheduledValues(0); g.gain.setValueAtTime(0, ctx.currentTime); };
}

// Chord notes low to high with a small gap between strings.
// up: true plays high to low (an upstroke).
export function strum(midis, time, vol = 0.22, up = false) {
  const order = up ? [...midis].reverse() : midis;
  const stops = order.map((m, i) => pluck(m, (time ?? audioTime()) + i * 0.016, vol));
  return () => stops.forEach(stop => stop());
}

// A short muted "chk" for muted strums.
export function chuck(time, vol = 0.18) {
  if (!ctx) return;
  const t = time ?? ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  const bp = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  bp.type = 'bandpass';
  bp.frequency.value = 900;
  g.gain.value = vol;
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(t);
}

/* ---------- the band: a more guitar-like string, a bass and drums ---------- */

// A plucked steel string (Karplus-Strong): a burst of noise fed round a short delay that
// dulls a little on every pass, which is how a real string rings and fades. Each note is
// worked out once and kept.
const strings = new Map();
function stringBuffer(midi) {
  const hit = strings.get(midi);
  if (hit && hit.rate === ctx.sampleRate) return hit;
  const sr = ctx.sampleRate, hz = midiHz(midi);
  const n = Math.max(2, Math.round(sr / hz + 0.5));
  const len = Math.floor(sr * 2.2);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  let prev = 0;
  for (let i = 0; i < n; i++) { prev = prev * 0.45 + (Math.random() * 2 - 1) * 0.55; d[i] = prev; } // softened noise: a pick, not a hiss
  const keep = 0.9965 - Math.min(0.004, hz / 400000); // high notes fade a little sooner
  for (let i = n; i < len; i++) d[i] = (d[i - n] + d[i - n + 1]) * 0.5 * keep;
  // The delay is a whole number of samples, so the pitch is nudged onto the note at playback.
  const out = { buf, rate: sr, tune: hz * (n - 0.5) / sr };
  strings.set(midi, out);
  return out;
}

// Move the pitch of a note as it plays. base is the playback rate of the plain note.
// glide: { from, to, start, end } moves it from one number of semitones off the note to
// another, between those two moments in seconds after it starts (a slide or a bend).
// glide.back: { start, end } then brings it back (a release).
// wobble: { start, depth } rocks it up by depth semitones and back, five times a second.
// With a glide too, it starts after the glide has ended.
export function bendPitch(param, base, t, seconds, glide, wobble) {
  param.value = base;
  const rate = semis => base * 2 ** (semis / 12);
  if (glide) {
    param.setValueAtTime(rate(glide.from), t);
    param.setValueAtTime(rate(glide.from), t + glide.start);
    param.exponentialRampToValueAtTime(rate(glide.to), t + glide.end);
    if (glide.back) {
      param.setValueAtTime(rate(glide.to), t + glide.back.start);
      param.exponentialRampToValueAtTime(rate(glide.from), t + glide.back.end);
    }
  }
  if (wobble) {
    const on = glide ? glide.to : 0; // on a bend, it rocks around the bent note
    if (!glide) param.setValueAtTime(rate(on), t);
    param.setValueAtTime(rate(on), t + wobble.start);
    for (let k = 1; wobble.start + k * 0.1 < seconds; k++) param.linearRampToValueAtTime(rate(on + (k % 2 ? wobble.depth : 0)), t + wobble.start + k * 0.1);
  }
}

// One guitar string. seconds cuts the note short (a muted or quick strum). glide and wobble: see
// bendPitch.
export function string(midi, time, vol = 0.3, seconds = 2, glide = null, wobble = null) {
  if (!ctx) return;
  const t = time ?? ctx.currentTime;
  const s = stringBuffer(midi);
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = s.buf;
  bendPitch(src.playbackRate, s.tune, t, seconds, glide, wobble);
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + Math.max(0.02, seconds - 0.06));
  g.gain.linearRampToValueAtTime(0, t + seconds);
  src.connect(g).connect(ctx.destination);
  src.start(t);
  src.stop(t + seconds + 0.02);
}

// A strum on the string sound. up: true plays high to low and a little quieter.
export function strumStrings(midis, time, vol = 0.2, up = false, seconds = 2) {
  const order = up ? [...midis].reverse() : midis;
  const t = time ?? audioTime();
  order.forEach((m, i) => string(m, t + i * (up ? 0.009 : 0.013), vol, seconds));
}

// A bass guitar note: round and low, with a soft attack.
export function bass(midi, time, seconds = 0.5, vol = 0.5) {
  if (!ctx) return;
  const t = time ?? ctx.currentTime;
  const f = midiHz(midi);
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(700, t);
  lp.frequency.exponentialRampToValueAtTime(220, t + seconds);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(vol * 0.5, t + seconds * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  for (const [type, mult, amp] of [['sawtooth', 1, 0.5], ['sine', 1, 0.8], ['sine', 2, 0.3]]) {
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = type;
    o.frequency.value = f * mult;
    og.gain.value = amp;
    o.connect(og).connect(lp);
    o.start(t);
    o.stop(t + seconds + 0.05);
  }
  lp.connect(g).connect(ctx.destination);
}

let noiseBuf = null;
function noise(time, seconds, vol, type, hz) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = noiseBuf;
  f.type = type;
  f.frequency.value = hz;
  g.gain.setValueAtTime(vol, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + seconds);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(time, Math.random() * 0.5, seconds + 0.02);
}

// Drums. kind is 'kick', 'snare' or 'hat'.
export function drum(kind, time, vol = 1) {
  if (!ctx) return;
  const t = time ?? ctx.currentTime;
  if (kind === 'hat') { noise(t, 0.045, 0.1 * vol, 'highpass', 7500); return; }
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  if (kind === 'kick') {
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
    g.gain.setValueAtTime(0.75 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  } else {
    o.type = 'triangle';
    o.frequency.setValueAtTime(230, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    g.gain.setValueAtTime(0.28 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    noise(t, 0.17, 0.3 * vol, 'highpass', 1800);
  }
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.3);
}
