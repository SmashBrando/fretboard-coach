// Ear training: a chord is strummed, the player says if it was major or minor.
// Rounds of 10 questions. The score for each round is logged.

import './ear.css';
import { strum } from '../core/audio.js';
import { ROUND, chordQuestion, quizRuntime } from '../core/ear.js';

export default {
  id: 'ear-major-minor',
  group: 'Ear',
  title: 'Major or minor',
  blurb: 'Hear a chord, say which kind it is',
  mode: 'explore',
  paceUnit: 'percent correct',
  headline: run => ({ num: run.pace, unit: '% right' }),
  defaults: {},
  controls: () => [],

  tips: [
    'Major chords tend to sound bright and settled. Minor chords tend to sound darker or sadder.',
    'Tap Play again as often as you like before you answer.',
    'After a miss, play the chord again now that you know what it was.',
    'Try humming the notes of the chord. The middle one is the note that changes between major and minor.',
  ],

  build(s, api) {
    return quizRuntime({
      api,
      make: last => chordQuestion(Math.random, last),
      play: q => strum(q.midis, undefined, 0.24),
      answers: [{ value: 'maj', label: 'Major' }, { value: 'min', label: 'Minor' }],
      ask: 'Was that chord major or minor?',
      intro: 'You will hear a chord. Say if it is major or minor.',
      label: `${ROUND} questions`,
    });
  },
};
