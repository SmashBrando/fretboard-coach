// The practice phrases for Solo Lessons. All of them are written for this app: never copy or
// imitate a melody from a real song here (CLAUDE.md, Never). Each one teaches one thing, and
// they get harder in order. At most 4 bars, so the whole phrase fits on the page before Start.
//
// bars: how many bars of four beats. A bar has 8 slots, counted 1 & 2 & 3 & 4 &.
// notes: { at, len, s, f, g }: the slot it starts on, how many slots it rings, the string
// (0 = low E, 5 = high e), the fret and the finger (1 index to 4 little).
// hands: { at, to, low }: from slot `at` up to slot `to` the first finger sits over fret
// `low`, one finger per fret. The slots between two hands are the time to move, and are rests.
// how: the way a note is played, when it is not a plain pick. 'h' hammer-on, 'p' pull-off and
// 's' slide come from the note just before it on the same string, with no pick. 'b' is picked,
// then bent up two frets' worth. A slide may carry the hand to its next place with no gap.
// The pick goes down on a number and up on an "&", so it is worked out, not written.

// high: the last fret the hand reaches, when the little finger stretches past its own.
//
// notes and hands are written for pentatonic shape 1. shape3 is the same phrase in shape 3:
// every note one string thicker at the same pitch, so only the hands are written (and the
// words, when they name a fret, string or finger). A phrase without it is only in shape 1:
// the bends, because the thicker strings are hard to push. The fingers follow the ones on the
// Pentatonic Shapes screen, except where no fret 9 is needed and the first finger can sit
// at fret 10.

import { OPEN } from './theory.js';

export const SLOTS = 8;

export const LICKS = [
  {
    id: 'same-fret', title: 'Same Fret, Two Fingers', blurb: 'Pick the finger by what comes next', bars: 2,
    why: 'You play fret 7 on the G string twice. The first time use your ring finger, because the next note is lower, at fret 5. The second time use your first finger, because the next notes climb to fret 10.',
    notes: [
      { at: 0, len: 2, s: 3, f: 7, g: 3 },
      { at: 2, len: 1, s: 3, f: 5, g: 1 },
      { at: 3, len: 3, s: 2, f: 7, g: 3 },
      { at: 8, len: 1, s: 3, f: 7, g: 1 },
      { at: 9, len: 1, s: 3, f: 9, g: 3 },
      { at: 10, len: 2, s: 4, f: 8, g: 2 },
      { at: 12, len: 2, s: 4, f: 10, g: 4 },
    ],
    hands: [{ at: 0, to: 6, low: 5 }, { at: 8, to: 14, low: 7 }],
    shape3: {
      why: 'You play fret 12 on the D string twice. The first time use your ring finger, because the next note is lower, at fret 10. The second time use your first finger, because the next notes climb to fret 14.',
      hands: [{ at: 0, to: 6, low: 10 }, { at: 8, to: 14, low: 12 }],
    },
  },
  {
    id: 'leave-a-gap', title: 'Leave a Gap', blurb: 'Silence is part of the solo', bars: 2,
    why: 'Both halves start on beat 2, not beat 1. Count the 1 out loud and wait for it. Your hand stays over frets 5 to 8 the whole time, so all you have to think about is when to play.',
    notes: [
      { at: 2, len: 1, s: 4, f: 5, g: 1 },
      { at: 3, len: 1, s: 3, f: 7, g: 3 },
      { at: 4, len: 2, s: 3, f: 5, g: 1 },
      { at: 10, len: 1, s: 3, f: 7, g: 3 },
      { at: 11, len: 1, s: 3, f: 5, g: 1 },
      { at: 12, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 16, low: 5 }],
    shape3: {
      why: 'Both halves start on beat 2, not beat 1. Count the 1 out loud and wait for it. Your hand stays over frets 9 to 12 the whole time, so all you have to think about is when to play.',
      hands: [{ at: 0, to: 16, low: 9 }],
    },
  },
  {
    id: 'call-and-answer', title: 'Call and Answer', blurb: 'The same start, two endings', bars: 4,
    why: 'Bars 1 and 3 are the same. Bar 2 ends on D and sounds unfinished, like a question. Bar 4 ends on A, the home note, and sounds like the answer. Many solos are built this way.',
    notes: [
      { at: 0, len: 1, s: 2, f: 7, g: 3 },
      { at: 1, len: 1, s: 3, f: 5, g: 1 },
      { at: 2, len: 2, s: 3, f: 7, g: 3 },
      { at: 4, len: 3, s: 4, f: 5, g: 1 },
      { at: 8, len: 1, s: 4, f: 8, g: 4 },
      { at: 9, len: 1, s: 4, f: 5, g: 1 },
      { at: 10, len: 4, s: 3, f: 7, g: 3 },
      { at: 16, len: 1, s: 2, f: 7, g: 3 },
      { at: 17, len: 1, s: 3, f: 5, g: 1 },
      { at: 18, len: 2, s: 3, f: 7, g: 3 },
      { at: 20, len: 3, s: 4, f: 5, g: 1 },
      { at: 24, len: 1, s: 3, f: 7, g: 3 },
      { at: 25, len: 1, s: 3, f: 5, g: 1 },
      { at: 26, len: 4, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
    shape3: {
      hands: [{ at: 0, to: 32, low: 9 }],
    },
  },
  {
    id: 'skip-a-string', title: 'Skip a String', blurb: 'Jump over one on purpose', bars: 4,
    why: 'The pick jumps over a string five times, such as from the D string to the B string at the start. Look at the string you are going to, not the one you are on. The jumps are slow at first and quicker in bar 3.',
    notes: [
      { at: 0, len: 2, s: 2, f: 7, g: 3 },
      { at: 2, len: 2, s: 4, f: 5, g: 1 },
      { at: 4, len: 1, s: 3, f: 7, g: 3 },
      { at: 5, len: 1, s: 3, f: 5, g: 1 },
      { at: 6, len: 2, s: 2, f: 7, g: 3 },
      { at: 8, len: 2, s: 3, f: 7, g: 3 },
      { at: 10, len: 2, s: 5, f: 5, g: 1 },
      { at: 12, len: 1, s: 4, f: 8, g: 4 },
      { at: 13, len: 1, s: 4, f: 5, g: 1 },
      { at: 14, len: 2, s: 3, f: 7, g: 3 },
      { at: 16, len: 1, s: 2, f: 7, g: 3 },
      { at: 17, len: 1, s: 4, f: 5, g: 1 },
      { at: 18, len: 2, s: 4, f: 8, g: 4 },
      { at: 20, len: 1, s: 3, f: 7, g: 3 },
      { at: 21, len: 1, s: 5, f: 5, g: 1 },
      { at: 22, len: 2, s: 5, f: 8, g: 4 },
      { at: 24, len: 2, s: 5, f: 5, g: 1 },
      { at: 26, len: 1, s: 3, f: 7, g: 3 },
      { at: 27, len: 1, s: 3, f: 5, g: 1 },
      { at: 28, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
    shape3: {
      why: 'The pick jumps over a string five times, such as from the A string to the G string at the start. Look at the string you are going to, not the one you are on. In bar 3 your little finger reaches one fret further, to fret 13.',
      hands: [{ at: 0, to: 32, low: 9, high: 13 }],
    },
  },
  {
    id: 'first-solo', title: 'Your First Solo', blurb: 'Everything so far, in four bars', bars: 4,
    why: 'Fret 7 on the G string changes finger again, bar 2 waits for beat 2, and bar 3 skips a string on the way down. It climbs to its highest note in bar 3, then comes home to A.',
    notes: [
      { at: 0, len: 1, s: 3, f: 7, g: 3 },
      { at: 1, len: 1, s: 3, f: 5, g: 1 },
      { at: 2, len: 4, s: 2, f: 7, g: 3 },
      { at: 10, len: 1, s: 3, f: 7, g: 1 },
      { at: 11, len: 1, s: 3, f: 9, g: 3 },
      { at: 12, len: 1, s: 4, f: 8, g: 2 },
      { at: 13, len: 3, s: 4, f: 10, g: 4 },
      { at: 16, len: 1, s: 5, f: 8, g: 2 },
      { at: 17, len: 3, s: 5, f: 10, g: 4 },
      { at: 20, len: 1, s: 5, f: 8, g: 2 },
      { at: 21, len: 1, s: 3, f: 9, g: 3 },
      { at: 24, len: 1, s: 4, f: 5, g: 1 },
      { at: 25, len: 1, s: 3, f: 7, g: 3 },
      { at: 26, len: 2, s: 3, f: 5, g: 1 },
      { at: 28, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 6, low: 5 }, { at: 8, to: 22, low: 7 }, { at: 24, to: 32, low: 5 }],
    shape3: {
      why: 'Fret 12 on the D string changes finger again, bar 2 waits for beat 2, and bar 3 skips a string on the way down. It climbs to its highest note in bar 3, then comes home to A.',
      hands: [{ at: 0, to: 6, low: 9 }, { at: 8, to: 22, low: 12 }, { at: 24, to: 32, low: 9 }],
    },
  },
  // From here on, the techniques lead players use. Each has its own phrase, then all together.
  {
    id: 'hammer-ons', title: 'Hammer-Ons', blurb: 'Pick once, hear two notes', bars: 4,
    why: 'Pick the first note, then bring your ring finger down hard, right behind the fret. The second note sounds without the pick. Keep your first finger pressed down the whole time.',
    notes: [
      { at: 0, len: 1, s: 2, f: 5, g: 1 },
      { at: 1, len: 1, s: 2, f: 7, g: 3, how: 'h' },
      { at: 2, len: 2, s: 3, f: 5, g: 1 },
      { at: 4, len: 1, s: 3, f: 5, g: 1 },
      { at: 5, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 6, len: 2, s: 4, f: 5, g: 1 },
      { at: 8, len: 1, s: 3, f: 5, g: 1 },
      { at: 9, len: 3, s: 3, f: 7, g: 3, how: 'h' },
      { at: 12, len: 2, s: 2, f: 7, g: 3 },
      { at: 16, len: 1, s: 2, f: 5, g: 1 },
      { at: 17, len: 1, s: 2, f: 7, g: 3, how: 'h' },
      { at: 18, len: 2, s: 3, f: 5, g: 1 },
      { at: 20, len: 1, s: 3, f: 5, g: 1 },
      { at: 21, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 22, len: 2, s: 4, f: 5, g: 1 },
      { at: 24, len: 1, s: 3, f: 5, g: 1 },
      { at: 25, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 26, len: 2, s: 3, f: 5, g: 1 },
      { at: 28, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
    shape3: {
      why: 'Pick the first note, then bring your little finger down hard, right behind the fret. The second note sounds without the pick. Keep your middle finger pressed down the whole time.',
      hands: [{ at: 0, to: 32, low: 9 }],
    },
  },
  {
    id: 'pull-offs', title: 'Pull-Offs', blurb: 'The way back down', bars: 4,
    why: 'Before you pick fret 7, have your first finger already down on fret 5. Then flick your ring finger off, slightly toward the floor, so it plucks the string as it leaves.',
    notes: [
      { at: 0, len: 2, s: 4, f: 5, g: 1 },
      { at: 2, len: 1, s: 3, f: 7, g: 3 },
      { at: 3, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 4, len: 2, s: 2, f: 7, g: 3 },
      { at: 8, len: 1, s: 3, f: 7, g: 3 },
      { at: 9, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 10, len: 1, s: 2, f: 7, g: 3 },
      { at: 11, len: 1, s: 2, f: 5, g: 1, how: 'p' },
      { at: 12, len: 2, s: 2, f: 7, g: 3 },
      { at: 16, len: 2, s: 4, f: 5, g: 1 },
      { at: 18, len: 1, s: 3, f: 7, g: 3 },
      { at: 19, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 20, len: 1, s: 3, f: 7, g: 3 },
      { at: 21, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 22, len: 2, s: 2, f: 7, g: 3 },
      { at: 24, len: 2, s: 3, f: 5, g: 1 },
      { at: 26, len: 1, s: 2, f: 7, g: 3 },
      { at: 27, len: 1, s: 2, f: 5, g: 1, how: 'p' },
      { at: 28, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
    shape3: {
      why: 'Before you pick fret 12, have your middle finger already down on fret 10. Then flick your little finger off, slightly toward the floor, so it plucks the string as it leaves.',
      hands: [{ at: 0, to: 32, low: 9 }],
    },
  },
  {
    id: 'slides', title: 'Slides', blurb: 'Let the slide move your hand', bars: 4,
    why: 'Here the hand moves with no gap at all, because the slide carries it. Pick fret 7 with your ring finger, keep pressing, and slide to fret 9. Your whole hand goes with it.',
    notes: [
      { at: 0, len: 2, s: 3, f: 5, g: 1 },
      { at: 2, len: 1, s: 3, f: 7, g: 3 },
      { at: 3, len: 3, s: 3, f: 9, g: 3, how: 's' },
      { at: 6, len: 2, s: 4, f: 8, g: 2 },
      { at: 8, len: 2, s: 4, f: 10, g: 4 },
      { at: 10, len: 1, s: 4, f: 8, g: 2 },
      { at: 11, len: 1, s: 3, f: 9, g: 3 },
      { at: 12, len: 2, s: 3, f: 7, g: 3, how: 's' },
      { at: 14, len: 2, s: 3, f: 5, g: 1 },
      { at: 16, len: 3, s: 2, f: 7, g: 3 },
      { at: 20, len: 1, s: 3, f: 5, g: 1 },
      { at: 21, len: 1, s: 3, f: 7, g: 3 },
      { at: 22, len: 2, s: 3, f: 9, g: 3, how: 's' },
      { at: 24, len: 1, s: 4, f: 8, g: 2 },
      { at: 25, len: 1, s: 3, f: 9, g: 3 },
      { at: 26, len: 2, s: 3, f: 7, g: 3, how: 's' },
      { at: 28, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 3, low: 5 }, { at: 3, to: 12, low: 7 }, { at: 12, to: 22, low: 5 }, { at: 22, to: 26, low: 7 }, { at: 26, to: 32, low: 5 }],
    shape3: {
      why: 'Here the hand moves with no gap at all, because the slide carries it. Pick fret 12 with your ring finger, keep pressing, and slide to fret 14. Your whole hand goes with it.',
      hands: [{ at: 0, to: 3, low: 10 }, { at: 3, to: 12, low: 12 }, { at: 12, to: 22, low: 10 }, { at: 22, to: 26, low: 12 }, { at: 26, to: 32, low: 10 }],
    },
  },
  {
    id: 'bends', title: 'Bends', blurb: 'Push the string up to the note', bars: 4,
    why: 'The first note, fret 5 on the B string, is the note you are bending to. Listen to it, then push fret 7 on the G string up until it sounds the same. Put your first and middle fingers behind the ring finger to help push.',
    notes: [
      { at: 0, len: 3, s: 4, f: 5, g: 1 },
      { at: 4, len: 4, s: 3, f: 7, g: 3, how: 'b' },
      { at: 8, len: 1, s: 3, f: 7, g: 3 },
      { at: 9, len: 1, s: 3, f: 5, g: 1 },
      { at: 10, len: 3, s: 2, f: 7, g: 3 },
      { at: 16, len: 2, s: 3, f: 7, g: 3, how: 'b' },
      { at: 18, len: 2, s: 4, f: 5, g: 1 },
      { at: 20, len: 1, s: 3, f: 7, g: 3 },
      { at: 21, len: 1, s: 3, f: 5, g: 1 },
      { at: 22, len: 2, s: 2, f: 7, g: 3 },
      { at: 24, len: 2, s: 3, f: 5, g: 1 },
      { at: 26, len: 2, s: 3, f: 7, g: 3, how: 'b' },
      { at: 28, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
  },
  {
    id: 'second-solo', title: 'Your Second Solo', blurb: 'All four techniques together', bars: 4,
    why: 'Bar 1 hammers on, bar 2 bends and pulls off, bar 3 slides up to the high part, and bar 4 slides home to A. Learn one bar at a time, then join them.',
    notes: [
      { at: 0, len: 1, s: 2, f: 5, g: 1 },
      { at: 1, len: 1, s: 2, f: 7, g: 3, how: 'h' },
      { at: 2, len: 1, s: 3, f: 5, g: 1 },
      { at: 3, len: 3, s: 3, f: 7, g: 3, how: 'h' },
      { at: 8, len: 2, s: 3, f: 7, g: 3, how: 'b' },
      { at: 10, len: 2, s: 4, f: 5, g: 1 },
      { at: 12, len: 1, s: 3, f: 7, g: 3 },
      { at: 13, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 14, len: 2, s: 2, f: 7, g: 3 },
      { at: 16, len: 1, s: 3, f: 5, g: 1 },
      { at: 17, len: 2, s: 3, f: 7, g: 3, how: 'h' },
      { at: 19, len: 1, s: 3, f: 9, g: 3, how: 's' },
      { at: 20, len: 1, s: 4, f: 8, g: 2 },
      { at: 21, len: 2, s: 4, f: 10, g: 4 },
      { at: 23, len: 1, s: 3, f: 9, g: 3 },
      { at: 24, len: 1, s: 3, f: 7, g: 3, how: 's' },
      { at: 25, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 26, len: 1, s: 2, f: 7, g: 3 },
      { at: 27, len: 1, s: 2, f: 5, g: 1, how: 'p' },
      { at: 28, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 19, low: 5 }, { at: 19, to: 24, low: 7 }, { at: 24, to: 32, low: 5 }],
  },
];

// The phrase as it is played in a shape, 1 or 3. Anything else is shape 1.
export function inShape(lick, shape) {
  if (+shape !== 3 || !lick.shape3) return lick;
  const { hands, why = lick.why } = lick.shape3;
  const notes = lick.notes.map(n => {
    const s = n.s - 1, f = n.f + OPEN[n.s] - OPEN[s], { low } = hands.find(h => n.at >= h.at && n.at < h.to);
    return { ...n, s, f, g: Math.min(4, f - low + 1) };
  });
  return { ...lick, why, notes, hands };
}
export const handFrets = h => `Frets ${h.low} to ${h.high ?? h.low + 3}`;

// Gaps with nothing to play and no hand move: [first slot, slot after the last],
// split at the bar line.
export function rests(lick) {
  const out = [];
  for (let i = 0; i < lick.bars * SLOTS; i++) {
    if (noteAt(lick, i) || moveAt(lick, i)) continue;
    if (i % SLOTS && out.at(-1)?.[1] === i) out.at(-1)[1]++; else out.push([i, i + 1]);
  }
  return out;
}
export const BEND = 2; // frets' worth
export const TECHNIQUES = { h: 'hammer-on', p: 'pull-off', s: 'slide', b: 'bend' };
export const linked = n => !!n.how && n.how !== 'b'; // sounded by the fretting hand alone
// The note a linked one comes from.
export const noteBefore = (lick, n) => lick.notes[lick.notes.indexOf(n) - 1];
// What the Pick row says under a note: the stroke, or the tab sign for a note with no pick.
export const pickLabel = (lick, n) => (n.how === 's' ? (n.f > noteBefore(lick, n).f ? '/' : '\\') : linked(n) ? n.how : stroke(n.at));
export const stroke = slot => (slot % 2 ? 'up' : 'down');
export const countName = slot => (slot % 2 ? '&' : String((slot % SLOTS) / 2 + 1));
export const noteAt = (lick, slot) => lick.notes.find(n => slot >= n.at && slot < n.at + n.len) || null;
// The hand after this slot's rest, and how far it moves: { low, by }. The last one goes back
// to the start, because the phrase loops. Null when the hand is not moving.
export function moveAt(lick, slot) {
  const i = lick.hands.findIndex((h, k) => slot >= h.to && slot < (lick.hands[k + 1]?.at ?? lick.bars * SLOTS));
  if (i < 0) return null;
  const { low } = lick.hands[(i + 1) % lick.hands.length];
  return { low, by: low - lick.hands[i].low };
}
