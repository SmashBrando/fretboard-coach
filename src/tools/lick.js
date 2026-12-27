// One practice phrase from Solo Lessons (core/licks.js): tab with the finger, the pick stroke
// and the count under every note. Before Start the whole phrase is on the page (ui/tab.js).
// While playing it scrolls (ui/scroll.js).

import './lick.css';
import { string } from '../core/audio.js';
import { BEND, SLOTS, countName, inShape, linked, moveAt, noteAt, noteBefore, stroke } from '../core/licks.js';
import { OPEN, STR_NAME, STR_SHORT } from '../core/theory.js';
import { handSvg } from '../ui/hand.js';
import { playNow, scrollHtml, scrollLayout } from '../ui/scroll.js';
import { FINGER_COLORS, fingerKey, lickTab } from '../ui/tab.js';

// What to do for a note that is not a plain pick.
const HOW = {
  h: () => 'Hammer on, no pick',
  p: () => 'Pull off, no pick',
  s: (n, before) => `Slide ${n.f > before.f ? 'up' : 'back'} from fret ${before.f}, no pick`,
  b: n => `Pick ${stroke(n.at)}, then bend up to the sound of fret ${n.f + BEND}`,
};
const FINGER = ['', 'First finger', 'Middle finger', 'Ring finger', 'Little finger'];

export const lickTool = base => ({
  id: `lick-${base.id}`,
  group: 'Solo Lessons',
  title: base.title,
  blurb: base.blurb,
  // The shape picked in one phrase is still picked in the next.
  ...(base.shape3 ? { shared: { id: 'solo-lessons', keys: ['shape'] } } : {}),
  defaults: { bpm: 50, sound: true, shape: 1 },
  subdiv: () => 2, // real notes fall between the clicks here, on the "&"
  controls: s => [
    ...(base.shape3 ? [{ key: 'shape', label: 'Where to play it', type: 'seg', options: [[1, 'Shape 1'], [3, 'Shape 3']] }] : []),
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
    { type: 'note', text: inShape(base, s.shape).why },
    { type: 'note', text: 'Learn the fingers first, with no click. Then start slow, around 40 to 50.' },
  ],
  tips: [
    'Tap the notes one at a time first and put the right finger on each. Do not worry about timing yet.',
    'Press Start and the notes slide toward the string names. Play each one as it lands in its circle. The number is the fret. The color is the finger, and the hand lights it up.',
    'The click is on 1, 2, 3 and 4. An & is halfway between two clicks. Say the count out loud as you play.',
    base.notes.some(linked)
      ? 'Pick down on a number and up on an &. Where the Pick row has a gold sign, your fretting hand makes the note and the pick does nothing.'
      : 'Pick down on a number and up on an &. Your hand keeps moving the same way all the time, even when it plays nothing.',
    'A tail after a note means let it ring. The phrase repeats until you stop. When it feels easy, turn Play the notes off and play it alone.',
  ],
  build(s) {
    const lick = inShape(base, s.shape), length = lick.bars * SLOTS;
    // The scroll. The clock says where the music is on every tick; between ticks the picture
    // glides on from there at the same speed. It never keeps time of its own.
    let box = null, moving = null, lay = null, frame = 0;
    let from = -2 * SLOTS, since = 0, dur = 1;
    const place = () => {
      const on = from + (since ? Math.min(1, (performance.now() - since) / dur) : 0);
      moving.style.transform = `translate3d(${lay.shift(on)}px,0,0)`;
    };
    const glide = () => { if (!box) return; place(); frame = requestAnimationFrame(glide); };
    const at = (pos, bpm) => { from = pos; since = performance.now(); dur = 30000 / bpm; };
    const mark = i => {
      box.querySelectorAll('[data-from]').forEach(g => {
        g.classList.toggle('on', i >= +g.dataset.from && i < +g.dataset.to);
        g.classList.toggle('past', i >= +g.dataset.to);
      });
      playNow(box, lick, i);
    };
    const still = () => { cancelAnimationFrame(frame); box = null; from = -2 * SLOTS; since = 0; };
    return {
      length,
      stepOn: 'tick',
      legend: [[null, fingerKey(lick)]],
      sound(i, ev) {
        const n = noteAt(lick, i);
        if (!s.sound || !n || n.at !== i) return;
        const slot = 30 / (ev.bpm || s.bpm), seconds = Math.max(0.35, n.len * slot);
        // A slide starts on the fret it came from. A bend starts plain and is up by the next &.
        const glide = n.how === 's' ? { from: noteBefore(lick, n).f - n.f, to: 0, start: 0, end: Math.min(0.12, slot / 2) }
          : n.how === 'b' ? { from: 0, to: BEND, start: 0.08, end: Math.max(0.2, Math.min(0.5, slot * 0.8)) } : null;
        string(OPEN[n.s] + n.f, ev.time, linked(n) ? 0.3 : 0.4, seconds, glide);
      },
      draw(el, i, live) {
        const w = el.clientWidth || 800, h = el.clientHeight || 400, size = `${w}x${h}`;
        if (!live) { still(); el.innerHTML = lickTab(lick, i, w, h); return; }
        if (!box || box.dataset.size !== size) {
          cancelAnimationFrame(frame);
          const looped = box && !box.classList.contains('first');
          el.innerHTML = scrollHtml(lick, w, h);
          box = el.firstElementChild;
          box.dataset.size = size;
          box.classList.toggle('first', !looped);
          moving = box.querySelector('.moving');
          lay = scrollLayout(Math.max(400, w));
          glide();
        }
        if (from >= 0) mark(i); else playNow(box, lick, -1);
      },
      onCount(ev) { at(ev.tick, ev.bpm); },
      onTick(ev) {
        at(ev.tick % length, ev.bpm);
        if (!box) return;
        place();
        if (ev.tick === 0) mark(0);
        if (ev.tick >= length) box.classList.remove('first');
      },
      destroy: still,
      now(i) {
        const n = noteAt(lick, i), sub = `Bar ${Math.floor(i / SLOTS) + 1} of ${lick.bars}`;
        if (n) return { big: `${STR_SHORT[n.s]} ${n.f}`, color: FINGER_COLORS[n.g], aside: handSvg(n.g), line: `${FINGER[n.g]}, ${STR_NAME[n.s]} string, fret ${n.f}`, sub: `${sub}. ${n.how ? HOW[n.how](n, noteBefore(lick, n)) : `Pick ${stroke(n.at)}${n.len > 1 ? ' and let it ring' : ''}`}` };
        const m = moveAt(lick, i);
        return { big: countName(i), aside: handSvg(0), line: m ? `Move your hand ${m.by > 0 ? 'up' : 'back'}: first finger over fret ${m.low}` : 'Play nothing here', sub };
      },
    };
  },
});
