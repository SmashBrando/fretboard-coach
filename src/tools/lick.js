// One practice phrase from Solo Lessons (core/licks.js): tab with the finger, the pick stroke
// and the count under every note. Before Start the whole phrase is on the page (ui/tab.js).
// While playing it scrolls (ui/scroll.js).

import './lick.css';
import { chord, hushChords, lead, loadLead, warmLead } from '../core/lead-guitar.js';
import { BEND, LICKS, groupOf, inKey, inPart, inShape, keysOf, linked, minorKey, noteAt, noteBefore, partsOf, perOf, slotsOf, together, unpicked } from '../core/licks.js';
import { OPEN, mod } from '../core/theory.js';
import { handSvg } from '../ui/hand.js';
import { playNow, scrollHtml, scrollLayout } from '../ui/scroll.js';
import { lickTab, signKey } from '../ui/tab.js';

// Lessons 5 and 14 are solos that use everything so far, and each closes a level.
const levelOf = i => (i < 5 ? 'Beginner' : i < 14 ? 'Intermediate' : 'Advanced');

export const lickTool = base => ({
  id: `lick-${base.id}`,
  group: 'Solo Lessons',
  level: levelOf(LICKS.indexOf(base)),
  title: base.title,
  blurb: base.blurb,
  // The key and shape picked in one phrase are still picked in the next. One that only fits
  // some keys keeps its own, so opening it does not change the rest.
  shared: { id: 'solo-lessons', keys: [...(base.keys ? [] : ['key']), ...(base.shape3 ? ['shape'] : [])] },
  defaults: { key: 9, bpm: 50, sound: true, chords: true, shape: 1, part: 0 },
  subdiv: () => perOf(base), // real notes fall between the clicks here
  controls: s => [
    { key: 'key', label: 'Key', type: 'select', options: keysOf(base).map(([pc]) => [pc, minorKey(pc)]) },
    ...(base.shape3 ? [{ key: 'shape', label: 'Shape to start in', type: 'seg', options: [[1, 'Shape 1'], [3, 'Shape 3']] }] : []),
    ...(partsOf(base) > 1 ? [{ key: 'part', label: 'Bars to play', type: 'seg', options: [[0, 'All'], ...Array.from({ length: partsOf(base) }, (_, k) => [k + 1, `${k * 4 + 1}${partsOf(base) > 3 ? '-' : ' to '}${k * 4 + 4}`])] }] : []),
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
    ...(base.chords ? [{ key: 'chords', label: 'Play the chords', type: 'toggle' }] : []),
    { type: 'note', text: inKey(inShape(base, s.shape), s.key).why },
    { type: 'note', text: 'Learn the fingers first, with no click. Then start slow, around 40 to 50.' },
  ],
  tips: [
    'Tap the notes one at a time first and put the right finger on each. Do not worry about timing yet.',
    'Press Start and the notes slide toward the string names. Play each one as it lands in its circle. The number is the fret. The color is the finger, and the hand lights it up.',
    perOf(base) === 3 ? 'The click is on 1, 2, 3 and 4. The & and the a split the time between two clicks into three even parts. Say "1 & a 2 & a" out loud as you play.'
      : 'The click is on 1, 2, 3 and 4. An & is halfway between two clicks. Say the count out loud as you play.',
    perOf(base) === 3 ? 'Picking goes down, up, down, up with no break, so every other click starts with an up. Where the Pick row has a gold letter, the pick does nothing: h, p and t are played by a finger alone.'
      : base.notes.some(linked)
      ? 'Pick down on a number and up on an &. Where the Pick row has a gold sign, your fretting hand makes the note and the pick does nothing.'
      : 'Pick down on a number and up on an &. Your hand keeps moving the same way all the time, even when it plays nothing.',
    'A tail after a note means let it ring. The phrase repeats until you stop. When it feels easy, turn Play the notes off and play it alone.',
  ],
  build(s) {
    const lick = { ...inPart(inKey(inShape(base, s.shape), s.key), s.part) }, SLOTS = slotsOf(lick), length = lick.bars * SLOTS;
    if (!s.chords) delete lick.chords;
    const heard = s.sound || !!lick.chords;
    // The scroll. The clock says where the music is on every tick; between ticks the picture
    // glides on from there at the same speed. It never keeps time of its own.
    let box = null, moving = null, lay = null, frame = 0;
    let from = -2 * SLOTS, since = 0, dur = 1;
    const place = () => {
      const on = from + (since ? Math.min(1, (performance.now() - since) / dur) : 0);
      moving.style.transform = `translate3d(${lay.shift(on)}px,0,0)`;
    };
    const glide = () => { if (!box) return; place(); frame = requestAnimationFrame(glide); };
    const at = (pos, bpm) => { from = pos; since = performance.now(); dur = 60000 / bpm / perOf(lick); };
    const mark = i => {
      box.querySelectorAll('[data-from]').forEach(g => {
        g.classList.toggle('on', i >= +g.dataset.from && i < +g.dataset.to);
        g.classList.toggle('past', i >= +g.dataset.to);
      });
      playNow(box, lick, i);
    };
    const still = () => { hushChords(); cancelAnimationFrame(frame); box = null; from = -2 * SLOTS; since = 0; };
    const plays = pc => base.notes.some(n => mod(OPEN[n.s] + n.f) === pc);
    const scale = plays(5) ? `${minorKey(s.key)} scale` : plays(3) ? `${minorKey(s.key).replace(' minor', '')} blues scale` : `${minorKey(s.key)} pentatonic`;
    if (heard) loadLead();
    return {
      length,
      stepOn: 'tick',
      legend: signKey(lick),
      sound(i, ev) {
        // A tapped note has no time, and is heard alone.
        if (lick.chords && ev.time !== undefined && i % (lick.chug ? perOf(lick) : SLOTS / 2) === 0) {
          const { notes } = lick.chords[Math.floor(i / SLOTS)], click = 60 / (ev.bpm || s.bpm);
          if (lick.chug) chord(notes.slice(0, 3), ev.time, Math.min(0.4, click * 0.6), 1.3); else chord(notes, ev.time, click * 2);
        }
        const n = noteAt(lick, i);
        if (!s.sound || !n || n.at !== i) return;
        const slot = 60 / (ev.bpm || s.bpm) / perOf(lick), seconds = Math.max(0.35, n.len * slot);
        // A slide starts on the fret it came from. A bend starts plain and is up by the next &.
        const glide = n.how === 's' ? { from: noteBefore(lick, n).f - n.f, to: 0, start: 0, end: Math.min(0.12, slot / 2) }
          : ['b', 'r', 'w'].includes(n.how) ? { from: 0, to: BEND, start: 0.08, end: Math.max(0.2, Math.min(0.5, slot * 0.8)) } : null;
        // A release starts two slots in. The recorded note lasts about 3 seconds, so never late in it.
        if (n.how === 'r') { const start = Math.min(2.4, slot * 2); glide.back = { start, end: start + Math.min(0.4, slot * 0.9) }; }
        // On a bend the string can only be let down and pushed back, so there it dips.
        const wobble = n.how === 'v' ? { start: Math.min(0.35, slot), depth: 0.4 } : n.how === 'w' ? { start: glide.end + 0.25, depth: -0.5 } : null;
        together(n).forEach(x => lead(OPEN[x.s] + x.f, ev.time, seconds, { glide, wobble, soft: unpicked(n), hold: n.how === 'w' }));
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
      onCount(ev) { if (heard) warmLead(); at(ev.tick, ev.bpm); },
      onTick(ev) {
        at(ev.tick % length, ev.bpm);
        if (!box) return;
        place();
        if (ev.tick === 0) mark(0);
        if (ev.tick >= length) box.classList.remove('first');
      },
      destroy: still,
      // The hand, and the scale, which stays the same: words that change are too fast to read here.
      now(i) { return { line: scale, ...(lick.chords ? { sub: `Chords: ${lick.chords.slice(Math.floor(i / groupOf(lick)) * 4).slice(0, 4).map(c => c.name).join(', ')}` } : {}), aside: handSvg(noteAt(lick, i)?.g ?? 0) }; },
    };
  },
});
