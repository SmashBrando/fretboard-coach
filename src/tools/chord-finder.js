// Chord finder: pick a chord, see the usual ways to play it as large chord diagrams.
// A lookup, not a drill: tap a diagram to hear it.

import './chord-finder.css';
import { strum } from '../core/audio.js';
import { CHORD_TYPES, chordGrips, commonChordGrip, chordLabel, chordNotes, chordTypeOptions } from '../core/chords.js';
import { FINGER_KEY } from '../core/fingering.js';
import { COL, INT, KEYS, mod, voicingMidis } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { esc } from '../ui/dom.js';

export default {
  id: 'chord-finder',
  title: 'Chords',
  blurb: 'Look up how to play any chord',
  mode: 'explore',
  history: false,
  defaults: { root: 0, type: 'maj', label: 'int', common: false },

  controls: s => [
    { type: 'row', items: [
      { key: 'root', label: 'Chord', options: KEYS.map(([name, pc]) => [pc, name]) },
      { key: 'type', label: 'Type', options: chordTypeOptions() },
    ] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers']] },
    { key: 'common', label: 'Common grip', type: 'toggle' },
    { type: 'note', text: `<b>${(CHORD_TYPES[s.type] || CHORD_TYPES.maj).name}</b>${(CHORD_TYPES[s.type] || CHORD_TYPES.maj).about}` },
    { type: 'note', text: 'Tap a diagram to hear it. An X means do not play that string. A ring means play it open.' },
  ],

  tips: [
    'Pick the chord letter and its type. Every diagram is the same chord in a different place on the neck, nearest the nut first.',
    'A diagram is the neck standing upright: the thick E string is on the left. "3fr" beside it means the top line is fret 3.',
    'An open chord uses open strings and is usually the easiest. A barre means your first finger lies flat across the strings at that fret.',
    'Common grip shows the part of a shape most players really play. It changes two kinds of grip: a major barre with its root on the 5th string loses the high e string, and a major or minor grip with its root on the 4th string shrinks to the top three strings. The rest are already played in full.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger. It is a good starting fingering. If your instructor shows you another, use theirs.',
    'Red is the root, blue the 3rd, green the 5th. A plain dot is the note that gives the chord its extra color, such as the b7 in a 7 chord.',
  ],

  build(s) {
    const root = mod(+s.root || 0);
    const type = CHORD_TYPES[s.type] ? s.type : 'maj';
    const t = CHORD_TYPES[type];
    const grips = chordGrips(root, type).map(g => (s.common ? commonChordGrip(g, type) : g));
    const fing = s.label === 'finger';
    const name = chordLabel(root, type);
    const notes = chordNotes(root, type);
    let stop = null;

    return {
      length: 1,
      legend: [[COL.root, 'Root'], ...(t.ints.some(iv => iv === 3 || iv === 4) ? [[COL.third, '3rd']] : []), [COL.fifth, '5th'], ...(t.ints.some(iv => ![0, 3, 4, 7].includes(iv)) ? [[COL.other, 'The added note']] : []), ...(fing ? [[null, FINGER_KEY]] : [])],
      now: () => null,
      strip: () => [],
      draw(el) {
        const W = el.clientWidth || 680, H = el.clientHeight || 440;
        const rows = grips.length > 2 ? 2 : 1;
        // A diagram is 164 by 138 at scale 1. Fill the card, leaving room for its caption.
        const scale = Math.max(0.8, Math.min(2.2, (W / 2 - 40) / 164, ((H - 92) / rows - 52) / 138));
        el.innerHTML = `<div class="cf">
          <div class="cf-head"><b>${esc(name)}</b><p><strong>${esc(notes.map((x, i) => `${x} (${INT[t.ints[i]]})`).join(', '))}</strong><br>${esc(t.what)}</p></div>
          <div class="cf-grid${rows > 1 ? ' many' : ''}">${grips.map((g, i) => `<button type="button" data-tool="hear" data-v="${i}" aria-label="Hear ${esc(name)}, ${esc(g.label)}">${chordBox(g, scale, fing)}<span>${esc(g.label)}</span></button>`).join('')}</div>
        </div>`;
      },
      act(what, value) {
        if (what !== 'hear' || !grips[+value]) return false;
        if (stop) stop();
        stop = strum(voicingMidis(grips[+value]));
        return false;
      },
      destroy() { if (stop) stop(); },
    };
  },
};
