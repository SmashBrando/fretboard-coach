// Pitch detection for the tuner. Pure functions, no DOM and no audio nodes.
//
// detectPitch uses YIN: for every candidate period it measures how different
// the wave is from a copy of itself shifted by that period, picks the first
// period where the difference is clearly small, then refines it between
// samples with a parabola.

import { OPEN, STR_SHORT, midiHz } from './theory.js';

const MIN_HZ = 60; // below the low E (82.4 Hz), with room for a slack string
const MAX_HZ = 1200;
const MIN_RMS = 0.001; // quieter than this is treated as silence (an iPad microphone hears a guitar quietly)
const THRESHOLD = 0.12; // first dip under this is taken as the period
const LOOSE_THRESHOLD = 0.25; // the same two limits when following a note that is fading
const LOOSE_UNCLEAR = 0.45;
const MAX_UNCLEAR = 0.2; // if no dip gets this low, there is no clear pitch

let scratch = new Float32Array(0);

// Frequency in Hz of the clearest pitch in the samples, or null.
// minRms: quieter than this is silence. The tuner passes its own, measured from the room.
// loose: accept a less clear pitch. The tuner uses it to keep following a note it has already
// found while that note fades, and checks the answer is still the same note.
export function detectPitch(samples, sampleRate, minRms = MIN_RMS, loose = false) {
  const n = samples.length;
  if (!n || !sampleRate) return null;

  let mean = 0;
  for (let i = 0; i < n; i++) mean += samples[i];
  mean /= n;
  let power = 0;
  for (let i = 0; i < n; i++) { const v = samples[i] - mean; power += v * v; }
  if (!(Math.sqrt(power / n) >= minRms)) return null;

  const tauMin = Math.max(2, Math.floor(sampleRate / MAX_HZ));
  const tauMax = Math.min(Math.ceil(sampleRate / MIN_HZ), Math.floor(n / 2));
  if (tauMax <= tauMin + 2) return null;
  const w = n - tauMax; // samples compared at every shift

  // Difference function, then the cumulative mean normalised version of it.
  if (scratch.length < tauMax + 1) scratch = new Float32Array(tauMax + 1);
  const d = scratch;
  d[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let sum = 0;
    for (let j = 0; j < w; j++) { const diff = samples[j] - samples[j + tau]; sum += diff * diff; }
    running += sum;
    d[tau] = running > 0 ? (sum * tau) / running : 1;
  }

  // First dip under the threshold, followed down to its lowest point.
  let tau = -1;
  for (let t = tauMin; t < tauMax; t++) {
    if (d[t] < (loose ? LOOSE_THRESHOLD : THRESHOLD)) {
      while (t + 1 < tauMax && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  // Otherwise the deepest dip, if it is deep enough to trust.
  if (tau < 0) {
    let best = tauMin;
    for (let t = tauMin + 1; t < tauMax; t++) if (d[t] < d[best]) best = t;
    if (d[best] > (loose ? LOOSE_UNCLEAR : MAX_UNCLEAR)) return null;
    tau = best;
  }
  if (tau <= tauMin || tau >= tauMax - 1) return null; // ran into the edge of the range, not a real dip

  // Parabola through the dip and its two neighbours.
  const a = d[tau - 1], b = d[tau], c = d[tau + 1];
  const denom = a - 2 * b + c;
  const shift = denom > 0 ? (a - c) / (2 * denom) : 0;
  const hz = sampleRate / (tau + Math.max(-1, Math.min(1, shift)));
  return hz >= MIN_HZ && hz <= MAX_HZ ? hz : null;
}

export const centsBetween = (hz, target) => 1200 * Math.log2(hz / target);

// Tunings, thickest string first. midi is the note each open string is tuned to.
export const TUNINGS = {
  standard: { name: 'Standard', notes: ['E', 'A', 'D', 'G', 'B', 'E'], midi: [40, 45, 50, 55, 59, 64] },
  dropd: { name: 'Drop D', notes: ['D', 'A', 'D', 'G', 'B', 'E'], midi: [38, 45, 50, 55, 59, 64] },
  eb: { name: 'Half step down', notes: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'Eb'], midi: [39, 44, 49, 54, 58, 63] },
  d: { name: 'Whole step down', notes: ['D', 'G', 'C', 'F', 'A', 'D'], midi: [38, 43, 48, 53, 57, 62] },
  doubledropd: { name: 'Double drop D', notes: ['D', 'A', 'D', 'G', 'B', 'D'], midi: [38, 45, 50, 55, 59, 62] },
  dadgad: { name: 'DADGAD', notes: ['D', 'A', 'D', 'G', 'A', 'D'], midi: [38, 45, 50, 55, 57, 62] },
  openg: { name: 'Open G', notes: ['D', 'G', 'D', 'G', 'B', 'D'], midi: [38, 43, 50, 55, 59, 62] },
  opend: { name: 'Open D', notes: ['D', 'A', 'D', 'F#', 'A', 'D'], midi: [38, 45, 50, 54, 57, 62] },
  opene: { name: 'Open E', notes: ['E', 'B', 'E', 'G#', 'B', 'E'], midi: [40, 47, 52, 56, 59, 64] },
};
export const STRING_NTH = ['6th', '5th', '4th', '3rd', '2nd', '1st'];

// The string of a tuning closest to a frequency, or the one string asked for (only):
// { string (0 = thickest), cents }. Negative cents is flat, positive is sharp.
export function nearestIn(hz, midis, only = null) {
  if (!(hz > 0)) return null;
  if (only != null && midis[only] != null) return { string: only, cents: centsBetween(hz, midiHz(midis[only])) };
  let string = 0;
  let cents = Infinity;
  midis.forEach((midi, i) => {
    const c = centsBetween(hz, midiHz(midi));
    if (Math.abs(c) < Math.abs(cents)) { string = i; cents = c; }
  });
  return { string, cents };
}

// The open string closest to a frequency: { string (0 = low E), name, cents }.
// cents is how far the frequency is from that string: negative is flat, positive is sharp.
export function nearestString(hz) {
  if (!(hz > 0)) return null;
  let string = 0;
  let cents = Infinity;
  OPEN.forEach((midi, i) => {
    const c = centsBetween(hz, midiHz(midi));
    if (Math.abs(c) < Math.abs(cents)) { string = i; cents = c; }
  });
  return { string, name: STR_SHORT[string], cents };
}
