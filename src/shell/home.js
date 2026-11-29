// Home: pick a group on the left, see its tools on the right.
// Above that: minutes this week and the latest lesson note.

import { fmtAgo, streak, toolStats, weekMinutes } from '../core/stats.js';
import { appSettings, data, setApp } from '../core/store.js';
import { GROUPS, headline, tools } from '../tools/index.js';
import { songTool } from '../tools/song-tool.js';
import { sparkline } from '../ui/chart.js';
import { esc } from '../ui/dom.js';
import { addSongFromFile, addSongFromText } from './songs.js';

export function home(root, groupId) {
  const group = GROUPS.find(g => g.id === groupId) || GROUPS.find(g => g.id === appSettings().group) || GROUPS[0];
  if (appSettings().group !== group.id) setApp({ group: group.id });

  const week = weekMinutes(data.log);
  const total = week.reduce((a, d) => a + d.minutes, 0);
  const peak = Math.max(10, ...week.map(d => d.minutes));
  const days = streak(data.log);
  const note = data.notes[0];

  const tile = (t, href) => {
    const st = toolStats(data.log, t.id);
    const clean = st.runs.filter(r => r.clean === true);
    const shown = st.best || st.last;
    const h = shown ? headline(t, shown) : null;
    const trend = st.trend > 0 ? '<span class="trend up">Up on last time</span>' : st.trend < 0 ? '<span class="trend down">Down on last time</span>' : '';
    return `<a class="tile" href="${href}">
      <h3>${esc(t.title)}</h3>
      <p class="tile-blurb">${esc(t.blurb || '')}</p>
      <div class="tile-num">${h ? `<b>${esc(h.num)}</b><span>${esc(h.unit)}<br>${st.best && !t.track ? 'best' : 'last time'}</span>` : ''}</div>
      <div class="tile-spark">${clean.length > 1 ? sparkline(clean.slice(-12).map(r => ({ v: r.pace })), 220, 32) : ''}</div>
      <p class="tile-foot"><span>${t.history === false ? '' : fmtAgo(st.daysSince)}</span>${trend}</p>
    </a>`;
  };

  const tiles = group.id === 'Songs'
    ? data.songs.map(s => tile(songTool(s), `#/song/${s.id}`)).join('') + `
      <div class="tile add">
        <h3>Add a song</h3>
        <p class="tile-blurb">Guitar Pro files (.gp, .gp3, .gp4, .gp5, .gpx) or a text tab (.txt). They stay on this device.</p>
        <label class="navlink strong">Choose a file<input type="file" id="songFile" accept=".gp,.gp3,.gp4,.gp5,.gpx,.gp7,.txt,text/plain" hidden></label>
        <button type="button" class="navlink" popovertarget="paste">Paste a text tab</button>
      </div>`
    : tools.filter(t => t.group === group.id).map(t => tile(t, `#/tool/${t.id}`)).join('');

  root.innerHTML = `
  <div class="home">
    <header class="bar">
      <h1 class="brand">Fretboard Coach</h1>
      <p class="heading">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <a class="navlink strong" href="#/metronome">Metronome</a>
      <a class="navlink" href="#/tool/tuner">Tuner</a>
      <a class="navlink" href="#/words">Words</a>
      <a class="navlink" href="#/notes">Notes</a>
      <a class="navlink" href="#/history">History</a>
      <a class="navlink icon" href="https://github.com/SmashBrando/fretboard-coach/issues" target="_blank" rel="noopener" aria-label="Feedback and issues on GitHub" title="Feedback and issues on GitHub">
        <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
      </a>
    </header>
    <section class="summary">
      <div class="week">
        <div><h2>This week</h2><p class="week-total"><b>${Math.round(total)}</b> min${days > 1 ? `<br>${days} days in a row` : ''}</p></div>
        <div class="week-bars">${week.map(d => `<div class="${d.today ? 'today' : ''}"><i style="height:${Math.round((d.minutes / peak) * 100)}%"></i><span>${d.label}</span></div>`).join('')}</div>
      </div>
      <a class="lesson" href="#/notes">
        <h2>${note ? `From your lesson on ${fmtDate(note.date)}` : 'Lesson notes'}</h2>
        <p>${note ? esc(note.text.slice(0, 300)) : 'Nothing written yet. After a lesson, put your instructor\'s notes and feedback here so they are in front of you when you practise.'}</p>
      </a>
    </section>
    <nav class="groups" aria-label="Practice areas">
      ${GROUPS.map(g => `<a href="#/g/${g.id}" class="${g.id === group.id ? 'on' : ''}" ${g.id === group.id ? 'aria-current="page"' : ''}>${g.id}</a>`).join('')}
    </nav>
    <section class="group">
      <p class="group-blurb">${group.blurb}</p>
      <div class="tiles">${tiles || '<p class="empty">Nothing here yet.</p>'}</div>
    </section>
    ${data.durable ? '' : '<p class="warn home-warn">Saving is not available in this browser window, so nothing will be kept.</p>'}
    <div id="paste" popover class="tips paste">
      <h2>Paste a text tab</h2>
      <input type="text" id="pasteTitle" placeholder="Song title" aria-label="Song title">
      <textarea id="pasteText" placeholder="e|-----0-----|&#10;B|---1---1---|&#10;G|-0-------0-|&#10;D|-----------|&#10;A|-----------|&#10;E|-----------|" aria-label="Tab text"></textarea>
      <button type="button" class="navlink strong" data-act="paste">Save song</button>
    </div>
  </div>`;

  root.onchange = async e => {
    if (e.target.id !== 'songFile' || !e.target.files[0]) return;
    const song = await addSongFromFile(e.target.files[0]);
    if (song) location.hash = `#/song/${song.id}`;
  };
  root.onclick = e => {
    if (e.target.closest('[data-act="paste"]')) {
      const song = addSongFromText(root.querySelector('#pasteTitle').value, root.querySelector('#pasteText').value);
      if (song) location.hash = `#/song/${song.id}`;
    }
  };
  return () => { root.onchange = null; root.onclick = null; };
}

export const fmtDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
