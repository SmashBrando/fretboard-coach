// Intervals: tap any fret to make it the root, then see and hear where the
// other notes sit around it.

import './intervals.css';
import { audioTime, pluck } from '../core/audio.js';
import { INTERVALS, describeMove, intervalSpots, nearestSpot } from '../core/intervals.js';
import { COL, MAXF, OPEN, STR_NAME, noteName } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const SHORT = { 0: 'root', 2: '2nd', 3: 'minor 3rd', 4: '3rd', 5: '4th', 7: '5th', 9: '6th', 10: 'minor 7th', 11: '7th', 12: 'octave' };
const color = semis => (semis % 12 === 0 ? COL.root : semis === 3 || semis === 4 ? COL.third : semis === 7 ? COL.fifth : COL.other);

// "1:3" (string:fret) to a root that is always on the neck.
export function parseRoot(v) {
  const [a, b] = String(v ?? '').split(':').map(Number);
  const ok = Number.isInteger(a) && Number.isInteger(b) && a >= 0 && a <= 5 && b >= 0 && b <= MAXF;
  return ok ? { s: a, f: b } : { s: 1, f: 3 };
}

function neckHtml(w, h, opts) {
  const box = { clientWidth: w, clientHeight: h, innerHTML: '' };
  fretboard(box, opts);
  return box.innerHTML;
}

export default {
  id: 'intervals',
  group: 'Theory',
  title: 'Intervals',
  blurb: 'How far each note is from the root',
  mode: 'explore',
  history: false,
  defaults: { root: '1:3', sel: -1, below: false, names: false },

  controls: () => [
    { key: 'below', label: 'Also show the octave below', type: 'toggle' },
    { key: 'names', label: 'Show note names', type: 'toggle' },
    { type: 'note', text: 'Tap any fret on the neck to move the root there. Tap an interval button to hear the root, then that note.' },
    { type: 'note', text: 'Try the same interval with the root on the D string, then on the G string, and watch the shape change.' },
  ],

  tips: [
    'An interval is the distance from the root to another note. Chords and scales are built from them.',
    'Tap a fret to set the root. The dots around it show where each interval sits within easy reach.',
    'Learn the octave and the 5th first. They are the outline of power chords and barre chords.',
    'Shapes that cross from the G string to the B string sit one fret higher. Move the root around to see it happen.',
    'The 3 makes a chord major and the b3 makes it minor. Tap both and listen to the difference.',
  ],

  build(s, api) {
    const root = parseRoot(s.root);
    const rootMidi = OPEN[root.s] + root.f;
    const rootName = noteName(rootMidi);
    const sel = INTERVALS.some(i => i.semis === +s.sel) ? +s.sel : -1;
    const spots = intervalSpots(root.s, root.f, { reach: 4, below: !!s.below });

    function explain() {
      if (sel < 0) return `<b>Root ${rootName}.</b> Each dot is named by how far it is from the root. Tap an interval above to hear it, or tap a fret to move the root.`;
      const iv = INTERVALS.find(i => i.semis === sel);
      if (sel === 0) return `<b>Root (R).</b> This is ${rootName}, the note every other interval is measured from.`;
      const head = `<b>${iv.long} (${sel === 12 ? 'R again' : iv.name}).</b> ${sel} frets above the root.`;
      const near = nearestSpot(spots, sel);
      if (!near) {
        const same = root.f + sel;
        return `${head} ${same <= MAXF ? `From here it is only on the same string, at fret ${same}.` : 'From here it is past the end of the neck. Move the root to a lower string to see its shape.'}`;
      }
      const shift = near.shift > 0 ? ' This reach crosses onto the B string, so it is 1 fret higher than the same shape on the lower strings.' : '';
      return `${head} Easiest reach from here: ${describeMove(near.ds, near.df)}.${shift}`;
    }

    return {
      length: 1,
      heading: `Root ${rootName}, ${STR_NAME[root.s]} string, fret ${root.f}`,
      legend: [['ring', 'The root you tapped'], [COL.root, 'Root and octave'], [COL.third, '3rds'], [COL.fifth, '5th']],
      now: () => null,
      strip: () => [],
      draw(el) {
        const W = el.clientWidth || 680, H = el.clientHeight || 440;
        const btnH = 54, infoH = 120, gap = 8;
        const neckH = Math.max(150, H - btnH - infoH - gap * 2);
        const dots = spots.map(p => {
          const isRoot = p.s === root.s && p.f === root.f;
          const on = sel > 0 && p.octave === 0 && p.semis === sel;
          return {
            s: p.s, f: p.f,
            text: s.names ? noteName(OPEN[p.s] + p.f) : p.name,
            color: on ? COL.ring : color(p.semis),
            ring: isRoot,
            big: on,
            small: p.octave < 0,
            op: isRoot || on ? 1 : p.octave < 0 ? 0.5 : sel > 0 ? 0.55 : 1,
          };
        });
        const buttons = INTERVALS.map(i => `<button type="button" data-tool="iv" data-v="${i.semis}" class="${i.semis === sel ? 'on' : ''}" style="--c:${color(i.semis)}">
          <b>${i.semis === 12 ? '8' : i.name}</b><span>${SHORT[i.semis]}</span></button>`).join('');
        el.innerHTML = `<div class="intervals" style="grid-template-rows:${btnH}px ${neckH}px ${infoH}px">
          <div class="intervals-row">${buttons}</div>
          <div class="intervals-neck">${neckHtml(W, neckH, { dots, hit: true })}</div>
          <div class="intervals-info"><p>${explain()}</p>
            <p><b>The B string shift.</b> Strings are tuned 5 frets apart, except G to B, which is 4. So a shape that crosses from G to B lands 1 fret higher than on the lower strings.</p></div></div>`;
      },
      act(name, value) {
        if (name === 'fret') {
          const r = parseRoot(value);
          pluck(OPEN[r.s] + r.f);
          api.set('root', `${r.s}:${r.f}`);
        } else if (name === 'iv') {
          const semis = +value;
          if (!INTERVALS.some(i => i.semis === semis)) return false;
          const t = audioTime();
          pluck(rootMidi, t);
          if (semis > 0) pluck(rootMidi + semis, t + 0.45);
          api.set('sel', semis === sel ? -1 : semis);
        }
        return false;
      },
    };
  },
};
