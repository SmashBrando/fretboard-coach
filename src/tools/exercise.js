// One warm-up exercise from the instructor's sheet (core/exercises.js), played one note
// per click. The whole pattern is on the neck, with the note to play now in gold.

import { pluck } from '../core/audio.js';
import { exerciseSteps } from '../core/exercises.js';
import { COL, OPEN, STR_NAME, STR_SHORT } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

export function exerciseTool(ex) {
  return {
    id: `ex-${ex.id}`,
    group: 'Exercises',
    title: ex.title,
    blurb: ex.blurb,
    defaults: { bpm: 60, sound: true },
    subdiv: () => 1,
    controls: () => [
      { key: 'sound', label: 'Play the notes', type: 'toggle' },
      { type: 'note', text: ex.about },
      { type: 'note', text: 'Start slow, around 50 to 60. Play it perfectly 5 times in a row, then go 5 BPM faster.' },
    ],
    tips: [
      'One note on every click. Tap Start, wait for the count in, then follow the gold dot.',
      'The pale dots are every note in the exercise. The number on a dot is its fret.',
      'Start slow, around 50 to 60 BPM. Play it perfectly 5 times in a row, then raise the tempo by 5.',
      'Click only runs the metronome without the screen moving, for when you know the pattern.',
      'Do all of the exercises as a warm up each time you practice. Next goes to the one after this.',
    ],
    build(s) {
      const steps = exerciseSteps(ex);
      const frets = steps.map(n => n.f);
      const lo = Math.min(...frets), hi = Math.max(...frets);
      const view = { from: lo <= 2 ? 0 : lo - 1, to: hi + 1, max: Math.max(15, hi + 1) };
      const seen = new Set();
      const all = steps.filter(n => !seen.has(`${n.s}:${n.f}`) && seen.add(`${n.s}:${n.f}`));
      return {
        length: steps.length,
        stepOn: 'tick',
        legend: [['ring', 'Play now'], [COL.other, 'The rest of the exercise'], [null, 'Numbers are frets']],
        sound(i, ev) { if (s.sound) pluck(OPEN[steps[i].s] + steps[i].f, ev.time); },
        tap: midi => pluck(midi),
        draw(el, i, live) {
          const cur = steps[i];
          const dots = all.filter(n => n.s !== cur.s || n.f !== cur.f).map(n => ({ s: n.s, f: n.f, text: n.f, color: COL.other, op: 0.45, small: true }));
          dots.push({ s: cur.s, f: cur.f, text: cur.f, color: COL.ring, big: live });
          fretboard(el, { dots, ...view });
        },
        now(i) {
          const n = steps[i];
          const shift = n.shift ? 'Shift your hand to reach this note' : steps[(i + 1) % steps.length].shift ? 'Hand shift on the next note' : '';
          return { big: `${STR_SHORT[n.s]} ${n.f}`, line: `${STR_NAME[n.s]} string, fret ${n.f}`, sub: `Note ${i + 1} of ${steps.length}${shift ? `. ${shift}` : ''}` };
        },
        strip(i) {
          const start = Math.max(0, Math.min(i - 3, steps.length - 12));
          return steps.slice(start, start + 12).map((n, k) => ({ top: STR_SHORT[n.s], main: n.f, bottom: n.shift ? 'shift' : '', on: start + k === i, step: start + k }));
        },
      };
    },
  };
}
