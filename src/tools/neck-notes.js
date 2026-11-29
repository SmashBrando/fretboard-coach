// Notes on the neck: learn where the notes are, then a 60 second quiz.

import './neck-notes.css';
import { pluck } from '../core/audio.js';
import { COL, OPEN, SHARP, FLAT, STR_NAME, mod } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

export const ROUND_SECONDS = 60;
const LANDMARKS = [3, 5, 7, 9, 12];
const NATURAL = new Set([0, 2, 4, 5, 7, 9, 11]);
const ALPHABET = [9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8]; // A up to G#
const SETS = { all: [0, 1, 2, 3, 4, 5], EA: [0, 1], E: [0], A: [1], D: [2], G: [3], B: [4], e: [5] };
const SET_NAME = { all: 'All strings', EA: 'Low E and A strings', E: 'Low E string', A: 'A string', D: 'D string', G: 'G string', B: 'B string', e: 'High e string' };

const name = pc => (NATURAL.has(pc) ? SHARP[pc] : `${SHARP[pc]}/${FLAT[pc]}`);

// Every spot that can be asked: [{ s, f, pc }]
export function quizPool(strings, frets, sharps) {
  const out = [];
  for (const s of SETS[strings] || SETS.all) for (let f = 0; f <= frets; f++) {
    const pc = mod(OPEN[s] + f);
    if (sharps || NATURAL.has(pc)) out.push({ s, f, pc });
  }
  return out;
}

// A random spot that is not the one just asked.
export function nextQuestion(pool, prev, rnd = Math.random) {
  const rest = prev && pool.length > 1 ? pool.filter(p => p.s !== prev.s || p.f !== prev.f) : pool;
  return rest[Math.min(rest.length - 1, Math.floor(rnd() * rest.length))];
}

// What is saved with each round, so runs on different settings can be told apart.
export const roundLabel = s => `${SET_NAME[s.strings] || SET_NAME.all}, ${s.sharps ? 'all notes' : 'natural notes'}, up to fret ${+s.frets === 5 ? 5 : 12}`;

function neckHtml(w, h, opts) {
  const box = { clientWidth: w, clientHeight: h, innerHTML: '' };
  fretboard(box, opts);
  return box.innerHTML;
}

export default {
  id: 'neck-notes',
  group: 'Scales',
  title: 'Notes on the neck',
  blurb: 'Learn the note names, then race the clock',
  mode: 'explore',
  paceUnit: 'correct answers in a minute',
  headline: run => ({ num: run.pace, unit: 'correct' }),
  defaults: { mode: 'learn', strings: 'E', frets: 12, sharps: false },

  controls: s => [
    { key: 'mode', label: 'Mode', type: 'seg', options: [['learn', 'Learn'], ['quiz', 'Quiz']] },
    { key: 'strings', label: 'Strings', type: 'select', options: Object.keys(SETS).map(k => [k, SET_NAME[k]]) },
    { key: 'frets', label: 'Frets', type: 'seg', options: [[5, 'Open to 5'], [12, 'Open to 12']] },
    { key: 'sharps', label: 'Include sharps and flats', type: 'toggle' },
    { type: 'note', text: s.mode === 'quiz' ? 'Changing a setting during a round ends it without saving.' : 'Tap any dot to hear that note. When a string feels familiar, switch to Quiz.' },
  ],

  tips: [
    'Start with the low E string, then the A string. Chord roots live on those two.',
    'Learn the landmark frets first: 3, 5, 7, 9 and 12. Fill in the rest from there.',
    'Natural notes are 2 frets apart, except B to C and E to F, which are 1 fret apart.',
    'Say each note name out loud as you play it.',
    'In Quiz, one string at a time is plenty. Your score is saved after each 60 second round so you can watch it climb.',
  ],

  build(s, api) {
    const setKey = SETS[s.strings] ? s.strings : 'all';
    const strings = SETS[setKey];
    const frets = +s.frets === 5 ? 5 : 12;
    const sharps = !!s.sharps;
    const quiz = s.mode === 'quiz';
    const pool = quizPool(setKey, frets, sharps);

    // Quiz state. Lives here so a redraw never loses it.
    let phase = 'idle'; // idle | run | done
    let startAt = 0, timer = null;
    let correct = 0, missed = 0;
    let q = null, last = null; // last: { s, f, pc, ok }
    let newBest = false;

    function finish() {
      clearTimeout(timer);
      timer = null;
      if (phase !== 'run') return;
      phase = 'done';
      const before = api.best();
      newBest = correct > 0 && (!before || correct > before.pace);
      api.log({ pace: correct, label: roundLabel(s), seconds: ROUND_SECONDS, clean: true });
      api.redraw();
    }

    function start() {
      clearTimeout(timer);
      phase = 'run';
      correct = 0;
      missed = 0;
      last = null;
      q = nextQuestion(pool, null);
      startAt = Date.now();
      timer = setTimeout(finish, ROUND_SECONDS * 1000);
    }

    function answer(pc) {
      if (phase !== 'run' || !q) return false;
      if (Date.now() - startAt >= ROUND_SECONDS * 1000) { finish(); return false; }
      const ok = pc === q.pc;
      if (ok) correct++; else missed++;
      pluck(OPEN[q.s] + q.f);
      last = { ...q, ok };
      q = nextQuestion(pool, q);
    }

    function drawLearn(W, H) {
      const infoH = 120, gap = 8;
      const neckH = Math.max(150, H - infoH - gap);
      const dots = [];
      for (const st of strings) for (let f = 0; f <= frets; f++) {
        const pc = mod(OPEN[st] + f);
        const nat = NATURAL.has(pc);
        if (!nat && !sharps) continue;
        dots.push({ s: st, f, text: SHARP[pc], color: nat && LANDMARKS.includes(f) ? COL.ring : COL.other, small: !nat, op: nat ? 1 : 0.6 });
      }
      let second;
      if (strings.length === 1) {
        const st = strings[0];
        const list = [];
        for (let f = 0; f <= frets; f++) { const pc = mod(OPEN[st] + f); if (NATURAL.has(pc)) list.push(f === 0 ? `Open ${SHARP[pc]}` : `fret ${f} ${SHARP[pc]}`); }
        second = `<b>${SET_NAME[setKey]}.</b> ${list.join(', ')}. Learn the gold landmark frets first.`;
      } else {
        second = '<b>Where to start.</b> Learn the gold landmark frets first: 3, 5, 7, 9 and 12. The low E and A strings matter most, because chord roots live there.';
      }
      return `<div class="neck-notes" style="grid-template-rows:${neckH}px ${infoH}px">
        <div class="neck-notes-neck">${neckHtml(W, neckH, { dots, to: frets })}</div>
        <div class="neck-notes-info"><p><b>How the notes run.</b> The musical alphabet is A B C D E F G, then A again. Natural notes are 2 frets apart, except B to C and E to F, which are 1 fret apart. Fret 12 is the open string again, one octave higher.</p><p>${second}</p></div></div>`;
    }

    function drawQuiz(W, H) {
      const topH = 64, ansH = 64, noteH = 28, gap = 8;
      const neckH = Math.max(150, H - topH - ansH - noteH - gap * 3);
      const best = api.best();
      const bestText = best ? `Best so far: ${best.pace} correct.` : 'No round saved yet.';
      let status, button, note = '';
      if (phase === 'run') {
        const elapsed = Math.min(ROUND_SECONDS, (Date.now() - startAt) / 1000);
        status = `<b>${correct}</b><div class="neck-notes-meter"><span>correct, ${missed} missed</span>
          <div class="neck-notes-bar"><i style="animation-duration:${ROUND_SECONDS}s;animation-delay:-${elapsed.toFixed(2)}s"></i></div></div>`;
        button = '<button type="button" class="neck-notes-go quiet" data-tool="stop">Stop</button>';
      } else if (phase === 'done') {
        status = `<b>${correct}</b><div class="neck-notes-meter"><span>correct in ${ROUND_SECONDS} seconds, ${missed} missed</span><span>${newBest ? 'That is a new best.' : bestText}</span></div>`;
        button = '<button type="button" class="neck-notes-go" data-tool="start">Go again</button>';
      } else {
        status = `<div class="neck-notes-meter"><span class="strong">A dot lights up. Tap its note name.</span><span>${ROUND_SECONDS} seconds. ${SET_NAME[setKey]}. ${bestText}</span></div>`;
        button = '<button type="button" class="neck-notes-go" data-tool="start">Start</button>';
      }
      if (phase === 'run') {
        note = !last ? 'Which note is the gold dot?'
          : last.ok ? `<span class="ok">Yes, ${name(last.pc)}.</span> Next one.`
            : `<span class="no">Not quite.</span> That was ${name(last.pc)}, ${STR_NAME[last.s]} string, ${last.f === 0 ? 'open' : `fret ${last.f}`}.`;
      } else if (phase === 'done') {
        note = 'Saved to your history.';
      }
      const dots = [];
      if (phase === 'run') {
        if (last) dots.push({ s: last.s, f: last.f, text: SHARP[last.pc], color: last.ok ? COL.fifth : COL.root, small: true, op: 0.8 });
        dots.push({ s: q.s, f: q.f, text: '?', color: COL.ring, big: true });
      }
      const pcs = ALPHABET.filter(pc => sharps || NATURAL.has(pc));
      const answers = pcs.map(pc => `<button type="button" data-tool="answer" data-v="${pc}" ${phase === 'run' ? '' : 'disabled'}>${NATURAL.has(pc) ? `<b>${SHARP[pc]}</b>` : `<b>${SHARP[pc]}</b><span>${FLAT[pc]}</span>`}</button>`).join('');
      return `<div class="neck-notes" style="grid-template-rows:${topH}px ${neckH}px ${ansH}px ${noteH}px">
        <div class="neck-notes-top"><div class="neck-notes-status">${status}</div>${button}</div>
        <div class="neck-notes-neck">${neckHtml(W, neckH, { dots, to: frets })}</div>
        <div class="neck-notes-answers" style="--n:${pcs.length}">${answers}</div>
        <p class="neck-notes-note">${note}</p></div>`;
    }

    return {
      length: 1,
      heading: `${quiz ? 'Quiz' : 'Learn'}: ${SET_NAME[setKey]}, ${sharps ? 'all notes' : 'natural notes'}`,
      legend: quiz ? [[COL.ring, 'Name this note'], [COL.fifth, 'Last one, right'], [COL.root, 'Last one, missed']] : [[COL.ring, 'Landmark frets 3, 5, 7, 9 and 12'], [COL.other, 'Other notes']],
      now: () => null,
      strip: () => [],
      tap: midi => pluck(midi),
      draw(el) {
        const W = el.clientWidth || 680, H = el.clientHeight || 440;
        el.innerHTML = quiz ? drawQuiz(W, H) : drawLearn(W, H);
      },
      act(act, value) {
        if (!quiz) return false;
        if (act === 'start') return start();
        if (act === 'answer') return answer(+value);
        if (act === 'stop' && phase === 'run') {
          clearTimeout(timer);
          timer = null;
          phase = 'idle';
          api.toast('Round stopped. Nothing was saved.');
          return;
        }
        return false;
      },
      destroy() {
        clearTimeout(timer);
        timer = null;
      },
    };
  },
};
