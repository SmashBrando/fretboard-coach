// The floating metronome and tuner. Two small panels that sit on top of whatever screen
// is open, so they can be used anywhere. Each is opened and closed by its button in the
// top bar (launchers()), dragged by its title, and stays put when the screen behind changes.
//
// The metronome keeps running when its panel is closed (its button shows the tempo), has
// its own tempo, which it remembers, and can get faster by itself every few bars.
// It runs on the one master clock: when a drill starts, the drill takes the clock and the
// metronome stops, and the other way round (onStop in core/clock.js).
//
// The tuner panel runs the tuner tool (tools/tuner.js). Closing it turns the microphone off.

import './widgets.css';
import { ensureAudio } from '../core/audio.js';
import { clock } from '../core/clock.js';
import { appSettings, setApp, setTool, toolSettings } from '../core/store.js';
import metroMeta from '../tools/metronome.js';
import tuner from '../tools/tuner.js';
import { parse, seg, select, toast, toggle } from '../ui/dom.js';
import { showTempo, tempoInput, typedTempo, watchTempo } from '../ui/tempo.js';

const NAMES = { metronome: 'Metronome', tuner: 'Tuner' };
const clamp = v => Math.max(30, Math.min(240, Math.round(v)));
const opts = (arr, cur) => arr.map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${v}</option>`).join('');

// The buttons that open the two panels. Every screen puts these in its top bar.
export const launchers = () => Object.entries(NAMES).map(([k, name]) =>
  `<button type="button" class="navlink launch" data-widget="${k}" aria-pressed="false">${name}</button>`).join('');

const open = {}; // name -> its panel element, while open
let host = null;
let front = 60;

/* ---------- metronome ---------- */

let ms = null; // its saved settings
let running = false;
let cur = 0; // the tempo right now (higher than the saved one while the speed-up is climbing)
let top = 0;
let swapping = false;
let moreOpen = false;
let taps = [];
let tapReset = null;
const TAPS_NEEDED = 4;
const TAP_IDLE = 'Tap a tempo';

const mEl = sel => open.metronome?.querySelector(sel) || null;
const autoOpts = () => (ms.auto ? { inc: ms.autoInc, bars: ms.autoBars, max: ms.autoMax } : null);

function mBeats(on = -1) {
  const el = mEl('.wm-beats');
  if (el) el.innerHTML = Array.from({ length: ms.beats }, (_, b) => `<span class="${b === 0 ? 'first' : ''} ${b === on ? 'on' : ''}">${b + 1}</span>`).join('');
}
function mTempo() {
  const b = mEl('.tempo-in');
  if (b) { showTempo(b, cur); mEl('.wm-range').value = cur; }
  syncLaunchers();
}
function mStatus() {
  const go = mEl('.start');
  if (!go) return;
  let t = '';
  if (ms.auto) {
    if (cur >= ms.autoMax) t = `Top speed of ${ms.autoMax} reached.`;
    else if (running) { const left = Math.max(1, ms.autoBars - clock.sinceStep); t = `${ms.autoInc} BPM faster in ${left} ${left === 1 ? 'bar' : 'bars'}.`; }
  }
  mEl('.wm-status').textContent = t;
  go.textContent = running ? 'Stop' : 'Start';
  go.classList.toggle('stop', running);
}
function mOptions() {
  const el = mEl('.wm-opts');
  if (el) el.innerHTML = `
    <div class="field"><span class="lbl">Beats in a bar</span>${seg('beats', [[2, '2'], [3, '3'], [4, '4'], [6, '6']], ms.beats)}</div>
    ${toggle('clickOn', 'Click sound', ms.clickOn)}
    ${ms.clickOn ? toggle('accentOn', 'Louder first click', ms.accentOn) : ''}
    ${toggle('auto', 'Get faster as I play', ms.auto)}
    <p class="autoline" ${ms.auto ? '' : 'hidden'}>Add <select data-set="autoInc">${opts([1, 2, 3, 5, 10], ms.autoInc)}</select> BPM every
      <select data-set="autoBars">${opts([1, 2, 4, 5, 8, 10, 16], ms.autoBars)}</select> bars, up to
      <select data-set="autoMax">${opts(Array.from({ length: 19 }, (_, i) => 60 + i * 10), ms.autoMax)}</select></p>`;
}

function mRun() {
  swapping = true; // starting again (a new bar length) is not the metronome being stopped
  clock.start({ bpm: cur, subdiv: 1, beats: ms.beats, countInBars: 0, auto: autoOpts(), clickOn: ms.clickOn, accentOn: ms.accentOn, onStop: mLost });
  swapping = false;
}
function mStart() {
  ensureAudio();
  cur = top = ms.bpm;
  mRun();
  running = true;
  mTempo();
  mStatus();
  fit('metronome');
}
// The clock stopped: we stopped it, or a drill took it.
function mLost() {
  if (swapping || !running) return;
  running = false;
  if (top > ms.bpm) toast(`Reached ${top} BPM. Next start is back at ${ms.bpm}.`);
  cur = ms.bpm;
  mTempo();
  mBeats();
  mStatus();
}
const mStop = () => { if (running) clock.stop(); };

// A tempo set by hand is remembered. It also applies straight away if the metronome is running.
function mSetBpm(v) {
  cur = clamp(v);
  top = Math.max(top, cur);
  setTool(metroMeta, { bpm: cur });
  ms = toolSettings(metroMeta);
  if (running) clock.setBpm(cur);
  mTempo();
  mStatus();
}
function mChange(key, value) {
  setTool(metroMeta, { [key]: value });
  ms = toolSettings(metroMeta);
  if (running) {
    if (key === 'beats') mRun(); // the bar changed length: start it again at the same tempo
    else if (key === 'clickOn') clock.setClick(value);
    else if (key === 'accentOn') clock.setAccent(value);
    else clock.setAuto(autoOpts());
  }
  mOptions();
  if (!running || key === 'beats') mBeats();
  mStatus();
  fit('metronome'); // the options may have grown
}
// Tap the button in time with a beat. Nothing changes until the 4th tap, so a stray press
// cannot move the tempo. The button says what to do next.
function mTap() {
  const t = performance.now();
  if (taps.length && t - taps[taps.length - 1] > 2500) taps = [];
  taps = taps.concat(t).slice(-TAPS_NEEDED);
  clearTimeout(tapReset);
  tapReset = setTimeout(() => { taps = []; const b = mEl('.wm-tap'); if (b) b.textContent = TAP_IDLE; }, 2500);
  const btn = mEl('.wm-tap');
  if (taps.length < TAPS_NEEDED) { btn.textContent = `${TAPS_NEEDED - taps.length} more taps`; return; }
  mSetBpm(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)));
  btn.textContent = `Set to ${cur}`;
}

const metronome = {
  width: 376, // the speed-up line in its options fits on one row
  mount(body) {
    body.innerHTML = `
      <div class="wm-beats" aria-hidden="true"></div>
      <div class="wm-tempo">
        <button type="button" class="round" data-act="bpm" data-v="-5" aria-label="5 slower">&minus;5</button>
        <button type="button" class="round" data-act="bpm" data-v="-1" aria-label="1 slower">&minus;1</button>
        <div class="wm-bpm">${tempoInput()}<span>BPM</span></div>
        <button type="button" class="round" data-act="bpm" data-v="1" aria-label="1 faster">+1</button>
        <button type="button" class="round" data-act="bpm" data-v="5" aria-label="5 faster">+5</button>
      </div>
      <input type="range" class="wm-range" min="30" max="240" step="1" aria-label="Tempo">
      <div class="wm-go">
        <button type="button" class="start" data-act="toggle">Start</button>
        <button type="button" class="ghost wm-tap" data-act="tap">${TAP_IDLE}</button>
      </div>
      <p class="wm-status" role="status"></p>
      <details class="wm-more" ${moreOpen ? 'open' : ''}><summary>Options</summary><div class="wm-opts"></div></details>`;
    body.querySelector('.wm-more').addEventListener('toggle', e => { moreOpen = e.target.open; fit('metronome'); });
    watchTempo(body.querySelector('.tempo-in'));
    mOptions();
    mBeats();
    mTempo();
    mStatus();
  },
  click(t) {
    if (t.dataset.set && t.tagName === 'BUTTON') mChange(t.dataset.set, parse(t.dataset.v));
    else if (t.dataset.act === 'toggle') running ? mStop() : mStart();
    else if (t.dataset.act === 'bpm') mSetBpm(cur + +t.dataset.v);
    else if (t.dataset.act === 'tap') mTap();
  },
  change(t) {
    if (t.classList.contains('tempo-in')) return mSetBpm(typedTempo(t.value) ?? cur);
    if (t.dataset.set) mChange(t.dataset.set, t.type === 'checkbox' ? t.checked : parse(t.value));
  },
  input(t) { if (t.classList.contains('wm-range')) mSetBpm(+t.value); },
  unmount() { clearTimeout(tapReset); taps = []; }, // it keeps running with the panel closed
};

/* ---------- tuner ---------- */

let trt = null; // the tuner tool's runtime, while the panel is open

function tBuild(body) {
  const s = toolSettings(tuner);
  if (trt) trt.destroy(); // the microphone stays on through this (see tools/tuner.js)
  trt = tuner.build(s);
  const [tuning, lock] = tuner.controls(s);
  body.querySelector('.wt-set').innerHTML = [tuning, lock].map(c =>
    `<div class="field"><span class="lbl">${c.label}</span>${select(c.key, c.options, s[c.key])}</div>`).join('');
  trt.draw(body.querySelector('.wt-main'));
}

const tunerWidget = {
  width: 380,
  mount(body) {
    body.innerHTML = '<div class="wt-set"></div><div class="wt-main"></div>';
    tBuild(body);
  },
  click(t, body) {
    if (!t.dataset.tool || !trt) return;
    ensureAudio();
    if (trt.act(t.dataset.tool, parse(t.dataset.v ?? '')) !== false) trt.draw(body.querySelector('.wt-main'));
  },
  change(t, body) {
    if (!t.dataset.set) return;
    setTool(tuner, { [t.dataset.set]: t.value });
    tBuild(body);
  },
  input() {},
  unmount() { if (trt) trt.destroy(); trt = null; },
};

const WIDGETS = { metronome, tuner: tunerWidget };

/* ---------- the panels ---------- */

// Keep a panel wholly on screen.
function fit(name) {
  const el = open[name];
  if (!el) return;
  const x = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, el.offsetLeft));
  const y = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, el.offsetTop));
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
}

function place(name, el) {
  const saved = appSettings().widgetPos?.[name];
  // To start with, over the settings panel on the right, clear of the notes. The tuner sits beside the metronome.
  const w = WIDGETS[name].width;
  const x = saved ? saved[0] : window.innerWidth - w - 16 - (name === 'tuner' ? metronome.width + 12 : 0);
  const y = saved ? saved[1] : 76;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  fit(name);
}

function drag(name, el, e) {
  if (e.target.closest('button')) return;
  const head = e.currentTarget;
  const dx = e.clientX - el.offsetLeft, dy = e.clientY - el.offsetTop;
  head.setPointerCapture?.(e.pointerId);
  const move = ev => { el.style.left = `${ev.clientX - dx}px`; el.style.top = `${ev.clientY - dy}px`; fit(name); };
  const up = () => {
    head.removeEventListener('pointermove', move);
    head.removeEventListener('pointerup', up);
    head.removeEventListener('pointercancel', up);
    setApp({ widgetPos: { ...(appSettings().widgetPos || {}), [name]: [el.offsetLeft, el.offsetTop] } });
  };
  head.addEventListener('pointermove', move);
  head.addEventListener('pointerup', up);
  head.addEventListener('pointercancel', up);
}

export function openWidget(name) {
  if (!WIDGETS[name] || !host) return;
  if (open[name]) { open[name].style.zIndex = ++front; return; }
  const w = WIDGETS[name];
  const el = document.createElement('section');
  el.className = `widget widget-${name}`;
  el.style.width = `${w.width}px`;
  el.style.zIndex = ++front;
  el.setAttribute('aria-label', NAMES[name]);
  el.innerHTML = `<header class="widget-head"><h2>${NAMES[name]}</h2><button type="button" class="navlink" data-wclose>Close</button></header><div class="widget-body"></div>`;
  const body = el.querySelector('.widget-body');
  host.append(el);
  open[name] = el;
  w.mount(body);
  place(name, el);
  el.addEventListener('pointerdown', () => { el.style.zIndex = ++front; });
  el.querySelector('.widget-head').addEventListener('pointerdown', e => drag(name, el, e));
  el.addEventListener('click', e => {
    if (e.target.closest('[data-wclose]')) return closeWidget(name);
    const t = e.target.closest('[data-act],[data-set],[data-tool]');
    if (t && !t.disabled) w.click(t, body);
  });
  el.addEventListener('change', e => w.change(e.target, body));
  el.addEventListener('input', e => w.input(e.target, body));
  syncLaunchers();
}

export function closeWidget(name) {
  const el = open[name];
  if (!el) return;
  WIDGETS[name].unmount();
  el.remove();
  delete open[name];
  syncLaunchers();
}

// The top-bar buttons show what is open, and the tempo while the metronome is running.
export function syncLaunchers() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-widget]').forEach(b => {
    const name = b.dataset.widget;
    const ticking = name === 'metronome' && running;
    b.setAttribute('aria-pressed', !!open[name]);
    b.classList.toggle('ticking', ticking);
    const text = ticking ? `Metronome ${cur}` : NAMES[name];
    if (b.textContent !== text) b.textContent = text;
  });
}

// Called once when the app starts.
export function startWidgets() {
  ms = toolSettings(metroMeta);
  cur = top = ms.bpm;
  host = document.createElement('div');
  host.id = 'widgets';
  document.body.append(host);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-widget]');
    if (b) open[b.dataset.widget] ? closeWidget(b.dataset.widget) : openWidget(b.dataset.widget);
  });
  clock.onTick(ev => {
    if (!running) return;
    mBeats(ev.beat);
    // Only the automatic speed-up reports a tempo higher than the one on screen.
    if (ev.bpm > cur) { cur = ev.bpm; top = Math.max(top, cur); mTempo(); }
    if (ev.sub === 0 && ev.beat === 0) mStatus();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) mStop(); });
  window.addEventListener('resize', () => Object.keys(open).forEach(fit));
}
