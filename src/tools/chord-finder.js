// Chord finder: pick a chord, see the usual ways to play it as large chord diagrams.
// A lookup, not a drill: tap a diagram to hear it.
//
// "How it's built" swaps the diagrams for the neck and adds the chord's notes one at a time
// up a single string, then shows them as a shape with its root in the same place.

import './chord-finder.css';
import { audioTime, pluck, strum } from '../core/audio.js';
import { CHORD_TYPES, chordBuild, chordGrips, commonChordGrip, chordLabel, chordNotes, chordTypeOptions } from '../core/chords.js';
import { FINGER_KEY } from '../core/fingering.js';
import { COL, INT, KEYS, OPEN, chordColor, mod, voicingMidis } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { esc } from '../ui/dom.js';
import { fretboard } from '../ui/fretboard.js';

// Where the "How it's built" view is: null when closed, the number of the last note shown, or
// 'shape' at the end. Not a saved setting, so the screen always opens on the diagrams. It is
// kept while the chord changes, so going from major to minor moves only the 3.
let at = null;
let openedBy = null; // the api of the screen that is open; a new one means a new visit
const typeOf = s => (CHORD_TYPES[s.type] ? s.type : 'maj');
const lastNote = s => CHORD_TYPES[typeOf(s)].ints.length - 1;
const placeIn = s => (at === 'shape' ? at : Math.min(at, lastNote(s)));

// The side panel while the diagrams are showing.
const lookup = s => [
  { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers']] },
  { key: 'common', label: 'Common grip', type: 'toggle' },
  { type: 'button', act: 'open', label: 'How it\u2019s built' },
  { type: 'note', text: `<b>${(CHORD_TYPES[s.type] || CHORD_TYPES.maj).name}</b>${(CHORD_TYPES[s.type] || CHORD_TYPES.maj).about}` },
  { type: 'note', text: 'Tap a diagram to hear it. An X means do not play that string. A ring means play it open.' },
];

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
    ...(at == null ? lookup(s) : [
      { type: 'button', act: 'next', big: true, label: at === 'shape' ? 'Hear it again' : placeIn(s) === lastNote(s) ? 'Show the shape' : 'Next note' },
      { type: 'button', act: 'again', label: 'Start again' },
      { type: 'button', act: 'close', label: 'Back to the diagrams' },
      { type: 'note', text: 'Change the type at any point, such as Major to Minor, to see which note moves.' },
    ]),
  ],

  tips: [
    'Pick the chord letter and its type. Every diagram is the same chord in a different place on the neck, nearest the nut first.',
    'A diagram is the neck standing upright: the thick E string is on the left. "3fr" beside it means the top line is fret 3.',
    'An open chord uses open strings and is usually the easiest. A barre means your first finger lies flat across the strings at that fret.',
    'Common grip shows the part of a shape most players really play. It changes two kinds of grip: a major barre with its root on the 5th string loses the high e string, and a major or minor grip with its root on the 4th string shrinks to the top three strings. The rest are already played in full.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger. It is a good starting fingering. If your instructor shows you another, use theirs.',
    'How it\u2019s built adds the notes of the chord one at a time, so you can see where the R, 3 and 5 on the dots come from.',
  ],

  build(s, api) {
    if (api !== openedBy) { openedBy = api; at = null; }
    const root = mod(+s.root || 0);
    const type = typeOf(s);
    const t = CHORD_TYPES[type];
    const grips = chordGrips(root, type).map(g => (s.common ? commonChordGrip(g, type) : g));
    const fing = s.label === 'finger';
    const name = chordLabel(root, type);
    const notes = chordNotes(root, type);
    const built = chordBuild(root, type);
    let stop = null;
    const quiet = () => { if (stop) stop(); stop = null; };
    const midi = n => OPEN[built.s] + n.f;

    // The newest note on its own, then every note so far together.
    function play() {
      quiet();
      if (at === 'shape') { stop = strum(voicingMidis(built.grip)); return; }
      const shown = built.notes.slice(0, placeIn(s) + 1);
      const stops = [pluck(midi(shown.at(-1)))];
      if (shown.length > 1) stops.push(strum(shown.map(midi), audioTime() + 0.8));
      stop = () => stops.forEach(f => f());
    }
    function go(to) {
      at = to;
      if (at == null) quiet(); else play();
      api.refresh();
    }
    // Where the shape plays the very same note as one that was built, on another string.
    const same = built.notes.slice(1).flatMap(n => {
      const str = built.grip.frets.findIndex((f, i) => f != null && i !== built.s && OPEN[i] + f === midi(n));
      return str < 0 ? [] : [{ from: { s: built.s, f: n.f }, to: { s: str, f: built.grip.frets[str] } }];
    });
    function drawBuilt(el) {
      const dot = n => ({ s: built.s, f: n.f, color: chordColor(n.iv), text: INT[n.iv] });
      const upTo = placeIn(s);
      const dots = at === 'shape'
        ? [...built.notes.slice(1).map(n => ({ ...dot(n), op: 0.5 })),
          ...built.grip.frets.flatMap((f, str) => (f == null ? [] : [{ s: str, f, color: chordColor(mod(OPEN[str] + f - root)), text: INT[mod(OPEN[str] + f - root)] }]))]
        : built.notes.slice(0, upTo + 1).map((n, i) => ({ ...dot(n), ring: i === upTo }));
      // Low chords show the neck from the nut; higher ones zoom in on the frets they use.
      const low = Math.min(...built.grip.frets.filter(f => f != null));
      const to = Math.max(12, built.notes.at(-1).f + 1);
      const arrows = at === 'shape' ? same
        : built.notes.slice(1, upTo + 1).map((n, i) => ({ from: { s: built.s, f: built.notes[i].f }, to: { s: built.s, f: n.f }, label: `${n.up} frets` }));
      fretboard(el, { dots, arrows, from: low > 3 ? low - 1 : 0, to, max: to });
    }

    return {
      length: 1,
      get legend() { return [...(at == null || at === 'shape' ? [] : [['ring', 'Just added']]), [COL.root, 'Root'], ...(t.ints.some(iv => iv === 3 || iv === 4) ? [[COL.third, '3rd']] : []), [COL.fifth, '5th'], ...(t.ints.some(iv => ![0, 3, 4, 7].includes(iv)) ? [[COL.other, t.ints.length > 3 ? 'The added note' : 'The other note']] : []), ...(at === 'shape' && same.length ? [[null, 'Arrow: the same note on another string']] : []), ...(fing && at == null ? [[null, FINGER_KEY]] : [])]; },
      now() {
        if (at == null) return null;
        if (at === 'shape') return { big: name, line: 'The same notes as a shape you can play', sub: 'The faded dots are where you built it.' };
        const i = placeIn(s), n = built.notes[i];
        return { big: name, line: i ? `Up ${n.up} ${i > 1 ? 'more ' : ''}frets: the ${INT[n.iv]}, ${n.name}` : `Start on the root, ${n.name}`, sub: i ? `Notes so far: ${built.notes.slice(0, i + 1).map(x => x.name).join(', ')}` : '' };
      },
      strip: () => [],
      tap: m => pluck(m),
      draw(el) {
        // While the view is open, the top bar's Back closes it, as in Backing Tracks.
        const back = el.closest?.('.stage')?.querySelector('.bar > a.navlink');
        if (back && !back.dataset.cf) {
          back.dataset.cf = '1';
          back.addEventListener('click', e => { if (at != null) { e.preventDefault(); go(null); } });
        }
        if (at != null) return drawBuilt(el);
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
        if (what === 'open' || what === 'again') go(0);
        else if (what === 'close') go(null);
        else if (what === 'next') go(at === 'shape' || placeIn(s) === lastNote(s) ? 'shape' : placeIn(s) + 1);
        if (what !== 'hear' || !grips[+value]) return false;
        quiet();
        stop = strum(voicingMidis(grips[+value]));
        return false;
      },
      destroy: quiet,
    };
  },
};
