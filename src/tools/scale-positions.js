// Scale positions: any key and scale, one CAGED shape area, up and back down on the clock.
// The key is picked from a row of buttons above the neck (setup only), which
// keeps the side panel to six controls.

import './scale-positions.css';
import { pluck } from '../core/audio.js';
import { fingerAt, handFret, positionFingers } from '../core/fingering.js';
import { neckHtml, posOptions, scaleInPosition, scaleLabel, scaleOf, scaleOptions } from '../core/lead.js';
import { COL, INT, KEYS, SHAPE_COL, STR_NAME, keyName, mod, noteName, resolvePos, upDown } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const KEYS_H = 54; // height of the key row, including the gap under it

export default {
  id: 'scale-positions',
  group: 'Scales',
  title: 'Scale positions',
  blurb: 'Any scale, one position, up and down',
  paceUnit: 'notes per minute',
  defaults: { key: 0, scale: 'majpent', pos: 'C', label: 'order', subdiv: 1, rootToRoot: true },
  subdiv: s => s.subdiv,
  pace: (s, bpm) => bpm * s.subdiv,
  describe: s => `${scaleLabel(mod(+s.key || 0), s.scale)}, ${resolvePos(s.pos, mod(+s.key || 0)).shape} shape, ${s.subdiv} per click`,

  controls: s => [
    { key: 'scale', label: 'Scale', type: 'select', options: scaleOptions() },
    ...(scaleOf(s.scale).rel ? [{ type: 'note', text: s.scale === 'blues'
      ? `In the key of ${keyName(mod(+s.key || 0))} this is the ${scaleLabel(mod(+s.key || 0), 'minpent')} with one extra "blue" note added.`
      : `In the key of ${keyName(mod(+s.key || 0))} this is the ${scaleLabel(mod(+s.key || 0), s.scale)}. It uses the same five notes as ${keyName(mod(+s.key || 0))} major pentatonic, but treats note 6 of the key as home.` }] : []),
    { key: 'pos', label: 'Position', type: 'select', options: posOptions(mod(+s.key || 0)) },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['order', 'Order'], ['finger', 'Fingers'], ['int', 'Intervals'], ['note', 'Notes']] },
    { key: 'subdiv', label: 'Notes per click', type: 'seg', options: [[1, '1'], [2, '2'], [3, '3'], [4, '4']] },
    { key: 'rootToRoot', label: 'Root to root', type: 'toggle' },
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
  ],

  tips: [
    'Pick the key from the row above the neck, then the scale and position at the side.',
    'Play one note per click, slowly. Speed comes later.',
    'Switch the dots to Intervals and say each one as you play it.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
    'In Fingers, the line under the neck says which fret your first finger sits at. A note one fret outside your four fingers is a small stretch.',
    'When one position is easy, move to the next one up the neck.',
    'Pentatonic is the easiest scale to start with: 5 notes and almost nothing sounds wrong.',
  ],

  build(s, api) {
    const key = mod(+s.key || 0);
    const { sc, pv, g, notes } = scaleInPosition(key, s.scale, s.pos, s.rootToRoot);
    const seq = upDown(notes);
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
      legend: [[COL.root, `${noteName(key + sc.rel, key)}, the root`], ...(sc.blue != null ? [[COL.blue, 'Blue note']] : []), ['ring', 'Play this one'], ...(fing ? [[null, `Numbers are fingers, first finger at fret ${hand}. 0 is an open string.`]] : [])],
      sound: (i, ev) => { if (s.sound) pluck(seq[i].midi, ev.time, ev.sub === 0 ? 0.38 : 0.28); },
      tap: midi => pluck(midi),
      act(act, value) {
        if (act !== 'key') return false;
        api.set('key', value); // rebuilds and redraws
        return false;
      },
      draw(el, i, live) {
        const cur = seq[i].order;
        const opts = {
          dots: notes.map((n, k) => ({ s: n.s, f: n.f, text: text(n, k), color: k === cur && live ? COL.ring : dotColor(n), ring: k === cur, big: k === cur && live })),
          regions: [{ from: g.from, to: g.to, label: `${pv.shape} shape`, color: SHAPE_COL[pv.shape] }],
          ...(live ? { from: g.from - 1, to: g.to + 1 } : {}),
        };
        if (live) fretboard(el, opts);
        else el.innerHTML = keyRow + neckHtml(el.clientWidth || 800, (el.clientHeight || 300) - KEYS_H, opts);
      },
      now(i) {
        const n = seq[i];
        const what = n.iv === 0 ? 'Root' : sc.blue === n.iv ? `Blue note ${INT[n.iv]}` : `Scale note ${INT[n.iv]}`;
        const g = fingerAt(fingers, n, hand);
        return { big: noteName(n.midi, key), line: `${what}, ${STR_NAME[n.s]} string, fret ${n.f}${fing ? (g ? `, finger ${g}` : ', open string') : ''}` };
      },
      strip(i) {
        const cur = seq[i].order;
        return notes.map((n, k) => ({ top: k + 1, main: noteName(n.midi, key), on: k === cur, root: n.iv === 0, step: seq.findIndex(x => x.order === k) }));
      },
    };
  },
};
