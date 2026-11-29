// Ear training: the questions, the round of questions, and the quiz screen
// that both ear tools share. No DOM access: the screen is built as an HTML
// string, and sound is passed in by the tool.

import { COMMON, mod, voicingMidis, voicings } from './theory.js';

export const ROUND = 10;
export const READY_AT = 80; // percent right that means "try the next level"

/* ---------- intervals ---------- */

// semis: frets apart on one string. level: the first level it appears in.
export const INTERVALS = [
  { semis: 2, short: '2nd', name: 'major 2nd', level: 2 },
  { semis: 3, short: 'b3', name: 'minor 3rd', level: 3 },
  { semis: 4, short: '3rd', name: 'major 3rd', level: 1 },
  { semis: 5, short: '4th', name: '4th', level: 2 },
  { semis: 7, short: '5th', name: '5th', level: 1 },
  { semis: 9, short: '6th', name: 'major 6th', level: 3 },
  { semis: 10, short: 'b7', name: 'minor 7th', level: 3 },
  { semis: 11, short: '7th', name: 'major 7th', level: 3 },
  { semis: 12, short: 'Octave', name: 'octave', level: 1 },
];
export const MAX_LEVEL = 3;
export const intervalBySemis = semis => INTERVALS.find(x => x.semis === semis);

// The intervals in play at a level, low to high.
export const levelIntervals = level => INTERVALS.filter(x => x.level <= Math.max(1, Math.min(MAX_LEVEL, +level || 1)));

// Roots from the open A string up to the A an octave above, so both notes sit in the middle of the guitar.
const ROOT_LO = 45;
const ROOT_HI = 57;
const pick = (arr, rng) => arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];

// last: the previous question, so the same one does not come twice in a row.
export function intervalQuestion(level, rng = Math.random, last = null) {
  const pool = levelIntervals(level);
  let iv, root;
  for (let tries = 0; tries < 8; tries++) {
    iv = pick(pool, rng);
    root = ROOT_LO + Math.min(ROOT_HI - ROOT_LO, Math.floor(rng() * (ROOT_HI - ROOT_LO + 1)));
    if (!last || last.answer !== iv.semis || last.root !== root) break;
  }
  return {
    answer: iv.semis,
    root,
    midis: [root, root + iv.semis],
    text: `${iv.semis === 12 ? 'an' : 'a'} ${iv.name}, ${COMMON[mod(root)]} up to ${COMMON[mod(root + iv.semis)]}`,
  };
}

/* ---------- major or minor ---------- */

export const QUALITY_NAME = { maj: 'major', min: 'minor' };

export function chordQuestion(rng = Math.random, last = null) {
  let root, q;
  for (let tries = 0; tries < 8; tries++) {
    root = Math.min(11, Math.floor(rng() * 12));
    q = rng() < 0.5 ? 'maj' : 'min';
    if (!last || last.root !== root || last.answer !== q) break;
  }
  // Real grips, kept to the lower half of the neck where chords sound full.
  const all = voicings(root, q);
  const low = all.filter(v => v.min <= 7);
  const v = pick(low.length ? low : all, rng);
  return { answer: q, root, voicing: v, midis: voicingMidis(v), text: `${COMMON[root]} ${QUALITY_NAME[q]}` };
}

/* ---------- a round ---------- */

export const percentRight = (right, total) => (total ? Math.round((right / total) * 100) : 0);

// One round of questions.
//   make(last): the next question, an object with an `answer`.
//   play(question): sound it.
//   onDone(result): called once when the last question is answered, with { right, total, percent, seconds }.
//   onChange(): called when the round moves on by itself (after a right answer).
// phase: 'ready' (nothing asked yet), 'ask', 'answered', 'done'.
export function createRound({ total = ROUND, make, play = () => {}, onDone = () => {}, onChange = () => {}, clock = Date.now, autoNextMs = 1500 }) {
  const st = { phase: 'ready', total, asked: 0, right: 0, question: null, picked: null, wasRight: null, missed: [], result: null };
  let startedAt = 0;
  let timer = null;
  const stopTimer = () => { if (timer != null) { clearTimeout(timer); timer = null; } };

  function ask() {
    stopTimer();
    st.question = make(st.question);
    st.asked++;
    st.picked = null;
    st.wasRight = null;
    st.phase = 'ask';
    play(st.question);
  }

  function start() {
    stopTimer();
    Object.assign(st, { asked: 0, right: 0, missed: [], result: null, question: null });
    startedAt = clock();
    ask();
  }

  function answer(value) {
    if (st.phase !== 'ask') return false;
    st.picked = value;
    st.wasRight = String(value) === String(st.question.answer);
    if (st.wasRight) st.right++;
    else st.missed.push(st.question);
    st.phase = 'answered';
    if (st.asked >= st.total) {
      st.result = { right: st.right, total: st.total, percent: percentRight(st.right, st.total), seconds: Math.max(0, (clock() - startedAt) / 1000) };
      onDone(st.result);
    } else if (st.wasRight && autoNextMs > 0) {
      timer = setTimeout(() => { timer = null; next(); onChange(); }, autoNextMs);
    }
    return true;
  }

  // After the feedback: the next question, or the score once the round is over.
  function next() {
    if (st.phase !== 'answered') return false;
    stopTimer();
    if (st.asked >= st.total) st.phase = 'done';
    else ask();
    return true;
  }

  const replay = () => { if (st.question && st.phase !== 'done' && st.phase !== 'ready') play(st.question); };

  return { state: st, start, answer, next, replay, destroy: stopTimer };
}

/* ---------- the quiz screen (the stage runtime both ear tools return) ---------- */

// answers: [{ value, label, sub }] for the answer buttons.
// ask: the question shown while listening. label: saved with each round.
// after(result): an optional extra line for the score screen.
export function quizRuntime({ api, make, play, answers, ask, label, intro, after = () => '', total = ROUND }) {
  let before = null; // best round before this one was logged
  const round = createRound({
    total,
    make,
    play,
    onChange: () => api.redraw(),
    onDone(result) {
      before = api.best();
      api.log({ pace: result.percent, label, seconds: result.seconds, clean: true });
    },
  });
  const st = round.state;
  const cols = answers.length <= 5 ? answers.length : Math.ceil(answers.length / 2);

  const bestLine = () => {
    const pct = st.result.percent;
    if (!before) return 'That is your first round logged for this.';
    if (pct > before.pace) return `A new best. Your best before was ${before.pace}%.`;
    if (pct === before.pace) return `That matches your best of ${before.pace}%.`;
    return `Your best is ${before.pace}%.`;
  };

  function html() {
    if (st.phase === 'ready') {
      const best = api.best();
      return `<div class="ear ear-center">
        <p class="ear-msg">${intro}</p>
        <button type="button" class="ear-go" data-tool="start">Start</button>
        <p class="ear-note">${total} questions in a round. ${best ? `Your best so far is ${best.pace}% right.` : 'Your score is saved at the end.'}</p>
      </div>`;
    }
    if (st.phase === 'done') {
      const r = st.result;
      const missed = [...new Set(st.missed.map(q => q.text))];
      return `<div class="ear ear-center">
        <p class="ear-score">${r.percent}<span>% right</span></p>
        <p class="ear-msg">${r.right} out of ${r.total}. ${bestLine()}</p>
        <p class="ear-note">${[after(r), missed.length ? `Missed: ${missed.slice(0, 4).join('; ')}${missed.length > 4 ? ` and ${missed.length - 4} more` : ''}.` : 'Nothing missed.'].filter(Boolean).join(' ')}</p>
        <button type="button" class="ear-go" data-tool="start">Play another round</button>
      </div>`;
    }
    const answered = st.phase === 'answered';
    const last = st.asked >= st.total;
    const msg = !answered ? ask : `${st.wasRight ? 'Right.' : 'Not quite.'} That was ${st.question.text}.`;
    return `<div class="ear">
      <p class="ear-msg ${answered ? (st.wasRight ? 'ear-good' : 'ear-bad') : ''}" role="status">${msg}</p>
      <div class="ear-row">
        <button type="button" class="ear-play" data-tool="replay">Play again</button>
        ${answered ? `<button type="button" class="ear-next" data-tool="next">${last ? 'See your score' : 'Next question'}</button>` : ''}
      </div>
      <div class="ear-answers" style="--cols:${cols}">${answers.map(a => {
        const isAnswer = answered && String(a.value) === String(st.question.answer);
        const isPicked = answered && String(a.value) === String(st.picked);
        return `<button type="button" data-tool="answer" data-v="${a.value}" class="${isAnswer ? 'ear-is-right' : isPicked ? 'ear-is-wrong' : ''}" ${answered ? 'disabled' : ''}><b>${a.label}</b>${a.sub ? `<i>${a.sub}</i>` : ''}</button>`;
      }).join('')}</div>
    </div>`;
  }

  return {
    length: 1,
    round,
    draw(el) { el.innerHTML = html(); },
    now() {
      if (st.phase !== 'ask' && st.phase !== 'answered') return null;
      return { big: String(st.asked), line: `Question ${st.asked} of ${st.total}`, sub: `${st.right} right so far` };
    },
    strip: () => [],
    act(name, value) {
      if (name === 'start') round.start();
      else if (name === 'answer') round.answer(value);
      else if (name === 'next') round.next();
      else if (name === 'replay') { round.replay(); return false; }
    },
    destroy: () => round.destroy(),
  };
}
