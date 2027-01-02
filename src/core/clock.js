// The master clock. One per app. Everything that happens in time runs on it.
//
// Sound is scheduled a little ahead on the audio clock (so it never drifts),
// and visuals are fired from an animation frame loop when their time arrives.
//
// Tick numbering: tick 0 is beat 1 of bar 1. The count-in uses negative ticks.

import { audioTime, click, ensureAudio, outputLatency } from './audio.js';

const LOOKAHEAD = 0.12; // seconds of audio scheduled ahead

// Pure stepper: given a position, emit every tick due before `horizon`.
// Kept free of timers and audio so it can be tested.
export function advance(pos, horizon, opts) {
  const out = [];
  while (pos.time < horizon) {
    const sd = opts.subdiv;
    const BEATS = opts.beats || 4;
    const beatIndex = Math.floor(pos.tick / sd);
    const sub = ((pos.tick % sd) + sd) % sd;
    const beat = ((beatIndex % BEATS) + BEATS) % BEATS;
    const bar = Math.floor(beatIndex / BEATS);
    const countIn = pos.tick < 0;
    if (!countIn && sub === 0 && beat === 0 && bar > 0 && opts.auto) {
      pos.sinceStep++;
      if (pos.sinceStep >= opts.auto.bars && pos.bpm < opts.auto.max) {
        pos.bpm = Math.min(opts.auto.max, pos.bpm + opts.auto.inc);
        pos.sinceStep = 0;
      }
    }
    out.push({ tick: pos.tick, time: pos.time, sub, beat, bar, countIn, bpm: pos.bpm });
    pos.time += 60 / (pos.bpm * sd);
    pos.tick++;
  }
  return out;
}

const listeners = new Set();
let pos = null;
let opts = null;
let pending = [];
let timer = null;
let raf = null;
let startedAt = 0;
let topBpm = 0;

export const clock = {
  running: false,
  bpm: 0,

  // opts: { bpm, subdiv, beats (per bar, default 4), countInBars, auto: {inc, bars, max} | null, clickOn, accentOn (false: beat 1 sounds like the rest), onSchedule(ev), onStop() }
  // onSchedule runs ahead of time and is where a tool queues its sounds.
  // onStop is called once when this run ends, whoever ends it: a stop, or something else
  // starting the clock (a drill taking over from the floating metronome, or the other way).
  // That is how each of them knows it no longer has the clock.
  start(o) {
    ensureAudio();
    clock.stop();
    opts = { ...o };
    const t0 = audioTime() + 0.08;
    pos = { tick: -(o.countInBars || 0) * (o.beats || 4) * o.subdiv, time: t0, bpm: o.bpm, sinceStep: 0 };
    pending = [];
    clock.running = true;
    clock.bpm = o.bpm;
    topBpm = o.bpm;
    startedAt = 0;
    pump();
    timer = setInterval(pump, 25);
    raf = requestAnimationFrame(frame);
  },

  stop() {
    if (!clock.running) return null;
    clock.running = false;
    clearInterval(timer);
    cancelAnimationFrame(raf);
    const seconds = startedAt ? Math.max(0, audioTime() - startedAt) : 0;
    const result = { seconds, bpm: clock.bpm, topBpm };
    pending = [];
    const done = opts && opts.onStop;
    if (done) { opts.onStop = null; done(); }
    return result;
  },

  // Change the tempo while running. Takes effect within about a tenth of a second.
  setBpm(bpm) {
    if (!clock.running) return;
    pos.bpm = bpm;
    pos.sinceStep = 0;
    // Ticks already queued were made at the old tempo. Relabel them, or a listener
    // would see the old number arrive a moment later and think the tempo went back.
    for (const ev of pending) ev.bpm = bpm;
    clock.bpm = bpm;
  },

  // Turn auto speed-up on, off or change it while running. auto: { inc, bars, max } or null.
  setAuto(auto) {
    if (!clock.running) return;
    opts.auto = auto;
    pos.sinceStep = 0;
  },

  setClick(on) {
    if (clock.running) opts.clickOn = on;
  },

  setAccent(on) {
    if (clock.running) opts.accentOn = on;
  },

  // Bars played since the last tempo step (for "next step in N bars").
  get sinceStep() { return pos ? pos.sinceStep : 0; },

  // Visual listeners get each tick when it is actually heard.
  onTick(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

function pump() {
  if (!clock.running) return;
  for (const ev of advance(pos, audioTime() + LOOKAHEAD, opts)) {
    if (ev.sub === 0 && (opts.clickOn || ev.countIn)) click(ev.time, ev.beat === 0 && opts.accentOn !== false, ev.countIn);
    if (!ev.countIn && opts.onSchedule) opts.onSchedule(ev);
    pending.push(ev);
  }
}

function frame() {
  if (!clock.running) return;
  // Show each tick when it is heard, not when it is sent to the speaker.
  const now = audioTime() - outputLatency();
  while (pending.length && pending[0].time <= now) {
    const ev = pending.shift();
    if (!ev.countIn && !startedAt) startedAt = ev.time;
    clock.bpm = ev.bpm;
    if (ev.bpm > topBpm) topBpm = ev.bpm;
    listeners.forEach(fn => fn(ev));
  }
  raf = requestAnimationFrame(frame);
}
