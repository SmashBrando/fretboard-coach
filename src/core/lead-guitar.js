// The rock guitar in Solo Lessons: recordings of single notes on a real electric guitar
// (public/guitar, public domain), played through an amp made here with heavy drive. All notes go
// through the one amp, so two at once grind together as they do on a real one.
// Until the recordings have loaded, or if they cannot, the plain string is played instead.

import { audioContext, bendPitch, ensureAudio, string } from './audio.js';

export const NOTES = [45, 48, 50, 55, 59, 61, 64, 67, 71, 72, 74, 77, 80, 82, 85]; // the pitches recorded
const SHARP = { 45: 0.1 }; // how far a recording is out of tune, in semitones
export const nearest = midi => NOTES.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));

let files = null; // the recordings as downloaded, kept so they are fetched once
let amp = null;   // { ctx, input, buffers, loading }

// Start the download. Needs no tap, so a lesson calls it as it opens.
export function loadLead() {
  files ??= Promise.all(NOTES.map(async k => {
    const r = await fetch(`${import.meta.env.BASE_URL}guitar/${k}.wav`);
    if (!r.ok) throw new Error(`guitar note ${k}: ${r.status}`);
    return r.arrayBuffer();
  })).catch(() => { files = null; return null; }); // try again next time
  return files;
}

function buildAmp(ctx) {
  const filter = (type, hz, q = 0.7, gain = 0) => {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = hz; f.Q.value = q; f.gain.value = gain;
    return f;
  };
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const drive = ctx.createWaveShaper();
  drive.oversample = '4x';
  drive.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 6 + 0.15) - Math.tanh(0.15));
  const input = gain(1), out = gain(0.07); // quiet enough to hear the click over it
  // Less bass and more middle into the drive, then the speaker: little above 5000 Hz.
  [input, filter('highpass', 200), filter('peaking', 900, 0.8, 5), gain(17), drive,
    filter('highpass', 90), filter('peaking', 750, 0.9, -3), filter('lowpass', 5000), filter('lowpass', 5000, 1.1), out, ctx.destination]
    .reduce((a, b) => a.connect(b));
  // A quiet echo.
  const delay = ctx.createDelay(1), wet = gain(0.1), again = gain(0.3);
  delay.delayTime.value = 0.33;
  out.connect(delay).connect(wet).connect(ctx.destination);
  delay.connect(again).connect(delay);
  return { ctx, input, buffers: null };
}

// Get the amp and the notes ready for the sound that is on now. Called by the first note.
function ready() {
  const ctx = audioContext();
  if (!ctx) return null;
  if (amp?.ctx !== ctx) {
    const mine = amp = buildAmp(ctx);
    mine.loading = loadLead().then(async list => {
      if (!list) { if (amp === mine) amp = null; return; }
      // decodeAudioData empties what it is given, so it gets a copy.
      const got = await Promise.all(list.map(b => ctx.decodeAudioData(b.slice(0))));
      mine.buffers = new Map(NOTES.map((k, i) => [k, got[i]]));
    }).catch(() => { if (amp === mine) amp = null; });
  }
  return amp;
}

// Load and build it all before the first note is due. Call it from a tap.
export function warmLead() { ensureAudio(); ready(); }

// One note. glide and wobble are as in string(). soft: sounded by the fretting hand (a hammer-on,
// pull-off or slide), so it starts just after the pick's click in the recording.
// hold: keep a long note singing, as a loud amp does, where the string alone would have died away.
export function lead(midi, time, seconds, { glide = null, wobble = null, soft = false, hold = false } = {}) {
  const a = ready();
  // A note tapped before the recordings are ready waits for them, a moment at most.
  if (a && !a.buffers && time == null) {
    a.loading.then(() => { if (a.buffers) lead(midi, undefined, seconds, { glide, wobble, soft, hold }); else string(midi, undefined, 0.4, seconds, glide, wobble); });
    return;
  }
  if (!a?.buffers) { string(midi, time, soft ? 0.3 : 0.4, seconds, glide, wobble); return; }
  const { ctx } = a, t = time ?? ctx.currentTime, k = nearest(midi), vol = soft ? 0.65 : 0.9;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = a.buffers.get(k);
  bendPitch(src.playbackRate, 2 ** ((midi - k - (SHARP[k] || 0)) / 12), t, seconds, glide, wobble);
  g.gain.setValueAtTime(soft ? 0 : vol, t);
  if (soft) g.gain.linearRampToValueAtTime(vol, t + 0.012);
  const end = hold ? vol * Math.min(60, 10 ** Math.max(0, seconds - 1.05)) : vol;
  if (end > vol) { g.gain.setValueAtTime(vol, t + 1); g.gain.exponentialRampToValueAtTime(end, t + seconds - 0.05); } else g.gain.setValueAtTime(vol, t + seconds - 0.05);
  g.gain.linearRampToValueAtTime(0, t + seconds);
  src.connect(g).connect(a.input);
  src.start(t, soft ? 0.05 : 0);
  src.stop(t + seconds + 0.02);
}
