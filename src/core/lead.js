// Shared logic for the Lead tools (scale positions, connecting positions, techniques).
// Pure functions: no app state. neckHtml is the only part that touches drawing.

import { OPEN, SCALES, keyShapes, mod, noteName, pickVoicing, positionNotes, regionOf, resolvePos, trimRoots } from './theory.js';
import { fretboard } from '../ui/fretboard.js';

// The neck as an SVG string at a given size, for tools that put something
// else (a text block, a row of buttons) in the main area next to it.
export function neckHtml(width, height, opts) {
  const box = { clientWidth: Math.max(200, Math.round(width)), clientHeight: Math.max(120, Math.round(height)), innerHTML: '' };
  fretboard(box, opts);
  return box.innerHTML;
}

/* ---------- scales in a position ---------- */

const SCALE_SHORT = { majpent: 'major pentatonic', minpent: 'minor pentatonic', blues: 'blues scale', major: 'major scale' };

export const scaleOf = id => SCALES[id] || SCALES.major;
export const scaleRoot = (key, id) => mod(key + scaleOf(id).rel);
// "A minor pentatonic", "C major scale"
export const scaleLabel = (key, id) => `${noteName(scaleRoot(key, id), key)} ${SCALE_SHORT[id] || scaleOf(id).name.toLowerCase()}`;
export const scaleOptions = () => Object.entries(SCALES).map(([k, v]) => [k, v.name]);

// The five CAGED shape areas of a key as select options, always in the order C, A, G, E, D.
export const posOptions = key => keyShapes(key).sort((a, b) => 'CAGED'.indexOf(a.shape) - 'CAGED'.indexOf(b.shape)).map(v => { const r = regionOf(v); return [v.shape, `${v.shape} shape area, frets ${r.from} to ${r.to}`]; });

// One scale in one shape area: { sc, sroot, pv, g, notes } with notes rising in pitch.
export function scaleInPosition(key, scaleId, pos, rootToRoot = false) {
  const sc = scaleOf(scaleId);
  const sroot = mod(key + sc.rel);
  const pv = resolvePos(pos, key);
  const g = regionOf(pv);
  let notes = positionNotes(sroot, sc.ints, g.from, g.to, { from: pv.min, to: pv.max });
  if (rootToRoot) {
    // Only trim when the octave left over still has every note of the scale.
    // (In a narrow open position, a note can sit outside it.)
    const trimmed = trimRoots(notes);
    if (sc.ints.every(iv => trimmed.some(n => n.iv === iv))) notes = trimmed;
  }
  return { sc, sroot, pv, g, notes };
}

// The chord that goes with a scale in one position: { v, name, minor }. For a major scale it is
// the CAGED shape the position is named after. For a minor scale it is the nearest minor grip.
export function positionChord(key, scaleId, pos) {
  const { sc, sroot, pv } = scaleInPosition(key, scaleId, pos);
  const minor = sc.ints.includes(3);
  const v = minor ? pickVoicing({ root: sroot, q: 'min' }, pv.min === 0 ? 'open' : Math.round((pv.min + pv.max) / 2)) : pv;
  return v ? { v, minor, name: noteName(sroot, key) + (minor ? 'm' : '') } : null;
}

// The key, scale and position are shared by the Scales steps, so a choice made in one
// step is still there in the next.
export const SCALES_SHARED = { id: 'scales', keys: ['key', 'scale', 'pos', 'rootToRoot'] };

/* ---------- two neighbouring positions ---------- */

const spot = n => n.s * 100 + n.f;

// pair 0 is the two lowest shape areas of the key, pair 3 the two highest.
export function connectData(key, scaleId, pair = 0) {
  const sc = scaleOf(scaleId);
  const sroot = mod(key + sc.rel);
  const ks = keyShapes(key);
  const k = Math.max(0, Math.min(ks.length - 2, Math.round(+pair) || 0));
  const a = ks[k], b = ks[k + 1];
  const ga = regionOf(a), gb = regionOf(b);
  const low = positionNotes(sroot, sc.ints, ga.from, ga.to, { from: a.min, to: a.max });
  const high = positionNotes(sroot, sc.ints, gb.from, gb.to, { from: b.min, to: b.max });
  const inHigh = new Map(high.map((n, i) => [spot(n), i]));
  const inLow = new Set(low.map(spot));
  const shared = low.filter(n => inHigh.has(spot(n)));
  // Cross over on the middle shared note, so both positions get a fair share.
  const pivot = shared.length ? shared[Math.floor(shared.length / 2)] : null;
  const path = pivot
    ? [
      ...low.slice(0, low.indexOf(pivot)).map(n => ({ ...n, part: 'low' })),
      { ...pivot, part: 'cross' },
      ...high.slice(inHigh.get(spot(pivot)) + 1).map(n => ({ ...n, part: 'high' })),
    ]
    : [...low.map(n => ({ ...n, part: 'low' })), ...high.filter(n => n.midi > low[low.length - 1].midi).map(n => ({ ...n, part: 'high' }))];
  return {
    sc, sroot, a, b, ga, gb, low, high, shared, pivot, path,
    onlyLow: low.filter(n => !inHigh.has(spot(n))),
    onlyHigh: high.filter(n => !inLow.has(spot(n))),
  };
}

export const connectOptions = key => {
  const ks = keyShapes(key);
  return ks.slice(0, -1).map((a, i) => [i, `${a.shape} and ${ks[i + 1].shape} shapes, frets ${regionOf(a).from} to ${regionOf(ks[i + 1]).to}`]);
};

/* ---------- techniques ---------- */

// Each technique has a plain explanation and one invented finger exercise.
// slow: true means the exercise always runs at one step per click.
export const TECHNIQUES = {
  hammer: {
    name: 'Hammer-ons', mark: 'h',
    about: 'Pick a note, then bring another finger down hard on a higher fret of the same string. The second note sounds without picking it.',
    tip: 'Land on your fingertip, close behind the fret. Only the first note of each pair is picked.',
  },
  pull: {
    name: 'Pull-offs', mark: 'p',
    about: 'Hold two fingers on the same string. Pick the higher note, then flick that finger off sideways so the lower note sounds without picking it.',
    tip: 'Have finger 1 pressed down before you pull off. Flick sideways, do not just lift.',
  },
  slide: {
    name: 'Slides', mark: '/',
    about: 'Pick a note, then keep pressing and glide the same finger along the string to another fret. Only the first note is picked.',
    tip: 'Keep the pressure on all the way and look at the fret you are going to.',
  },
  bendHalf: {
    name: 'Bends, half step', mark: 'b', slow: true, bend: 1,
    about: 'Pick a note and push the string across the neck until it sounds like the note 1 fret higher. Bend with finger 3 and let fingers 1 and 2 sit behind it and help push.',
    tip: 'Listen to the target note first, then bend until your note matches it.',
  },
  bendWhole: {
    name: 'Bends, whole step', mark: 'b', slow: true, bend: 2,
    about: 'Pick a note and push the string across the neck until it sounds like the note 2 frets higher. Bend with finger 3 and let fingers 1 and 2 sit behind it and help push.',
    tip: 'Listen to the target note first, then bend until your note matches it.',
  },
  vibrato: {
    name: 'Vibrato', mark: '~', slow: true,
    about: 'Hold a note and make it sing with lots of tiny bends: push the string a little, let it back, and repeat in an even rhythm.',
    tip: 'Small and even is better than big and fast. Try one wobble per click.',
  },
  palm: {
    name: 'Palm muting', mark: 'PM',
    about: 'Rest the side of your picking hand lightly on the strings, right where they meet the bridge. Picked notes come out short and chunky instead of ringing.',
    tip: 'Too far from the bridge and the note dies. Find the spot where it is muted but you can still hear the pitch.',
  },
};

export const techniqueOptions = () => Object.entries(TECHNIQUES).map(([k, v]) => [k, v.name]);
export const TECH_FRETS = Array.from({ length: 11 }, (_, i) => i + 1); // first finger at fret 1 to 11, so nothing goes past fret 15

// The exercise for a technique with the first finger at `fret` on string `string`.
// Returns { tech, steps, frets, lo, hi }.
//   steps: [{ s, f, mark, big, line, also, plays }]
//     mark:  text on the dot to play
//     big, line: the readout
//     also:  { f, mark } a second dot to show (where the move is going)
//     plays: [{ midi, vol, beats, muted }] sounds for this step; beats is a delay in beats
//   frets: [{ f, text }] every fret the exercise uses, with a finger number
export function techniqueSteps(technique, fret = 5, string = 3) {
  const id = TECHNIQUES[technique] ? technique : 'hammer';
  const tech = TECHNIQUES[id];
  const F = Math.max(TECH_FRETS[0], Math.min(TECH_FRETS[TECH_FRETS.length - 1], Math.round(+fret) || 5));
  const s = Math.max(0, Math.min(5, Math.round(+string) || 0));
  const midi = f => OPEN[s] + f;
  const note = (f, vol = 0.36, extra = {}) => ({ midi: midi(f), vol, beats: 0, ...extra });
  const steps = [];
  const add = st => steps.push({ s, also: null, plays: [], ...st });
  let frets = [0, 1, 2, 3].map(k => ({ f: F + k, text: String(k + 1) }));

  if (id === 'hammer') {
    for (const k of [1, 2, 3, 2]) {
      add({ f: F, mark: '1', big: 'Pick', line: `Pick fret ${F}, then hammer on to fret ${F + k}`, also: { f: F + k, mark: 'h' }, plays: [note(F)] });
      add({ f: F + k, mark: 'h', big: 'h', line: `Hammer on to fret ${F + k} with finger ${k + 1}. Do not pick`, plays: [note(F + k, 0.26)] });
    }
  } else if (id === 'pull') {
    for (const k of [1, 2, 3, 2]) {
      add({ f: F + k, mark: String(k + 1), big: 'Pick', line: `Pick fret ${F + k}, then pull off to fret ${F}`, also: { f: F, mark: 'p' }, plays: [note(F + k)] });
      add({ f: F, mark: 'p', big: 'p', line: `Pull off to fret ${F}. Finger 1 is already there`, plays: [note(F, 0.26)] });
    }
  } else if (id === 'slide') {
    frets = [F, F + 2, F + 3].map(f => ({ f, text: '' }));
    for (const d of [2, 3]) {
      add({ f: F, mark: '1', big: 'Pick', line: `Pick fret ${F}, then slide up to fret ${F + d}`, also: { f: F + d, mark: '/' }, plays: [note(F)] });
      add({ f: F + d, mark: '/', big: '/', line: `Slide up to fret ${F + d}. Keep pressing, do not pick`, plays: [note(F + d, 0.26)] });
      add({ f: F + d, mark: '1', big: 'Pick', line: `Pick fret ${F + d}, then slide down to fret ${F}`, also: { f: F, mark: '\\' }, plays: [note(F + d)] });
      add({ f: F, mark: '\\', big: '\\', line: `Slide down to fret ${F}. Keep pressing, do not pick`, plays: [note(F, 0.26)] });
    }
  } else if (tech.bend) {
    const b = F + 2, t = b + tech.bend;
    const size = tech.bend === 1 ? 'a half step' : 'a whole step';
    frets = [{ f: F, text: '1' }, { f: F + 1, text: '2' }, { f: b, text: '3' }];
    add({ f: t, mark: 'aim', big: 'Listen', line: `Fret ${t} is the sound to aim for`, also: { f: b, mark: 'b' }, plays: [note(t)] });
    add({ f: b, mark: 'b', big: 'b', line: `Pick fret ${b} and bend up ${size} until it sounds like fret ${t}`, also: { f: t, mark: 'aim' }, plays: [note(b, 0.3), note(t, 0.3, { beats: 0.5 })] });
    add({ f: b, mark: 'b', big: 'Hold', line: 'Hold the bend. Does it match the note you hear?', also: { f: t, mark: 'aim' }, plays: [note(t, 0.24)] });
    add({ f: b, mark: '3', big: 'Rest', line: 'Let the string back down and rest', plays: [] });
  } else if (id === 'vibrato') {
    frets = [{ f: F, text: '1' }, { f: F + 2, text: '3' }];
    for (const [f, finger] of [[F + 2, 3], [F, 1]]) {
      add({ f, mark: String(finger), big: 'Pick', line: `Pick fret ${f} with finger ${finger} and let it ring`, plays: [note(f)] });
      for (let k = 0; k < 3; k++) add({ f, mark: '~', big: '~', line: 'Wobble the string: push a little, let it back', plays: [] });
    }
  } else {
    frets = [{ f: F, text: '1' }];
    for (let k = 0; k < 4; k++) add({ f: F, mark: 'PM', big: 'PM', line: `Palm mute: pick fret ${F} with your hand resting on the bridge`, plays: [note(F, 0.16, { muted: true })] });
    for (let k = 0; k < 4; k++) add({ f: F, mark: '1', big: 'Ring', line: `Lift your hand: pick fret ${F} and let it ring`, plays: [note(F)] });
  }

  const used = steps.flatMap(st => [st.f, ...(st.also ? [st.also.f] : [])]).concat(frets.map(x => x.f));
  return { id, tech, steps, frets, fret: F, string: s, lo: Math.min(...used), hi: Math.max(...used) };
}
