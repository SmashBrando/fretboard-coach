// Ear training: two notes are plucked one after the other, the player names
// the distance between them. The level sets which intervals are in play.

import './ear.css';
import { audioTime, pluck } from '../core/audio.js';
import { MAX_LEVEL, READY_AT, ROUND, intervalQuestion, levelIntervals, quizRuntime } from '../core/ear.js';

const GAP = 0.75; // seconds between the two notes
const inPlay = level => levelIntervals(level).map(x => x.short).join(', ');

export default {
  id: 'ear-intervals',
  group: 'Ear',
  title: 'Name the interval',
  blurb: 'Hear two notes, name the distance',
  mode: 'explore',
  paceUnit: 'percent correct',
  headline: run => ({ num: run.pace, unit: '% right' }),
  defaults: { level: 1 },

  controls: s => [
    { key: 'level', label: 'Level', type: 'seg', options: [[1, 'Level 1'], [2, 'Level 2'], [3, 'Level 3']] },
    { type: 'note', text: `In play: ${inPlay(s.level)}.` },
    { type: 'note', text: 'Changing the level starts a new round.' },
  ],

  tips: [
    'The first note is the root. The second note is always higher.',
    'Sing both notes back before you answer.',
    'On one string, a 3rd is 4 frets up, a 4th is 5, a 5th is 7 and an octave is 12. Play them on your guitar to check.',
    `Move up a level when you score ${READY_AT} percent or better.`,
  ],

  build(s, api) {
    const level = Math.max(1, Math.min(MAX_LEVEL, +s.level || 1));
    return quizRuntime({
      api,
      make: last => intervalQuestion(level, Math.random, last),
      play(q) {
        const t = audioTime() + 0.03;
        pluck(q.midis[0], t);
        pluck(q.midis[1], t + GAP);
      },
      answers: levelIntervals(level).map(x => ({ value: x.semis, label: x.short, sub: x.name === x.short.toLowerCase() ? '' : x.name })),
      ask: 'How far is the second note from the first?',
      intro: 'You will hear two notes, low then high. Name the interval between them.',
      label: `Level ${level}, ${ROUND} questions`,
      after: r => (r.percent < READY_AT ? `Score ${READY_AT} percent or better to be ready for the next level.`
        : level < MAX_LEVEL ? `You are ready for level ${level + 1}. Change the level in the panel when you want to.`
        : 'That is every interval in this tool. Nice work.'),
    });
  },
};
