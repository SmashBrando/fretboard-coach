// Techniques: hammer-ons, pull-offs, slides, bends, vibrato and palm muting.
// Each has a short explanation and one plain finger exercise on the clock.
// The exercises are invented finger patterns, not taken from any song.

import './techniques.css';
import { audioTime, chuck, pluck } from '../core/audio.js';
import { TECHNIQUES, TECH_FRETS, neckHtml, techniqueOptions, techniqueSteps } from '../core/lead.js';
import { COL, STR_NAME, STR_SHORT } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const ABOUT_H = 98; // height of the explanation block in setup, including the gap under it
const techOf = s => TECHNIQUES[s.technique] || TECHNIQUES.hammer;
const perClick = s => (techOf(s).slow ? 1 : +s.subdiv || 1);

export default {
  id: 'techniques',
  group: 'Lead',
  title: 'Techniques',
  blurb: 'Hammer-ons, pull-offs, slides, bends, vibrato, palm muting',
  paceUnit: 'notes per minute',
  defaults: { technique: 'hammer', fret: 5, string: 3, subdiv: 1 },
  subdiv: perClick,
  pace: (s, bpm) => bpm * perClick(s),
  describe: s => `${techOf(s).name}, ${STR_SHORT[+s.string] ?? 'G'} string, fret ${s.fret}`,

  controls: s => [
    { key: 'technique', label: 'Technique', type: 'select', options: techniqueOptions() },
    { key: 'fret', label: 'First finger at', type: 'select', options: TECH_FRETS.map(f => [f, `Fret ${f}`]) },
    { key: 'string', label: 'String', type: 'seg', options: STR_SHORT.map((n, i) => [i, n]) },
    ...(techOf(s).slow ? [] : [{ key: 'subdiv', label: 'Notes per click', type: 'seg', options: [[1, '1'], [2, '2']] }]),
    { key: 'sound', label: 'Play the notes', type: 'toggle' },
  ],

  tips: [
    'Numbers on the dots are fingers: 1 index, 2 middle, 3 ring, 4 pinky. One finger per fret.',
    'Letters are the move: h hammer on, p pull off, / slide up, \\ slide down, b bend, ~ vibrato, PM palm mute.',
    'Go slowly. The aim is two notes that are equally loud, not speed.',
    'For bends, the app plays the note you are bending up to. Stop pushing when yours matches it.',
    'Bends and vibrato are easiest on the G, B and high e strings. Palm muting suits the low strings.',
    'These are plain finger patterns to build the movement. Once it works, try it inside a scale position.',
  ],

  build(s) {
    const ex = techniqueSteps(s.technique, s.fret, s.string);
    const { steps, tech } = ex;
    const about = `<div class="techniques-about"><p><b>${tech.name}.</b> ${tech.about}</p></div>`;

    return {
      length: steps.length,
      stepOn: 'tick',
      heading: `${tech.name} on the ${STR_NAME[ex.string]} string`,
      legend: [['ring', 'Play this one'], [COL.other, 'Fingers ready on these frets']],
      sound(i, ev) {
        if (!s.sound) return;
        const beat = 60 / (ev.bpm || s.bpm || 70);
        const t = ev.time ?? audioTime();
        for (const p of steps[i].plays) {
          pluck(p.midi, t + p.beats * beat, p.vol);
          if (p.muted) chuck(t + p.beats * beat, 0.08);
        }
      },
      tap: midi => pluck(midi),
      draw(el, i, live) {
        const st = steps[i];
        const dots = ex.frets
          .filter(x => x.f !== st.f && x.f !== st.also?.f)
          .map(x => ({ s: ex.string, f: x.f, text: x.text, color: COL.other, small: true, op: 0.55 }));
        if (st.also) dots.push({ s: ex.string, f: st.also.f, text: st.also.mark, color: COL.other });
        dots.push({ s: ex.string, f: st.f, text: st.mark, color: COL.ring, ring: true, big: live });
        const opts = {
          dots,
          regions: [{ from: ex.lo, to: ex.hi, label: '', color: COL.ring }],
          ...(live ? { from: ex.lo - 1, to: ex.hi + 1 } : {}),
        };
        if (live) fretboard(el, opts);
        else el.innerHTML = about + neckHtml(el.clientWidth || 800, (el.clientHeight || 300) - ABOUT_H, opts);
      },
      now(i) {
        const st = steps[i];
        return { big: st.big, line: st.line, sub: tech.tip };
      },
      strip(i) {
        return steps.map((st, k) => ({ top: `fret ${st.f}`, main: st.mark, on: k === i, step: k }));
      },
    };
  },
};
