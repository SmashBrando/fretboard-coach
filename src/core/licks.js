// The practice phrases for Solo Lessons. All of them are written for this app: never copy or
// imitate a melody from a real song here (CLAUDE.md, Never). Each one teaches one thing.
//
// bars: how many bars of four beats. A bar has 8 slots, counted 1 & 2 & 3 & 4 &.
// notes: { at, len, s, f, g }: the slot it starts on, how many slots it rings, the string
// (0 = low E, 5 = high e), the fret and the finger (1 index to 4 little).
// hands: { at, to, low }: from slot `at` up to slot `to` the first finger sits over fret
// `low`, one finger per fret. The slots between two hands are the time to move, and are rests.
// The pick goes down on a number and up on an "&", so it is worked out, not written.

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
  },
];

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
