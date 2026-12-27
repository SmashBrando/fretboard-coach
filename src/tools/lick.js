// One practice phrase from Solo Lessons (core/licks.js): tab with the finger, the pick stroke
// and the count under every note. Before Start the whole phrase is on the page (ui/tab.js).
// While playing it scrolls to a gold line (ui/scroll.js).

import './lick.css';
import { string } from '../core/audio.js';
import { SLOTS, countName, moveAt, noteAt, stroke } from '../core/licks.js';
import { OPEN, STR_NAME, STR_SHORT } from '../core/theory.js';
import { scrollHtml, scrollLayout } from '../ui/scroll.js';
import { FINGER_COLORS, lickTab } from '../ui/tab.js';

const FINGER = ['', 'First finger', 'Middle finger', 'Ring finger', 'Little finger'];

export const lickTool = lick => ({
  id: `lick-${lick.id}`,
  group: 'Solo Lessons',
  title: lick.title,
  blurb: lick.blurb,
  defaults: { bpm: 50, sound: true },
  subdiv: () => 2, // real notes fall between the clicks here, on the "&"
  controls: () => [
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
    { type: 'note', text: lick.why },
    { type: 'note', text: 'Learn the fingers first, with no click. Then start slow, around 40 to 50.' },
  ],
  tips: [
    'Tap the notes one at a time first and put the right finger on each. Do not worry about timing yet.',
    'Press Start and the notes slide toward the gold line. Play each one as it touches the line. The color tells you the finger.',
    'The click is on 1, 2, 3 and 4. An & is halfway between two clicks. Say the count out loud as you play.',
    'Pick down on a number and up on an &. Your hand keeps moving the same way all the time, even when it plays nothing.',
    'A long note means let it ring. The phrase repeats until you stop. When it feels easy, turn Play the notes off and play it alone.',
  ],
  build(s) {
    const length = lick.bars * SLOTS;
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
    const mark = i => box.querySelectorAll('[data-from]').forEach(g => {
      const a = +g.dataset.from, b = +g.dataset.to;
      g.classList.toggle('on', i >= a && i < b);
      g.classList.toggle('past', i >= b);
    });
    const still = () => { cancelAnimationFrame(frame); box = null; from = -2 * SLOTS; since = 0; };
    return {
      length,
      stepOn: 'tick',
      legend: [['ring', 'Play now'], ...['First', 'Middle', 'Ring', 'Little'].map((t, k) => [FINGER_COLORS[k + 1], `${k + 1} ${t}`])],
      sound(i, ev) {
        const n = noteAt(lick, i);
        if (s.sound && n && n.at === i) string(OPEN[n.s] + n.f, ev.time, 0.4, Math.max(0.35, n.len * 30 / (ev.bpm || s.bpm)));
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
        if (from >= 0) mark(i);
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
        if (n) return { big: `${STR_SHORT[n.s]} ${n.f}`, color: FINGER_COLORS[n.g], line: `${FINGER[n.g]}, ${STR_NAME[n.s]} string, fret ${n.f}`, sub: `${sub}. Pick ${stroke(n.at)}${n.len > 1 ? ' and let it ring' : ''}` };
        const m = moveAt(lick, i);
        return { big: countName(i), line: m ? `Move your hand ${m.by > 0 ? 'up' : 'back'}: first finger over fret ${m.low}` : 'Play nothing here', sub };
      },
    };
  },
});
