// Everything that is saved on this device.
//   Settings (small, per tool)       localStorage key "fretcoach2"
//   Practice log and lesson notes    IndexedDB database "fretcoach"
// The log and notes are loaded into memory once at start, so screens can
// read them without waiting.

const LS_KEY = 'fretcoach2';
const DB_NAME = 'fretcoach';
const STORES = ['log', 'notes', 'songs'];

/* ---------- settings ---------- */

let settings = { v: 1, app: {}, tools: {} };
try {
  const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
  if (raw && raw.v === 1) settings = raw;
} catch { /* start fresh */ }

const APP_DEFAULTS = { countInBars: 2, clickOn: true, accentOn: true, bpmStep: 5 };
const TEMPO_DEFAULTS = { bpm: 70, auto: false, autoInc: 5, autoBars: 4, autoMax: 120, sound: true };

export function appSettings() {
  return { ...APP_DEFAULTS, ...settings.app };
}
export function setApp(patch) {
  settings.app = { ...settings.app, ...patch };
  persist();
}
// A tool can name settings it shares with other tools: `shared: { id, keys }`. The steps of
// one area use it so the chord or scale picked in one step is still there in the next.
const own = tool => settings.tools[tool.id] || {};
function sharedOf(tool) {
  const sh = tool.shared;
  if (!sh) return {};
  const all = settings.tools[sh.id] || {};
  return Object.fromEntries(sh.keys.filter(k => k in all).map(k => [k, all[k]]));
}
export function toolSettings(tool) {
  return { ...TEMPO_DEFAULTS, ...tool.defaults, ...own(tool), ...sharedOf(tool) };
}
// Only what the owner has actually chosen for this tool (no defaults mixed in).
export const savedTool = tool => ({ ...own(tool), ...sharedOf(tool) });
export function setTool(tool, patch) {
  settings.tools[tool.id] = { ...own(tool), ...patch };
  const sh = tool.shared;
  const mine = sh ? Object.fromEntries(sh.keys.filter(k => k in patch).map(k => [k, patch[k]])) : {};
  if (Object.keys(mine).length) settings.tools[sh.id] = { ...(settings.tools[sh.id] || {}), ...mine };
  persist();
}
function persist() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(settings)); } catch { /* storage full or blocked */ }
}

/* ---------- log and notes ---------- */

export const data = { log: [], notes: [], songs: [], durable: true };
let db = null;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function tx(store, mode, fn) {
  if (!db) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => resolve(out && out.result);
    t.onerror = () => reject(t.error);
  });
}

export async function loadData() {
  try {
    db = await openDb();
    data.log = (await tx('log', 'readonly', s => s.getAll())) || [];
    data.notes = (await tx('notes', 'readonly', s => s.getAll())) || [];
    data.songs = (await tx('songs', 'readonly', s => s.getAll())) || [];
    // Ask the browser not to clear this data when space runs low.
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  } catch (err) {
    console.error('Could not open saved data. Nothing will be kept after this session.', err);
    db = null;
    data.durable = false;
  }
  data.log.sort((a, b) => a.at - b.at);
  data.notes.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  data.songs.sort((a, b) => a.title.localeCompare(b.title));
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const save = (store, obj) => tx(store, 'readwrite', s => s.put(obj)).catch(err => console.error('Save failed', err));
const remove = (store, id) => tx(store, 'readwrite', s => s.delete(id)).catch(err => console.error('Delete failed', err));

export function addRun(run) {
  const r = { id: newId(), at: Date.now(), clean: null, ...run };
  data.log.push(r);
  save('log', r);
  return r;
}
export function updateRun(id, patch) {
  const r = data.log.find(x => x.id === id);
  if (!r) return;
  Object.assign(r, patch);
  save('log', r);
}
export function deleteRun(id) {
  data.log = data.log.filter(x => x.id !== id);
  remove('log', id);
}

export function saveNote(note) {
  const n = note.id ? note : { ...note, id: newId(), at: Date.now() };
  const i = data.notes.findIndex(x => x.id === n.id);
  if (i >= 0) data.notes[i] = n; else data.notes.unshift(n);
  data.notes.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  save('notes', n);
  return n;
}
export function deleteNote(id) {
  data.notes = data.notes.filter(x => x.id !== id);
  remove('notes', id);
}

// A song: { id, title, artist, format: 'gp' | 'text', bytes (ArrayBuffer) or text, fileName, addedAt }
export function saveSong(song) {
  const n = song.id ? song : { ...song, id: newId(), addedAt: Date.now() };
  const i = data.songs.findIndex(x => x.id === n.id);
  if (i >= 0) data.songs[i] = n; else data.songs.push(n);
  data.songs.sort((a, b) => a.title.localeCompare(b.title));
  save('songs', n);
  return n;
}
export function deleteSong(id) {
  data.songs = data.songs.filter(x => x.id !== id);
  remove('songs', id);
}

/* ---------- backup ---------- */

export function exportBackup() {
  return JSON.stringify({ app: 'fretboard-coach', v: 1, exportedAt: new Date().toISOString(), settings, log: data.log, notes: data.notes }, null, 2);
}

// Adds anything from the file that is not already here. Never deletes.
// A backup file is outside input, so every record is rebuilt field by field
// before it is kept. Anything that is not the right type is dropped.
const ID = /^[\w-]{1,64}$/;
const TOOL_ID = /^[\w:.-]{1,80}$/;
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

export function cleanRun(r) {
  if (!r || typeof r !== 'object' || !ID.test(r.id) || !TOOL_ID.test(r.toolId) || num(r.at) == null) return null;
  const settings = {};
  if (r.settings && typeof r.settings === 'object' && !Array.isArray(r.settings)) {
    for (const [k, v] of Object.entries(r.settings).slice(0, 40)) {
      if (!ID.test(k)) continue;
      if (typeof v === 'boolean' || num(v) != null) settings[k] = v;
      else if (typeof v === 'string' && v.length <= 80) settings[k] = v;
    }
  }
  return {
    id: r.id, at: r.at, toolId: r.toolId, label: text(r.label, 200), settings,
    startBpm: num(r.startBpm), bpm: num(r.bpm), subdiv: num(r.subdiv), pace: num(r.pace) ?? 0, seconds: num(r.seconds) ?? 0,
    clean: r.clean === true || r.clean === false ? r.clean : null,
  };
}

export function cleanNote(n) {
  if (!n || typeof n !== 'object' || !ID.test(n.id) || !/^\d{4}-\d{2}-\d{2}$/.test(n.date)) return null;
  return { id: n.id, date: n.date, text: text(n.text, 20000), at: num(n.at) ?? 0 };
}

export async function importBackup(file) {
  let b;
  try { b = JSON.parse(file); } catch { b = null; }
  if (!b || b.app !== 'fretboard-coach' || !Array.isArray(b.log)) throw new Error('This is not a Fretboard Coach backup file.');
  const log = b.log.map(cleanRun).filter(Boolean);
  const notes = (Array.isArray(b.notes) ? b.notes : []).map(cleanNote).filter(Boolean);
  const have = new Set(data.log.map(r => r.id));
  const haveN = new Set(data.notes.map(n => n.id));
  let added = 0;
  for (const r of log) if (!have.has(r.id)) { have.add(r.id); data.log.push(r); await save('log', r); added++; }
  for (const n of notes) if (!haveN.has(n.id)) { haveN.add(n.id); data.notes.push(n); await save('notes', n); added++; }
  data.log.sort((a, b2) => a.at - b2.at);
  data.notes.sort((a, b2) => b2.date.localeCompare(a.date) || b2.at - a.at);
  return added;
}
