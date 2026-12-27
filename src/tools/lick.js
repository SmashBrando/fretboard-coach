// One practice phrase from Solo Lessons (core/licks.js): tab with the finger, the pick stroke
// and the count under every note, and a marker that moves through it in time.

import { string } from '../core/audio.js';
import { FINGER_KEY } from '../core/fingering.js';
import { SLOTS, countName, moveAt, noteAt, stroke } from '../core/licks.js';
import { OPEN, STR_NAME, STR_SHORT } from '../core/theory.js';
import { lickTab } from '../ui/tab.js';

const FINGER = ['', 'First finger', 'Middle finger', 'Ring finger', 'Little finger'];

export const lickTool = lick => ({
  id: `lick-${lick.id}`,
  group: 'Solo Lessons',
  title: lick.title,
  blurb: lick.blurb,
  defaults: { bpm: 50, sound: true },
  subdiv: () => 2, // real notes fall between the clicks here, on the "&"
  controls: () => [
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
    { type: 'note', text: lick.why },
    { type: 'note', text: 'Learn the fingers first, with no click. Then start slow, around 40 to 50.' },
  ],
  tips: [
    'Tap the notes one at a time first and put the right finger on each. Do not worry about timing yet.',
    'The click is on 1, 2, 3 and 4. An & is halfway between two clicks. Say the count out loud as you play.',
    'Pick down on a number and up on an &. Your hand keeps moving the same way all the time, even when it plays nothing.',
    'A gold line after a note means let it ring. In the gaps, play nothing and move your hand to the new frets.',
    'The phrase repeats until you stop. When it feels easy, turn Play the notes off and play it alone.',
  ],
  build(s) {
    const length = lick.bars * SLOTS;
    return {
      length,
      stepOn: 'tick',
      legend: [['ring', 'Play now'], [null, FINGER_KEY.replace(' 0 is an open string.', '').replace('Numbers are fingers', 'Fingers')]],
      sound(i, ev) {
        const n = noteAt(lick, i);
        if (s.sound && n && n.at === i) string(OPEN[n.s] + n.f, ev.time, 0.4, Math.max(0.35, n.len * 30 / (ev.bpm || s.bpm)));
      },
      draw(el, i) { el.innerHTML = lickTab(lick, i, el.clientWidth || 800, el.clientHeight || 400); },
      now(i) {
        const n = noteAt(lick, i), sub = `Bar ${Math.floor(i / SLOTS) + 1} of ${lick.bars}`;
        if (n) return { big: `${STR_SHORT[n.s]} ${n.f}`, line: `${FINGER[n.g]}, ${STR_NAME[n.s]} string, fret ${n.f}`, sub: `${sub}. Pick ${stroke(n.at)}${n.len > 1 ? ' and let it ring' : ''}` };
        const m = moveAt(lick, i);
        return { big: countName(i), line: m ? `Move your hand ${m.by > 0 ? 'up' : 'back'}: first finger over fret ${m.low}` : 'Play nothing here', sub };
      },
    };
  },
});
