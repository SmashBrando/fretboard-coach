// Scales, step 1: one scale position with the chord that lives inside it. The chord's notes
// are coloured and the rest of the scale is plain, so the two are seen as one thing.

import './caged.css';
import { audioTime, pluck, strum } from '../core/audio.js';
import { FINGER_KEY, fingerAt, gripFingers, handFret, positionFingers } from '../core/fingering.js';
import { SCALES_SHARED, neckHtml, posOptions, positionChord, scaleInPosition, scaleLabel, scaleOf, scaleOptions } from '../core/lead.js';
import { COL, INT, KEYS, OPEN, SHAPE_COL, chordColor, keyName, mod, noteName, pcAt, voicingMidis } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';

const NOTE_S = 0.3; // gap between notes when the scale is played

export default {
  id: 'scale-chord',
  group: 'Scales',
  title: 'The Scale and Its Chord',
  blurb: 'See the chord shape inside each scale position',
  mode: 'explore',
  history: false,
  shared: SCALES_SHARED,
  defaults: { key: 0, scale: 'major', pos: 'C', show: 'both', label: 'int', rootToRoot: true },

  controls: s => [
    { type: 'row', items: [
      { key: 'key', label: 'Key', options: KEYS.map(([n, pc]) => [pc, n]) },
      { key: 'scale', label: 'Scale', options: scaleOptions() },
    ] },
    { key: 'pos', label: 'Position', type: 'select', options: posOptions(mod(+s.key || 0)) },
    { key: 'show', label: 'Show', type: 'seg', options: [['both', 'Both'], ['scale', 'Scale'], ['chord', 'Chord']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers'], ['note', 'Notes']] },
    { key: 'rootToRoot', label: 'Root to root', type: 'toggle' },
    { type: 'button', label: 'Hear the scale', act: 'scale' },
    { type: 'button', label: 'Hear the chord', act: 'chord' },
  ],

  tips: [
    'Every scale position has a chord shape inside it. The colored dots are the chord. The plain dots are the rest of the scale.',
    'Root to root shows the scale the way it is usually first taught: from the lowest root in the position up to the next one. Turn it off to see every scale note your hand can reach there.',
    'Set Show to Chord and play the chord. Then set it to Scale and play the scale. Then Both, and see that the chord never left.',
    'Positions are listed in CAGED order: C, A, G, E, D. Each one is named after the chord shape inside it.',
    'When you improvise, a colored dot is always a safe note to stop on.',
    'A minor scale goes with a minor chord. Its position is still named after the shape of the major chord beside it.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string.',
  ],

  build(s) {
    const key = mod(+s.key || 0);
    const { sc, sroot, pv, g, notes } = scaleInPosition(key, s.scale, s.pos, s.rootToRoot !== false);
    const ch = positionChord(key, s.scale, s.pos);
    const show = ['scale', 'chord'].includes(s.show) ? s.show : 'both';
    const fing = s.label === 'finger';
    const hand = handFret(notes);
    const fingers = positionFingers(notes, hand);
    const grip = gripFingers(ch.v);
    const name = scaleLabel(key, s.scale);
    const spot = (st, f) => `${st}:${f}`;
    const inGrip = new Set(ch.v.frets.map((f, st) => (f == null ? null : spot(st, f))).filter(Boolean));
    const word = (iv, midi) => (s.label === 'note' ? noteName(midi, key) : INT[iv]);

    // The chord as it is held, coloured by each note's job in it.
    const chordDots = ch.v.frets.map((f, st) => {
      if (f == null) return null;
      const iv = mod(pcAt(st, f) - sroot);
      const n = { s: st, f };
      // With the scale on screen the numbers are the scale's fingering. Alone, they are the chord's.
      const finger = show === 'chord' ? grip[st] : fingerAt(fingers, n, hand) ?? grip[st];
      return { s: st, f, color: chordColor(iv), text: fing ? finger ?? '' : word(iv, OPEN[st] + f) };
    }).filter(Boolean);
    const scaleDots = notes.filter(n => show === 'scale' || !inGrip.has(spot(n.s, n.f))).map(n => ({
      s: n.s, f: n.f, text: fing ? fingerAt(fingers, n, hand) ?? '' : word(n.iv, n.midi),
      color: n.iv === 0 ? COL.root : sc.blue === n.iv ? COL.blue : COL.other,
    }));
    const dots = show === 'chord' ? chordDots : show === 'scale' ? scaleDots : [...scaleDots, ...chordDots];
    const tones = (ch.minor ? [0, 3, 7] : [0, 4, 7]);
    let stop = []; // what is sounding now, so a second tap starts again and does not pile up

    return {
      length: 1,
      heading: `Key of ${keyName(key)}. ${name}: ${scaleOf(s.scale).ints.map(iv => noteName(sroot + iv, key)).join(' ')}`,
      legend: show === 'scale'
        ? [[COL.root, `${noteName(sroot, key)}, the root`], ...(sc.blue != null ? [[COL.blue, 'Blue note']] : []), ...(fing ? [[null, FINGER_KEY]] : [])]
        : [[COL.root, 'Root'], [COL.third, '3rd'], [COL.fifth, '5th'], ...(show === 'both' ? [[COL.other, 'The rest of the scale']] : []), ...(fing ? [[null, FINGER_KEY]] : [])],
      now: () => null,
      strip: () => [],
      tap: midi => pluck(midi),
      draw(el) {
        const W = el.clientWidth || 680, H = el.clientHeight || 440;
        const infoH = 124, gap = 8;
        const neckH = Math.max(150, H - infoH - gap);
        const neck = neckHtml(W, neckH, { dots, regions: [{ from: g.from, to: g.to, label: `${pv.shape} shape`, color: SHAPE_COL[pv.shape] }] });
        const made = tones.map(iv => `${noteName(sroot + iv, key)} (${INT[iv]})`).join(', ');
        el.innerHTML = `<div class="caged" style="grid-template-rows:${neckH}px ${infoH}px">
          <div class="caged-neck">${neck}</div>
          <div class="caged-info"><div class="caged-box">${chordBox(ch.v, 0.8, fing)}</div><div class="caged-text">
            <h2 style="color:${SHAPE_COL[pv.shape]}">${name} in the ${pv.shape} shape area. Its chord is ${ch.name}</h2>
            <p>${ch.name} is made from three notes of this scale: ${made}. That is why the chord sits inside the scale.</p>
            <p>Play the scale up and down, then strum ${ch.name}. Any phrase that stops on a colored dot sounds finished.</p>
          </div></div></div>`;
      },
      act(name) {
        const t = audioTime();
        stop.forEach(off => off && off());
        stop = [];
        if (name === 'scale') stop = [...notes, ...notes.slice(0, -1).reverse()].map((n, k) => pluck(n.midi, t + k * NOTE_S));
        if (name === 'chord') stop = [strum(voicingMidis(ch.v), t)];
        return false;
      },
      destroy() { stop.forEach(off => off && off()); },
    };
  },
};
