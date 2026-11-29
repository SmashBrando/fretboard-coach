// Phrase prompts: a strummed backing, the scale with the chord notes ringed,
// and every 2 or 4 bars one instruction for how to shape the next phrase.
//
// One step is one bar, so the stage calls sound (the backing strum) and draw
// (the chord's target notes) every bar. Prompts are spread over groups of
// `bars` steps. The loop length comes from promptPlan, so step i alone says
// which chord and which prompt are showing.

import './phrase-prompts.css';
import { pluck } from '../core/audio.js';
import { neckHtml } from '../core/lead.js';
import { PROMPTS, SOLO_DEFAULTS, promptAt, promptOrder, promptPlan, soloContext, soloControls, soloLegend, soloNeck, strumChord } from '../core/solo.js';

const barsOf = s => (+s.bars === 4 ? 4 : 2);

export default {
  id: 'phrase-prompts',
  track: 'time', // improvising is logged as practice minutes, with no "was it clean" question
  group: 'Solo',
  title: 'Phrase prompts',
  blurb: 'One idea at a time for shaping a solo',
  paceUnit: 'BPM',
  defaults: { ...SOLO_DEFAULTS, bars: 2 },
  subdiv: () => 1,
  pace: (s, bpm) => bpm,
  describe: s => `${soloContext(s).describe}, new prompt every ${barsOf(s)} bars`,

  controls: s => [
    ...soloControls(s),
    { key: 'bars', label: 'New prompt every', type: 'seg', options: [[2, '2 bars'], [4, '4 bars']] },
    { key: 'sound', label: 'Strum the chords', type: 'toggle' },
  ],

  tips: [
    'Each prompt is one thing to try in your next phrase. Everything else is up to you.',
    'Ringed notes belong to the chord playing now. They are the safe places to land.',
    'Short phrases with gaps sound better than a stream of notes. Breathe between them.',
    'If a prompt is too hard right now, just play one ringed note per bar until the next one.',
    'The prompts come in a new order every time you press Start.',
  ],

  build(s) {
    const ctx = soloContext(s);
    const { chords } = ctx;
    const bars = barsOf(s);
    const { length } = promptPlan(chords.length, bars);
    const chordAt = i => chords[i % chords.length];
    let order = promptOrder(Math.floor(Math.random() * 2 ** 32));
    let wasLive = false;

    return {
      length,
      stepOn: 'bar',
      barsPerStep: 1,
      heading: `Key of ${ctx.describe}. ${ctx.scaleName}`,
      legend: soloLegend(ctx, 'all'),
      sound: (i, ev) => { if (s.sound) strumChord(chordAt(i), ev.time); },
      tap: midi => pluck(midi),
      draw(el, i, live) {
        // A fresh shuffle at the start of each run. It then stays put until the run ends.
        if (live && !wasLive) order = promptOrder(Math.floor(Math.random() * 2 ** 32));
        wasLive = live;
        const W = el.clientWidth || 800, H = el.clientHeight || 300;
        const say = PROMPTS[promptAt(order, i, bars)];
        const next = PROMPTS[promptAt(order, (i + bars) % length, bars)];
        const cardH = Math.round(live ? Math.max(110, Math.min(170, H * 0.3)) : 78);
        const size = Math.floor(Math.min(cardH * (live ? 0.46 : 0.4), (W - 40) / (say.length * 0.5)));
        el.innerHTML = `<div class="phrase-prompts-card" style="height:${cardH}px">
          <p class="phrase-prompts-say" style="font-size:${size}px">${say}</p>
          <p class="phrase-prompts-meta">Bar ${(i % bars) + 1} of ${bars}. Next: ${next}</p>
        </div>${neckHtml(W, H - cardH - 8, soloNeck(ctx, chordAt(i), 'all', live))}`;
      },
      now(i) {
        const c = chordAt(i), next = chordAt(i + 1);
        return { big: c.name, line: `Aim for: ${c.toneNames.join(', ')}`, sub: `Next chord: ${next.name}` };
      },
      strip: () => [],
    };
  },
};
