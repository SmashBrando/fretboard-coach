// CAGED shapes in three steps: the open chords, sliding one shape up the
// neck, and all the shapes of one chord linked together in a key.

import './caged.css';
import { audioTime, pluck, strum } from '../core/audio.js';
import { FINGER_KEY, gripFingers } from '../core/fingering.js';
import { COL, COMMON, INT, KEYS, MAXF, SHAPES, SHAPE_COL, STR_NAME, chordColor, chordRoot, keyShapes, mod, pcAt, spellFrom, suffix, voicingMidis, voicings } from '../core/theory.js';
import { chordBox } from '../ui/chordbox.js';
import { fretboard } from '../ui/fretboard.js';

const ORDER = ['C', 'A', 'G', 'E', 'D'];
// The root of each open chord.
const HOME = { C: 0, A: 9, G: 7, E: 4, D: 2 };

const OPEN_TIPS = {
  C: 'Roots on the 5th string (fret 3) and 2nd string (fret 1). The low E string is not played.',
  A: 'Roots on the open 5th string and the 3rd string (fret 2). The low E string is not played.',
  G: 'Roots on the open 3rd string and on fret 3 of both E strings. All six strings ring.',
  E: 'Roots on both open E strings and the 4th string (fret 2). All six strings ring.',
  D: 'Roots on the open 4th string and the 2nd string (fret 3). Only the top four strings are played.',
};
const SLIDE_TIPS = {
  C: 'Away from the nut this is hard to hold as a full chord, so most players use part of it. The main job is to see it: root on the 5th string.',
  A: 'Your first finger lies flat across the fret where the open strings were. The root on the 5th string names the chord.',
  G: 'A big stretch as a full chord, so most players use just the top three or four strings. Roots are on the 6th, 3rd and 1st strings.',
  E: 'The classic barre chord. Your first finger replaces the open strings, and the root on the 6th string names the chord.',
  D: 'Only the top four strings are played, so it stays light. The root is on the 4th string.',
};

const STEP_HEAD = { open: 'Step 1 of 3. The open chords you know', slide: 'Step 2 of 3. One chord, shape by shape', connect: 'Step 3 of 3. One chord all over the neck' };

// An open chord shape moved up n frets.
export function slideVoicing(shape, q, n) {
  const base = voicings(HOME[shape], q, shape)[0];
  const frets = base.frets.map(f => (f == null ? null : f + n));
  const used = frets.filter(f => f != null);
  return { shape, frets, base: base.base + n, min: Math.min(...used), max: Math.max(...used), root: mod(base.root + n), q, home: base.root };
}

// Draw a neck of a known size and hand back the SVG, so it can sit inside other HTML.
function neckHtml(w, h, opts) {
  const box = { clientWidth: w, clientHeight: h, innerHTML: '' };
  fretboard(box, opts);
  return box.innerHTML;
}

export default {
  id: 'caged',
  group: 'Chords',
  title: 'CAGED shapes',
  blurb: 'Five chord shapes that cover the neck',
  mode: 'explore',
  history: false,
  defaults: { step: 'open', shape: 'C', q: 'maj', key: 0, show: 'all', label: 'int', next: true },

  controls: s => {
    const step = { key: 'step', label: 'Step', type: 'seg', options: [['open', '1 Open'], ['slide', '2 Slide'], ['connect', '3 Connect']] };
    const type = { key: 'q', label: 'Type', type: 'seg', options: [['maj', 'Major'], ['min', 'Minor']] };
    const names = { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers'], ['note', 'Notes']] };
    const hear = { type: 'button', label: 'Hear the chord', act: 'hear' };
    const chord = { key: 'key', label: 'Chord', type: 'select', options: KEYS.map(([n, pc]) => [pc, n]) };
    if (s.step === 'slide') {
      return [step, chord, type, names, { key: 'next', label: 'Show the next shape', type: 'toggle' }, { type: 'button', label: 'Slide to the next shape', act: 'move', value: 1 }, hear];
    }
    if (s.step === 'connect') {
      return [step, chord, type, names, hear,
        { type: 'note', text: 'Want this in time? Use the CAGED shape changes drill.' }];
    }
    return [step, names, hear, { type: 'note', text: 'Tap a chord at the top to see it on the neck. Tap any dot to hear that note.' }];
  },

  tips: [
    'Work through the three steps in order. Each one builds on the one before.',
    'Step 1: these are the open chords you already play. Each one gives its name to a shape.',
    'Step 2: one chord, one shape at a time. Play it, then slide to the next shape up the neck. The next shape is shown faded so you can aim for it. Turn off Show the next shape to see one shape at a time.',
    'In step 2, tap Slide to the next shape, or tap any shape in the row above the neck to jump to it. Minor chords have three shapes here: A, E and D.',
    'Step 3: one chord, played with every shape. The shapes always link in the order C, A, G, E, D.',
    'Watch the red roots. Find the root and you know the chord.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s, api) {
    const step = ['open', 'slide', 'connect'].includes(s.step) ? s.step : 'open';
    const q = s.q === 'min' ? 'min' : 'maj';
    const key = mod(+s.key || 0);
    const openShape = HOME[s.shape] != null ? s.shape : 'C';
    let at = 0; // which shape of the chord step 2 is on, counted from the nut

    const fing = s.label === 'finger';
    // Note names are spelled from the chord's own root: the 3rd of C minor is Eb, not D#.
    const label = (iv, pc, root, quality = q) => (s.label === 'note' ? spellFrom(chordRoot(root, quality), iv) : INT[iv]);
    const gripDots = v => {
      const fg = fing ? gripFingers(v) : null;
      return v.frets.map((f, st) => {
        if (f == null) return null;
        const pc = pcAt(st, f), iv = mod(pc - v.root);
        return { s: st, f, color: chordColor(iv), text: fg ? fg[st] : label(iv, pc, v.root, v.q) };
      }).filter(Boolean);
    };
    const box = (v, scale) => chordBox(v, scale, fing);
    const region = v => ({ from: v.min, to: v.max, label: `${v.shape} shape`, color: SHAPE_COL[v.shape] });

    // Steps 2 and 3: the shapes of this chord, low to high. Step 3 can show one or all.
    const order = keyShapes(key, q);
    const show = order.some(v => v.shape === s.show) ? s.show : 'all';
    const cn = chordRoot(key, q) + suffix(q);

    const current = () => (step === 'open' ? slideVoicing(openShape, 'maj', 0) : step === 'slide' ? order[at] : order.find(v => v.shape === show));

    function drawOpen(W, neckH) {
      const v = current();
      const top = ORDER.map(name => `<button type="button" data-tool="pick" data-v="${name}" class="${name === openShape ? 'on' : ''}" style="--c:${SHAPE_COL[name]}"><b>${name}</b><span>open chord</span></button>`).join('');
      const neck = neckHtml(W, neckH, { dots: gripDots(v), regions: [region(v)] });
      const info = `<div class="caged-box">${box(v, 0.8)}</div><div class="caged-text"><h2 style="color:${SHAPE_COL[v.shape]}">Open ${COMMON[v.root]} is the ${v.shape} shape</h2>
        <p>${OPEN_TIPS[v.shape]}</p><p>Notice the red roots. When a shape moves up the neck in step 2, the roots move with it and name the chord.</p></div>`;
      return { top, neck, info };
    }

    // Step 2: one chord, one shape at a time, walking up the neck. The shape after
    // this one is drawn faded so the hand knows where it is going.
    function drawSlide(W, neckH) {
      const v = current();
      const next = order[(at + 1) % order.length];
      const chip = (o, k) => `<button type="button" data-tool="go" data-v="${k}" class="${k === at ? 'on' : ''}" style="--c:${SHAPE_COL[o.shape]}"><b>${o.shape}</b><span>${k === at ? `${cn} now` : `frets ${o.min} to ${o.max}`}</span></button>`;
      const top = order.map(chip).join('');
      const fn = fing ? gripFingers(next) : null;
      const ghost = s.next !== false; // off: only the shape being played is drawn
      const coming = !ghost ? [] : next.frets.map((f, st) => {
        if (f == null || v.frets[st] === f) return null;
        const pc = pcAt(st, f), iv = mod(pc - key);
        return { s: st, f, color: chordColor(iv), text: fn ? fn[st] : label(iv, pc, key), op: 0.38, small: true };
      }).filter(Boolean);
      const neck = neckHtml(W, neckH, {
        dots: [...coming, ...gripDots(v)],
        regions: [...(ghost ? [{ from: next.min, to: next.max, label: `Next: ${next.shape}`, color: '#9db3a8' }] : []), region(v)],
      });
      const rs = SHAPES[q][v.shape].rs;
      const home = COMMON[HOME[v.shape]] + suffix(q);
      const how = v.min === 0
        ? `This is the open ${home} chord you already know.`
        : `This is the open ${home} chord shape moved up ${v.min} ${v.min === 1 ? 'fret' : 'frets'}. Its root on the ${STR_NAME[rs]} string is at fret ${v.base}, and that note is ${chordRoot(key, q)}.`;
      const last = at === order.length - 1;
      const move = `Next is the ${next.shape} shape, frets ${next.min} to ${next.max}${ghost ? ', shown faded' : ''}${last ? '. That is back at the bottom of the neck' : ''}. Find its red root first, then build the shape around it.`;
      const info = `<div class="caged-box">${box(v, 0.8)}</div><div class="caged-text"><h2 style="color:${SHAPE_COL[v.shape]}">${cn} with the ${v.shape} shape, ${at + 1} of ${order.length}</h2><p>${how}</p><p>${move}</p></div>`;
      return { top, neck, info };
    }

    function drawConnect(W, neckH) {
      const tones = q === 'min' ? [0, 3, 7] : [0, 4, 7];
      const all = show === 'all';
      const vs = all ? Object.keys(SHAPES[q]).flatMap(name => voicings(key, q, name)) : voicings(key, q, show);
      // With one shape chosen, its notes can carry finger numbers. With all shapes shown
      // a note belongs to two shapes at once, so the dots stay as intervals.
      const grip = new Map();
      vs.forEach(v => { const fg = gripFingers(v); v.frets.forEach((f, st) => { if (f != null) grip.set(`${st}:${f}`, fg[st]); }); });
      const dots = [];
      for (let st = 0; st < 6; st++) for (let f = 0; f <= MAXF; f++) {
        const pc = pcAt(st, f), iv = mod(pc - key);
        if (!tones.includes(iv)) continue;
        const d = { s: st, f, color: chordColor(iv), text: fing && !all && grip.has(`${st}:${f}`) ? grip.get(`${st}:${f}`) : label(iv, pc, key) };
        dots.push(all || grip.has(`${st}:${f}`) ? d : { ...d, op: 0.3, small: true });
      }
      const chip = (v, text, sub, c) => `<button type="button" data-tool="show" data-v="${v}" class="${show === v ? 'on' : ''}" style="--c:${c}"><b>${text}</b><span>${sub}</span></button>`;
      const top = chip('all', 'All', `${order.length} shapes`, COL.ring) + order.map(v => chip(v.shape, v.shape, `frets ${v.min} to ${v.max}`, SHAPE_COL[v.shape])).join('');
      const neck = neckHtml(W, neckH, { dots, regions: vs.map(v => ({ ...region(v), label: v.shape })) });
      let info;
      if (all) {
        const cycle = Object.keys(SHAPES[q]).join(', ');
        info = `<div class="caged-text"><h2>${cn} in ${order.length} places</h2>
          <p>Every box plays the same ${cn}, just in a different spot. The shapes always link in the order ${cycle}, then repeat.</p>
          <p>Neighboring shapes share notes, and that overlap is how you move from one to the next. Change the chord and only the starting point moves.</p></div>`;
      } else {
        const v = current();
        info = `<div class="caged-box">${box(v, 0.8)}</div><div class="caged-text"><h2 style="color:${SHAPE_COL[v.shape]}">${cn}, ${v.shape} shape, frets ${v.min} to ${v.max}</h2>
          <p>${SLIDE_TIPS[v.shape]}</p><p>The faded dots are the same ${cn} notes outside this shape. They belong to the shapes on either side.</p></div>`;
      }
      return { top, neck, info };
    }

    return {
      length: 1,
      heading: STEP_HEAD[step],
      legend: [[COL.root, 'Root'], [COL.third, '3rd'], [COL.fifth, '5th'], ...(step === 'slide' && s.next !== false ? [['#6f8279', 'Faded dots are the next shape']] : []), ...(fing ? [[null, step === 'connect' && show === 'all' ? 'Pick one shape above to see its fingers.' : FINGER_KEY]] : [])],
      now: () => null,
      strip: () => [],
      tap: midi => pluck(midi),
      draw(el) {
        const W = el.clientWidth || 680, H = el.clientHeight || 440;
        const topH = 60, infoH = 124, gap = 8;
        const neckH = Math.max(150, H - topH - infoH - gap * 2);
        const part = (step === 'open' ? drawOpen : step === 'slide' ? drawSlide : drawConnect)(W, neckH);
        el.innerHTML = `<div class="caged" style="grid-template-rows:${topH}px ${neckH}px ${infoH}px">
          <div class="caged-row">${part.top}</div><div class="caged-neck">${part.neck}</div><div class="caged-info">${part.info}</div></div>`;
      },
      act(name, value) {
        // Step 2: move along the shapes. Going past the top one starts again at the nut.
        if (name === 'move') { at = mod(at + (+value || 0), order.length); strum(voicingMidis(current())); return; }
        if (name === 'go') { at = Math.max(0, Math.min(order.length - 1, +value || 0)); strum(voicingMidis(current())); return; }
        if (name === 'pick') { strum(voicingMidis(slideVoicing(HOME[value] != null ? value : 'C', 'maj', 0))); api.set('shape', value); return false; }
        if (name === 'show') { api.set('show', value); return false; }
        if (name === 'hear') {
          const v = current();
          if (v) strum(voicingMidis(v));
          else order.forEach((o, i) => strum(voicingMidis(o), audioTime() + i * 0.6)); // all shapes, low to high
          return false;
        }
        return false;
      },
    };
  },
};
