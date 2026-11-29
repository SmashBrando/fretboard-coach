// History: every run of one drill, charted over time. Also backup.

import { fmtDuration, toolStats } from '../core/stats.js';
import { data, deleteRun, exportBackup, importBackup, updateRun } from '../core/store.js';
import { allTools, headline, toolById } from '../tools/index.js';
import { historyChart } from '../ui/chart.js';
import { esc, toast } from '../ui/dom.js';

export function history(root, toolId) {
  const list = allTools();
  const tool = toolById(toolId ? decodeURIComponent(toolId) : '') || list[0];
  const isSong = tool.id.startsWith('song:');
  const practise = isSong ? `#/song/${tool.id.slice(5)}` : `#/tool/${tool.id}`;
  const big = r => { const h = headline(tool, r); return esc(`${h.num} ${h.unit}`); };

  function draw() {
    const st = toolStats(data.log, tool.id);
    const when = t => new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    root.innerHTML = `
    <div class="history">
      <header class="bar">
        <a class="navlink" href="#/">Home</a>
        <h1>History</h1>
        <select id="pick" aria-label="Drill">${list.map(t => `<option value="${esc(t.id)}" ${t.id === tool.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select>
        <span class="spacer"></span>
        <button type="button" class="navlink" data-act="export">Save a backup</button>
        <label class="navlink">Load a backup<input type="file" id="file" accept="application/json,.json" hidden></label>
        <a class="navlink strong" href="${practise}">Practise this</a>
      </header>
      <section class="chartpane">
        <div class="facts">
          <div><b>${st.best ? esc(headline(tool, st.best).num) : '–'}</b><span>Best ${st.best ? esc(headline(tool, st.best).unit) : ''}${st.best ? `<br>${esc(st.best.label)}` : ''}</span></div>
          <div><b>${st.count}</b><span>Runs logged</span></div>
          <div><b>${Math.round(st.seconds / 60)}</b><span>Minutes in total</span></div>
        </div>
        <div class="chart" id="chart"></div>
        <p class="chartkey">${st.count ? `Charted in ${tool.paceUnit || 'BPM'}. <i class="k clean"></i> Clean <i class="k"></i> Not clean or not rated` : ''}</p>
      </section>
      <section class="runs">
        <h2>Runs, newest first</h2>
        ${st.count ? `<ol>${[...st.runs].reverse().map(r => `
          <li>
            <div class="run-main"><b>${big(r)}</b><span>${esc(r.label)}</span><span class="muted">${when(r.at)}, ${fmtDuration(r.seconds)}</span></div>
            <div class="seg small" role="group">
              <button type="button" data-rate="${esc(r.id)}" data-v="true" aria-pressed="${r.clean === true}">Clean</button>
              <button type="button" data-rate="${esc(r.id)}" data-v="false" aria-pressed="${r.clean === false}">Not yet</button>
            </div>
            <button type="button" class="x" data-del="${esc(r.id)}" aria-label="Delete this run">&times;</button>
          </li>`).join('')}</ol>` : '<p class="empty">Nothing logged yet. Results show up here after you use it.</p>'}
      </section>
    </div>`;
    const c = root.querySelector('#chart');
    c.innerHTML = st.count ? historyChart(st.runs, c.clientWidth, c.clientHeight, tool.paceUnit || 'BPM') : '<p class="empty">Your speed over time will be drawn here.</p>';
  }

  root.onclick = async e => {
    const t = e.target.closest('[data-rate],[data-del],[data-act]');
    if (!t) return;
    if (t.dataset.rate) { updateRun(t.dataset.rate, { clean: t.dataset.v === 'true' }); draw(); }
    else if (t.dataset.del) { deleteRun(t.dataset.del); toast('Run deleted.'); draw(); }
    else if (t.dataset.act === 'export') {
      const url = URL.createObjectURL(new Blob([exportBackup()], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `fretboard-coach-backup-${new Date().toISOString().slice(0, 10)}.json` });
      a.click();
      URL.revokeObjectURL(url);
    }
  };
  root.onchange = async e => {
    if (e.target.id === 'pick') location.hash = `#/history/${encodeURIComponent(e.target.value)}`;
    if (e.target.id === 'file' && e.target.files[0]) {
      try { const n = await importBackup(await e.target.files[0].text()); toast(n ? `Added ${n} items from the backup.` : 'Everything in that backup is already here.'); draw(); }
      catch (err) { toast(err.message || 'That file could not be read.'); }
    }
  };

  draw();
  return () => { root.onclick = null; root.onchange = null; };
}
