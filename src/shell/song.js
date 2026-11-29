// One song. Text tabs run on the normal practice stage. Guitar Pro files get
// their own player here, built on alphaTab: pick a part, slow it down, loop
// a section, play along. Runs are logged like any drill, with speed as the
// number that is tracked.

import { fmtDuration, toolStats } from '../core/stats.js';
import { addRun, data, deleteRun, deleteSong, saveSong, setTool, toolSettings, updateRun } from '../core/store.js';
import { COL, MAXF } from '../core/theory.js';
import { songTool } from '../tools/song-tool.js';
import { esc, parse, seg, select, toast, toggle } from '../ui/dom.js';
import { fretboard } from '../ui/fretboard.js';
import { stage } from './stage.js';

const MIN_SECONDS = 10;
const BACK = '#/g/Songs';

export function song(root, id) {
  const sg = data.songs.find(x => x.id === id);
  if (!sg) { location.hash = BACK; return null; }
  const leave = sg.format === 'text'
    ? stage(root, songTool(sg), { back: BACK, extraLinks: menuButton })
    : gpPlayer(root, sg);
  const offMenu = songMenu(root, sg);
  return () => { offMenu(); if (leave) leave(); };
}

/* ---------- rename and delete, shared by both kinds of song ---------- */

const menuButton = '<button type="button" class="navlink" popovertarget="songMenu">Rename or delete</button>';

function songMenu(root, sg) {
  const pop = document.createElement('div');
  pop.id = 'songMenu';
  pop.popover = 'auto';
  pop.className = 'tips paste';
  pop.innerHTML = `<h2>This song</h2>
    <input type="text" id="songTitle" value="${esc(sg.title)}" aria-label="Song title">
    <input type="text" id="songArtist" value="${esc(sg.artist || '')}" placeholder="Artist" aria-label="Artist">
    <button type="button" class="navlink strong" data-song="save">Save name</button>
    <button type="button" class="ghost" data-song="delete">Delete this song</button>`;
  root.append(pop);
  let armed = false;
  const onClick = e => {
    const t = e.target.closest('[data-song]');
    if (!t) return;
    if (t.dataset.song === 'save') {
      saveSong({ ...sg, title: pop.querySelector('#songTitle').value.trim() || sg.title, artist: pop.querySelector('#songArtist').value.trim() });
      toast('Saved.');
      location.reload();
    } else if (!armed) {
      armed = true;
      t.textContent = 'Tap again to delete it for good';
    } else {
      deleteSong(sg.id);
      location.hash = BACK;
    }
  };
  pop.addEventListener('click', onClick);
  return () => pop.remove();
}

/* ---------- Guitar Pro player ---------- */

function gpPlayer(root, sg) {
  const tool = songTool(sg);
  let s = toolSettings(tool);
  let api = null;
  let mode = 'loading'; // loading | setup | live | finish | error
  let startedAt = 0;
  let lastRun = null;
  let wake = null;
  let dots = [];
  let gone = false;

  root.innerHTML = `
  <div class="stage songplay" data-mode="setup" data-kind="timed" data-panel="on">
    <header class="bar">
      <a class="navlink" href="${BACK}">Back</a>
      <h1>${esc(sg.title)}</h1>
      <p class="heading" id="heading">${esc(sg.artist || '')}</p>
      ${menuButton}
      <a class="navlink" href="#/history/${encodeURIComponent(tool.id)}">History</a>
    </header>
    <main class="play">
      <div class="tabwrap" id="tabwrap"><div id="tab"></div><p class="tabmsg" id="tabmsg">Opening the file</p></div>
      <div class="neck" id="neck"></div>
    </main>
    <aside class="panel" id="panel"></aside>
    <footer class="transport">
      <button type="button" class="start" data-act="start" disabled>Start</button>
      <div class="bpm"><b id="speed"></b><span>of full speed</span></div>
      <p class="status" id="status"></p>
    </footer>
    <div class="finish" id="finish" hidden></div>
  </div>`;

  const $ = q => root.querySelector('#' + q);
  const el = root.firstElementChild;
  const neck = $('neck');
  const bars = () => (api && api.score ? api.score.masterBars.length : 0);
  const tracks = () => (api && api.score ? api.score.tracks : []);
  const track = () => tracks()[s.track] || tracks().find(t => t.staves.some(st => st.isStringed && !st.isPercussion)) || tracks()[0];

  const drawNeck = () => fretboard(neck, { dots });
  const ro = new ResizeObserver(drawNeck);
  ro.observe(neck);

  function drawPanel() {
    const n = bars();
    const barOpts = Array.from({ length: n }, (_, i) => [i + 1, `Bar ${i + 1}`]);
    const cur = track();
    $('panel').innerHTML = n ? `
      <section>
        <div class="field"><span class="lbl">Your part</span>${select('track', tracks().map((t, i) => [i, esc(t.name) || `Part ${i + 1}`]), cur ? cur.index : 0)}</div>
        <div class="field"><span class="lbl">Speed</span>${seg('speed', [[50, '50%'], [60, '60%'], [75, '75%'], [90, '90%'], [100, 'Full']], s.speed)}</div>
        <div class="field"><span class="lbl">Start at</span>${select('fromBar', barOpts, Math.min(s.fromBar, n))}</div>
        <div class="field"><span class="lbl">Loop back after</span>${select('toBar', [[0, 'The end, no loop'], ...barOpts], s.toBar > n ? 0 : s.toBar)}</div>
      </section>
      <section>
        ${toggle('countIn', 'Count in before starting', s.countIn)}
        ${toggle('click', 'Metronome click', s.click)}
      </section>` : '';
    $('speed').textContent = `${s.speed}%`;
  }

  function setMode(m) {
    mode = m;
    el.dataset.mode = m === 'live' ? 'live' : 'setup';
    $('finish').hidden = m !== 'finish';
    $('status').textContent = m === 'live' ? 'Tap anywhere to stop' : m === 'loading' ? 'Getting the sounds ready' : '';
    root.querySelector('[data-act="start"]').disabled = m !== 'setup';
  }

  function range() {
    const mb = api.score.masterBars;
    const a = Math.max(1, Math.min(+s.fromBar || 1, mb.length)) - 1;
    const loop = +s.toBar >= a + 1 && +s.toBar <= mb.length;
    const b = loop ? +s.toBar - 1 : mb.length - 1;
    return { a, b, loop, startTick: mb[a].start, endTick: mb[b].start + mb[b].calculateDuration() };
  }

  function fail(text) {
    $('tabmsg').hidden = false;
    $('tabmsg').textContent = text;
    setMode('error');
  }

  // alphaTab is large, so it is only loaded when a Guitar Pro song is opened.
  Promise.all([import('@coderline/alphatab'), import('@coderline/alphatab/soundfont/sonivox.sf2?url')]).then(([alphaTab, sf]) => {
    if (gone) return;
    api = new alphaTab.AlphaTabApi($('tab'), {
      core: { enableLazyLoading: false },
      display: {
        layoutMode: alphaTab.LayoutMode.Horizontal,
        staveProfile: alphaTab.StaveProfile.Tab,
        scale: 1.25,
        resources: { staffLineColor: '#47695e', barSeparatorColor: '#9db3a8', barNumberColor: '#9db3a8', mainGlyphColor: '#f2ecdc', secondaryGlyphColor: '#9db3a8', scoreInfoColor: '#f2ecdc' },
      },
      player: {
        playerMode: alphaTab.PlayerMode.EnabledSynthesizer,
        soundFont: sf.default,
        scrollElement: $('tabwrap'),
        scrollMode: alphaTab.ScrollMode.Continuous,
        scrollOffsetX: -60,
        enableCursor: true,
        enableUserInteraction: false,
      },
    });
    api.error.on(err => { console.error(err); fail('This file could not be opened. It may not be a Guitar Pro file, or it may be a version the reader does not know.'); });
    api.scoreLoaded.on(score => {
      // Take the title and artist from the file the first time it is opened.
      if (!sg.titled && (score.title || score.artist)) {
        sg = saveSong({ ...sg, title: score.title || sg.title, artist: score.artist || sg.artist, titled: true });
        root.querySelector('.bar h1').textContent = sg.title;
        $('heading').textContent = sg.artist || '';
      }
      const t = track();
      if (t) api.renderTracks([t]);
      drawPanel();
    });
    api.renderFinished.on(() => { $('tabmsg').hidden = true; });
    api.playerReady.on(() => { if (mode === 'loading') setMode('setup'); });
    // State 0 is paused: the song reached its end by itself.
    api.playerStateChanged.on(e => { if (mode === 'live' && e.state === 0 && performance.now() - startedAt > 800) stop(); });
    api.playedBeatChanged.on(beat => {
      const tuning = beat.voice.bar.staff.tuning || [];
      dots = tuning.length !== 6 ? [] : beat.notes.map(n => {
        // Work out which string this is, whichever way the file numbers them.
        let i = tuning.length - n.string;
        if (tuning[i] + n.fret !== n.realValue && tuning[n.string - 1] + n.fret === n.realValue) i = n.string - 1;
        return { s: 5 - i, f: n.fret, text: n.fret, color: COL.ring, big: true };
      }).filter(d => d.s >= 0 && d.s <= 5 && d.f <= MAXF);
      drawNeck();
    });
    api.load(new Uint8Array(sg.bytes));
  }).catch(err => { console.error(err); fail('The song player could not be loaded.'); });

  function start() {
    if (!api || mode !== 'setup') return;
    const r = range();
    api.playbackSpeed = s.speed / 100;
    api.countInVolume = s.countIn ? 1 : 0;
    api.metronomeVolume = s.click ? 1 : 0;
    api.playbackRange = r.a === 0 && !r.loop ? null : { startTick: r.startTick, endTick: r.endTick };
    api.isLooping = r.loop;
    api.tickPosition = r.startTick;
    setMode('live');
    startedAt = performance.now();
    keepAwake(true);
    api.play();
  }

  function stop() {
    if (mode !== 'live') return;
    setMode('setup');
    api.pause();
    keepAwake(false);
    const seconds = (performance.now() - startedAt) / 1000;
    if (seconds < MIN_SECONDS) { toast(`Stopped before ${MIN_SECONDS} seconds, so this run was not logged.`); return; }
    const r = range();
    const before = toolStats(data.log, tool.id).best;
    const t = track();
    lastRun = addRun({
      toolId: tool.id,
      label: `${t ? t.name || 'Part' : 'Part'}, ${r.a === 0 && !r.loop ? 'whole song' : `bars ${r.a + 1} to ${r.b + 1}`}`,
      settings: { ...s },
      startBpm: null,
      bpm: null,
      subdiv: 1,
      pace: s.speed,
      seconds: Math.round(seconds),
    });
    $('finish').innerHTML = `
      <div class="card">
        <p class="card-kicker">${esc(sg.title)}</p>
        <p class="card-big">${s.speed}% speed</p>
        <p>${fmtDuration(lastRun.seconds)}. ${esc(lastRun.label)}.</p>
        <p class="muted">${before ? `Your best clean run so far is ${before.pace}% speed (${esc(before.label)}).` : 'No clean run logged for this song yet.'}</p>
        <h2>Was it clean at ${s.speed}%?</h2>
        <div class="rate">
          <button type="button" class="yes" data-act="rate" data-v="true">Clean</button>
          <button type="button" class="no" data-act="rate" data-v="false">Not yet</button>
        </div>
        <div class="row">
          <button type="button" class="ghost" data-act="later">Decide later</button>
          <button type="button" class="ghost" data-act="discard">Delete this run</button>
        </div>
      </div>`;
    setMode('finish');
  }

  async function keepAwake(on) {
    try {
      if (on && navigator.wakeLock) wake = await navigator.wakeLock.request('screen');
      else if (!on && wake) { await wake.release(); wake = null; }
    } catch { /* the screen may dim; nothing else breaks */ }
  }

  function change(key, value) {
    setTool(tool, { [key]: value });
    s = toolSettings(tool);
    if (key === 'track' && api && api.score) { const t = track(); if (t) api.renderTracks([t]); }
    drawPanel();
  }

  const onCapture = e => { if (mode === 'live') { e.preventDefault(); e.stopPropagation(); stop(); } };
  const onClick = e => {
    const t = e.target.closest('[data-act],[data-set]');
    if (!t || t.disabled) return;
    if (t.dataset.set && t.tagName === 'BUTTON') return change(t.dataset.set, parse(t.dataset.v));
    switch (t.dataset.act) {
      case 'start': start(); break;
      case 'rate': updateRun(lastRun.id, { clean: t.dataset.v === 'true' }); toast(t.dataset.v === 'true' ? 'Logged as clean.' : 'Logged as not clean yet.'); setMode('setup'); break;
      case 'later': toast('Logged. You can rate it later in History.'); setMode('setup'); break;
      case 'discard': deleteRun(lastRun.id); toast('Run deleted.'); setMode('setup'); break;
    }
  };
  const onChange = e => { const t = e.target; if (t.dataset.set) change(t.dataset.set, t.type === 'checkbox' ? t.checked : parse(t.value)); };
  const onKey = e => {
    if (e.code !== 'Space' || e.target.closest('input,select,textarea,button')) return;
    e.preventDefault();
    if (mode === 'live') stop(); else start();
  };
  const onHide = () => { if (document.hidden) stop(); };

  root.addEventListener('click', onCapture, true);
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onHide);

  drawPanel();
  drawNeck();
  setMode('loading');

  return () => {
    gone = true;
    if (mode === 'live') stop();
    ro.disconnect();
    if (api) api.destroy();
    root.removeEventListener('click', onCapture, true);
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onHide);
  };
}
