// Strumming patterns: a bar of eighth notes, counted "1 & 2 & 3 & 4 &".
// Each slot is a down, an up, a miss (the hand moves but does not hit) or a muted strum.

import './strumming.css';
import { chuck, strum } from '../core/audio.js';
import { OPEN_CHORDS, STRUM_COUNTS, STRUM_PRESETS, cycleSlot, namedChord, strumPattern, strumStroke, strumText } from '../core/rhythm.js';
import { voicingMidis } from '../core/theory.js';

const presetName = s => (STRUM_PRESETS.find(p => p.id === s.preset) || { name: 'My pattern' }).name;

// One arrow, drawn pointing down. Up is the same arrow turned over.
const ARROW = '<path d="M30 8V86M9 60 30 90 51 60" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>';
const CROSS = '<path d="M11 26 49 74M49 26 11 74" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"/>';
const glyph = st => `<svg viewBox="0 0 60 100" aria-hidden="true">${st.kind === 'mute' ? CROSS : `<g ${st.dir === 'up' ? 'transform="rotate(180 30 50)"' : ''}>${ARROW}</g>`}</svg>`;

export default {
  id: 'strumming',
  group: 'Chords',
  title: 'Strumming patterns',
  blurb: 'Downs, ups, misses and mutes in time',
  paceUnit: 'BPM',
  defaults: { preset: 'downs', custom: 'D-DU-UDU', chord: 'G' },
  subdiv: () => 2,
  pace: (s, bpm) => bpm,
  describe: s => `${presetName(s)} (${strumText(strumPattern(s))}), ${namedChord(s.chord).name} chord`,

  controls: () => [
    { key: 'preset', label: 'Pattern', type: 'select', options: [...STRUM_PRESETS.map(p => [p.id, p.name]), ['custom', 'My pattern']] },
    { key: 'chord', label: 'Chord to strum', type: 'select', options: OPEN_CHORDS.map(c => [c.name, c.name]) },
    { key: 'sound', label: 'Play the strums', type: 'toggle' },
    { type: 'note', text: 'Tap any slot to change it. Your changes are saved as "My pattern".' },
  ],

  tips: [
    'Keep your strumming hand moving down and up the whole time, like a pendulum: down on the numbers, up on the "&"s.',
    'A miss means the hand still moves but passes the strings without touching them. Faded arrows are misses.',
    'For a muted strum (the X), let the side of your strumming hand land on the strings as you strum, so they are stopped as they are hit. You should hear a short click with no note in it.',
    'Count out loud: "1 and 2 and 3 and 4 and".',
    'Start around 60 BPM. Mute all the strings and get the hand right first, then add the chord.',
  ],

  build(s, api) {
    const slots = strumPattern(s);
    const strokes = slots.split('').map(strumStroke);
    const chord = namedChord(s.chord);
    const midis = voicingMidis(chord.v);
    return {
      length: 8,
      stepOn: 'tick',
      heading: `${presetName(s)}, ${chord.name} chord`,
      now: () => null,
      strip: () => [],
      sound(i, ev) {
        if (!s.sound) return;
        const st = strokes[i % 8];
        const onBeat = i % 2 === 0;
        if (st.kind === 'down') strum(midis, ev.time, onBeat ? 0.22 : 0.17);
        else if (st.kind === 'up') strum(midis.slice(-4), ev.time, 0.15, true);
        else if (st.kind === 'mute') chuck(ev.time, onBeat ? 0.2 : 0.15);
      },
      act(name, value) {
        if (name !== 'slot') return false;
        const next = cycleSlot(slots, +value);
        // Each set rebuilds and redraws, so the stage does not need to draw again.
        api.set('custom', next);
        if (s.preset !== 'custom') api.set('preset', 'custom');
        return false;
      },
      draw(el, i, live) {
        const W = el.clientWidth || 680, H = el.clientHeight || 440;
        const head = live ? 130 : 64;
        const arrow = Math.round(Math.max(48, Math.min((W / 8 - 10) * 1.25, (H - head) * 0.5, 200)));
        const cur = strokes[i % 8];
        const top = live
          ? `<b class="strumming-word strumming-${cur.kind}">${cur.word}</b><span>${chord.name} chord</span>`
          : '<span>Tap a slot to change it: down, up, miss or mute.</span>';
        el.innerHTML = `<div class="strumming" style="--strumming-a:${arrow}px">
          <p class="strumming-head">${top}</p>
          <div class="strumming-row">${strokes.map((st, k) =>
            `<button type="button" class="strumming-slot strumming-${st.kind}${k % 2 === 0 ? ' strumming-beat' : ''}${live && k === i % 8 ? ' on' : ''}" data-tool="slot" data-v="${k}" aria-label="${STRUM_COUNTS[k] === '&' ? 'and' : `Beat ${STRUM_COUNTS[k]}`}: ${st.word}">${glyph(st)}<span class="strumming-count">${STRUM_COUNTS[k]}</span><span class="strumming-name">${st.word}</span></button>`).join('')}</div>
        </div>`;
      },
    };
  },
};
