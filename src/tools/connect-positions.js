// Connect two positions: one scale in two neighbouring shape areas at once,
// with the notes they share marked as the places to cross over.

import { pluck } from '../core/audio.js';
import { connectData, connectOptions, scaleLabel, scaleOptions } from '../core/lead.js';
import { COL, INT, KEYS, SHAPE_COL, STR_NAME, mod, noteName } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const NOTE_MS = 300; // gap between notes when the path is played

export default {
  id: 'connect-positions',
  group: 'Lead',
  title: 'Connect two positions',
  blurb: 'See where two positions overlap and cross between them',
  mode: 'explore',
  history: false,
  defaults: { key: 0, scale: 'majpent', pair: 0, label: 'note' },

  controls: s => [
    { key: 'key', label: 'Key', type: 'select', options: KEYS.map(([n, pc]) => [pc, n]) },
    { key: 'scale', label: 'Scale', type: 'select', options: scaleOptions() },
    { key: 'pair', label: 'Positions', type: 'select', options: connectOptions(mod(+s.key || 0)) },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['note', 'Notes'], ['int', 'Intervals']] },
    { type: 'button', label: 'Play up through both', act: 'play' },
    { type: 'note', text: 'Tap any dot to hear it. Gold dots are in both positions.' },
  ],

  tips: [
    'Learn each position on its own first in Scale positions.',
    'The gold dots sit in both positions. Any of them is a doorway from one to the other.',
    'Tap Play up through both, watch where it crosses, then play the same path yourself.',
    'Try it backwards too: start at the top of the higher position and come down into the lower one.',
  ],

  build(s, api) {
    const key = mod(+s.key || 0);
    const d = connectData(key, s.scale, s.pair);
    const name = scaleLabel(key, s.scale);
    const at = n => n.s * 100 + n.f;
    const sharedAt = new Set(d.shared.map(at));
    const all = [...d.low, ...d.onlyHigh];
    const sharedNames = [...new Set(d.shared.map(n => noteName(n.midi, key)))];
    const text = n => (s.label === 'int' ? INT[n.iv] : noteName(n.midi, key));
    const where = n => `${noteName(n.midi, key)}, ${STR_NAME[n.s]} string, fret ${n.f}`;
    let playing = -1; // index in d.path while the path is being played
    let timer = null;

    const stop = () => { if (timer) clearInterval(timer); timer = null; playing = -1; };
    const playNext = () => {
      playing++;
      if (playing >= d.path.length) stop(); else pluck(d.path[playing].midi);
      api.redraw();
    };

    return {
      length: 1,
      heading: `${name} in the ${d.a.shape} and ${d.b.shape} shape areas`,
      legend: [[COL.ring, 'In both positions'], [COL.other, 'In one position only'], ['ring', 'Cross over here']],
      tap: midi => pluck(midi),
      act(act) {
        if (act !== 'play') return false;
        stop();
        playing = 0;
        pluck(d.path[0].midi);
        timer = setInterval(playNext, NOTE_MS);
      },
      destroy: stop,
      draw(el) {
        const cur = playing >= 0 ? d.path[playing] : null;
        fretboard(el, {
          dots: all.map(n => {
            const on = cur && at(cur) === at(n);
            const shared = sharedAt.has(at(n));
            return { s: n.s, f: n.f, text: text(n), color: shared ? COL.ring : COL.other, ring: d.pivot && at(d.pivot) === at(n), big: on, small: !shared && !on, op: cur && !on ? 0.75 : 1 };
          }),
          regions: [
            { from: d.ga.from, to: d.ga.to, label: `${d.a.shape} shape`, color: SHAPE_COL[d.a.shape] },
            { from: d.gb.from, to: d.gb.to, label: `${d.b.shape} shape`, color: SHAPE_COL[d.b.shape] },
          ],
          from: d.ga.from - 1,
          to: d.gb.to + 1,
        });
      },
      now() {
        if (playing >= 0) {
          const n = d.path[playing];
          const part = n.part === 'cross' ? 'Crossing over on a shared note' : n.part === 'low' ? `Going up the ${d.a.shape} shape` : `Carrying on up the ${d.b.shape} shape`;
          return { big: noteName(n.midi, key), line: part, sub: where(n) };
        }
        return {
          big: d.shared.length,
          line: d.shared.length ? `Shared notes: ${sharedNames.join(', ')}` : 'These two positions share no notes here',
          sub: d.pivot
            ? `They sit in both the ${d.a.shape} shape (frets ${d.ga.from} to ${d.ga.to}) and the ${d.b.shape} shape (frets ${d.gb.from} to ${d.gb.to}). The ringed one is ${where(d.pivot)}.`
            : 'Move your hand up between two notes instead.',
        };
      },
      strip: () => [],
    };
  },
};
