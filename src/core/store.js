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

const APP_DEFAULTS = { countInBars: 2, clickOn: true, bpmStep: 5 };
const TEMPO_DEFAULTS = { bpm: 70, auto: false, autoInc: 5, autoBars: 4, autoMax: 120, sound: true };

export function appSettings() {
  return { ...APP_DEFAULTS, ...settings.app };
}
export function setApp(patch) {
  settings.app = { ...settings.app, ...patch };
  persist();
}
export function toolSettings(tool) {
  return { ...TEMPO_DEFAULTS, ...tool.defaults, ...(settings.tools[tool.id] || {}) };
}
// Only what the owner has actually chosen for this tool (no defaults mixed in).
export const savedTool = tool => settings.tools[tool.id] || {};
export function setTool(tool, patch) {
  settings.tools[tool.id] = { ...(settings.tools[tool.id] || {}), ...patch };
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
export async function importBackup(text) {
  const b = JSON.parse(text);
  if (b.app !== 'fretboard-coach' || !Array.isArray(b.log)) throw new Error('This is not a Fretboard Coach backup file.');
  const have = new Set(data.log.map(r => r.id));
  const haveN = new Set(data.notes.map(n => n.id));
  let added = 0;
  for (const r of b.log) if (!have.has(r.id)) { data.log.push(r); await save('log', r); added++; }
  for (const n of b.notes || []) if (!haveN.has(n.id)) { data.notes.push(n); await save('notes', n); added++; }
  data.log.sort((a, b2) => a.at - b2.at);
  data.notes.sort((a, b2) => b2.date.localeCompare(a.date) || b2.at - a.at);
  return added;
}
