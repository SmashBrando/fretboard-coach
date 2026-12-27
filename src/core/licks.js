// The practice phrases for Solo Lessons. All of them are written for this app: never copy or
// imitate a melody from a real song here (CLAUDE.md, Never). Each one teaches one thing, and
// they get harder in order. 2 to 16 bars. The long ones can be
// learned four bars at a time (inPart). A fast solo goes from held notes to one a click to two a
// click: the click itself never changes speed.
//
// bars: how many bars of four beats. A bar has 8 slots, counted 1 & 2 & 3 & 4 &.
// notes: { at, len, s, f, g }: the slot it starts on, how many slots it rings, the string
// (0 = low E, 5 = high e), the fret and the finger (1 index to 4 little).
// hands: { at, to, low }: from slot `at` up to slot `to` the first finger sits over fret
// `low`, one finger per fret. The slots between two hands are the time to move, and are rests.
// how: the way a note is played, when it is not a plain pick. 'h' hammer-on, 'p' pull-off and
// 's' slide come from the note just before it on the same string, with no pick. 'b' is picked,
// then bent up two frets' worth. 'r' is a bend that comes back down, from the second slot after
// it starts. 'v' is vibrato.
// and: { s, f }, a second note played with the first, by the same finger laid flat. A slide may carry the hand to its next place with no gap.
// The pick goes down on a number and up on an "&", so it is worked out, not written.

// high: the last fret the hand reaches, when the little finger stretches past its own.
//
// notes and hands are written for pentatonic shape 1. shape3 is the same phrase in shape 3:
// every note one string thicker at the same pitch, so only the hands are written (and the
// words, when they name a fret, string or finger). A phrase without it is only in shape 1:
// the bends, because the thicker strings are hard to push. The fingers follow the ones on the
// Pentatonic Shapes screen, except where no fret 9 is needed and the first finger can sit
// at fret 10.

// In the words, a fret is written {7} and a note {D}, as they are in A minor. inKey fills them in.

import { OPEN, mod, noteName } from './theory.js';

export const SLOTS = 8;

export const LICKS = [
  {
    id: 'same-fret', title: 'Same Fret, Two Fingers', blurb: 'Pick the finger by what comes next', bars: 2,
    why: 'You play fret {7} on the G string twice. The first time use your ring finger, because the next note is lower, at fret {5}. The second time use your first finger, because the next notes climb to fret {10}.',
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
      why: 'You play fret {12} on the D string twice. The first time use your ring finger, because the next note is lower, at fret {10}. The second time use your first finger, because the next notes climb to fret {14}.',
      hands: [{ at: 0, to: 6, low: 10 }, { at: 8, to: 14, low: 12 }],
    },
  },
  {
    id: 'leave-a-gap', title: 'Leave a Gap', blurb: 'Silence is part of the solo', bars: 2,
    why: 'Both halves start on beat 2, not beat 1. Count the 1 out loud and wait for it. Your hand stays over frets {5} to {8} the whole time, so all you have to think about is when to play.',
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
      why: 'Both halves start on beat 2, not beat 1. Count the 1 out loud and wait for it. Your hand stays over frets {9} to {12} the whole time, so all you have to think about is when to play.',
      hands: [{ at: 0, to: 16, low: 9 }],
    },
  },
  {
    id: 'call-and-answer', title: 'Call and Answer', blurb: 'The same start, two endings', bars: 4,
    why: 'Bars 1 and 3 are the same. Bar 2 ends on {D} and sounds unfinished, like a question. Bar 4 ends on {A}, the home note, and sounds like the answer. Many solos are built this way.',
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
      why: 'The pick jumps over a string five times, such as from the A string to the G string at the start. Look at the string you are going to, not the one you are on. In bar 3 your little finger reaches one fret further, to fret {13}.',
      hands: [{ at: 0, to: 32, low: 9, high: 13 }],
    },
  },
  {
    id: 'first-solo', title: 'Your First Solo', blurb: 'Everything so far, in four bars', bars: 4,
    why: 'Fret {7} on the G string changes finger again, bar 2 waits for beat 2, and bar 3 skips a string on the way down. It climbs to its highest note in bar 3, then comes home to {A}.',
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
      why: 'Fret {12} on the D string changes finger again, bar 2 waits for beat 2, and bar 3 skips a string on the way down. It climbs to its highest note in bar 3, then comes home to {A}.',
      hands: [{ at: 0, to: 6, low: 9 }, { at: 8, to: 22, low: 12 }, { at: 24, to: 32, low: 9 }],
    },
  },
  // From here on, the techniques lead players use. Each has its own phrase, then longer solos.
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
    why: 'Before you pick fret {7}, have your first finger already down on fret {5}. Then flick your ring finger off, slightly toward the floor, so it plucks the string as it leaves.',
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
      why: 'Before you pick fret {12}, have your middle finger already down on fret {10}. Then flick your little finger off, slightly toward the floor, so it plucks the string as it leaves.',
      hands: [{ at: 0, to: 32, low: 9 }],
    },
  },
  {
    id: 'slides', title: 'Slides', blurb: 'Let the slide move your hand', bars: 4,
    why: 'Here the hand moves with no gap at all, because the slide carries it. Pick fret {7} with your ring finger, keep pressing, and slide to fret {9}. Your whole hand goes with it.',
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
      why: 'Here the hand moves with no gap at all, because the slide carries it. Pick fret {12} with your ring finger, keep pressing, and slide to fret {14}. Your whole hand goes with it.',
      hands: [{ at: 0, to: 3, low: 10 }, { at: 3, to: 12, low: 12 }, { at: 12, to: 22, low: 10 }, { at: 22, to: 26, low: 12 }, { at: 26, to: 32, low: 10 }],
    },
  },
  {
    id: 'bends', title: 'Bends', blurb: 'Push the string up to the note', bars: 4,
    why: 'The first note, fret {5} on the B string, is the note you are bending to. Listen to it, then push fret {7} on the G string up until it sounds the same. Put your first and middle fingers behind the ring finger to help push.',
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
    id: 'second-solo', title: 'Your Second Solo', blurb: 'All four techniques together', bars: 8,
    why: 'Bar 1 hammers on, bar 2 bends and pulls off, bar 3 slides up to the high part, and bar 4 slides home to {A}. Bars 5 to 8 answer with the same moves on higher strings. Learn four bars at a time, then join them.',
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
      { at: 32, len: 1, s: 3, f: 7, g: 3 },
      { at: 33, len: 1, s: 4, f: 5, g: 1 },
      { at: 34, len: 1, s: 4, f: 8, g: 4 },
      { at: 35, len: 3, s: 4, f: 5, g: 1 },
      { at: 40, len: 1, s: 4, f: 8, g: 4 },
      { at: 41, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 42, len: 1, s: 3, f: 7, g: 3 },
      { at: 43, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 44, len: 3, s: 2, f: 7, g: 3 },
      { at: 48, len: 1, s: 3, f: 5, g: 1 },
      { at: 49, len: 2, s: 3, f: 7, g: 3, how: 'h' },
      { at: 51, len: 1, s: 3, f: 9, g: 3, how: 's' },
      { at: 52, len: 1, s: 4, f: 8, g: 2 },
      { at: 53, len: 1, s: 4, f: 10, g: 4 },
      { at: 54, len: 1, s: 4, f: 8, g: 2 },
      { at: 55, len: 1, s: 3, f: 9, g: 3 },
      { at: 56, len: 1, s: 3, f: 7, g: 3, how: 's' },
      { at: 57, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 58, len: 2, s: 3, f: 7, g: 3, how: 'b' },
      { at: 60, len: 3, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 19, low: 5 }, { at: 19, to: 24, low: 7 }, { at: 24, to: 51, low: 5 }, { at: 51, to: 56, low: 7 }, { at: 56, to: 64, low: 5 }],
  },
  {
    id: 'vibrato', title: 'Vibrato', blurb: 'Make a long note sing', bars: 4,
    why: 'Pick the long note and let it ring for a moment. Then rock the string a little with your ring finger, slowly and evenly, coming back to the plain note every time. Keep your other fingers behind it to help. The wavy line shows where.',
    notes: [
      { at: 0, len: 1, s: 3, f: 5, g: 1 },
      { at: 1, len: 1, s: 3, f: 7, g: 3 },
      { at: 2, len: 5, s: 3, f: 7, g: 3, how: 'v' },
      { at: 8, len: 1, s: 3, f: 7, g: 3 },
      { at: 9, len: 1, s: 3, f: 5, g: 1 },
      { at: 10, len: 5, s: 2, f: 7, g: 3, how: 'v' },
      { at: 16, len: 1, s: 2, f: 7, g: 3 },
      { at: 17, len: 1, s: 3, f: 5, g: 1 },
      { at: 18, len: 5, s: 3, f: 7, g: 3, how: 'v' },
      { at: 24, len: 1, s: 3, f: 7, g: 3 },
      { at: 25, len: 1, s: 3, f: 5, g: 1 },
      { at: 26, len: 5, s: 2, f: 7, g: 3, how: 'v' },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
    shape3: {
      why: 'Pick the long note and let it ring for a moment. Then rock the string a little with your ring finger, slowly and evenly, coming back to the plain note every time. Keep your other fingers behind it to help. The wavy line shows where.',
      hands: [{ at: 0, to: 32, low: 10 }],
    },
  },
  {
    id: 'bend-release', title: 'Bend and Release', blurb: 'Up to the note, then back down', bars: 4,
    why: 'Bend fret {7} up as in lesson 9, until it sounds like fret {5} on the B string. Hold it there, then let the string come back down slowly without letting go. You pick once and hear three sounds.',
    notes: [
      { at: 0, len: 4, s: 3, f: 7, g: 3, how: 'r' },
      { at: 4, len: 1, s: 3, f: 5, g: 1 },
      { at: 5, len: 3, s: 2, f: 7, g: 3 },
      { at: 8, len: 2, s: 4, f: 5, g: 1 },
      { at: 10, len: 4, s: 3, f: 7, g: 3, how: 'r' },
      { at: 14, len: 2, s: 3, f: 5, g: 1 },
      { at: 16, len: 2, s: 3, f: 7, g: 3, how: 'b' },
      { at: 18, len: 2, s: 4, f: 5, g: 1 },
      { at: 20, len: 4, s: 3, f: 7, g: 3, how: 'r' },
      { at: 24, len: 1, s: 3, f: 7, g: 3 },
      { at: 25, len: 1, s: 3, f: 5, g: 1 },
      { at: 26, len: 5, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
  },
  {
    id: 'two-notes', title: 'Two Notes at Once', blurb: 'One finger, two strings', bars: 4,
    why: 'Lay one finger flat across two strings and pick both in one quick stroke. Players call this a double stop. Check that both notes ring. If one is dull, roll that finger a little until it clears.',
    notes: [
      { at: 0, len: 1, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 1, len: 1, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 2, len: 2, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 4, len: 3, s: 2, f: 7, g: 3, and: { s: 3, f: 7 } },
      { at: 8, len: 1, s: 3, f: 5, g: 1, and: { s: 4, f: 5 } },
      { at: 9, len: 1, s: 3, f: 5, g: 1, and: { s: 4, f: 5 } },
      { at: 10, len: 2, s: 2, f: 7, g: 3, and: { s: 3, f: 7 } },
      { at: 12, len: 3, s: 2, f: 5, g: 1, and: { s: 3, f: 5 } },
      { at: 16, len: 1, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 17, len: 1, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 18, len: 2, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 20, len: 3, s: 2, f: 7, g: 3, and: { s: 3, f: 7 } },
      { at: 24, len: 1, s: 3, f: 7, g: 3 },
      { at: 25, len: 1, s: 3, f: 5, g: 1 },
      { at: 26, len: 5, s: 2, f: 7, g: 3 },
    ],
    hands: [{ at: 0, to: 32, low: 5 }],
  },
  {
    id: 'third-solo', title: 'Your Third Solo', blurb: 'Eight bars, two shapes', bars: 8,
    why: 'Bars 1 to 4 stay in shape 1. Then your hand moves up to shape 3 for bars 5 to 8, where the solo climbs higher and comes home to {A}. Learn each half on its own, then play all 8.',
    notes: [
      { at: 0, len: 1, s: 2, f: 5, g: 1 },
      { at: 1, len: 1, s: 2, f: 7, g: 3, how: 'h' },
      { at: 2, len: 1, s: 3, f: 5, g: 1 },
      { at: 3, len: 3, s: 3, f: 7, g: 3, how: 'h' },
      { at: 8, len: 4, s: 3, f: 7, g: 3, how: 'r' },
      { at: 12, len: 1, s: 3, f: 5, g: 1 },
      { at: 13, len: 2, s: 2, f: 7, g: 3 },
      { at: 16, len: 1, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 17, len: 1, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 18, len: 2, s: 4, f: 5, g: 1, and: { s: 5, f: 5 } },
      { at: 20, len: 1, s: 3, f: 7, g: 3 },
      { at: 21, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 22, len: 2, s: 2, f: 7, g: 3 },
      { at: 24, len: 1, s: 3, f: 5, g: 1 },
      { at: 25, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 26, len: 3, s: 2, f: 7, g: 3, how: 'v' },
      { at: 32, len: 1, s: 4, f: 10, g: 1 },
      { at: 33, len: 1, s: 4, f: 13, g: 4 },
      { at: 34, len: 1, s: 5, f: 10, g: 1 },
      { at: 35, len: 4, s: 5, f: 12, g: 3, how: 'v' },
      { at: 40, len: 1, s: 5, f: 12, g: 3 },
      { at: 41, len: 1, s: 5, f: 10, g: 1, how: 'p' },
      { at: 42, len: 1, s: 4, f: 13, g: 4 },
      { at: 43, len: 3, s: 4, f: 10, g: 1 },
      { at: 48, len: 1, s: 3, f: 12, g: 3 },
      { at: 49, len: 1, s: 4, f: 10, g: 1 },
      { at: 50, len: 2, s: 4, f: 13, g: 4 },
      { at: 52, len: 1, s: 5, f: 10, g: 1 },
      { at: 53, len: 2, s: 4, f: 13, g: 4 },
      { at: 56, len: 1, s: 4, f: 13, g: 4 },
      { at: 57, len: 1, s: 4, f: 10, g: 1, how: 'p' },
      { at: 58, len: 2, s: 3, f: 12, g: 3 },
      { at: 60, len: 2, s: 4, f: 10, g: 1 },
    ],
    hands: [{ at: 0, to: 29, low: 5 }, { at: 32, to: 62, low: 10 }],
  },
  {
    id: 'slow-blues', title: 'Slow Blues', blurb: 'Twelve bars of call and answer', bars: 12,
    why: 'Your hand stays in one place. Bars 5 and 6 repeat bars 1 and 2, so there is less to remember. The new sound is the blue note, fret {8} on the G string and fret {6} on the A string. It is sour on purpose, so pass through it and move on.',
    notes: [
      { at: 0, len: 2, s: 3, f: 7, g: 3, how: 'b' },
      { at: 2, len: 1, s: 4, f: 5, g: 1 },
      { at: 3, len: 1, s: 4, f: 8, g: 4 },
      { at: 4, len: 3, s: 4, f: 5, g: 1 },
      { at: 8, len: 1, s: 3, f: 7, g: 3 },
      { at: 9, len: 1, s: 3, f: 8, g: 4 },
      { at: 10, len: 1, s: 3, f: 7, g: 3 },
      { at: 11, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 12, len: 3, s: 2, f: 7, g: 3, how: 'v' },
      { at: 18, len: 1, s: 2, f: 5, g: 1 },
      { at: 19, len: 1, s: 2, f: 7, g: 3, how: 'h' },
      { at: 20, len: 1, s: 3, f: 5, g: 1 },
      { at: 21, len: 2, s: 3, f: 7, g: 3, how: 'h' },
      { at: 24, len: 1, s: 3, f: 5, g: 1 },
      { at: 25, len: 1, s: 2, f: 7, g: 3 },
      { at: 26, len: 1, s: 2, f: 5, g: 1 },
      { at: 27, len: 4, s: 2, f: 7, g: 3, how: 'v' },
      { at: 32, len: 2, s: 3, f: 7, g: 3, how: 'b' },
      { at: 34, len: 1, s: 4, f: 5, g: 1 },
      { at: 35, len: 1, s: 4, f: 8, g: 4 },
      { at: 36, len: 3, s: 4, f: 5, g: 1 },
      { at: 40, len: 1, s: 3, f: 7, g: 3 },
      { at: 41, len: 1, s: 3, f: 8, g: 4 },
      { at: 42, len: 1, s: 3, f: 7, g: 3 },
      { at: 43, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 44, len: 3, s: 2, f: 7, g: 3, how: 'v' },
      { at: 50, len: 1, s: 1, f: 7, g: 3 },
      { at: 51, len: 1, s: 1, f: 6, g: 2 },
      { at: 52, len: 1, s: 1, f: 5, g: 1 },
      { at: 53, len: 3, s: 0, f: 8, g: 4 },
      { at: 56, len: 1, s: 1, f: 5, g: 1 },
      { at: 57, len: 1, s: 1, f: 7, g: 3, how: 'h' },
      { at: 58, len: 1, s: 2, f: 5, g: 1 },
      { at: 59, len: 4, s: 2, f: 7, g: 3, how: 'v' },
      { at: 64, len: 4, s: 3, f: 7, g: 3, how: 'r' },
      { at: 68, len: 1, s: 4, f: 5, g: 1 },
      { at: 69, len: 1, s: 4, f: 8, g: 4 },
      { at: 70, len: 2, s: 5, f: 5, g: 1 },
      { at: 72, len: 1, s: 5, f: 8, g: 4 },
      { at: 73, len: 1, s: 5, f: 5, g: 1, how: 'p' },
      { at: 74, len: 1, s: 4, f: 8, g: 4 },
      { at: 75, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 76, len: 3, s: 3, f: 7, g: 3, how: 'v' },
      { at: 80, len: 1, s: 3, f: 7, g: 3 },
      { at: 81, len: 1, s: 3, f: 8, g: 4 },
      { at: 82, len: 1, s: 3, f: 7, g: 3 },
      { at: 83, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 84, len: 2, s: 2, f: 7, g: 3 },
      { at: 86, len: 2, s: 2, f: 5, g: 1 },
      { at: 88, len: 1, s: 2, f: 7, g: 3 },
      { at: 89, len: 1, s: 3, f: 5, g: 1 },
      { at: 90, len: 5, s: 2, f: 7, g: 3, how: 'v' },
    ],
    hands: [{ at: 0, to: 96, low: 5 }],
  },
  {
    id: 'up-the-neck', title: 'Up and Down the Neck', blurb: 'Three shapes, joined by slides', bars: 12,
    why: 'Bars 1 to 4 climb from the thickest string up into shape 3, bars 5 to 8 stay there, and bars 9 to 12 walk all the way back down. A slide carries your whole hand, so look at the fret you are going to.',
    notes: [
      { at: 0, len: 1, s: 0, f: 5, g: 1 },
      { at: 1, len: 1, s: 0, f: 8, g: 4 },
      { at: 2, len: 1, s: 1, f: 5, g: 1 },
      { at: 3, len: 1, s: 1, f: 7, g: 3 },
      { at: 4, len: 1, s: 2, f: 5, g: 1 },
      { at: 5, len: 3, s: 2, f: 7, g: 3 },
      { at: 8, len: 1, s: 3, f: 5, g: 1 },
      { at: 9, len: 1, s: 3, f: 7, g: 3 },
      { at: 10, len: 2, s: 3, f: 9, g: 3, how: 's' },
      { at: 12, len: 1, s: 4, f: 8, g: 2 },
      { at: 13, len: 3, s: 4, f: 10, g: 4 },
      { at: 16, len: 1, s: 5, f: 8, g: 2 },
      { at: 17, len: 1, s: 5, f: 10, g: 4 },
      { at: 18, len: 1, s: 4, f: 8, g: 2 },
      { at: 19, len: 1, s: 3, f: 9, g: 3 },
      { at: 20, len: 1, s: 3, f: 7, g: 1 },
      { at: 21, len: 1, s: 3, f: 9, g: 1, how: 's' },
      { at: 22, len: 2, s: 4, f: 10, g: 2 },
      { at: 24, len: 1, s: 5, f: 10, g: 2 },
      { at: 25, len: 1, s: 5, f: 12, g: 4 },
      { at: 26, len: 4, s: 4, f: 10, g: 2 },
      { at: 32, len: 1, s: 5, f: 12, g: 4 },
      { at: 33, len: 1, s: 5, f: 10, g: 2 },
      { at: 34, len: 1, s: 4, f: 13, g: 4 },
      { at: 35, len: 1, s: 4, f: 10, g: 2 },
      { at: 36, len: 1, s: 3, f: 12, g: 4 },
      { at: 37, len: 3, s: 3, f: 9, g: 1 },
      { at: 40, len: 1, s: 2, f: 12, g: 4 },
      { at: 41, len: 1, s: 2, f: 10, g: 2 },
      { at: 42, len: 1, s: 3, f: 9, g: 1 },
      { at: 43, len: 1, s: 3, f: 12, g: 4 },
      { at: 44, len: 3, s: 4, f: 10, g: 2 },
      { at: 48, len: 1, s: 4, f: 13, g: 4 },
      { at: 49, len: 1, s: 4, f: 10, g: 2 },
      { at: 50, len: 1, s: 3, f: 12, g: 4 },
      { at: 51, len: 1, s: 3, f: 9, g: 1 },
      { at: 52, len: 1, s: 2, f: 12, g: 4 },
      { at: 53, len: 3, s: 2, f: 10, g: 2 },
      { at: 56, len: 1, s: 3, f: 9, g: 1 },
      { at: 57, len: 1, s: 4, f: 10, g: 2 },
      { at: 58, len: 1, s: 5, f: 10, g: 2 },
      { at: 59, len: 1, s: 5, f: 12, g: 4 },
      { at: 60, len: 2, s: 4, f: 10, g: 2 },
      { at: 64, len: 1, s: 5, f: 12, g: 4 },
      { at: 65, len: 1, s: 5, f: 10, g: 2 },
      { at: 66, len: 1, s: 4, f: 13, g: 4 },
      { at: 67, len: 1, s: 4, f: 10, g: 2 },
      { at: 68, len: 1, s: 3, f: 9, g: 1 },
      { at: 69, len: 3, s: 3, f: 7, g: 1, how: 's' },
      { at: 72, len: 1, s: 4, f: 10, g: 4 },
      { at: 73, len: 1, s: 4, f: 8, g: 2 },
      { at: 74, len: 1, s: 3, f: 9, g: 3 },
      { at: 75, len: 1, s: 3, f: 7, g: 1 },
      { at: 76, len: 1, s: 2, f: 10, g: 4 },
      { at: 77, len: 3, s: 2, f: 7, g: 1 },
      { at: 80, len: 1, s: 3, f: 9, g: 3 },
      { at: 81, len: 1, s: 3, f: 7, g: 3, how: 's' },
      { at: 82, len: 1, s: 3, f: 5, g: 1 },
      { at: 83, len: 1, s: 2, f: 7, g: 3 },
      { at: 84, len: 1, s: 2, f: 5, g: 1 },
      { at: 85, len: 3, s: 1, f: 7, g: 3 },
      { at: 88, len: 1, s: 1, f: 5, g: 1 },
      { at: 89, len: 1, s: 0, f: 8, g: 4 },
      { at: 90, len: 4, s: 0, f: 5, g: 1 },
    ],
    hands: [{ at: 0, to: 10, low: 5 }, { at: 10, to: 21, low: 7 }, { at: 21, to: 69, low: 9, high: 13 }, { at: 69, to: 81, low: 7 }, { at: 81, to: 96, low: 5 }],
  },
  {
    id: 'shred-starter', title: 'Shred Starter', blurb: 'One fast pattern, all over', bars: 8,
    why: 'It is one pattern: pick, hammer on, pull off, then a note on the next string. Keep it light and even, and rest your hand in the gaps. When it is clean at 50, turn on Speed up as I play. Stop if your hand hurts.',
    notes: [
      { at: 0, len: 1, s: 3, f: 5, g: 1 },
      { at: 1, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 2, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 3, len: 1, s: 2, f: 7, g: 3 },
      { at: 4, len: 1, s: 3, f: 5, g: 1 },
      { at: 5, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 6, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 7, len: 1, s: 2, f: 7, g: 3 },
      { at: 8, len: 1, s: 4, f: 5, g: 1 },
      { at: 9, len: 1, s: 4, f: 8, g: 4, how: 'h' },
      { at: 10, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 11, len: 1, s: 3, f: 7, g: 3 },
      { at: 12, len: 2, s: 2, f: 7, g: 3 },
      { at: 16, len: 1, s: 4, f: 5, g: 1 },
      { at: 17, len: 1, s: 4, f: 8, g: 4, how: 'h' },
      { at: 18, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 19, len: 1, s: 3, f: 7, g: 3 },
      { at: 20, len: 1, s: 3, f: 5, g: 1 },
      { at: 21, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 22, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 23, len: 1, s: 2, f: 7, g: 3 },
      { at: 24, len: 1, s: 2, f: 5, g: 1 },
      { at: 25, len: 1, s: 2, f: 7, g: 3, how: 'h' },
      { at: 26, len: 1, s: 2, f: 5, g: 1, how: 'p' },
      { at: 27, len: 1, s: 1, f: 7, g: 3 },
      { at: 28, len: 2, s: 2, f: 7, g: 3 },
      { at: 32, len: 1, s: 5, f: 5, g: 1 },
      { at: 33, len: 1, s: 5, f: 8, g: 4, how: 'h' },
      { at: 34, len: 1, s: 5, f: 5, g: 1, how: 'p' },
      { at: 35, len: 1, s: 4, f: 8, g: 4 },
      { at: 36, len: 1, s: 5, f: 5, g: 1 },
      { at: 37, len: 1, s: 5, f: 8, g: 4, how: 'h' },
      { at: 38, len: 1, s: 5, f: 5, g: 1, how: 'p' },
      { at: 39, len: 1, s: 4, f: 8, g: 4 },
      { at: 40, len: 1, s: 4, f: 5, g: 1 },
      { at: 41, len: 1, s: 4, f: 8, g: 4, how: 'h' },
      { at: 42, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 43, len: 1, s: 3, f: 7, g: 3 },
      { at: 44, len: 2, s: 3, f: 5, g: 1 },
      { at: 48, len: 1, s: 5, f: 5, g: 1 },
      { at: 49, len: 1, s: 5, f: 8, g: 4, how: 'h' },
      { at: 50, len: 1, s: 5, f: 5, g: 1, how: 'p' },
      { at: 51, len: 1, s: 4, f: 8, g: 4 },
      { at: 52, len: 1, s: 4, f: 5, g: 1 },
      { at: 53, len: 1, s: 4, f: 8, g: 4, how: 'h' },
      { at: 54, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 55, len: 1, s: 3, f: 7, g: 3 },
      { at: 56, len: 1, s: 3, f: 5, g: 1 },
      { at: 57, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 58, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 59, len: 1, s: 2, f: 5, g: 1 },
      { at: 60, len: 3, s: 2, f: 7, g: 3, how: 'h' },
    ],
    hands: [{ at: 0, to: 64, low: 5 }],
  },
  {
    id: 'face-melter', title: 'Face Melter', blurb: 'Slow, quick, then flat out', bars: 16,
    why: 'Three speeds over one steady click. Bars 1 to 4 are long bends. Bars 5 to 8 go round and round, one note on each click. Bars 9 and 10 are those same notes twice as fast, and bars 13 to 16 climb the neck to one last big bend.',
    notes: [
      { at: 0, len: 4, s: 3, f: 7, g: 3, how: 'b' },
      { at: 4, len: 4, s: 4, f: 5, g: 1 },
      { at: 8, len: 2, s: 4, f: 8, g: 4 },
      { at: 10, len: 2, s: 4, f: 5, g: 1 },
      { at: 12, len: 4, s: 3, f: 7, g: 3, how: 'v' },
      { at: 16, len: 4, s: 3, f: 7, g: 3, how: 'r' },
      { at: 20, len: 2, s: 3, f: 5, g: 1 },
      { at: 22, len: 2, s: 2, f: 5, g: 1 },
      { at: 24, len: 6, s: 2, f: 7, g: 3, how: 'v' },
      { at: 32, len: 2, s: 4, f: 8, g: 4 },
      { at: 34, len: 2, s: 4, f: 5, g: 1 },
      { at: 36, len: 2, s: 3, f: 7, g: 3 },
      { at: 38, len: 2, s: 4, f: 5, g: 1 },
      { at: 40, len: 2, s: 4, f: 8, g: 4 },
      { at: 42, len: 2, s: 4, f: 5, g: 1 },
      { at: 44, len: 2, s: 3, f: 7, g: 3 },
      { at: 46, len: 2, s: 4, f: 5, g: 1 },
      { at: 48, len: 2, s: 5, f: 8, g: 4 },
      { at: 50, len: 2, s: 5, f: 5, g: 1 },
      { at: 52, len: 2, s: 4, f: 8, g: 4 },
      { at: 54, len: 2, s: 5, f: 5, g: 1 },
      { at: 56, len: 2, s: 5, f: 8, g: 4 },
      { at: 58, len: 2, s: 5, f: 5, g: 1 },
      { at: 60, len: 2, s: 4, f: 8, g: 4 },
      { at: 62, len: 2, s: 5, f: 5, g: 1 },
      { at: 64, len: 1, s: 4, f: 8, g: 4 },
      { at: 65, len: 1, s: 4, f: 5, g: 1 },
      { at: 66, len: 1, s: 3, f: 7, g: 3 },
      { at: 67, len: 1, s: 4, f: 5, g: 1 },
      { at: 68, len: 1, s: 4, f: 8, g: 4 },
      { at: 69, len: 1, s: 4, f: 5, g: 1 },
      { at: 70, len: 1, s: 3, f: 7, g: 3 },
      { at: 71, len: 1, s: 4, f: 5, g: 1 },
      { at: 72, len: 1, s: 5, f: 8, g: 4 },
      { at: 73, len: 1, s: 5, f: 5, g: 1 },
      { at: 74, len: 1, s: 4, f: 8, g: 4 },
      { at: 75, len: 1, s: 5, f: 5, g: 1 },
      { at: 76, len: 1, s: 5, f: 8, g: 4 },
      { at: 77, len: 1, s: 5, f: 5, g: 1 },
      { at: 78, len: 1, s: 4, f: 8, g: 4 },
      { at: 79, len: 1, s: 5, f: 5, g: 1 },
      { at: 80, len: 1, s: 5, f: 8, g: 4 },
      { at: 81, len: 1, s: 5, f: 5, g: 1, how: 'p' },
      { at: 82, len: 1, s: 4, f: 8, g: 4 },
      { at: 83, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 84, len: 1, s: 5, f: 8, g: 4 },
      { at: 85, len: 1, s: 5, f: 5, g: 1, how: 'p' },
      { at: 86, len: 1, s: 4, f: 8, g: 4 },
      { at: 87, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 88, len: 1, s: 5, f: 8, g: 4 },
      { at: 89, len: 1, s: 5, f: 5, g: 1, how: 'p' },
      { at: 90, len: 1, s: 4, f: 8, g: 4 },
      { at: 91, len: 1, s: 4, f: 5, g: 1, how: 'p' },
      { at: 92, len: 1, s: 3, f: 7, g: 3 },
      { at: 93, len: 1, s: 3, f: 5, g: 1, how: 'p' },
      { at: 94, len: 2, s: 2, f: 7, g: 3 },
      { at: 96, len: 1, s: 3, f: 5, g: 1 },
      { at: 97, len: 1, s: 3, f: 7, g: 3, how: 'h' },
      { at: 98, len: 1, s: 3, f: 9, g: 3, how: 's' },
      { at: 99, len: 1, s: 4, f: 8, g: 2 },
      { at: 100, len: 1, s: 4, f: 10, g: 4 },
      { at: 101, len: 1, s: 4, f: 8, g: 2 },
      { at: 102, len: 1, s: 4, f: 10, g: 4 },
      { at: 103, len: 1, s: 4, f: 8, g: 2 },
      { at: 104, len: 1, s: 3, f: 7, g: 1 },
      { at: 105, len: 1, s: 3, f: 9, g: 1, how: 's' },
      { at: 106, len: 1, s: 4, f: 10, g: 2 },
      { at: 107, len: 1, s: 4, f: 10, g: 2 },
      { at: 108, len: 1, s: 4, f: 13, g: 2, how: 's' },
      { at: 109, len: 1, s: 4, f: 15, g: 4 },
      { at: 110, len: 1, s: 4, f: 13, g: 2 },
      { at: 111, len: 1, s: 4, f: 15, g: 4 },
      { at: 112, len: 1, s: 5, f: 12, g: 1 },
      { at: 113, len: 1, s: 5, f: 15, g: 4, how: 'h' },
      { at: 114, len: 1, s: 5, f: 12, g: 1, how: 'p' },
      { at: 116, len: 4, s: 5, f: 15, g: 3, how: 'b' },
      { at: 120, len: 5, s: 3, f: 14, g: 2, how: 'v' },
    ],
    hands: [{ at: 0, to: 98, low: 5 }, { at: 98, to: 105, low: 7 }, { at: 105, to: 108, low: 9 }, { at: 108, to: 115, low: 12 }, { at: 116, to: 125, low: 13 }],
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

// The keys to choose from: the note, and how many frets it is from A. Lower than G runs into open
// strings, and higher than C runs out of neck.
export const KEYS = [[9, 0], [7, -2], [11, 2], [0, 3]];
const keyName = pc => noteName(mod(pc), mod(pc + 3)); // spelled as in its major key
export const minorKey = pc => `${keyName(KEYS.some(k => k[0] === +pc) ? +pc : 9)} minor`;
// The pentatonic shape a hand is in, from the fret under the first finger in A minor.
const shapeAt = low => (low < 7 ? 1 : low < 9 ? 2 : low < 12 ? 3 : 4);
// The phrase in a key: the same shapes and fingers, all moved along the neck together.
export function inKey(lick, pc) {
  const by = KEYS.find(k => k[0] === +pc)?.[1] ?? 0, key = mod(9 + by);
  const move = n => ({ ...n, f: n.f + by, ...(n.and ? { and: { ...n.and, f: n.and.f + by } } : {}) });
  const why = lick.why.replace(/\{(\d+)\}/g, (_, f) => +f + by)
    .replace(/\{([A-G])\}/g, (_, n) => noteName(mod({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n] + by), mod(key + 3)));
  const hands = lick.hands.map(h => ({ ...h, low: h.low + by, ...(h.high ? { high: h.high + by } : {}), shape: shapeAt(h.low) }));
  return { ...lick, why, notes: lick.notes.map(move), hands };
}

// Four bars of a longer phrase, as a phrase of its own: part 1 is bars 1 to 4, 2 is 5 to 8 and so
// on. Part 0 is all of it. Each part has to start on a picked note.
export const GROUP = 4 * SLOTS;
export const partsOf = lick => Math.ceil(lick.bars / 4);
export function inPart(lick, part) {
  if (partsOf(lick) === 1 || !(+part >= 1 && +part <= partsOf(lick))) return lick;
  const a = (part - 1) * GROUP, z = a + GROUP;
  const notes = lick.notes.filter(n => n.at >= a && n.at < z).map(n => ({ ...n, at: n.at - a }));
  const hands = lick.hands.filter(h => h.at < z && h.to > a).map(h => ({ ...h, at: Math.max(0, h.at - a), to: Math.min(GROUP, h.to - a) }));
  // As the part repeats, the hand stays where it is, or goes back after the last note.
  const last = hands.at(-1), end = notes.at(-1);
  last.to = last.low === hands[0].low ? GROUP : end.at + end.len;
  return { ...lick, bars: 4, notes, hands };
}
export const handShape = h => `Shape ${h.shape ?? shapeAt(h.low)}`;
export const handFrets = h => `${handShape(h)}, frets ${h.low} to ${h.high ?? h.low + 3}`;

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
export const TECHNIQUES = { h: 'hammer-on', p: 'pull-off', s: 'slide', b: 'bend', r: 'release', v: 'vibrato' };
export const linked = n => ['h', 'p', 's'].includes(n.how); // sounded by the fretting hand alone
// The note a linked one comes from.
export const noteBefore = (lick, n) => lick.notes[lick.notes.indexOf(n) - 1];
// The one or two notes played at once.
export const together = n => (n.and ? [n, n.and] : [n]);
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
