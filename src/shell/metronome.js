// The metronome. A utility on its own screen, separate from every drill:
// it has its own tempo, which it remembers, and every control works while
// it is running. It can also get faster by itself every few bars.
// Time spent here is logged as practice minutes.

import { ensureAudio } from '../core/audio.js';
import { clock } from '../core/clock.js';
import { fmtDuration } from '../core/stats.js';
import { addRun, setTool, toolSettings } from '../core/store.js';
import meta from '../tools/metronome.js';
import { parse, seg, toast, toggle } from '../ui/dom.js';

const MIN_SECONDS = 10;
const clamp = v => Math.max(30, Math.min(240, Math.round(v)));
const opts = (arr, cur) => arr.map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${v}</option>`).join('');

export function metronome(root) {
  let s = toolSettings(meta);
  let running = false;
  let cur = s.bpm;      // the tempo right now (differs from s.bpm while auto speed-up is climbing)
  let top = s.bpm;
  let began = 0;
  let wake = null;
  let taps = [];

  root.innerHTML = `
  <div class="stage metro" data-kind="timed" data-panel="on">
    <header class="bar">
      <a class="navlink" href="#/">Home</a>
      <h1>Metronome</h1>
      <p class="heading" id="heading"></p>
      <a class="navlink" href="#/history/metronome">History</a>
    </header>
    <main class="play">
      <div class="neck" id="cells"></div>
      <div class="metro-tempo">
        <button type="button" class="round" data-act="bpm" data-v="-5" aria-label="5 slower">&minus;5</button>
        <button type="button" class="round small" data-act="bpm" data-v="-1" aria-label="1 slower">&minus;1</button>
        <div class="metro-bpm"><b id="bpm"></b><span>BPM</span></div>
        <button type="button" class="round small" data-act="bpm" data-v="1" aria-label="1 faster">+1</button>
        <button type="button" class="round" data-act="bpm" data-v="5" aria-label="5 faster">+5</button>
      </div>
      <input type="range" id="bpmRange" min="30" max="240" step="1" aria-label="Tempo">
    </main>
    <aside class="panel" id="panel"></aside>
    <footer class="transport">
      <button type="button" class="start" data-act="toggle" id="go">Start</button>
      <button type="button" class="ghost tap" data-act="tap" id="tap">Find a tempo by tapping</button>
      <p class="status" id="status"></p>
    </footer>
  </div>`;

  const $ = id => root.querySelector('#' + id);
  const autoOpts = () => (s.auto ? { inc: s.autoInc, bars: s.autoBars, max: s.autoMax } : null);

  function drawPanel() {
    $('panel').innerHTML = `
      <section>
        <div class="field"><span class="lbl">Beats in a bar</span>${seg('beats', [[2, '2'], [3, '3'], [4, '4'], [6, '6']], s.beats)}</div>
        ${toggle('clickOn', 'Click sound', s.clickOn)}
      </section>
      <section>
        ${toggle('auto', 'Get faster as I play', s.auto)}
        <p class="autoline" ${s.auto ? '' : 'hidden'}>Add <select data-set="autoInc">${opts([1, 2, 3, 5, 10], s.autoInc)}</select> BPM every
          <select data-set="autoBars">${opts([1, 2, 4, 5, 8, 10, 16], s.autoBars)}</select> bars, up to
          <select data-set="autoMax">${opts(Array.from({ length: 19 }, (_, i) => 60 + i * 10), s.autoMax)}</select></p>
      </section>`;
  }

  function drawCells(on = -1) {
    const cells = [];
    for (let b = 0; b < s.beats; b++) cells.push({ text: b + 1, beat: true, first: b === 0 });
    $('cells').innerHTML = `<div class="count-row" style="--n:${cells.length}">${cells.map((c, k) =>
      `<span class="${c.beat ? 'beat' : 'off'} ${c.first ? 'first' : ''} ${k === on ? 'on' : ''}">${c.text}</span>`).join('')}</div>`;
  }

  function drawTempo() {
    $('bpm').textContent = cur;
    $('bpmRange').value = cur;
  }

  function drawStatus() {
    let t = '';
    if (s.auto) {
      if (cur >= s.autoMax) t = `Top speed of ${s.autoMax} reached.`;
      else if (running) { const left = Math.max(1, s.autoBars - clock.sinceStep); t = `${s.autoInc} BPM faster in ${left} ${left === 1 ? 'bar' : 'bars'}.`; }
      else t = `Gets ${s.autoInc} BPM faster every ${s.autoBars === 1 ? 'bar' : `${s.autoBars} bars`}, up to ${s.autoMax}.`;
    }
    $('status').textContent = t;
    $('go').textContent = running ? 'Stop' : 'Start';
    $('go').classList.toggle('stop', running);
  }

  /* ---------- running ---------- */

  function run() {
    clock.start({ bpm: cur, subdiv: 1, beats: s.beats, countInBars: 0, auto: autoOpts(), clickOn: s.clickOn });
  }

  function start() {
    ensureAudio();
    cur = top = s.bpm;
    began = performance.now();
    running = true;
    keepAwake(true);
    run();
    drawTempo();
    drawStatus();
  }

  function stop() {
    if (!running) return;
    clock.stop();
    running = false;
    keepAwake(false);
    const seconds = (performance.now() - began) / 1000;
    if (seconds >= MIN_SECONDS) {
      addRun({ toolId: meta.id, label: `${s.beats} beats in a bar`, settings: { ...s }, startBpm: s.bpm, bpm: top, subdiv: 1, pace: top, seconds: Math.round(seconds) });
      toast(top > s.bpm ? `Logged ${fmtDuration(seconds)}. Reached ${top} BPM. Next start is back at ${s.bpm}.` : `Logged ${fmtDuration(seconds)} of practice.`);
    }
    cur = s.bpm;
    drawTempo();
    drawCells();
    drawStatus();
  }

  const offTick = clock.onTick(ev => {
    if (!running) return;
    drawCells(ev.beat);
    // Only the automatic speed-up reports a tempo higher than the one on screen.
    if (ev.bpm > cur) { cur = ev.bpm; top = Math.max(top, cur); drawTempo(); }
    if (ev.sub === 0 && ev.beat === 0) drawStatus();
  });

  // A tempo you set by hand is remembered. It also applies straight away if the metronome is running.
  function setBpm(v) {
    cur = clamp(v);
    top = Math.max(top, cur);
    setTool(meta, { bpm: cur });
    s = toolSettings(meta);
    if (running) clock.setBpm(cur);
    drawTempo();
    drawStatus();
  }

  function change(key, value) {
    setTool(meta, { [key]: value });
    s = toolSettings(meta);
    if (running) {
      if (key === 'beats') run();           // the bar changed length: restart it at the same tempo
      else if (key === 'clickOn') clock.setClick(value);
      else clock.setAuto(autoOpts());
    }
    drawPanel();
    if (!running || key === 'beats') drawCells();
    drawStatus();
  }

  // Tap the button in time with a beat. Nothing changes until the 4th tap,
  // so a stray press cannot move the tempo. The button says what to do next.
  const TAPS_NEEDED = 4;
  const TAP_IDLE = 'Find a tempo by tapping';
  let tapReset = null;
  function tapTempo() {
    const t = performance.now();
    if (taps.length && t - taps[taps.length - 1] > 2500) taps = [];
    taps = taps.concat(t).slice(-TAPS_NEEDED);
    clearTimeout(tapReset);
    tapReset = setTimeout(() => { taps = []; $('tap').textContent = TAP_IDLE; }, 2500);
    if (taps.length < TAPS_NEEDED) {
      const left = TAPS_NEEDED - taps.length;
      $('tap').textContent = `Keep tapping in time: ${left} more`;
      return;
    }
    setBpm(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)));
    $('tap').textContent = `Set to ${cur} BPM. Keep tapping to adjust`;
  }

  async function keepAwake(on) {
    try {
      if (on && navigator.wakeLock) wake = await navigator.wakeLock.request('screen');
      else if (!on && wake) { await wake.release(); wake = null; }
    } catch { /* the screen may dim; nothing else breaks */ }
  }

  /* ---------- events ---------- */

  const onClick = e => {
    const t = e.target.closest('[data-act],[data-set]');
    if (!t) return;
    if (t.dataset.set && t.tagName === 'BUTTON') return change(t.dataset.set, parse(t.dataset.v));
    if (t.dataset.act === 'toggle') running ? stop() : start();
    else if (t.dataset.act === 'bpm') setBpm(cur + +t.dataset.v);
    else if (t.dataset.act === 'tap') tapTempo();
  };
  const onChange = e => { const t = e.target; if (t.dataset.set) change(t.dataset.set, t.type === 'checkbox' ? t.checked : parse(t.value)); };
  const onInput = e => { if (e.target.id === 'bpmRange') setBpm(+e.target.value); };
  const onKey = e => {
    if (e.target.closest('input,select,textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); running ? stop() : start(); }
    else if (e.code === 'ArrowUp') { e.preventDefault(); setBpm(cur + 5); }
    else if (e.code === 'ArrowDown') { e.preventDefault(); setBpm(cur - 5); }
  };
  const onHide = () => { if (document.hidden) stop(); };

  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('input', onInput);
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onHide);

  drawPanel();
  drawCells();
  drawTempo();
  drawStatus();

  return () => {
    stop();
    clearTimeout(tapReset);
    offTick();
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
    root.removeEventListener('input', onInput);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onHide);
  };
}
