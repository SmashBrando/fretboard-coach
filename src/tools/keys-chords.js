// Keys and chords: the seven notes of a key and the chord built on each one.

import './keys-chords.css';
import { audioTime, pluck, strum } from '../core/audio.js';
import { FINGER_KEY, gripFingers } from '../core/fingering.js';
import { COL, INT, KEYS, MAJ, MAXF, OPEN, SHAPE_COL, chordColor, chordName, chordTones, keyChords, keyName, mod, pcAt, pickVoicing, spellIn, voicingMidis } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

// A diminished triad with its root on the A string: root, b5, root, b3.
// pos is 'open' (lowest on the neck) or a fret number to stay near.
const DIM_OFF = [null, 0, 1, 2, 1, null];
export function dimVoicing(root, pos = 'open') {
  const r = mod(root - OPEN[1]);
  const grips = [r, r + 12].filter(base => base + 2 <= MAXF).map(base => {
    const frets = DIM_OFF.map(o => (o == null ? null : base + o));
    return { shape: 'dim', frets, base, min: base, max: base + 2, root: mod(root), q: 'dim' };
  });
  if (pos === 'open') return grips[0];
  return grips.sort((a, b) => Math.abs(a.base + 1 - +pos) - Math.abs(b.base + 1 - +pos))[0];
}

// The grip shown for a chord of the key.
export const gripFor = (ch, pos = 'open') => (ch.q === 'dim' ? dimVoicing(ch.root, pos) : pickVoicing(ch, pos));

function neckHtml(w, h, opts) {
  const box = { clientWidth: w, clientHeight: h, innerHTML: '' };
  fretboard(box, opts);
  return box.innerHTML;
}

export default {
  id: 'keys-chords',
  group: 'Chord Progressions',
  title: 'The Chords of a Key',
  blurb: 'Seven notes, seven chords, one family',
  mode: 'explore',
  history: false,
  defaults: { key: 0, pos: 'open', label: 'int' },

  controls: () => [
    { key: 'key', label: 'Key', type: 'select', options: KEYS.map(([n, pc]) => [pc, `${n} major`]) },
    { key: 'pos', label: 'Where on the neck', type: 'seg', options: [['open', 'Lowest'], [5, 'Fret 5'], [9, 'Fret 9']] },
    { key: 'label', label: 'Show on dots', type: 'seg', options: [['int', 'Intervals'], ['finger', 'Fingers'], ['note', 'Notes']] },
    { type: 'button', label: 'Hear the seven notes', act: 'scale' },
    { type: 'note', text: 'Tap a chord to hear it and see one way to play it. The coloured tags show which three notes of the key it uses. Tap any dot to hear that note.' },
  ],

  tips: [
    'The point of this lesson: chords are not random. Every key has seven notes, and each chord is three of those notes, skipping every other one.',
    'Pick a key, then tap each of the seven chords and listen to how they sound together.',
    'Chords 1, 4 and 5 are major. Chords 2, 3 and 6 are minor. That pattern is the same in every key.',
    'Play 1, 4, 5, 1 and you will hear the sound of a lot of songs.',
    'Change the key and play the same numbers. The names change, the sound of the progression does not.',
    'Chord 7 is diminished. It sounds tense and is rarely used on its own, so it is fine to skip for now.',
    'Show on dots can be switched to Fingers: 1 index, 2 middle, 3 ring, 4 little finger, 0 for an open string. It is a good starting fingering. If your instructor shows you another, use theirs.',
  ],

  build(s) {
    const key = mod(+s.key || 0);
    const kn = keyName(key);
    const chords = keyChords(key);
    const spell = i => spellIn(key, i);
    let sel = 0; // which of the seven chords is shown

    const grip = i => gripFor(chords[i], s.pos);
    const toneNames = i => [0, 2, 4].map(k => spell(i + k));

    return {
      length: 1,
      heading: `Key of ${kn} major: ${MAJ.map((_, i) => spell(i)).join(' ')}`,
      legend: [[COL.root, 'Root'], [COL.third, '3rd'], [COL.fifth, '5th'], ...(s.label === 'finger' ? [[null, FINGER_KEY]] : [])],
      now: () => null,
      strip: () => [],
      tap: midi => pluck(midi),
      draw(el) {
        const W = el.clientWidth || 680, H = el.clientHeight || 440;
        const introH = 22, cellsH = 100, gap = 8;
        const lowH = Math.max(160, H - introH - cellsH - gap * 2);
        const neckW = Math.round((W - gap) * 0.4);
        const ch = chords[sel], v = grip(sel), name = chordName(ch, key);
        const pcs = chordTones(ch), names = toneNames(sel);
        const fg = s.label === 'finger' ? gripFingers(v) : null;
        const dots = v.frets.map((f, st) => {
          if (f == null) return null;
          const pc = pcAt(st, f), iv = mod(pc - ch.root);
          return { s: st, f, color: iv === 6 ? COL.fifth : chordColor(iv), text: fg ? fg[st] : s.label === 'note' ? names[pcs.indexOf(pc)] : INT[iv] };
        }).filter(Boolean);
        const regions = v.shape === 'dim' ? [] : [{ from: v.min, to: v.max, label: `${v.shape} shape`, color: SHAPE_COL[v.shape] }];

        // The chosen chord is made of every other note of the key. Mark those three in the row.
        const part = i => ['root', '3rd', '5th'][[sel, (sel + 2) % 7, (sel + 4) % 7].indexOf(i)];
        const cells = chords.map((c, i) => `<button type="button" data-tool="deg" data-v="${i}" class="${i === sel ? 'on' : ''}">
          <i>${i + 1}</i><b>${chordName(c, key)}</b><em>${c.roman}</em>${part(i) ? `<span class="kc-${part(i)}">${part(i)}</span>` : '<span></span>'}</button>`).join('');

        const n = sel + 1;
        const kind = ch.q === 'dim' ? 'diminished' : ch.q === 'min' ? 'minor' : 'major';
        const why = ch.q === 'maj'
          ? `From ${names[0]} up to ${names[1]} is 4 frets. A 3rd that far from the root makes the chord major.`
          : ch.q === 'min'
            ? `From ${names[0]} up to ${names[1]} is only 3 frets. A 3rd that close to the root makes the chord minor. Chord ${n} is minor in every major key.`
            : `The 3rd is 3 frets up and the 5th is one fret short of normal. That makes it diminished, which sounds tense.`;
        const job = [
          'This is home. Songs in this key usually start or end here, and it feels settled.',
          'A softer minor chord that often leads on to chord 5.',
          'A minor chord that is used less often. It sits between home and chord 4.',
          'This one moves away from home. It sounds open and bright.',
          'This one pulls back toward home. Play 5 then 1 and it sounds like an ending.',
          `The darker home of the same seven notes. Songs that feel sad often sit here. Musicians call ${name} the relative minor of ${kn}.`,
          'Tense and unsettled. It is rare in songs, so it is fine to skip for now.',
        ][sel];
        const tryIt = [
          `Tap chords 1, 4, 5, 1 in the row above (${spell(0)}, ${spell(3)}, ${spell(4)}, ${spell(0)}). That is the sound of a great many songs.`,
          `Tap 2, then 5, then 1 and hear it walk home.`,
          `Tap 1, then 3, then 4 and hear it step away gently.`,
          `Tap 1, then 4, then back to 1.`,
          `Tap 5, then 1 and hear it arrive.`,
          `Tap 1, then 6. Same family of notes, darker mood.`,
          `Tap 7, then 1 to hear the tension let go.`,
        ][sel];

        el.innerHTML = `<div class="keys-chords" style="grid-template-rows:${introH}px ${cellsH}px ${lowH}px">
          <p class="keys-chords-intro">The key of ${kn} has seven notes. A chord built on each gives these seven. Tap one.</p>
          <div class="keys-chords-cells">${cells}</div>
          <div class="keys-chords-low" style="grid-template-columns:${neckW}px minmax(0,1fr)">
            <div class="keys-chords-neck">${neckHtml(neckW, lowH, { dots, regions, from: v.min, to: Math.max(v.max, v.min + 4) })}</div>
            <div class="keys-chords-text">
              <h2><b>${name}</b> chord ${n} of the key, written ${ch.roman}. It is ${kind}.</h2>
              <p><b>How it is built.</b> Start on ${names[0]} and take every other note of the key: ${names.join(', ')}. Those are its root, 3rd and 5th, marked in the row above.</p>
              <p><b>Why it is ${kind}.</b> ${why}</p>
              <p><b>What it does.</b> ${job}</p>
              <p><b>Try this.</b> ${tryIt}</p>
            </div>
          </div></div>`;
      },
      act(name, value) {
        if (name === 'deg') {
          sel = Math.max(0, Math.min(6, +value || 0));
          strum(voicingMidis(grip(sel)));
          return;
        }
        if (name === 'scale') {
          const low = 48 + key;
          [...MAJ, 12].forEach((iv, i) => pluck(low + iv, audioTime() + i * 0.36));
        }
        return false;
      },
    };
  },
};
