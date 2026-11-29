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

export function pluck(midi, time, vol = 0.35) {
  if (!ctx) return;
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
}

// Chord notes low to high with a small gap between strings.
// up: true plays high to low (an upstroke).
export function strum(midis, time, vol = 0.22, up = false) {
  const order = up ? [...midis].reverse() : midis;
  order.forEach((m, i) => pluck(m, (time ?? audioTime()) + i * 0.016, vol));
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
