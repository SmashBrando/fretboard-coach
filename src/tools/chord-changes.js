// One-minute changes: count how many clean changes between two chords fit in 60 seconds.

import './chord-changes.css';
import { strum } from '../core/audio.js';
import { FINGER_KEY } from '../core/fingering.js';
import { BARRE_CHORDS, OPEN_CHORDS, namedChord } from '../core/rhythm.js';
import { voicingMidis } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { esc } from '../ui/dom.js';

const SECONDS = 60;
const OPTIONS = [...OPEN_CHORDS.map(c => [c.name, c.name]), ...BARRE_CHORDS.map(c => [c.name, `${c.name} (barre)`])];
const changes = n => `${n} ${n === 1 ? 'change' : 'changes'}`;

export default {
  id: 'chord-changes',
  group: 'Drills',
  title: 'One-minute changes',
  blurb: 'How many clean changes in 60 seconds',
  mode: 'explore',
  paceUnit: 'changes in a minute',
  defaults: { a: 'G', b: 'C', label: 'int' },
  headline: run => ({ num: run.pace, unit: 'changes' }),
  describe: s => `${namedChord(s.a).name} to ${namedChord(s.b).name}`,

  controls: () => [
    { key: 'a', label: 'First chord', type: 'select', options: OPTIONS },
    // C leads the second list so the two dropdowns do not open on the same chord.
    { key: 'b', label: 'Second chord', type: 'select', options: [OPTIONS[1], OPTIONS[0], ...OPTIONS.slice(2)] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers']] },
    { type: 'note', text: 'Tap a chord box to hear it.' },
  ],

  tips: [
    'Pick two chords you find hard to change between.',
    'Press Start round, then switch back and forth. Tap the big button each time the new chord rings clean.',
    'Only count clean changes. A slow clean change beats a fast buzzy one.',
    'Move all your fingers at the same time, and look for a finger that can stay put or slide.',
    'Do the same pair every day for a week and watch the number climb in History.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s, api) {
    const a = namedChord(s.a), b = namedChord(s.b);
    const label = `${a.name} to ${b.name}`;
    const same = a.name === b.name;
    const fing = s.label === 'finger';
    // Everything about the round lives here, not in the page.
    let phase = 'idle'; // idle | run | done
    let count = 0;
    let endAt = 0;
    let timer = null;
    let before = null; // best run before this round was logged

    const left = () => Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };

    function finish() {
      stopTimer();
      before = api.best();
      api.log({ pace: count, label, seconds: SECONDS, clean: true });
      phase = 'done';
      api.redraw();
    }

    function start() {
      stopTimer();
      count = 0;
      phase = 'run';
      endAt = Date.now() + SECONDS * 1000;
      timer = setInterval(() => (Date.now() >= endAt ? finish() : api.redraw()), 200);
    }

    const bestLine = best => (best ? `Your best so far is ${changes(best.pace)} (${esc(best.label)}).` : 'No score logged yet.');

    function idle(H) {
      const scale = Math.max(0.85, Math.min(1.5, (H - 215) / 140));
      const box = (c, which) => `<button type="button" class="chord-changes-box" data-tool="hear" data-v="${which}" aria-label="Hear ${c.name}"><b>${c.name}</b>${chordBox(c.v, scale, fing)}</button>`;
      return `<div class="chord-changes" data-phase="idle">
        <div class="chord-changes-pair">${box(a, 'a')}<span class="chord-changes-to">to</span>${box(b, 'b')}</div>
        <p class="chord-changes-hint">${same ? 'Pick two different chords in the side panel.' : 'Switch back and forth for one minute. Tap the big button after each clean change.'}${fing ? `<br>${FINGER_KEY}` : ''}</p>
        <button type="button" class="chord-changes-go" data-tool="start" ${same ? 'disabled' : ''}>Start round</button>
        <p class="chord-changes-best">${bestLine(api.best())}</p>
      </div>`;
    }

    function running() {
      const small = c => `<figure><b>${c.name}</b>${chordBox(c.v, 0.62, fing)}</figure>`;
      return `<div class="chord-changes" data-phase="run">
        <div class="chord-changes-top">${small(a)}
          <div class="chord-changes-clock"><b class="chord-changes-secs">${left()}</b><span>seconds left</span></div>
        ${small(b)}</div>
        <button type="button" class="chord-changes-hit" data-tool="hit"><b class="chord-changes-count">${count}</b><span>Tap after each clean change</span></button>
        <button type="button" class="ghost chord-changes-cancel" data-tool="cancel">Stop this round</button>
      </div>`;
    }

    function done() {
      const verdict = !before ? 'That is your first score. Beat it next time.'
        : count > before.pace ? `New best. Your old best was ${changes(before.pace)} (${esc(before.label)}).`
        : count === before.pace ? `That matches your best (${esc(before.label)}).`
        : `Your best is ${changes(before.pace)} (${esc(before.label)}).`;
      return `<div class="chord-changes" data-phase="done">
        <p class="chord-changes-kicker">${label}, one minute</p>
        <p class="chord-changes-score"><b>${count}</b><span>${count === 1 ? 'change' : 'changes'}</span></p>
        <p class="chord-changes-hint">${verdict}</p>
        <div class="chord-changes-row">
          <button type="button" class="chord-changes-go" data-tool="start">Go again</button>
          <button type="button" class="ghost" data-tool="reset">Back to the chords</button>
        </div>
      </div>`;
    }

    return {
      heading: label,
      now: () => null,
      strip: () => [],
      draw(el) {
        if (phase === 'run') {
          // While the round runs, only the two numbers change. The big button is
          // left in place so a tap that is in progress is never lost to a redraw.
          const secs = el.querySelector?.('.chord-changes-secs');
          const num = el.querySelector?.('.chord-changes-count');
          if (secs && num) { secs.textContent = left(); num.textContent = count; return; }
          el.innerHTML = running();
          return;
        }
        el.innerHTML = phase === 'done' ? done() : idle(el.clientHeight || 440);
      },
      act(name, value) {
        if (name === 'hear') { strum(voicingMidis((value === 'b' ? b : a).v)); return false; }
        if (name === 'start') { if (!same) start(); return true; }
        if (name === 'hit') { if (phase === 'run') count++; return true; }
        if (name === 'cancel' || name === 'reset') { stopTimer(); phase = 'idle'; count = 0; return true; }
        return false;
      },
      destroy() { stopTimer(); },
    };
  },
};
