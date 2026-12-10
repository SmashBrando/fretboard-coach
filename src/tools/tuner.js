// Tuner. Listens through the microphone, finds the pitch, and shows the
// nearest open string and how far off it is. Also plays each open string as
// a reference note.
//
// The readout changes many times a second, so the screen is built once in
// draw() and the loop only writes into the elements it finds there.

import './tuner.css';
import { audioContext, ensureAudio, pluck } from '../core/audio.js';
import { STRING_NTH, TUNINGS, detectPitch, nearestIn } from '../core/pitch.js';

const IN_TUNE = 5; // cents either side that counts as in tune
const RANGE = 50; // cents shown either side of the middle of the meter
const HOLD_MS = 2500; // keep the last reading on screen this long after the sound stops
const EVERY_MS = 45; // how often the pitch is worked out
const QUIETEST = 0.00008; // nothing quieter than this is ever read as a note
const LOUD_ENOUGH = 0.001; // anything this loud is always listened to, whatever the hiss
const FADING_ABOVE_HISS = 1.15; // a note already found is followed down to just above the hiss
const SAME_NOTE = 60; // cents: a fading reading this close to the last one is the same string
const ABOVE_HISS = 1.8; // a note must be this many times louder than the room's hiss
const RETRY_MS = 1500; // total silence this long after the microphone comes on: listen again on a fresh audio context
const DEAF_MS = 4000; // microphone on this long with total silence means no sound is reaching the app
const DEAF_MSG = 'The microphone is on but no sound is reaching the app. Turn it off and on again. If that does not help, close the app and open it again.';
const NEED_MSG = 'The tuner needs the app to be opened from a secure address (https or localhost) and permission to use the microphone. You can still use the reference notes below.';

// What the readout says for a pitch. Pure, so it can be tested.
// tuning: one of TUNINGS. lock: a string number (0 = thickest) to measure against whatever is
// played, or null to pick the nearest string.
export function reading(hz, tuning = TUNINGS.standard, lock = null) {
  const near = hz ? nearestIn(hz, tuning.midi, lock) : null;
  if (!near) return null;
  const cents = Math.round(near.cents);
  const ok = Math.abs(cents) <= IN_TUNE;
  const far = Math.abs(cents) > 99; // only happens when locked to a string
  return {
    string: near.string,
    name: tuning.notes[near.string],
    cents,
    ok,
    state: ok ? 'ok' : cents < 0 ? 'flat' : 'sharp',
    amount: ok ? 'In tune' : far ? `A long way ${cents < 0 ? 'flat' : 'sharp'}` : `${Math.abs(cents)} cents ${cents < 0 ? 'flat' : 'sharp'}`,
    advice: ok ? 'Leave it there' : cents < 0 ? 'Tune up' : 'Tune down',
    pos: 50 + (Math.max(-RANGE, Math.min(RANGE, cents)) / RANGE) * 50, // percent along the meter
  };
}

const median = arr => [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)];

// The microphone and what it is hearing. Kept here, not inside build(), so that changing
// a setting (which rebuilds the tool) does not turn the microphone off.
let host = null; // the main-area element, kept so the loop can write into it
let mic = 'off'; // off | asking | on | blocked
let stream = null;
let source = null;
let analyser = null;
let sink = null;
let buf = null;
let raf = null;
let dead = false;
let lastCalc = 0;
let lastHeard = 0;
let recent = [];
let shown = null; // the reading on screen
let oldSession = null;
let micCtx = null; // the tuner listens on its own audio context
let onAt = 0; // when the microphone came on
let loudest = 0; // the loudest sample seen since then
let level = 0; // how loud the microphone is now, 0 to 1 along the level bar
let retried = false;
let floor = 0; // the quietest the microphone has been lately: the hiss of the room

let stopTimer = null;

export default {
  id: 'tuner',
  group: 'Tools',
  title: 'Tuner',
  blurb: 'Tune each string by ear or with the microphone',
  mode: 'explore',
  noMetronome: true, // a click would get in the microphone's way
  history: false,
  defaults: { tuning: 'standard', lock: 'auto' },
  controls: s => {
    const t = TUNINGS[s.tuning] || TUNINGS.standard;
    return [
      { key: 'tuning', label: 'Tuning', type: 'select', options: Object.entries(TUNINGS).map(([k, v]) => [k, v.name === 'DADGAD' ? v.name : `${v.name}: ${v.notes.join(' ')}`.length > 27 ? v.name : `${v.name}: ${v.notes.join(' ')}`]) },
      { key: 'lock', label: 'Listen for', type: 'select', options: [['auto', 'Any string'], ...t.notes.map((n, i) => [String(i), `Only the ${STRING_NTH[i]} string, ${n}`])] },
      { type: 'note', text: 'Any string finds the nearest string by itself. Pick one string to lock the tuner to it: useful when a string is a long way out, or when changing to another tuning.' },
    ];
  },

  tips: [
    'Turn on the microphone, then play one open string and let it ring.',
    'The Sound level bar moves when the app can hear you. If it stays empty while you play, turn the microphone off and on again.',
    'If the marker is left of the middle the string is flat, so tune up. If it is right of the middle it is sharp, so tune down.',
    'Listen for locks the tuner to one string. It then measures whatever you play against that string, so it cannot jump to a neighbour.',
    'Tuning changes which notes the six strings are tuned to. Standard is E A D G B E, thickest string first. The Hear a string buttons change with it.',
    'Tune up to the note. If you go past it, drop below and come up again. The string holds its pitch better that way.',
    'No microphone? Tap a string button to hear the note and match it by ear.',
  ],

  build(s) {
    clearTimeout(stopTimer); // a settings change rebuilds the tool: the microphone stays on through it
    dead = false;
    if (mic !== 'on' && mic !== 'asking') mic = 'off';
    const tuningKey = TUNINGS[s?.tuning] ? s.tuning : 'standard';
    const tuning = TUNINGS[tuningKey];
    const lock = /^[0-5]$/.test(String(s?.lock)) ? +s.lock : null; // listen for this string only
    shown = null;
    recent = [];

    // A new audio context for listening, or the shared one where a second cannot be made.
    const freshCtx = () => {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
      try { return Ctx ? new Ctx() : audioContext(); } catch { return audioContext(); }
    };
    const unwire = () => { try { source?.disconnect(); analyser?.disconnect(); sink?.disconnect(); } catch { /* already gone */ } };
    // Microphone -> analyser -> a silent gain -> the speaker, so the browser keeps the
    // analyser running. The microphone is never heard.
    function wire() {
      unwire();
      source = micCtx.createMediaStreamSource(stream);
      analyser = micCtx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      buf = new Float32Array(analyser.fftSize);
      sink = micCtx.createGain();
      sink.gain.value = 0;
      source.connect(analyser);
      analyser.connect(sink).connect(micCtx.destination);
      if (micCtx.state !== 'running') micCtx.resume?.().catch(() => {});
    }

    const find = sel => (host && host.querySelector ? host.querySelector(sel) : null);
    const setText = (sel, text) => { const e = find(sel); if (e && e.textContent !== text) e.textContent = text; };

    // Everything that changes after the screen is built is written here.
    function sync() {
      const root = find('.tuner');
      if (!root) return;
      root.dataset.mic = mic;
      root.dataset.state = shown ? shown.state : 'none';
      setText('.tuner-mic', mic === 'on' ? 'Turn off microphone' : mic === 'asking' ? 'Waiting for permission' : 'Turn on microphone');
      const msg = find('.tuner-msg');
      if (msg) msg.hidden = mic !== 'blocked';
      setText('.tuner-letter', shown ? shown.name : '');
      setText('.tuner-string', shown ? `${STRING_NTH[shown.string]} string${lock != null ? ', locked' : ''}` : '');
      const deaf = mic === 'on' && loudest === 0 && onAt && performance.now() - onAt > DEAF_MS;
      setText('.tuner-cents', shown ? shown.amount : deaf ? DEAF_MSG : mic === 'on' ? (lock != null ? `Listening for the ${STRING_NTH[lock]} string, ${tuning.notes[lock]}` : 'Listening. Play one open string') : mic === 'blocked' ? 'Microphone is off' : 'Turn on the microphone, or tune by ear with the notes below');
      setText('.tuner-advice', shown ? shown.advice : '');
      const bar = find('.tuner-level i');
      if (bar) bar.style.width = `${Math.round((mic === 'on' ? level : 0) * 100)}%`;
      const marker = find('.tuner-marker');
      if (marker) { marker.hidden = !shown; if (shown) marker.style.left = `${shown.pos}%`; }
      host.querySelectorAll?.('.tuner-refs button').forEach((b, i) => b.classList.toggle('on', !!shown && shown.string === i));
    }

    function frame(t) {
      if (dead || mic !== 'on') return;
      raf = requestAnimationFrame(frame);
      if (t - lastCalc < EVERY_MS) return;
      lastCalc = t;
      if (analyser.getFloatTimeDomainData) analyser.getFloatTimeDomainData(buf);
      else {
        const bytes = new Uint8Array(buf.length);
        analyser.getByteTimeDomainData(bytes);
        for (let i = 0; i < buf.length; i++) buf[i] = (bytes[i] - 128) / 128;
      }
      // iPad can pause the context when the microphone starts or the app comes back.
      if (micCtx.state !== 'running') micCtx.resume?.().catch(() => {});
      if (loudest === 0) for (let i = 0; i < buf.length; i += 16) { const a = Math.abs(buf[i]); if (a > loudest) loudest = a; }
      // The level bar: from very quiet (-70 dB) to loud (-10 dB), falling back slowly.
      let power = 0;
      for (let i = 0; i < buf.length; i += 4) power += buf[i] * buf[i];
      const rms = Math.sqrt(power / (buf.length / 4));
      const db = 20 * Math.log10(rms || 1e-9);
      level = Math.max(Math.max(0, Math.min(1, (db + 80) / 55)), level * 0.85);
      // An iPad hears a guitar very quietly (about a thousandth of full volume), so there is no
      // fixed "too quiet" line. The room's hiss is tracked: it drops at once to anything quieter
      // and creeps up slowly, and a note is anything clearly louder than it.
      // While a note is on screen the hiss level is only allowed to fall, so a long ringing
      // string is not mistaken for the room getting noisier.
      if (rms > 0) floor = floor ? Math.min(rms, shown ? floor : floor * 1.01) : rms;
      // A note already found is followed down as it fades: nearly to the hiss, and with a
      // less clear pitch accepted, as long as it is still the same note.
      const following = !!shown && recent.length > 0;
      const quiet = Math.max(QUIETEST, Math.min(LOUD_ENOUGH, floor * (following ? FADING_ABOVE_HISS : ABOVE_HISS)));
      // Nothing at all is arriving: an iPad sometimes hands a context pure silence. Try once on a new one.
      if (loudest === 0 && !retried && performance.now() - onAt > RETRY_MS) {
        retried = true;
        unwire();
        if (micCtx !== audioContext()) micCtx.close?.().catch(() => {});
        micCtx = freshCtx();
        wire();
        return;
      }
      let hz = detectPitch(buf, micCtx.sampleRate, quiet);
      if (!hz && following) {
        const again = detectPitch(buf, micCtx.sampleRate, quiet, true);
        if (again && Math.abs(1200 * Math.log2(again / median(recent))) < SAME_NOTE) hz = again;
      }
      if (hz) {
        // A jump to another note starts fresh; small wobbles are smoothed out.
        if (recent.length && Math.abs(1200 * Math.log2(hz / median(recent))) > 80) recent = [];
        recent.push(hz);
        if (recent.length > 5) recent.shift();
        lastHeard = t;
        shown = reading(median(recent), tuning, lock);
      } else if (shown && t - lastHeard > HOLD_MS) {
        shown = null;
        recent = [];
      }
      sync();
    }

    function stopMic() {
      if (raf != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      raf = null;
      if (stream) stream.getTracks().forEach(tr => tr.stop());
      unwire();
      // The shared context is left alone: only one made for the microphone is closed.
      if (micCtx && micCtx !== audioContext()) micCtx.close?.().catch(() => {});
      stream = source = analyser = sink = micCtx = null;
      onAt = loudest = level = floor = 0;
      retried = false;
      // Give the iPad back its normal playback mode (set in core/audio.js).
      const nav = globalThis.navigator;
      if (oldSession && nav?.audioSession) { try { nav.audioSession.type = oldSession; } catch { /* not supported */ } }
      oldSession = null;
      shown = null;
      recent = [];
    }

    function startMic() {
      const nav = globalThis.navigator;
      const ctx = ensureAudio();
      if (!nav?.mediaDevices?.getUserMedia || !ctx) { mic = 'blocked'; return; }
      mic = 'asking';
      // On iPad the app plays sound in "playback" mode, which cannot record.
      if (nav.audioSession) { try { oldSession = nav.audioSession.type; nav.audioSession.type = 'play-and-record'; } catch { oldSession = null; } }
      // The listening context is made and started here, inside the tap. iPad Safari leaves a
      // context paused if it is made later, when the permission answer comes back.
      micCtx = freshCtx();
      if (micCtx.state !== 'running') micCtx.resume?.().catch(() => {});
      // On a laptop, echo cancelling and noise removal eat a ringing string, so both are off.
      // iPad and iPhone Safari (the browsers with audioSession) are the other way round: with
      // echo cancelling off they hand over the raw microphone, which hears a guitar at a tiny
      // fraction of full volume. With it on, the device turns the volume up by itself.
      const audio = nav.audioSession
        ? { echoCancellation: true, autoGainControl: true, noiseSuppression: false }
        : { echoCancellation: false, noiseSuppression: false };
      nav.mediaDevices.getUserMedia({ audio }).then(got => {
        if (dead || mic !== 'asking') { got.getTracks().forEach(tr => tr.stop()); return; }
        stream = got;
        if (!micCtx) micCtx = freshCtx();
        wire();
        onAt = performance.now();
        loudest = 0;
        retried = false;
        mic = 'on';
        sync();
        raf = requestAnimationFrame(frame);
      }).catch(() => {
        stopMic();
        mic = 'blocked';
        sync();
      });
    }

    return {
      length: 1,
      draw(el) {
        host = el;
        if (!find('.tuner') || find('.tuner').dataset.tuning !== tuningKey) {
          el.innerHTML = `<div class="tuner" data-mic="off" data-state="none">
            <div class="tuner-top">
              <button type="button" class="tuner-mic" data-tool="mic">Turn on microphone</button>
              <div class="tuner-level" aria-hidden="true"><span>Sound level</span><div><i></i></div></div>
              <p class="tuner-msg" hidden>${NEED_MSG}</p>
            </div>
            <div class="tuner-read" role="status" aria-live="off">
              <div class="tuner-letter"></div>
              <div class="tuner-words">
                <p class="tuner-advice"></p>
                <p class="tuner-cents"></p>
                <p class="tuner-string"></p>
              </div>
            </div>
            <div class="tuner-meter" aria-hidden="true">
              <span class="tuner-end">Flat</span>
              <div class="tuner-track">
                <i class="tuner-zone" style="left:${50 - (IN_TUNE / RANGE) * 50}%;width:${(IN_TUNE / RANGE) * 100}%"></i>
                ${[-40, -30, -20, -10, 0, 10, 20, 30, 40].map(c => `<i class="tuner-tick${c === 0 ? ' mid' : ''}" style="left:${50 + c}%"></i>`).join('')}
                <i class="tuner-marker" hidden></i>
              </div>
              <span class="tuner-end">Sharp</span>
            </div>
            <div class="tuner-refs">
              <p>Hear a string</p>
              ${tuning.midi.map((_, i) => `<button type="button" data-tool="ref" data-v="${i}"><b>${tuning.notes[i]}</b><i>${STRING_NTH[i]}</i></button>`).join('')}
            </div>
          </div>`;
          const made = find('.tuner');
          if (made) made.dataset.tuning = tuningKey;
        }
        sync();
      },
      now: () => null,
      strip: () => [],
      act(name, value) {
        // Any tap is a chance to wake a paused microphone context.
        if (micCtx && micCtx.state !== 'running') micCtx.resume?.().catch(() => {});
        if (name === 'ref') {
          const i = +value;
          if (tuning.midi[i] != null) pluck(tuning.midi[i], undefined, 0.4);
          return false;
        }
        if (name === 'mic') {
          if (mic === 'on' || mic === 'asking') { stopMic(); mic = 'off'; }
          else startMic();
        }
      },
      // For tests and debugging.
      status: () => mic,
      // Leaving the screen turns the microphone off. A settings change also ends this runtime,
      // but a new one is built straight away and cancels the timer, so the microphone stays on.
      destroy() {
        host = null;
        clearTimeout(stopTimer);
        const off = () => { dead = true; stopMic(); mic = 'off'; };
        if (mic === 'on' || mic === 'asking') stopTimer = setTimeout(off, 200);
        else off();
      },
    };
  },
};
