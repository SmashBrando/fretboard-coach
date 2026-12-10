// Scales, steps 2 and 3. Step 2 is one position: any key and scale, one CAGED shape area, up
// and back down on the clock, ending on its chord. Step 3 is the same thing walked through
// every position of the key, low to high. What to play is chosen in the side panel only.

import { pluck, strum } from '../core/audio.js';
import { FINGER_KEY, fingerAt, handFret, positionFingers } from '../core/fingering.js';
import { gripDots } from '../core/rhythm.js';
import { SCALES_SHARED, posOptions, positionChord, scaleInPosition, scaleLabel, scaleOf, scaleOptions } from '../core/lead.js';
import { COL, INT, KEYS, SHAPE_COL, STR_NAME, keyName, keyShapes, mod, noteName, upDown, voicingMidis } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const BAR = 4; // one bar of clicks

const scaleTool = ({ id, title, blurb, all, tips }) => ({
  id,
  group: 'Scales',
  title,
  blurb,
  paceUnit: 'notes per minute',
  shared: all ? { ...SCALES_SHARED, keys: ['key', 'scale', 'rootToRoot'] } : SCALES_SHARED,
  defaults: { key: 0, scale: 'major', pos: 'C', label: 'order', rootToRoot: true, endChord: true },
  subdiv: () => 1, // always one note per click, whatever an older saved setting says
  pace: (s, bpm) => bpm,
  describe: s => `${scaleLabel(mod(+s.key || 0), s.scale)}, ${all ? 'every position' : `${scaleInPosition(mod(+s.key || 0), s.scale, s.pos).pv.shape} shape`}`,

  controls: s => [
    { type: 'row', items: [
      { key: 'key', label: 'Key', options: KEYS.map(([n, pc]) => [pc, n]) },
      { key: 'scale', label: 'Scale', options: scaleOptions() },
    ] },
    ...(all ? [] : [{ key: 'pos', label: 'Position', type: 'select', options: posOptions(mod(+s.key || 0)) }]),
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['order', 'Order'], ['finger', 'Fingers'], ['int', 'Intervals'], ['note', 'Notes']] },
    { key: 'rootToRoot', label: 'Root to root', type: 'toggle' },
    { key: 'endChord', label: all ? 'End each position on its chord' : 'End on the chord', type: 'toggle' },
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
  ],

  tips: [
    ...tips,
    'Play one note on every click, slowly. To go faster, raise the tempo.',
    'End on the chord is a habit worth building: go up the scale, come back down to the root, take the four clicks of space to get your fingers on the chord, then strum it and let it ring for a bar. It teaches your ear that the scale and the chord belong together.',
    'Switch the dots to Intervals and say each one as you play it.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
    'Pentatonic is the easiest scale to start with: 5 notes and almost nothing sounds wrong.',
  ],

  build(s) {
    const key = mod(+s.key || 0);
    // One position, or every position of the key from the nut upwards.
    const parts = (all ? keyShapes(key).map(v => v.shape) : [s.pos]).map(pos => {
      const d = scaleInPosition(key, s.scale, pos, s.rootToRoot);
      const hand = handFret(d.notes);
      return { ...d, hand, fingers: positionFingers(d.notes, hand), chord: s.endChord === false ? null : positionChord(key, s.scale, pos) };
    });
    const { sc } = parts[0];
    const many = parts.length > 1;
    // Each position: up, back down to the bottom note, one bar to get the hand to the chord
    // (its shape is already on screen), then the chord strummed and held for a bar.
    // Without the chord, a walk through the positions gets one bar to move the hand instead.
    const seq = parts.flatMap((p, pi) => {
      const at = x => ({ ...x, p: pi });
      const bar = extra => Array.from({ length: BAR }, (_, k) => at({ order: -1, ready: BAR - k, first: k === 0, ...extra }));
      const run = upDown(p.notes).map(at);
      const bottom = at({ ...p.notes[0], order: 0 });
      if (p.chord) return [...run, bottom, ...bar({ chord: true, wait: true }), ...bar({ chord: true })];
      return many ? [...run, bottom, ...bar({ move: true })] : run;
    });
    const name = scaleLabel(key, s.scale);
    const fing = s.label === 'finger';
    const text = (p, n, i) => (fing ? fingerAt(p.fingers, n, p.hand) : s.label === 'int' ? INT[n.iv] : s.label === 'note' ? noteName(n.midi, key) : i + 1);
    const dotColor = n => (n.iv === 0 ? COL.root : sc.blue === n.iv ? COL.blue : COL.other);
    const area = p => `${p.pv.shape} shape area, frets ${p.g.from} to ${p.g.to}`;
    const nextOf = i => parts[(seq[i].p + 1) % parts.length];
    const region = p => ({ from: p.g.from, to: p.g.to, label: `${p.pv.shape} shape`, color: SHAPE_COL[p.pv.shape] });
    // One position zooms in while playing. A walk shows the whole neck so the move is easy to see.
    const zoom = (p, live) => (live && !many ? { from: p.g.from - 1, to: p.g.to + 1 } : {});

    return {
      length: seq.length,
      stepOn: 'tick',
      heading: `Key of ${keyName(key)}. ${name}: ${scaleOf(s.scale).ints.map(iv => noteName(key + sc.rel + iv, key)).join(' ')}`,
      legend: [[COL.root, `${noteName(key + sc.rel, key)}, the root`], ...(sc.blue != null ? [[COL.blue, 'Blue note']] : []), ['ring', 'Play this one'],
        // Say how a minor or blues scale relates to the key. It sits here, not in the side panel, so the panel never overflows.
        ...(sc.rel ? [[null, s.scale === 'blues' ? `${scaleLabel(key, 'minpent')} plus one blue note` : `Same notes as ${keyName(key)} major pentatonic, with note 6 as home`]] : []),
        ...(fing ? [[null, many ? FINGER_KEY : `Numbers are fingers, first finger at fret ${parts[0].hand}. 0 is an open string.`]] : [])],
      sound: (i, ev) => {
        if (!s.sound) return;
        const n = seq[i];
        if (n.move) return;
        if (n.chord) { if (!n.wait && n.first) strum(voicingMidis(parts[n.p].chord.v), ev.time); return; }
        pluck(n.midi, ev.time, ev.sub === 0 ? 0.38 : 0.28);
      },
      tap: midi => pluck(midi),
      draw(el, i, live) {
        const n = seq[i], p = n.move ? nextOf(i) : parts[n.p];
        const cur = n.order;
        fretboard(el, n.chord ? {
          dots: gripDots(p.chord.v, s.label),
          regions: [{ from: p.chord.v.min, to: p.chord.v.max, label: `${p.chord.name} chord`, color: COL.ring }],
          ...zoom(p, live),
        } : {
          dots: p.notes.map((x, k) => ({ s: x.s, f: x.f, text: text(p, x, k), color: k === cur && live ? COL.ring : dotColor(x), ring: k === cur, big: k === cur && live })),
          regions: [region(p)],
          ...zoom(p, live),
        });
      },
      now(i) {
        const n = seq[i], p = parts[n.p];
        const after = many ? `Next: the ${area(nextOf(i))}.` : 'The scale starts again after this bar.';
        if (n.move) return { big: nextOf(i).pv.shape, color: SHAPE_COL[nextOf(i).pv.shape], line: `Move to the ${area(nextOf(i))}. Start in ${n.ready}.`, sub: 'One bar to get there. No need to play.' };
        if (n.wait) return { big: p.chord.name, line: `Get your fingers on ${p.chord.name}. Strum it in ${n.ready}.`, sub: 'One bar to get there. No need to play.' };
        if (n.chord) return { big: p.chord.name, line: `End on the chord. Strum ${p.chord.name} and let it ring.`, sub: after };
        const what = n.iv === 0 ? 'Root' : sc.blue === n.iv ? `Blue note ${INT[n.iv]}` : `Scale note ${INT[n.iv]}`;
        const g = fingerAt(p.fingers, n, p.hand);
        return { big: noteName(n.midi, key), line: `${many ? `${p.pv.shape} shape. ` : ''}Note ${n.order + 1} of ${p.notes.length}. ${what}, ${STR_NAME[n.s]} string, fret ${n.f}${fing ? (g ? `, finger ${g}` : ', open string') : ''}` };
      },
      strip(i) {
        const n = seq[i];
        // A walk shows the positions. One position shows its notes, then the chord.
        if (many) return parts.map((p, k) => ({ top: `fr ${p.g.from} to ${p.g.to}`, main: p.pv.shape, on: k === n.p && !n.move, color: SHAPE_COL[p.pv.shape], step: seq.findIndex(x => x.p === k) }));
        const p = parts[0];
        const cells = p.notes.map((x, k) => ({ top: k + 1, main: noteName(x.midi, key), on: k === n.order, root: x.iv === 0, step: seq.findIndex(y => y.order === k) }));
        return p.chord ? [...cells, { top: 'End', main: p.chord.name, on: !!n.chord, color: COL.ring, step: seq.findIndex(x => x.chord) }] : cells;
      },
    };
  },
});

export default scaleTool({
  id: 'scale-positions',
  title: 'One Position in Time',
  blurb: 'Up and down with the click, ending on the chord',
  tips: [
    'Everything you choose is in the side panel. Scale is two dropdowns that read as one name, such as "D" and "Major scale". Position is where on the neck to play it.',
    'The row of numbered boxes above the neck is the scale itself, in the order you play it. The big letter is the note you are on. Tap a box to see where that note is.',
    'In Fingers, the line under the neck says which fret your first finger sits at. A note one fret outside your four fingers is a small stretch.',
    'Positions are listed in CAGED order: C, A, G, E, D. The frets beside each one tell you where it sits for the key you picked.',
    'When one position is easy, move to the next one in the list.',
  ],
});

export const scaleAll = scaleTool({
  id: 'scale-all',
  title: 'Every Position',
  blurb: 'Walk the scale up the neck, one position after another',
  all: true,
  tips: [
    'This plays the scale in every position of the key, starting nearest the nut and moving up the neck.',
    'Each position ends on its own chord, so you learn which chord shape lives in which scale position.',
    'The boxes above the neck are the positions. The lit one is where you are now.',
    'Learn each position on its own in step 2 first.',
  ],
});
