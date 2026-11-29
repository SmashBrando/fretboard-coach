// Turns a saved song into a tool object, so songs get settings, logging and
// history like any drill. Text tabs are full timed tools that run on the stage.
// Guitar Pro songs are played by src/shell/song.js; here they only need the
// fields that home and history read.

import { pluck, strum } from '../core/audio.js';
import { parseTab } from '../core/texttab.js';
import { COL, MAXF, OPEN, STR_NAME, STR_SHORT } from '../core/theory.js';
import { fretboard } from '../ui/fretboard.js';

const parsed = new Map();
function tabOf(song) {
  const hit = parsed.get(song.id);
  if (hit && hit.text === song.text) return hit.tab;
  const tab = parseTab(song.text);
  parsed.set(song.id, { text: song.text, tab });
  return tab;
}

const TECH = { h: 'hammer on', p: 'pull off', '/': 'slide up', '\\': 'slide down', b: 'bend', '~': 'vibrato' };

export function songTool(song) {
  const base = { id: `song:${song.id}`, group: 'Songs', title: song.title, blurb: song.artist || (song.format === 'gp' ? 'Guitar Pro file' : 'Text tab') };
  if (song.format !== 'text') {
    return { ...base, paceUnit: 'percent of full speed', headline: run => ({ num: run.pace, unit: '% speed' }), defaults: { track: -1, speed: 75, fromBar: 1, toBar: 0, countIn: true, click: true } };
  }

  const bars = () => tabOf(song).bars;
  const barOpts = () => Array.from({ length: bars() }, (_, i) => [i + 1, `Bar ${i + 1}`]);
  return {
    ...base,
    paceUnit: 'notes per minute',
    defaults: { subdiv: 1, fromBar: 1, toBar: 0 },
    subdiv: s => s.subdiv,
    pace: (s, bpm) => bpm * s.subdiv,
    describe: s => `${s.fromBar > 1 || (s.toBar && s.toBar < bars()) ? `Bars ${s.fromBar} to ${s.toBar || bars()}` : 'Whole tab'}, ${s.subdiv} per click`,
    controls: () => [
      ...(bars() > 1 ? [
        { key: 'fromBar', label: 'Start at', type: 'select', options: barOpts() },
        { key: 'toBar', label: 'Loop back after', type: 'select', options: [[0, 'The last bar'], ...barOpts()] },
      ] : []),
      { key: 'subdiv', label: 'Notes per click', type: 'seg', options: [[1, '1'], [2, '2'], [4, '4']] },
      { key: 'sound', label: 'Play the notes', type: 'toggle' },
    ],
    tips: [
      'A text tab has no rhythm in it, so the app plays one column of the tab on each click (or 2 or 4 per click). Use it to learn where the notes are, then play the real rhythm by ear.',
      'Pick a start bar and an end bar to loop one section.',
      'Gold dots are the notes to play now. Faded dots are what comes next.',
    ],
    build(s) {
      const tab = tabOf(song);
      const from = Math.max(1, +s.fromBar || 1);
      const to = +s.toBar && +s.toBar >= from ? +s.toBar : tab.bars;
      let steps = tab.steps.filter(st => st.bar + 1 >= from && st.bar + 1 <= to);
      if (!steps.length) steps = tab.steps;
      const frets = steps.flatMap(st => st.notes.map(n => n.f));
      const fretted = frets.filter(f => f > 0);
      const lo = fretted.length ? Math.min(...fretted) : 0;
      const hi = fretted.length ? Math.max(...fretted) : 3;
      const range = frets.includes(0) || lo <= 2 ? { from: 0, to: Math.max(hi + 1, 4) } : { from: lo - 1, to: hi + 1 };
      const view = range.to - range.from > 11 ? {} : range;
      const midis = st => st.notes.map(n => OPEN[n.s] + n.f);
      return {
        length: steps.length,
        stepOn: 'tick',
        heading: `${steps.length} steps, ${to - from + 1} ${to - from ? 'bars' : 'bar'}`,
        legend: [['ring', 'Play now'], [COL.other, 'Coming next']],
        sound(i, ev) {
          if (!s.sound) return;
          const m = midis(steps[i]);
          if (m.length > 1) strum(m, ev.time); else pluck(m[0], ev.time);
        },
        tap: midi => pluck(midi),
        draw(el, i, live) {
          const cur = steps[i], next = steps[(i + 1) % steps.length];
          const dots = [];
          if (steps.length > 1) next.notes.forEach(n => { if (n.f <= MAXF) dots.push({ s: n.s, f: n.f, text: n.f, color: COL.other, op: 0.4, small: true }); });
          cur.notes.forEach(n => { if (n.f <= MAXF) dots.push({ s: n.s, f: n.f, text: n.f, color: COL.ring, big: live }); });
          fretboard(el, { dots, ...view });
        },
        now(i) {
          const st = steps[i];
          const tech = [...new Set(st.notes.map(n => TECH[n.tech]).filter(Boolean))].join(', ');
          const where = `Bar ${st.bar + 1} of ${tab.bars}${tech ? `, ${tech}` : ''}`;
          if (st.notes.length === 1) {
            const n = st.notes[0];
            return { big: `${STR_SHORT[n.s]} ${n.f}`, line: `${STR_NAME[n.s]} string, ${n.f === 0 ? 'open' : `fret ${n.f}`}`, sub: where };
          }
          const grid = [0, 1, 2, 3, 4, 5].map(k => { const n = st.notes.find(x => x.s === k); return n ? n.f : 'x'; });
          return { big: grid.join(grid.some(f => f > 9) ? ' ' : ''), line: `${st.notes.length} strings together, low E on the left`, sub: where };
        },
        strip(i) {
          const start = Math.max(0, Math.min(i - 3, steps.length - 12));
          return steps.slice(start, start + 12).map((st, k) => ({
            top: st.notes.length === 1 ? STR_SHORT[st.notes[0].s] : 'chord',
            main: st.notes.length === 1 ? st.notes[0].f : st.notes.length,
            on: start + k === i,
            step: start + k,
          }));
        },
      };
    },
  };
}
