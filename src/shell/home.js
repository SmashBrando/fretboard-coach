// Home: the areas, top to bottom, each a row of numbered steps in the order to learn them.
// Nothing else: the metronome, the tuner and the list of terms are in the top bar.

import { GROUPS, tools } from '../tools/index.js';
import { esc } from '../ui/dom.js';

export function home(root) {
  const area = g => {
    const steps = tools.filter(t => t.group === g.id).slice(0, 4);
    return `<section class="area">
      <h2>${esc(g.id)} <span>${esc(g.blurb)}</span></h2>
      <div class="steps-row">${steps.map((t, i) => `<a class="tile" href="#/tool/${encodeURIComponent(t.id)}">
        <span class="tile-step">Step ${i + 1}</span>
        <h3>${esc(t.title)}</h3>
        <p class="tile-blurb">${esc(t.blurb || '')}</p>
      </a>`).join('')}</div>
    </section>`;
  };

  root.innerHTML = `
  <div class="home">
    <header class="bar">
      <h1 class="brand">Fretboard Coach</h1>
      <p class="heading">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <a class="navlink strong" href="#/metronome">Metronome</a>
      <a class="navlink" href="#/tool/tuner">Tuner</a>
      <a class="navlink" href="#/terms">Terms</a>
    </header>
    <div class="areas">${GROUPS.map(area).join('')}</div>
  </div>`;

  return () => {};
}
