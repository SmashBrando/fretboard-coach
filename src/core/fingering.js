// Which fretting-hand finger plays each note. Pure functions, no DOM.
// Fingers are 1 (index), 2 (middle), 3 (ring), 4 (little). 0 is an open string.
// These are sensible starting fingerings, not the only correct ones.

// The open chords, fingered for good long-term habits. Keyed by the frets, low E to high e.
// A is 2, 1, 3 by the owner's choice: the fingers sit close to the fret and finger 1
// stays on the G string as an anchor for the change to D or E.
const OPEN_GRIPS = {
  'x32010': [null, 3, 2, 0, 1, 0], // C
  'x02220': [null, 0, 2, 1, 3, 0], // A
  '320003': [2, 1, 0, 0, 0, 3], // G
  '022100': [0, 2, 3, 1, 0, 0], // E
  'xx0232': [null, null, 0, 1, 3, 2], // D
  'x02210': [null, 0, 2, 3, 1, 0], // Am
  '022000': [0, 2, 3, 0, 0, 0], // Em
  'xx0231': [null, null, 0, 2, 3, 1], // Dm
};

// Fingers for a chord grip. Takes { frets } (one per string, null for a string
// that is not played) and returns one entry per string: null, 0 (open) or 1 to 4.
// Away from the nut, finger 1 takes every string at the lowest fret (a barre
// when there is more than one) and the other fingers fan out above it.
export function gripFingers(v) {
  const frets = v.frets;
  const known = OPEN_GRIPS[frets.map(f => (f == null ? 'x' : f > 9 ? '?' : f)).join('')];
  if (known) return known.slice();

  const out = frets.map(f => (f == null ? null : 0));
  const fretted = frets.map((f, s) => ({ f, s })).filter(n => n.f != null && n.f > 0).sort((a, b) => a.f - b.f || a.s - b.s);
  if (!fretted.length) return out;

  // With open strings ringing there is no barre: fingers go on in order.
  if (frets.some(f => f === 0)) {
    fretted.forEach((n, i) => { out[n.s] = Math.min(4, i + 1); });
    return out;
  }

  const low = fretted[0].f;
  const rest = fretted.filter(n => n.f > low);
  fretted.filter(n => n.f === low).forEach(n => { out[n.s] = 1; });
  let prev = 1;
  rest.forEach((n, i) => {
    // One finger per fret where possible, leaving a finger for each note still to come.
    const want = Math.min(4, 1 + n.f - low);
    const finger = Math.min(4, Math.max(prev + 1, Math.min(want, 4 - (rest.length - 1 - i))));
    out[n.s] = finger;
    prev = finger;
  });
  return out;
}

const spot = n => `${n.s}:${n.f}`;

// The fret the first finger sits at for a set of scale notes: the four-fret
// span that holds the most of them.
export function handFret(notes) {
  const fr = notes.map(n => n.f).filter(f => f > 0);
  if (!fr.length) return 1;
  let best = 1, bestScore = -Infinity;
  for (let p = Math.max(1, Math.min(...fr)); p <= Math.max(...fr); p++) {
    const inside = fr.filter(f => f >= p && f <= p + 3).length;
    const reach = fr.reduce((a, f) => a + Math.max(0, p - f, f - (p + 3)), 0);
    const score = inside * 100 - reach;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

// Fingers for scale notes in one position: [{ s, f }] in, Map of "string:fret" to finger out.
// One finger per fret from the hand position. A note outside the four frets is
// a stretch for finger 1 or 4, and two notes on a string never share a finger.
export function positionFingers(notes, base = handFret(notes)) {
  const out = new Map();
  for (let s = 0; s < 6; s++) {
    const on = [...new Set(notes.filter(n => n.s === s).map(n => n.f))].sort((a, b) => a - b);
    on.filter(f => f === 0).forEach(f => out.set(spot({ s, f }), 0));
    const fr = on.filter(f => f > 0);
    const fing = fr.map(f => Math.max(1, Math.min(4, f - base + 1)));
    for (let i = 1; i < fing.length; i++) fing[i] = Math.min(4, Math.max(fing[i], fing[i - 1] + 1));
    for (let i = fing.length - 2; i >= 0; i--) fing[i] = Math.max(1, Math.min(fing[i], fing[i + 1] - 1));
    fr.forEach((f, i) => out.set(spot({ s, f }), fing[i]));
  }
  return out;
}

// The finger for one note, given the map from positionFingers.
export const fingerAt = (map, n, base) => map.get(spot(n)) ?? (n.f === 0 ? 0 : Math.max(1, Math.min(4, n.f - base + 1)));

export const FINGER_KEY = 'Numbers are fingers: 1 index, 2 middle, 3 ring, 4 little. 0 is an open string.';
