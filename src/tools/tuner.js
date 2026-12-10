// Tuner. Listens through the microphone, finds the pitch, and shows the
// nearest open string and how far off it is. Also plays each open string as
// a reference note.
//
// The readout changes many times a second, so the screen is built once in
// draw() and the loop only writes into the elements it finds there.

import './tuner.css';
import { audioContext, ensureAudio, pluck } from '../core/audio.js';
import { detectPitch, nearestString } from '../core/pitch.js';
import { OPEN, STR_NAME, STR_SHORT } from '../core/theory.js';

const IN_TUNE = 5; // cents either side that counts as in tune
const RANGE = 50; // cents shown either side of the middle of the meter
const HOLD_MS = 1200; // keep the last reading on screen this long after the sound stops
const EVERY_MS = 45; // how often the pitch is worked out
const DEAF_MS = 4000; // microphone on this long with total silence means no sound is reaching the app
const DEAF_MSG = 'The microphone is on but no sound is reaching the app. Turn it off and on again. If that does not help, close the app and open it again.';
const NEED_MSG = 'The tuner needs the app to be opened from a secure address (https or localhost) and permission to use the microphone. You can still use the reference notes below.';

// What the readout says for a pitch. Pure, so it can be tested.
export function reading(hz) {
  const near = hz ? nearestString(hz) : null;
  if (!near) return null;
  const cents = Math.round(near.cents);
  const ok = Math.abs(cents) <= IN_TUNE;
  return {
    string: near.string,
    name: near.name,
    cents,
    ok,
    state: ok ? 'ok' : cents < 0 ? 'flat' : 'sharp',
    amount: ok ? 'In tune' : `${Math.abs(cents)} cents ${cents < 0 ? 'flat' : 'sharp'}`,
    advice: ok ? 'Leave it there' : cents < 0 ? 'Tune up' : 'Tune down',
    pos: 50 + (Math.max(-RANGE, Math.min(RANGE, cents)) / RANGE) * 50, // percent along the meter
  };
}

const median = arr => [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)];

export default {
  id: 'tuner',
  group: 'Tools',
  title: 'Tuner',
  blurb: 'Tune each string by ear or with the microphone',
  mode: 'explore',
  noMetronome: true, // a click would get in the microphone's way
  history: false,
  defaults: {},
  controls: () => [],

  tips: [
    'Turn on the microphone, then play one open string and let it ring.',
    'If the marker is left of the middle the string is flat, so tune up. If it is right of the middle it is sharp, so tune down.',
    'Tune up to the note. If you go past it, drop below and come up again. The string holds its pitch better that way.',
    'No microphone? Tap a string button to hear the note and match it by ear.',
  ],

  build() {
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
      setText('.tuner-string', shown ? `${STR_NAME[shown.string]} string` : '');
      const deaf = mic === 'on' && loudest === 0 && onAt && performance.now() - onAt > DEAF_MS;
      setText('.tuner-cents', shown ? shown.amount : deaf ? DEAF_MSG : mic === 'on' ? 'Listening. Play one open string' : mic === 'blocked' ? 'Microphone is off' : 'Turn on the microphone, or tune by ear with the notes below');
      setText('.tuner-advice', shown ? shown.advice : '');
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
      const hz = detectPitch(buf, micCtx.sampleRate);
      if (hz) {
        // A jump to another note starts fresh; small wobbles are smoothed out.
        if (recent.length && Math.abs(1200 * Math.log2(hz / median(recent))) > 80) recent = [];
        recent.push(hz);
        if (recent.length > 5) recent.shift();
        lastHeard = t;
        shown = reading(median(recent));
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
      try { source?.disconnect(); analyser?.disconnect(); sink?.disconnect(); } catch { /* already gone */ }
      // The shared context is left alone: only one made for the microphone is closed.
      if (micCtx && micCtx !== audioContext()) micCtx.close?.().catch(() => {});
      stream = source = analyser = sink = micCtx = null;
      onAt = loudest = 0;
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
      // Echo cancelling and noise removal eat a ringing string, so both are off. The automatic
      // volume is left on: without it an iPad hears a guitar too quietly to read.
      nav.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }).then(got => {
        if (dead || mic !== 'asking') { got.getTracks().forEach(tr => tr.stop()); return; }
        stream = got;
        // A context made after the microphone is granted. On iPad one made earlier, for
        // playing sound, can hand the microphone nothing but silence.
        const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
        try { micCtx = Ctx ? new Ctx() : ctx; } catch { micCtx = ctx; }
        const ctx2 = micCtx;
        source = ctx2.createMediaStreamSource(stream);
        analyser = ctx2.createAnalyser();
        analyser.fftSize = 4096;
        analyser.smoothingTimeConstant = 0;
        buf = new Float32Array(analyser.fftSize);
        // The analyser goes to a silent gain so the browser keeps it running. The microphone is never heard.
        sink = ctx2.createGain();
        sink.gain.value = 0;
        source.connect(analyser);
        analyser.connect(sink).connect(ctx2.destination);
        if (ctx2.state !== 'running') ctx2.resume?.().catch(() => {});
        onAt = performance.now();
        loudest = 0;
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
        if (!find('.tuner')) {
          el.innerHTML = `<div class="tuner" data-mic="off" data-state="none">
            <div class="tuner-top">
              <button type="button" class="tuner-mic" data-tool="mic">Turn on microphone</button>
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
              ${OPEN.map((_, i) => `<button type="button" data-tool="ref" data-v="${i}"><b>${STR_SHORT[i]}</b><i>${STR_NAME[i].split(' ')[0]}</i></button>`).join('')}
            </div>
          </div>`;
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
          if (OPEN[i] != null) pluck(OPEN[i], undefined, 0.4);
          return false;
        }
        if (name === 'mic') {
          if (mic === 'on' || mic === 'asking') { stopMic(); mic = 'off'; }
          else startMic();
        }
      },
      // For tests and debugging.
      status: () => mic,
      destroy() {
        dead = true;
        stopMic();
        mic = 'off';
        host = null;
      },
    };
  },
};
