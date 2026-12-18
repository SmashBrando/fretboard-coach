// Music theory: pure functions, no DOM and no app state.
// Strings are indexed 0 (low E) to 5 (high e). Pitches are MIDI numbers.

export const OPEN = [40, 45, 50, 55, 59, 64];
export const STR_NAME = ['6th (low E)', '5th (A)', '4th (D)', '3rd (G)', '2nd (B)', '1st (high e)'];
export const STR_SHORT = ['E', 'A', 'D', 'G', 'B', 'e'];
export const MAXF = 15;
export const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const COMMON = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const KEYS = [['C', 0], ['G', 7], ['D', 2], ['A', 9], ['E', 4], ['B', 11], ['F#', 6], ['Db', 1], ['Ab', 8], ['Eb', 3], ['Bb', 10], ['F', 5]];
const FLAT_KEYS = new Set([5, 10, 3, 8, 1]);
export const INT = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
export const MAJ = [0, 2, 4, 5, 7, 9, 11];
const LETTERS = 'CDEFGAB';
const NAT = [0, 2, 4, 5, 7, 9, 11];

export const COL = { root: '#e8604c', third: '#4ea5e6', fifth: '#5cc287', other: '#ece4d4', blue: '#b07fe0', ring: '#f0b44c' };
export const SHAPE_COL = { C: '#f0b44c', A: '#e8604c', G: '#5cc287', E: '#4ea5e6', D: '#b07fe0' };

// CAGED grips as fret offsets from the root fret on the root string (rs).
export const SHAPES = {
  maj: {
    C: { rs: 1, off: [null, 0, -1, -3, -2, -3] },
    A: { rs: 1, off: [null, 0, 2, 2, 2, 0] },
    G: { rs: 0, off: [0, -1, -3, -3, -3, 0] },
    E: { rs: 0, off: [0, 2, 2, 1, 0, 0] },
    D: { rs: 2, off: [null, null, 0, 2, 3, 2] },
  },
  min: {
    A: { rs: 1, off: [null, 0, 2, 2, 1, 0] },
    E: { rs: 0, off: [0, 2, 2, 0, 0, 0] },
    D: { rs: 2, off: [null, null, 0, 2, 3, 1] },
  },
};

export const mod = (n, m = 12) => ((n % m) + m) % m;
export const pcAt = (s, f) => mod(OPEN[s] + f);
export const keyName = key => KEYS.find(k => k[1] === mod(key))[0];
export const suffix = q => (q === 'min' ? 'm' : q === 'dim' ? '°' : '');
export const chordColor = iv => (iv === 0 ? COL.root : iv === 3 || iv === 4 ? COL.third : iv === 7 ? COL.fifth : COL.other);

// Letter-correct spelling of scale degree i (0 to 6) in a major key.
export function spellIn(key, i) {
  i = mod(i, 7);
  const L = (LETTERS.indexOf(keyName(key)[0]) + i) % 7;
  const d = mod(mod(key + MAJ[i]) - NAT[L]);
  return LETTERS[L] + (ACC[d] || '');
}

const ACC = { 0: '', 1: '#', 2: '##', 11: 'b', 10: 'bb' };
const lower = n => (n.endsWith('#') ? n.slice(0, -1) : `${n}b`);

// The name of a note as it is written in a major key. Notes of the key get their
// proper letter (the 7th note of F# major is E#, not F). A note outside the key is
// written as the flat of the key note above it, so the blue note in A blues is Eb.
export function noteName(pc, key = 0) {
  const rel = mod(pc - key);
  const d = MAJ.indexOf(rel);
  return d >= 0 ? spellIn(key, d) : lower(spellIn(key, MAJ.indexOf(rel + 1)));
}

// What a chord is called. Major chords use the key names (Db, Ab). Minor chords
// use the names players use for them (C#m, G#m, Bbm, Ebm).
const MINOR_ROOT = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export const chordRoot = (pc, q = 'maj') => (q === 'min' || q === 'dim' ? MINOR_ROOT[mod(pc)] : keyName(pc));

// The name of the note `iv` semitones above a named root, spelled by letter:
// the minor 3rd of C is Eb (a kind of E), never D#.
const DEGREE = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
export function spellFrom(rootName, iv) {
  iv = mod(iv);
  const r = LETTERS.indexOf(rootName[0]);
  const rootPc = mod(NAT[r] + (rootName.match(/#/g) || []).length - (rootName.slice(1).match(/b/g) || []).length);
  const L = (r + DEGREE[iv]) % 7;
  return LETTERS[L] + (ACC[mod(rootPc + iv - NAT[L])] ?? '');
}

// Every playable CAGED grip for a chord, within frets 0 to MAXF.
export function voicings(root, q, only) {
  const set = SHAPES[q === 'maj' ? 'maj' : 'min'];
  const out = [];
  for (const [name, sh] of Object.entries(set)) {
    if (only && only !== name) continue;
    const r = mod(root - OPEN[sh.rs]);
    for (const base of [r, r + 12]) {
      const frets = sh.off.map(o => (o == null ? null : base + o));
      const used = frets.filter(f => f != null);
      if (used.some(f => f < 0 || f > MAXF)) continue;
      out.push({ shape: name, frets, base, min: Math.min(...used), max: Math.max(...used), root, q });
    }
  }
  return out;
}

// The lowest grip of each shape for a chord, ordered low to high on the neck.
export function keyShapes(key, q = 'maj') {
  return Object.keys(SHAPES[q]).map(n => voicings(key, q, n)[0]).filter(Boolean).sort((a, b) => a.min - b.min);
}

// The frets a shape's scale position covers: one fret either side of the grip, and
// never fewer than five frets, so the open position reaches fret 4 (A major needs it).
export function regionOf(v) {
  const from = Math.max(0, v.min - 1);
  return { from, to: Math.min(MAXF, Math.max(v.max + 1, from + 4)) };
}

export function resolvePos(shape, key, q = 'maj') {
  const ks = keyShapes(key, q);
  return ks.find(v => v.shape === shape) || ks[0];
}

// Notes of a scale inside a fret window, one per pitch, rising.
// When a pitch can be played in two places, take the one under the hand: inside
// `core` (the frets the chord shape itself covers) if possible, otherwise the lower
// fret. So in the open position B is the open B string, not fret 4 of the G string.
export function positionNotes(root, ints, lo, hi, core = { from: lo, to: hi }) {
  const best = new Map();
  const reach = f => Math.max(0, core.from - f, f - core.to);
  for (let s = 0; s < 6; s++) {
    for (let f = lo; f <= hi; f++) {
      const midi = OPEN[s] + f;
      const iv = mod(midi - root);
      if (!ints.includes(iv)) continue;
      const had = best.get(midi);
      if (!had || reach(f) < reach(had.f) || (reach(f) === reach(had.f) && f < had.f)) best.set(midi, { s, f, midi, iv });
    }
  }
  return [...best.values()].sort((a, b) => a.midi - b.midi);
}

// Keep only the lowest root through the highest root.
export function trimRoots(notes) {
  const a = notes.findIndex(n => n.iv === 0);
  let b = -1;
  notes.forEach((n, i) => { if (n.iv === 0) b = i; });
  return a >= 0 && b > a ? notes.slice(a, b + 1) : notes;
}

// Up then back down, without repeating the top or bottom note.
export function upDown(notes) {
  const idx = notes.map((_, i) => i);
  return idx.concat(idx.slice(1, -1).reverse()).map(i => ({ ...notes[i], order: i }));
}

// One of the five pentatonic shapes ("boxes"): two notes on every string, 12 in all.
// Shape n starts on note n of the minor pentatonic on the low E string. Major uses the
// same five boxes with the same numbers (shape 1 of A minor is shape 1 of C major); only
// the root changes. `key` is the root the player named, `mode` 'min' or 'maj'.
// The box sits at the lowest place with no open strings, or at the nut if that passes MAXF.
const MINPENT = [0, 3, 5, 7, 10];
export function pentShape(key, mode, n) {
  const root = mod(Math.round(+key) || 0);
  const minorRoot = mode === 'maj' ? mod(root + 9) : root;
  const k = Math.max(1, Math.min(5, Math.round(+n) || 1)) - 1;
  const first = OPEN[0] + mod(minorRoot + MINPENT[k] - OPEN[0]);
  let notes = Array.from({ length: 12 }, (_, i) => {
    const j = k + i, s = i >> 1;
    const midi = first - MINPENT[k] + MINPENT[j % 5] + 12 * Math.floor(j / 5);
    return { s, f: midi - OPEN[s], midi, iv: mod(midi - root) };
  });
  const lo = () => Math.min(...notes.map(x => x.f)), hi = () => Math.max(...notes.map(x => x.f));
  const up = notes.map(x => ({ ...x, f: x.f + 12, midi: x.midi + 12 }));
  if (lo() < 1 && Math.max(...up.map(x => x.f)) <= MAXF) notes = up;
  return { notes, from: lo(), to: hi(), root };
}

// Alternate picking triplet drill: fingers 1-4-2-1-3-2-4-3, swapping
// between a lower string and the high e on every note.
export const TER_PAT = [[0, 1], [1, 4], [0, 2], [1, 1], [0, 3], [1, 2], [0, 4], [1, 3]];
export const TER_ORDER = [4, 3, 2, 1, 0];

export function tripletSeq({ strings = 'all', fret = 5, reps = 2 } = {}) {
  const pairs = strings === 'all' ? TER_ORDER : [+strings];
  const rounds = strings === 'all' ? reps : 1;
  const out = [];
  let k = 0;
  pairs.forEach((ls, pair) => {
    for (let rep = 0; rep < rounds; rep++) {
      TER_PAT.forEach(([onHighE, finger], j) => {
        const s = onHighE ? 5 : ls;
        const f = fret + finger - 1;
        out.push({ s, f, midi: OPEN[s] + f, finger, down: k % 2 === 0, pair, pairS: ls, rep, j });
        k++;
      });
    }
  });
  return out;
}

// CAGED shape changes: up the neck and back down.
export function shapeSeq(key, q = 'maj') {
  const order = keyShapes(key, q);
  const idx = order.map((_, i) => i);
  return { order, seq: idx.concat(idx.slice(1, -1).reverse()) };
}

export const midiHz = midi => 440 * Math.pow(2, (midi - 69) / 12);

/* ---------- keys, chords in a key, progressions, scales ---------- */

export const QUAL = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
export const ROM = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];

// Chord-name progressions only (never melodies or riffs). degs are scale degrees 1 to 7, one per bar.
export const PROGS = [
  { name: 'I, IV, V, I', degs: [1, 4, 5, 1], desc: 'The classic three-chord sound of rock, country and folk.' },
  { name: 'I, V, vi, IV', degs: [1, 5, 6, 4], desc: 'The pop progression behind countless hit songs.' },
  { name: 'vi, IV, I, V', degs: [6, 4, 1, 5], desc: 'Same chords as the pop progression, starting on the minor chord for a moodier feel.' },
  { name: 'I, vi, IV, V', degs: [1, 6, 4, 5], desc: 'The 1950s doo-wop progression.' },
  { name: 'I, IV, vi, V', degs: [1, 4, 6, 5], desc: 'A bright, uplifting loop common in pop.' },
  { name: 'ii, V, I', degs: [2, 5, 1, 1], desc: 'The building block of jazz. Holds the I chord for two bars.' },
  { name: '12-bar blues', degs: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5], desc: 'One chord per bar, played with plain major chords.' },
];

// rel is the scale root measured from the key note (9 = relative minor).
// The major scale is first because it is what lessons use, and dropdowns open on the first entry.
export const SCALES = {
  major: { name: 'Major scale', rel: 0, ints: [0, 2, 4, 5, 7, 9, 11] },
  majpent: { name: 'Major pentatonic', rel: 0, ints: [0, 2, 4, 7, 9] },
  minpent: { name: 'Minor pentatonic', rel: 9, ints: [0, 3, 5, 7, 10] },
  blues: { name: 'Blues scale', rel: 9, ints: [0, 3, 5, 6, 7, 10], blue: 6 },
};

// The chords of a progression in a key: [{ root, q, deg, roman }]
export function progChords(key, prog) {
  return prog.degs.map(d => ({ root: mod(key + MAJ[d - 1]), q: QUAL[d - 1], deg: d, roman: ROM[d - 1] }));
}
// The seven chords of a major key.
export const keyChords = key => MAJ.map((_, i) => ({ root: mod(key + MAJ[i]), q: QUAL[i], deg: i + 1, roman: ROM[i] }));
export const chordName = (c, key) => (c.deg != null && key != null ? spellIn(key, c.deg - 1) : COMMON[c.root]) + suffix(c.q);
export const chordTones = c => (c.q === 'min' ? [0, 3, 7] : c.q === 'dim' ? [0, 3, 6] : [0, 4, 7]).map(i => mod(c.root + i));
// The triads (three-note chords) inside a grip: every set of three neighbouring strings
// that holds a root, a 3rd and a 5th, lowest strings first. `inv` says which note is
// lowest: 0 the root (root position), 1 the 3rd (1st inversion), 2 the 5th (2nd inversion).
// Each one is the grip itself with the other strings left out.
export function triadsIn(v) {
  const out = [];
  for (let s = 0; s <= 3; s++) {
    const strings = [s, s + 1, s + 2];
    if (strings.some(x => v.frets[x] == null)) continue;
    const ivs = strings.map(x => mod(pcAt(x, v.frets[x]) - v.root));
    if (new Set(ivs).size !== 3) continue;
    out.push({ ...v, frets: v.frets.map((f, x) => (strings.includes(x) ? f : null)), strings, ivs, inv: ivs[0] === 0 ? 0 : ivs[0] === 7 ? 2 : 1 });
  }
  return out;
}

export const voicingMidis = v => v.frets.map((f, s) => (f == null ? null : OPEN[s] + f)).filter(m => m != null);

// Choose a grip for a chord. pos is 'open' (lowest, easiest) or a fret number to stay near.
// Diminished chords have no CAGED grip here, so they fall back to the minor shape set.
export function pickVoicing(ch, pos = 'open') {
  const vs = voicings(ch.root, ch.q);
  const score = v => {
    const fr = v.frets.filter(f => f != null);
    if (pos === 'open') return v.max * 10 + fr.reduce((a, b) => a + b, 0) / 10 + (6 - fr.length) * 0.5;
    const fd = fr.filter(f => f > 0);
    const c = fd.length ? fd.reduce((a, b) => a + b, 0) / fd.length : 0;
    return Math.abs(c - +pos) * 10 + (v.max - v.min);
  };
  return vs.sort((a, b) => score(a) - score(b))[0];
}
