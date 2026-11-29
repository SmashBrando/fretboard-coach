// Major scale drill: one position, up and down, on the clock.

import { pluck } from '../core/audio.js';
import { COL, INT, MAJ, SHAPE_COL, STR_NAME, keyName, keyShapes, noteName, positionNotes, regionOf, resolvePos, spellIn, trimRoots, upDown } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

export function scaleDrill({ id, key }) {
  const kn = keyName(key);
  return {
    id,
    group: 'Drills',
    title: `${kn} major scale`,
    blurb: 'One position, up and down',
    paceUnit: 'notes per minute',
    defaults: { pos: kn, label: 'order', subdiv: 1, rootToRoot: true },
    subdiv: s => s.subdiv,
    pace: (s, bpm) => bpm * s.subdiv,
    describe: s => `${resolvePos(s.pos, key).shape} shape, ${s.subdiv} per click`,

    controls: s => [
      { key: 'pos', label: 'Position', type: 'select', options: keyShapes(key).map(v => { const r = regionOf(v); return [v.shape, `${v.shape} shape, frets ${r.from} to ${r.to}`]; }) },
      { key: 'label', label: 'Show on dots', type: 'seg', options: [['order', 'Order'], ['int', 'Intervals'], ['note', 'Notes']] },
      { key: 'subdiv', label: 'Notes per click', type: 'seg', options: [[1, '1'], [2, '2'], [3, '3'], [4, '4']] },
      { key: 'rootToRoot', label: 'Root to root', type: 'toggle' },
      { key: 'sound', label: 'Play the notes', type: 'toggle' },
    ],

    tips: [
      'Use the position your instructor showed you. If unsure, start with the lowest one on the neck.',
      'Alternate pick every note: down, up, down, up.',
      'Find a tempo where it is clean, then turn on Speed up as I play.',
      'When 1 note per click feels easy at your target, drop the tempo and switch to 2 notes per click.',
    ],

    build(s) {
      const pv = resolvePos(s.pos, key);
      const g = regionOf(pv);
      let notes = positionNotes(key, MAJ, g.from, g.to, { from: pv.min, to: pv.max });
      if (s.rootToRoot) notes = trimRoots(notes);
      const seq = upDown(notes);
      const text = (n, i) => (s.label === 'order' ? i + 1 : s.label === 'int' ? INT[n.iv] : noteName(n.midi, key));
      return {
        length: seq.length,
        stepOn: 'tick',
        heading: `${kn} major: ${MAJ.map((_, i) => spellIn(key, i)).join(' ')}`,
        legend: [[COL.root, `${kn}, the root`], ['ring', 'Play this one']],
        sound: (i, ev) => { if (s.sound) pluck(seq[i].midi, ev.time, ev.sub === 0 ? 0.38 : 0.28); },
        tap: midi => pluck(midi),
        draw(el, i, live) {
          const cur = seq[i].order;
          fretboard(el, {
            dots: notes.map((n, k) => ({ s: n.s, f: n.f, text: text(n, k), color: k === cur && live ? COL.ring : n.iv === 0 ? COL.root : COL.other, ring: k === cur, big: k === cur && live })),
            regions: [{ from: g.from, to: g.to, label: `${pv.shape} shape`, color: SHAPE_COL[pv.shape] }],
            ...(live ? { from: g.from - 1, to: g.to + 1 } : {}),
          });
        },
        now(i) {
          const n = seq[i];
          return { big: noteName(n.midi, key), line: `${n.iv === 0 ? 'Root' : `Scale note ${INT[n.iv]}`}, ${STR_NAME[n.s]} string, fret ${n.f}` };
        },
        strip(i) {
          const cur = seq[i].order;
          return notes.map((n, k) => ({ top: k + 1, main: noteName(n.midi, key), on: k === cur, root: n.iv === 0, step: seq.findIndex(x => x.order === k) }));
        },
      };
    },
  };
}
