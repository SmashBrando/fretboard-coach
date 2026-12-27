// Home: one card per thing you can open. An area card (CAGED, Scales, Chord
// Progressions) opens that area's page, which lists its numbered steps in the order to
// learn them. The other cards open their screen directly. The metronome and tuner (floating
// panels, shell/widgets.js) and the terms are in the top bar so they are one tap away. Empty grid places are left for later.

import { GROUPS, tools } from '../tools/index.js';
import { appSettings, setApp } from '../core/store.js';
import { esc } from '../ui/dom.js';
import { launchers } from './widgets.js';

const unitOf = id => GROUPS.find(g => g.id === id)?.unit;
// An area has at most four steps. A list (Exercises) shows everything in it.
const stepsOf = id => tools.filter(t => t.group === id).slice(0, unitOf(id) ? undefined : 4);
// More than 8 tiles: four smaller rows. More than 16: the tiles scroll inside their own box.
// Five (Pentatonic Shapes), nine or ten (one level of solos) or 17 to 25 (all of them): rows of
// five, read left to right. Past 20 there are five rows, a little smaller.
const fives = n => n > 16 && n <= 25;
const rowsClass = n => `steps-row${n === 5 || n === 9 || n === 10 || fives(n) ? ' five' : ''}${fives(n) ? ' four' : ''}${n > 20 && fives(n) ? ' small' : ''}${n > 10 && !fives(n) ? ' many' : ''}${n > 25 ? ' more' : ''}`;
export const areaHref = id => `#/area/${encodeURIComponent(id)}`;

const EXTRAS = [
  ['Chords', '#/tool/chord-finder', 'Look up any chord'],
  ['Backing Tracks', '#/tool/backing-tracks', 'Play along with a band'],
];

export function home(root) {
  const card = (title, href, sub) => `<a class="card" href="${href}"><h2>${esc(title)}</h2><p>${esc(sub)}</p></a>`;
  root.innerHTML = `
  <div class="home">
    <header class="bar">
      <h1 class="brand">Fretboard Coach</h1>
      <span class="spacer"></span>
      ${launchers()}
      <a class="navlink" href="#/terms">Terms</a>
    </header>
    <div class="cards">
      ${GROUPS.map(g => card(g.id, areaHref(g.id), `${stepsOf(g.id).length} ${g.unit || 'step'}${stepsOf(g.id).length === 1 ? '' : 's'}`)).join('')}
      ${EXTRAS.map(e => card(...e)).join('')}
    </div>
  </div>`;
  return () => {};
}

// One area: its steps, left to right in the order to learn them.
export function area(root, id) {
  const g = GROUPS.find(x => x.id === id);
  if (!g) return home(root);
  // A list whose tools have a level can be cut down to one level. The numbers stay the same.
  const all = stepsOf(g.id).map((t, i) => ({ t, i })), levels = [...new Set(all.map(x => x.t.level).filter(Boolean))];
  const saved = appSettings().level, level = levels.includes(saved) ? saved : 'All';
  const shown = all.filter(x => level === 'All' || x.t.level === level);
  const filter = levels.length ? `<div class="seg small levels" role="group" aria-label="Level">${['All', ...levels].map(l => `<button data-level="${esc(l)}" aria-pressed="${l === level}">${esc(l)}</button>`).join('')}</div>` : '';
  root.innerHTML = `
  <div class="home">
    <header class="bar"><a class="navlink" href="#/">Back</a><h1>${esc(g.id)}</h1>${filter}<span class="spacer"></span>${launchers()}</header>
    <div class="${rowsClass(shown.length)}">${shown.map(({ t, i }) => `<a class="tile" href="#/tool/${encodeURIComponent(t.id)}">
      <span class="tile-step">${g.unit ? i + 1 : `Step ${i + 1}`}</span>
      <h3>${esc(t.title)}</h3>
      <p class="tile-blurb">${esc(t.blurb || '')}</p>
    </a>`).join('')}</div>
  </div>`;
  root.querySelectorAll('[data-level]').forEach(b => { b.onclick = () => { setApp({ level: b.dataset.level }); area(root, id); root.querySelector(`[data-level="${b.dataset.level}"]`)?.focus(); }; });
  return () => {};
}
