// One warm-up exercise from the instructor's sheet (core/exercises.js), played one note
// per click. The whole pattern is on the neck or written as tab, with the note to play now in gold.

import { pluck } from '../core/audio.js';
import { exerciseSteps } from '../core/exercises.js';
import { COL, OPEN, STR_NAME, STR_SHORT } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';
import { runTab } from '../ui/tab.js';

const at = n => `${n.s}:${n.f}`;

// For every place on the neck the exercise uses, the steps still to come that play it,
// counting from step i. Many notes are played more than once, so a place can have several.
// A place that is finished gives its numbers for the next time through.
export function turnsAhead(steps, i) {
  const all = new Map();
  steps.forEach((n, k) => all.set(at(n), [...(all.get(at(n)) || []), k]));
  return new Map([...all].map(([key, ks]) => {
    const left = ks.filter(k => k >= i);
    return [key, left.length ? left : ks];
  }));
}

export function exerciseTool(ex) {
  return {
    id: `ex-${ex.id}`,
    group: 'Exercises',
    title: ex.title,
    blurb: ex.blurb,
    // Picked once, used in every exercise.
    shared: { id: 'exercises', keys: ['view', 'order'] },
    defaults: { bpm: 60, sound: true, view: 'neck', order: false },
    subdiv: () => 1,
    controls: () => [
      ...(ex.tabOnly ? [] : [{ key: 'view', label: 'Show the notes', type: 'seg', options: [['neck', 'On the neck'], ['tab', 'As tab']] }]),
      ...(ex.noOrder ? [] : [{ key: 'order', label: 'Number the notes in order', type: 'toggle' }]),
      { key: 'sound', label: 'Play the notes', type: 'toggle' },
      { type: 'note', text: ex.about },
      { type: 'note', text: 'Start slow, around 50 to 60. Play it perfectly 5 times in a row, then go 5 BPM faster.' },
    ],
    tips: [
      ...(ex.tabOnly ? [
        'One note on every click. Tap Start, wait for the count in, then follow the gold number.',
        'Read the tab left to right, then down to the next row. The six lines are the strings, the thinnest on top, and the numbers are frets. Tap a note to hear it.',
        ...(ex.noOrder ? [] : ['Number the notes in order shows which note comes 1st, 2nd, 3rd.']),
      ] : [
        'One note on every click. Tap Start, wait for the count in, then follow the gold dot.',
        'The pale dots are every note in the exercise. The number on a dot is its fret.',
        'As tab shows the exercise written out. Read it left to right, then down to the next row. Tap a note to hear it.',
        'Number the notes in order shows which note comes 1st, 2nd, 3rd. On the neck, a dot you play more than once lists each number. A + means there are more to come.',
      ]),
      'Start slow, around 50 to 60 BPM. Play it perfectly 5 times in a row, then raise the tempo by 5.',
      'Do all of the exercises as a warm up each time you practice. Next goes to the one after this.',
    ],
    build(s) {
      const order = s.order && !ex.noOrder; // shared by every exercise, so it can be on from another one
      const steps = exerciseSteps(ex);
      const frets = steps.map(n => n.f);
      const lo = Math.min(...frets), hi = Math.max(...frets);
      const view = { from: lo <= 2 ? 0 : lo - 1, to: hi + 1, max: Math.max(15, hi + 1) };
      const asTab = ex.tabOnly || s.view === 'tab';
      const shifts = steps.some(n => n.shift);
      return {
        length: steps.length,
        stepOn: 'tick',
        legend: asTab
          ? [['ring', 'Play now'], [null, 'Numbers on the lines are frets'], ...(order ? [[null, 'Numbers above are the order']] : []), ...(shifts ? [[null, '* Shift your hand']] : []), ...(ex.footnote ? [[null, ex.footnote]] : [])]
          : order ? [['ring', 'Play now'], [COL.other, 'Coming up'], [null, 'Numbers are the order to play. + means more later']]
            : [['ring', 'Play now'], [COL.other, 'The rest of the exercise'], [null, 'Numbers are frets']],
        sound(i, ev) { if (s.sound) pluck(OPEN[steps[i].s] + steps[i].f, ev.time); },
        tap: midi => pluck(midi),
        draw(el, i, live) {
          if (asTab) { el.innerHTML = runTab(steps, i, el.clientWidth || 800, el.clientHeight || 300, { group: ex.group, order, perRow: ex.perRow }); return; }
          const dots = [...turnsAhead(steps, i).values()].sort((a, b) => (a[0] === i) - (b[0] === i)).map(ks => { // the note to play now is drawn last, on top
            const n = steps[ks[0]], nums = order ? ks.map(k => k + 1) : null;
            if (ks[0] === i) return { s: n.s, f: n.f, text: n.f, nums: nums && (live ? nums.slice(0, 1) : nums), color: COL.ring, big: live };
            // With the order on, the next few notes stand out so the eye can run ahead.
            const ahead = (ks[0] - i + steps.length) % steps.length;
            return { s: n.s, f: n.f, text: n.f, nums, color: COL.other, op: !order ? 0.45 : ahead <= 3 ? 1 : 0.68, small: true };
          });
          fretboard(el, { dots, ...view });
        },
        now(i) {
          const n = steps[i];
          const next = steps[(i + 1) % steps.length];
          const shift = n.slide ? `Slide your hand ${n.slide} one fret` : next.slide ? `Slide ${next.slide} one fret on the next note` : n.shift ? 'Shift your hand to reach this note' : next.shift ? 'Hand shift on the next note' : '';
          return { big: `${STR_SHORT[n.s]} ${n.f}`, line: `${STR_NAME[n.s]} string, fret ${n.f}`, sub: `Note ${i + 1} of ${steps.length}${shift ? `. ${shift}` : ''}` };
        },
        strip(i) {
          if (asTab) return []; // the tab shows the same thing, with more room
          const start = Math.max(0, Math.min(i - 3, steps.length - 12));
          return steps.slice(start, start + 12).map((n, k) => ({ top: STR_SHORT[n.s], main: n.f, bottom: n.shift ? 'shift' : '', on: start + k === i, step: start + k }));
        },
      };
    },
  };
}
