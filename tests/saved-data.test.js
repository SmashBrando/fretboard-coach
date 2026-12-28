// Guards what the owner has saved in his browser. If one of these fails, fix the code and
// not the test, unless he agreed to the removal (.claude/rules/saved-data.md).

import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toolById } from '../src/tools/index.js';

// Settings are saved under these ids. Add new tools here; never rename one.
const TOOL_IDS = [
  'caged-open', 'caged-slide', 'caged-all', 'shape-changes', 'scale-chord', 'scale-positions', 'scale-all',
  'keys-chords', 'chord-progressions', 'ex-chromatic-vertical', 'ex-chromatic-horizontal',
  'ex-segovia-c-major', 'ex-pentatonic-1', 'ex-pentatonic-2', 'ex-pentatonic-3', 'ex-pentatonic-4',
  'ex-pentatonic-5', 'ex-odair-b-e', 'ex-odair-g-e', 'ex-bumblebee-up', 'ex-bumblebee-down',
  'ex-three-per-string', 'ex-string-arpeggios', 'ex-pentatonic-threes', 'ex-string-skipping', 'pent-1',
  'pent-2', 'pent-3', 'pent-4', 'pent-5', 'tuner', 'backing-tracks', 'chord-finder', 'metronome',
  'picking-triplets', 'chord-changes', 'power-chords', 'strumming', 'neck-notes', 'solo-targets',
  'tune-ode-to-joy', 'tune-twinkle', 'tune-amazing-grace', 'tune-saints', 'tune-happy-birthday',
  'tune-oh-susanna', 'c-major-scale', 'a-major-scale', 'lick-same-fret', 'lick-leave-a-gap',
  'lick-call-and-answer', 'lick-skip-a-string', 'lick-first-solo',
  'lick-hammer-ons', 'lick-pull-offs', 'lick-slides', 'lick-bends', 'lick-second-solo',
  'lick-vibrato', 'lick-bend-release', 'lick-two-notes', 'lick-third-solo',
  'lick-slow-blues', 'lick-up-the-neck', 'lick-high-bends', 'lick-shred-starter', 'lick-face-melter', 'lick-top-of-the-neck', 'lick-power-ballad', 'lick-metal-storm',
];
const SHARED_IDS = ['caged', 'exercises', 'pent', 'scales', 'solo-lessons'];

const srcFiles = readdirSync(new URL('../src/', import.meta.url), { recursive: true })
  .filter(f => f.endsWith('.js'))
  .map(f => [f, readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')]);

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('saved data', () => {
  it('settings saved before today still load, and saving one tool keeps the rest', async () => {
    const old = { v: 1, app: { countInBars: 1 }, tools: { 'caged-slide': { bpm: 83 }, caged: { key: 7 }, 'power-chords': { bpm: 55 } } };
    const kept = new Map([['fretcoach2', JSON.stringify(old)]]);
    vi.stubGlobal('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) });
    vi.resetModules();
    const store = await import('../src/core/store.js');
    const slide = { id: 'caged-slide', shared: { id: 'caged', keys: ['key'] }, defaults: { key: 0 } };
    expect(store.appSettings().countInBars).toBe(1);
    expect(store.toolSettings(slide)).toMatchObject({ bpm: 83, key: 7 });
    store.setTool({ id: 'ex-new' }, { bpm: 90 });
    expect(JSON.parse(kept.get('fretcoach2'))).toEqual({ ...old, tools: { ...old.tools, 'ex-new': { bpm: 90 } } });
  });

  it('the old practice log, notes and songs are still opened by the same names', () => {
    const store = srcFiles.find(([f]) => f.endsWith('store.js'))[1];
    expect(store).toContain("const DB_NAME = 'fretcoach';");
    expect(store).toContain("const STORES = ['log', 'notes', 'songs'];");
    for (const s of ['log', 'notes', 'songs']) expect(store).toContain(`tx('${s}', 'readonly'`);
  });

  it('nothing in the app wipes saved data', () => {
    expect(srcFiles.length).toBeGreaterThan(40);
    for (const [file, text] of srcFiles) {
      expect(text, file).not.toMatch(/deleteDatabase|deleteObjectStore|localStorage\s*\.\s*(clear|removeItem)|objectStore\([^)]*\)\s*\.\s*clear/);
    }
  });

  it('only the put-away song screen can delete a single record, when its Delete button is tapped', () => {
    const users = srcFiles.filter(([f, text]) => !f.endsWith('store.js') && /\bdelete(Run|Note|Song)\b/.test(text)).map(([f]) => f);
    expect(users).toEqual(['shell/song.js']);
  });

  it('every tool, on the home screen or put away, keeps its id', () => {
    for (const id of TOOL_IDS) expect(toolById(id)?.id, id).toBe(id);
  });

  it('shared settings keep their ids, and every tool on the home screen is listed above', async () => {
    const { tools, utilities } = await import('../src/tools/index.js');
    expect([...new Set([...tools, ...utilities].map(t => t.shared?.id).filter(Boolean))].sort()).toEqual(SHARED_IDS);
    for (const t of [...tools, ...utilities]) expect(TOOL_IDS).toContain(t.id);
  });
});
