// The practice stage. Every tool runs inside this screen.
//
// Timed tools (the default) have two looks. Setup: the main area with the
// tool's settings beside it. Live (count-in and playing): settings slide
// away and everything is sized to be read from behind a guitar. Tap anywhere
// to stop. When a run stops it is written to the practice log.
//
// Explore tools (tool.mode === 'explore') have no clock of their own: no Start,
// no steps. They draw into the main area and handle their own taps through rt.act.
// They still get a plain metronome along the bottom (unless tool.noMetronome),
// which shares its tempo with the Metronome screen and never changes what is on screen.
//
// See CLAUDE.md, "Adding a tool", for the full tool contract.

import { ensureAudio } from '../core/audio.js';
import { clock } from '../core/clock.js';
import { fmtDuration, toolStats } from '../core/stats.js';
import { addRun, appSettings, data, deleteRun, savedTool, setApp, setTool, toolSettings, updateRun } from '../core/store.js';
import { whatFor, wordsFor } from '../core/glossary.js';
import { esc, parse, seg, select, toast, toggle } from '../ui/dom.js';
import metro from '../tools/metronome.js';

const MIN_SECONDS = 10; // shorter runs are not logged
const APP_KEYS = new Set(['countInBars', 'clickOn', 'bpmStep']);
const cap = w => w[0].toUpperCase() + w.slice(1);
const opts = (arr, cur) => arr.map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${v}</option>`).join('');

export function stage(root, tool, { back = tool.group ? `#/g/${encodeURIComponent(tool.group)}` : '#/', extraLinks = '' } = {}) {
  const what = whatFor(tool.id);
  const terms = wordsFor(tool.id);
  const timed = tool.mode !== 'explore';
  const sideMetro = !timed && !tool.noMetronome; // a plain metronome under an explore tool
  let metroOn = false;
  let s = toolSettings(tool);
  let app = appSettings();
  let idx = 0;
  let mode = 'setup'; // setup | count | playing | finish
  let lastRun = null;
  let wake = null;

  // What a tool can ask the stage to do.
  const api = {
    toast,
    redraw: () => drawStep(),
    setStep(i) { idx = i; drawStep(); },
    set: (key, value) => change(key, value),
    // For explore tools: save a result. pace is the number that is charted.
    log({ pace, label, seconds = 0, clean = true, bpm = null }) {
      return addRun({ toolId: tool.id, label: label ?? tool.title, settings: { ...s }, startBpm: bpm, bpm, subdiv: 1, pace, seconds: Math.round(seconds), clean });
    },
    best: () => toolStats(data.log, tool.id).best,
  };
  // A dropdown always starts on its first option, unless you have picked something yourself.
  // It also falls back to the first option if a saved choice is no longer in the list.
  function firstOptions() {
    if (!tool.controls) return;
    for (let pass = 0; pass < 4; pass++) {
      const saved = savedTool(tool);
      const fix = tool.controls(s).flatMap(c => (c.type === 'row' ? c.items.map(i => ({ ...i, type: 'select' })) : [c])).find(c => c.type === 'select' && c.options.length && (
        !(c.key in saved) ? String(s[c.key]) !== String(c.options[0][0]) : !c.options.some(o => String(o[0]) === String(s[c.key]))));
      if (!fix) return;
      setTool(tool, { [fix.key]: fix.options[0][0] });
      s = toolSettings(tool);
    }
  }
  firstOptions();
  let rt = tool.build(s, api);

  root.innerHTML = `
  <div class="stage" data-mode="setup" data-kind="${timed ? 'timed' : 'explore'}" data-metro="${sideMetro ? 'on' : 'off'}">
    <header class="bar">
      <a class="navlink" href="${back}">Back</a>
      <h1>${esc(tool.title)}</h1>
      <p class="heading" id="heading"></p>
      ${extraLinks}
      ${tool.tips?.length || what || terms.length ? '<button type="button" class="navlink" popovertarget="tips">What is this?</button>' : ''}
      ${tool.history === false ? '' : `<a class="navlink" href="#/history/${encodeURIComponent(tool.id)}">History</a>`}
    </header>
    <main class="play">
      <div class="now" id="now">
        <div class="now-big" id="nowBig"></div>
        <div class="now-text"><p class="now-line" id="nowLine"></p><p class="now-sub" id="nowSub"></p></div>
        <div class="now-aside" id="nowAside"></div>
      </div>
      <div class="strip" id="strip"></div>
      <div class="neck" id="neck"></div>
      <div class="legend" id="legend"></div>
    </main>
    <aside class="panel" id="panel"></aside>
    ${timed ? `<footer class="transport">
      <button type="button" class="start" data-act="start">Start</button>
      <button type="button" class="ghost tap clickonly" data-act="click" title="Run the metronome and play along. The screen stays still.">Click only</button>
      <div class="tempo">
        <button type="button" class="round" data-act="bpm" data-v="-1" aria-label="Slower">&minus;</button>
        <div class="bpm"><b id="bpm"></b><span id="bpmNote">BPM</span></div>
        <button type="button" class="round" data-act="bpm" data-v="1" aria-label="Faster">+</button>
      </div>
      <button type="button" class="ghost tap" popovertarget="clockPop">Options</button>
      <input type="range" id="bpmRange" min="30" max="240" step="1" aria-label="Tempo">
      <div class="meter" aria-hidden="true"><div class="beats" id="beats"></div><div class="subs" id="subs"></div></div>
      <p class="status" id="status"></p>
    </footer>` : ''}
    ${sideMetro ? `<footer class="transport slim">
      <button type="button" class="start" data-act="metro" id="metroBtn" aria-pressed="false">Metronome</button>
      <div class="tempo">
        <button type="button" class="round" data-act="bpm" data-v="-1" aria-label="Slower">&minus;</button>
        <div class="bpm"><b id="bpm"></b><span id="bpmNote">BPM</span></div>
        <button type="button" class="round" data-act="bpm" data-v="1" aria-label="Faster">+</button>
      </div>
      <input type="range" id="bpmRange" min="30" max="240" step="1" aria-label="Tempo">
      <div class="meter" aria-hidden="true"><div class="beats" id="beats"><i></i><i></i><i></i><i></i></div></div>
    </footer>` : ''}
    <div class="finish" id="finish" hidden></div>
    <div id="clockPop" popover class="tips paste"></div>
    <div id="tips" popover class="tips help">
      ${what ? `<p class="help-what">${what}</p>` : ''}
      <div class="help-cols">
        ${tool.tips?.length ? `<div><h2>How to use it</h2><ul>${tool.tips.map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''}
        ${terms.length ? `<div><h2>Words used here</h2><dl>${terms.map(t => `<div><dt>${t.term}</dt><dd>${t.text}</dd></div>`).join('')}</dl></div>` : ''}
      </div>
    </div>
  </div>`;

  const $ = id => root.querySelector('#' + id);
  const el = root.firstElementChild;
  const neck = $('neck');

  /* ---------- drawing ---------- */

  const live = () => mode === 'count' || mode === 'playing';
  // Click only: the metronome runs and the screen stays still, so you can play along your own way.
  let free = false;
  const beatsPerBar = () => (tool.beats ? tool.beats(s) : 4);
  const subdiv = () => (tool.subdiv ? tool.subdiv(s) : 1);

  function drawPanel() {
    const control = c => {
      if (c.type === 'toggle') return toggle(c.key, c.label, s[c.key]);
      if (c.type === 'note') return `<p class="panel-note">${c.text}</p>`;
      // A row can have back and next buttons for its first dropdown, so a common change is one tap.
      const steps = c.step ? `<span class="steps"><button type="button" class="ghost" data-cycle="${c.items[0].key}" data-v="-1" aria-label="Previous ${c.step}">&lsaquo; ${cap(c.step)}</button><button type="button" class="ghost" data-cycle="${c.items[0].key}" data-v="1" aria-label="Next ${c.step}">${cap(c.step)} &rsaquo;</button></span>` : '';
      if (c.type === 'row') return `<div class="field"><span class="lbl${c.step ? ' with-steps' : ''}">${c.label}${steps}</span><div class="pair">${c.items.map(i => select(i.key, i.options, s[i.key])).join('')}</div></div>`;
      if (c.type === 'button') return `<button type="button" class="ghost" data-tool="${c.act}" data-v="${c.value ?? ''}">${c.label}</button>`;
      const body = c.type === 'seg' ? seg(c.key, c.options, s[c.key]) : select(c.key, c.options, s[c.key]);
      return `<div class="field"><span class="lbl">${c.label}</span>${body}</div>`;
    };
    const controls = tool.controls ? tool.controls(s) : [];
    $('panel').innerHTML = `
      ${controls.length ? `<section>${controls.map(control).join('')}</section>` : ''}
      ${timed && !tool.noAuto ? `<section>
        ${`${toggle('auto', 'Speed up as I play', s.auto)}
        <p class="autoline" ${s.auto ? '' : 'hidden'}>+<select data-set="autoInc">${opts([1, 2, 3, 5, 10], s.autoInc)}</select> BPM every
          <select data-set="autoBars">${opts([1, 2, 4, 5, 8, 16], s.autoBars)}</select> bars to
          <select data-set="autoMax">${opts(Array.from({ length: 19 }, (_, i) => 60 + i * 10), s.autoMax)}</select></p>`}
      </section>` : ''}`;
    if (timed) $('clockPop').innerHTML = `<h2>Clock options</h2>
      <div class="field"><span class="lbl">Count in before starting</span>${seg('countInBars', [[1, '1 bar'], [2, '2 bars']], app.countInBars)}</div>
      <div class="field"><span class="lbl">The plus and minus buttons change the tempo by</span>${seg('bpmStep', [[1, '1'], [2, '2'], [5, '5'], [10, '10']], app.bpmStep)}</div>
      ${toggle('clickOn', 'Metronome click', app.clickOn)}`;
    el.dataset.panel = controls.length || timed ? 'on' : 'off';
    $('heading').textContent = rt.heading || '';
    $('legend').innerHTML = (rt.legend || []).map(([c, t]) => `<span>${c == null ? '' : `<i ${c === 'ring' ? 'class="ring"' : `style="background:${c}"`}></i>`}${t}</span>`).join('');
    if (timed) {
      $('beats').innerHTML = '<i></i>'.repeat(beatsPerBar());
      $('subs').innerHTML = subdiv() > 1 ? '<i></i>'.repeat(subdiv()) : '';
      // Say plainly how the notes relate to the click, so it is never a surprise.
      // Only for tools where you choose it yourself (a "Notes per click" setting).
      const chooses = controls.some(c => c.key === 'subdiv');
      $('bpmNote').textContent = !chooses ? 'BPM' : subdiv() > 1 ? `clicks a minute, ${subdiv()} notes per click` : 'clicks a minute, 1 note per click';
      $('bpmNote').classList.toggle('warn', chooses && subdiv() > 1);
      drawTempo(s.bpm);
    }
    if (sideMetro) drawTempo(curBpm());
  }

  function drawTempo(bpm) {
    $('bpm').textContent = bpm;
    $('bpmRange').value = bpm;
  }

  function drawStep() {
    const now = (rt.now && rt.now(idx)) || null;
    $('now').hidden = !now;
    if (now) {
      if (mode !== 'count') {
        $('nowBig').textContent = now.big ?? '';
        $('nowBig').style.color = now.color || '';
        $('nowLine').textContent = free && live() ? 'Click only. Play along at your own pace.' : now.line || '';
      }
      $('nowSub').textContent = free && live() ? 'The screen is not following you.' : now.sub || '';
      $('nowAside').innerHTML = now.aside || '';
    }
    const cells = (rt.strip && rt.strip(idx)) || [];
    $('strip').hidden = !cells.length;
    $('strip').innerHTML = cells.map(c =>
      `<button type="button" data-step="${c.step}" class="${c.on ? 'on' : ''} ${c.root ? 'root' : ''}" ${c.color ? `style="--c:${c.color}"` : ''}><i>${c.top ?? ''}</i><b>${c.main}</b>${c.bottom ? `<em>${c.bottom}</em>` : ''}</button>`).join('');
    rt.draw(neck, idx, live() && !free);
  }

  function drawStatus() {
    if (!timed) return;
    let t = '';
    const auto = s.auto && !tool.noAuto;
    if (live()) {
      t = 'Tap anywhere to stop';
      if (auto) t += clock.bpm >= s.autoMax ? `. Target ${s.autoMax} BPM reached` : `. Adding ${s.autoInc} BPM every ${s.autoBars === 1 ? 'bar' : `${s.autoBars} bars`} up to ${s.autoMax}`;
    } // Before starting, the side panel already says how the speed-up is set.
    $('status').textContent = t;
  }

  function setMode(m) {
    mode = m;
    el.dataset.mode = live() ? 'live' : m;
    el.dataset.count = m === 'count';
    $('finish').hidden = m !== 'finish';
    if (!live()) root.querySelectorAll('#beats i, #subs i').forEach(b => b.classList.remove('on'));
    drawStatus();
  }

  /* ---------- running ---------- */

  const stepAt = ev => (rt.stepOn === 'bar' ? Math.floor(ev.bar / (rt.barsPerStep || 1)) : rt.stepOn === 'beat' ? Math.floor(ev.tick / subdiv()) : ev.tick) % rt.length;

  function start(clickOnly = false) {
    ensureAudio();
    free = clickOnly;
    idx = 0;
    setMode(free ? 'playing' : 'count');
    if (free) drawStep();
    else {
      $('now').hidden = false;
      $('nowBig').style.color = '';
      $('nowLine').textContent = 'Get ready';
      $('nowBig').textContent = '';
      drawStep();
      $('now').hidden = false;
    }
    keepAwake(true);
    clock.start({
      bpm: s.bpm,
      subdiv: subdiv(),
      beats: beatsPerBar(),
      countInBars: free ? 0 : app.countInBars,
      auto: s.auto && !tool.noAuto ? { inc: s.autoInc, bars: s.autoBars, max: s.autoMax } : null,
      clickOn: free || app.clickOn,
      onSchedule(ev) {
        if (free || !rt.sound) return;
        if (rt.soundOn === 'beat') { if (ev.sub === 0) rt.sound(stepAt(ev), ev); return; }
        if (rt.stepOn === 'bar' && !(ev.sub === 0 && ev.beat === 0 && ev.bar % (rt.barsPerStep || 1) === 0)) return;
        if (rt.stepOn === 'beat' && ev.sub !== 0) return;
        rt.sound(stepAt(ev), ev);
      },
    });
  }

  const offTick = clock.onTick(ev => {
    if (ev.sub === 0) root.querySelectorAll('#beats i').forEach((b, i) => b.classList.toggle('on', i === ev.beat));
    root.querySelectorAll('#subs i').forEach((b, i) => b.classList.toggle('on', i === ev.sub));
    if (!timed) return; // the plain metronome only lights the beats
    if (ev.countIn) {
      if (ev.sub === 0) $('nowBig').textContent = ev.beat + 1;
      return;
    }
    if (free) {
      if (+$('bpm').textContent !== ev.bpm) { drawTempo(ev.bpm); drawStatus(); }
      return;
    }
    const first = mode === 'count';
    if (first) setMode('playing');
    const next = stepAt(ev);
    if (first || next !== idx || rt.everyTick) { idx = next; drawStep(); }
    if (rt.onTick) rt.onTick(ev);
    if (+$('bpm').textContent !== ev.bpm) { drawTempo(ev.bpm); drawStatus(); }
  });

  function stop() {
    const result = clock.stop();
    const wasFree = free;
    free = false;
    keepAwake(false);
    drawTempo(s.bpm);
    if (!result || result.seconds < MIN_SECONDS) {
      setMode('setup');
      drawStep();
      if (result) toast(`Stopped before ${MIN_SECONDS} seconds, so this run was not logged.`);
      return;
    }
    const before = toolStats(data.log, tool.id).best;
    lastRun = addRun({
      toolId: tool.id,
      label: (tool.describe ? tool.describe(s) : tool.title) + (wasFree ? ', click only' : ''),
      settings: { ...s },
      startBpm: s.bpm,
      bpm: result.topBpm,
      subdiv: subdiv(),
      pace: tool.pace ? tool.pace(s, result.topBpm) : result.topBpm,
      seconds: Math.round(result.seconds),
    });
    if (tool.track === 'time' || wasFree) {
      toast(`Logged ${fmtDuration(lastRun.seconds)} of practice.`);
      setMode('setup');
      drawStep();
      return;
    }
    const sped = lastRun.bpm > lastRun.startBpm;
    $('finish').innerHTML = `
      <div class="card">
        <p class="card-kicker">${esc(tool.title)}</p>
        <p class="card-big">${lastRun.bpm} BPM</p>
        <p>${fmtDuration(lastRun.seconds)}${sped ? `, started at ${lastRun.startBpm} BPM` : ''}. ${esc(lastRun.label)}.</p>
        <p class="muted">${before ? `Your best clean run so far is ${before.bpm} BPM (${esc(before.label)}).` : 'No clean run logged for this yet.'}</p>
        <h2>Was it clean at ${lastRun.bpm}?</h2>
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
    drawStep();
  }

  // The screen is kept on for the whole app now (core/awake.js), so there is nothing to do here.
  function keepAwake() {}

  /* ---------- settings ---------- */

  function change(key, value) {
    if (APP_KEYS.has(key)) { setApp({ [key]: value }); app = appSettings(); }
    else { setTool(tool, { [key]: value }); s = toolSettings(tool); firstOptions(); }
    if (rt.destroy) rt.destroy();
    rt = tool.build(s, api);
    idx = 0;
    drawPanel();
    drawStep();
    drawStatus();
  }

  // Move a dropdown to its next or previous choice, going round at the ends.
  function cycle(key, by) {
    const item = tool.controls(s).flatMap(c => c.items || [c]).find(c => c.key === key && c.options);
    if (!item) return;
    const n = item.options.length;
    const at = Math.max(0, item.options.findIndex(o => String(o[0]) === String(s[key])));
    change(key, item.options[(at + by + n) % n][0]);
  }

  // Timed tools keep their own tempo. The plain metronome uses the Metronome screen's.
  const curBpm = () => (timed ? s.bpm : toolSettings(metro).bpm);

  function setBpm(v) {
    const bpm = Math.max(30, Math.min(240, Math.round(v)));
    if (timed) { setTool(tool, { bpm }); s = toolSettings(tool); }
    else { setTool(metro, { bpm }); if (metroOn) clock.setBpm(bpm); }
    drawTempo(bpm);
  }

  function metroToggle(on = !metroOn) {
    if (on === metroOn) return;
    metroOn = on;
    if (on) {
      ensureAudio();
      keepAwake(true);
      clock.start({ bpm: curBpm(), subdiv: 1, beats: 4, countInBars: 0, auto: null, clickOn: true });
    } else {
      const result = clock.stop();
      root.querySelectorAll('#beats i').forEach(b => b.classList.remove('on'));
      if (result && result.seconds >= MIN_SECONDS) {
        addRun({ toolId: metro.id, label: `With ${tool.title}`, settings: {}, startBpm: curBpm(), bpm: curBpm(), subdiv: 1, pace: curBpm(), seconds: Math.round(result.seconds) });
      }
    }
    $('metroBtn').textContent = on ? 'Stop' : 'Metronome';
    $('metroBtn').setAttribute('aria-pressed', on);
    el.dataset.ticking = on;
  }

  /* ---------- events ---------- */

  // While playing, any tap stops. Nothing else on screen reacts.
  const onCapture = e => { if (live()) { e.preventDefault(); e.stopPropagation(); stop(); } };

  const onClick = e => {
    const t = e.target.closest('[data-act],[data-set],[data-step],[data-tool],[data-midi],[data-cycle]');
    if (!t || t.disabled) return;
    if (t.dataset.cycle) return cycle(t.dataset.cycle, +t.dataset.v);
    if (t.dataset.set && t.tagName === 'BUTTON') return change(t.dataset.set, parse(t.dataset.v));
    if (t.dataset.tool) { ensureAudio(); if (rt.act && rt.act(t.dataset.tool, parse(t.dataset.v ?? ''), t) !== false) drawStep(); return; }
    if (t.dataset.step != null) { ensureAudio(); idx = +t.dataset.step; drawStep(); if (rt.sound) rt.sound(idx, { time: undefined, sub: 0, beat: 0, bar: 0, tick: idx }); return; }
    if (t.dataset.midi) { ensureAudio(); if (rt.tap) rt.tap(+t.dataset.midi); return; }
    switch (t.dataset.act) {
      case 'start': start(); break;
      case 'click': start(true); break;
      case 'bpm': setBpm(curBpm() + +t.dataset.v * app.bpmStep); break;
      case 'metro': metroToggle(); break;
      case 'rate': updateRun(lastRun.id, { clean: t.dataset.v === 'true' }); toast(t.dataset.v === 'true' ? 'Logged as clean.' : 'Logged as not clean yet.'); setMode('setup'); break;
      case 'later': toast('Logged. You can rate it later in History.'); setMode('setup'); break;
      case 'discard': deleteRun(lastRun.id); toast('Run deleted.'); setMode('setup'); break;
    }
  };

  const onChange = e => {
    const t = e.target;
    if (t.id === 'bpmRange') return;
    if (t.dataset.set) change(t.dataset.set, t.type === 'checkbox' ? t.checked : parse(t.value));
  };
  const onInput = e => { if (e.target.id === 'bpmRange') setBpm(+e.target.value); };

  const onKey = e => {
    if (!timed || e.code !== 'Space' || e.target.closest('input,select,textarea,button')) return;
    e.preventDefault();
    if (live()) stop(); else if (mode === 'setup') start();
  };
  const onHide = () => { if (!document.hidden) return; if (live()) stop(); if (metroOn) metroToggle(false); };

  root.addEventListener('click', onCapture, true);
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('input', onInput);
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onHide);
  const ro = new ResizeObserver(() => rt.draw(neck, idx, live()));
  ro.observe(neck);

  drawPanel();
  drawStep();
  drawStatus();

  // Called by the router when leaving this screen.
  return () => {
    if (metroOn) metroToggle(false);
    else if (clock.running) stop();
    if (rt.destroy) rt.destroy();
    keepAwake(false);
    offTick();
    ro.disconnect();
    root.removeEventListener('click', onCapture, true);
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
    root.removeEventListener('input', onInput);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onHide);
  };
}
