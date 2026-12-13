// Terms: every guitar term a beginner or intermediate player meets, each with a short plain definition.

import { AREAS, TERMS } from '../core/glossary.js';
import { appSettings, setApp } from '../core/store.js';
import { titleCase } from '../ui/dom.js';
import { launchers } from './widgets.js';

export function words(root) {
  let area = appSettings().wordsArea || 0;
  const draw = () => {
    root.innerHTML = `
    <div class="words">
      <header class="bar">
        <a class="navlink" href="#/">Home</a>
        <h1>Guitar Terms</h1>
        <span class="spacer"></span>
        ${launchers()}
      </header>
      <nav class="words-tabs" role="group" aria-label="Topics">
        ${AREAS.map((a, i) => `<button type="button" data-area="${i}" aria-pressed="${i === area}">${a}</button>`).join('')}
      </nav>
      <dl class="words-list">${TERMS.filter(t => t.area === area).map(t => `<div><dt>${titleCase(t.term)}</dt><dd>${t.text}</dd></div>`).join('')}</dl>
    </div>`;
  };
  root.onclick = e => {
    const t = e.target.closest('[data-area]');
    if (!t) return;
    area = +t.dataset.area;
    setApp({ wordsArea: area });
    draw();
  };
  draw();
  return () => { root.onclick = null; };
}
