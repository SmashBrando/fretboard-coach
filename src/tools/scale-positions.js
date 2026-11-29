// Scale positions: any key and scale, one CAGED shape area, up and back down on the clock.
// The key is picked from a row of buttons above the neck (setup only), which
// keeps the side panel to six controls.

import './scale-positions.css';
import { pluck, strum } from '../core/audio.js';
import { fingerAt, handFret, positionFingers } from '../core/fingering.js';
import { gripDots } from '../core/rhythm.js';
import { neckHtml, posOptions, scaleInPosition, scaleLabel, scaleOf, scaleOptions } from '../core/lead.js';
import { COL, INT, KEYS, SHAPE_COL, STR_NAME, keyName, mod, noteName, pickVoicing, resolvePos, upDown, voicingMidis } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const KEYS_H = 54; // height of the key row, including the gap under it

export default {
  id: 'scale-positions',
  group: 'Scales',
  title: 'Scale positions',
  blurb: 'Any scale, one position, up and down',
  paceUnit: 'notes per minute',
  defaults: { key: 0, scale: 'majpent', pos: 'C', label: 'order', subdiv: 1, rootToRoot: true, endChord: true },
  subdiv: s => s.subdiv,
  pace: (s, bpm) => bpm * s.subdiv,
  describe: s => `${scaleLabel(mod(+s.key || 0), s.scale)}, ${resolvePos(s.pos, mod(+s.key || 0)).shape} shape, ${s.subdiv} per click`,

  controls: s => [
    { key: 'scale', label: 'Scale', type: 'select', options: scaleOptions() },
    { key: 'pos', label: 'Position', type: 'select', options: posOptions(mod(+s.key || 0)) },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['order', 'Order'], ['finger', 'Fingers'], ['int', 'Intervals'], ['note', 'Notes']] },
    { key: 'subdiv', label: 'Notes per click', type: 'seg', options: [[1, '1'], [2, '2'], [3, '3'], [4, '4']] },
    { key: 'rootToRoot', label: 'Root to root', type: 'toggle' },
    { key: 'endChord', label: 'End on the chord', type: 'toggle' },
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
  ],

  tips: [
    'Pick the key from the row above the neck, then the scale and position at the side.',
    'Play one note per click, slowly. Speed comes later.',
    'End on the chord is a habit worth building: go up the scale, come back down to the root, take the four clicks of space to get your fingers on the chord, then strum it and let it ring for a bar. It teaches your ear that the scale and the chord belong together.',
    'Switch the dots to Intervals and say each one as you play it.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
    'In Fingers, the line under the neck says which fret your first finger sits at. A note one fret outside your four fingers is a small stretch.',
    'Positions are listed in CAGED order: C, A, G, E, D. The frets beside each one tell you where it sits for the key you picked.',
    'When one position is easy, move to the next one in the list.',
    'Pentatonic is the easiest scale to start with: 5 notes and almost nothing sounds wrong.',
  ],

  build(s, api) {
    const key = mod(+s.key || 0);
    const { sc, sroot, pv, g, notes } = scaleInPosition(key, s.scale, s.pos, s.rootToRoot);
    // With "End on the chord": up, back down to the bottom note, one bar to get the hand
    // to the chord (its shape is already on screen), then the chord strummed and held for a bar.
    const minor = sc.ints.includes(3);
    const chord = s.endChord === false ? null : (() => {
      const v = minor ? pickVoicing({ root: sroot, q: 'min' }, pv.min === 0 ? 'open' : Math.round((pv.min + pv.max) / 2)) : pv;
      return v ? { v, name: noteName(sroot, key) + (minor ? 'm' : '') } : null;
    })();
    const hold = 4 * (+s.subdiv || 1);
    const seq = chord
      ? [...upDown(notes), { ...notes[0], order: 0 },
        ...Array.from({ length: hold }, (_, k) => ({ chord: true, ready: 4 - Math.floor(k / (hold / 4)), order: -1 })),
        ...Array.from({ length: hold }, (_, k) => ({ chord: true, first: k === 0, order: -1 }))]
      : upDown(notes);
    const chordAt = seq.findIndex(x => x.chord);
    const name = scaleLabel(key, s.scale);
    const fing = s.label === 'finger';
    const hand = handFret(notes);
    const fingers = positionFingers(notes, hand);
    const text = (n, i) => (fing ? fingerAt(fingers, n, hand) : s.label === 'int' ? INT[n.iv] : s.label === 'note' ? noteName(n.midi, key) : i + 1);
    const dotColor = n => (n.iv === 0 ? COL.root : sc.blue === n.iv ? COL.blue : COL.other);
    const keyRow = `<div class="scale-positions-keys" role="group" aria-label="Key">${KEYS.map(([n, pc]) =>
      `<button type="button" data-tool="key" data-v="${pc}" aria-pressed="${pc === key}">${n}</button>`).join('')}</div>`;

    return {
      length: seq.length,
      stepOn: 'tick',
      heading: `Key of ${keyName(key)}. ${name}: ${scaleOf(s.scale).ints.map(iv => noteName(key + sc.rel + iv, key)).join(' ')}`,
      legend: [[COL.root, `${noteName(key + sc.rel, key)}, the root`], ...(sc.blue != null ? [[COL.blue, 'Blue note']] : []), ['ring', 'Play this one'],
        // Say how a minor or blues scale relates to the key. It sits here, not in the side panel, so the panel never overflows.
        ...(sc.rel ? [[null, s.scale === 'blues' ? `${scaleLabel(key, 'minpent')} plus one blue note` : `Same notes as ${keyName(key)} major pentatonic, with note 6 as home`]] : []),
        ...(fing ? [[null, `Numbers are fingers, first finger at fret ${hand}. 0 is an open string.`]] : [])],
      sound: (i, ev) => {
        if (!s.sound) return;
        if (seq[i].chord) { if (seq[i].first) strum(voicingMidis(chord.v), ev.time); return; }
        pluck(seq[i].midi, ev.time, ev.sub === 0 ? 0.38 : 0.28);
      },
      tap: midi => pluck(midi),
      act(act, value) {
        if (act !== 'key') return false;
        api.set('key', value); // rebuilds and redraws
        return false;
      },
      draw(el, i, live) {
        const cur = seq[i].order;
        const opts = seq[i].chord ? {
          dots: gripDots(chord.v, s.label),
          regions: [{ from: chord.v.min, to: chord.v.max, label: `${chord.name} chord`, color: COL.ring }],
          ...(live ? { from: g.from - 1, to: g.to + 1 } : {}),
        } : {
          dots: notes.map((n, k) => ({ s: n.s, f: n.f, text: text(n, k), color: k === cur && live ? COL.ring : dotColor(n), ring: k === cur, big: k === cur && live })),
          regions: [{ from: g.from, to: g.to, label: `${pv.shape} shape`, color: SHAPE_COL[pv.shape] }],
          ...(live ? { from: g.from - 1, to: g.to + 1 } : {}),
        };
        if (live) fretboard(el, opts);
        else el.innerHTML = keyRow + neckHtml(el.clientWidth || 800, (el.clientHeight || 300) - KEYS_H, opts);
      },
      now(i) {
        const n = seq[i];
        if (n.ready) return { big: chord.name, line: `Get your fingers on ${chord.name}. Strum it in ${n.ready}.`, sub: 'One bar to get there. No need to play.' };
        if (n.chord) return { big: chord.name, line: `End on the chord. Strum ${chord.name} and let it ring.`, sub: 'The scale starts again after this bar.' };
        const what = n.iv === 0 ? 'Root' : sc.blue === n.iv ? `Blue note ${INT[n.iv]}` : `Scale note ${INT[n.iv]}`;
        const g = fingerAt(fingers, n, hand);
        return { big: noteName(n.midi, key), line: `${what}, ${STR_NAME[n.s]} string, fret ${n.f}${fing ? (g ? `, finger ${g}` : ', open string') : ''}` };
      },
      strip(i) {
        const cur = seq[i].order;
        const cells = notes.map((n, k) => ({ top: k + 1, main: noteName(n.midi, key), on: k === cur, root: n.iv === 0, step: seq.findIndex(x => x.order === k) }));
        return chord ? [...cells, { top: 'End', main: chord.name, on: !!seq[i].chord, color: COL.ring, step: chordAt }] : cells;
      },
    };
  },
};
