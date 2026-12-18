# Pentatonic Shapes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Pentatonic Shapes" home card that opens five tiles, each a timed up-and-down drill of one pentatonic box.

**Architecture:** A pure function in `core/theory.js` generates each 12-note box. One new tool file builds five timed tools from it, modelled on `tools/scale-positions.js` without the chord ending. A new list group (`unit: 'shape'`) puts them on the home screen the way Exercises is.

**Tech Stack:** Vite, plain JavaScript modules, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-18-pentatonic-shapes-design.md`

## Global Constraints

- Read `CLAUDE.md` first. Its rules apply to every task.
- One note per click: `subdiv: () => 1`, no setting for it.
- No page scrolling; everything fits at 1024x768; side panel at most 6 controls.
- Copy: plain, beginner-friendly, no em dashes.
- Colors from `COL` in `core/theory.js`; roots red.
- Do not change the Scales tools or the `scales` shared settings.
- A dropdown opens on its first option (the stage enforces it), so A must be the first key.

## Review Focus

- Every key and both modes give a clean box: exactly two notes on each string, no fret below 0 or above 15.
- Major and Minor of relative keys (C major, A minor) give the same frets for the same shape number, with a different red root.
- Old saved settings or a bad `key`/`mode` value must not crash `build` (fall back to A minor).
- Five tiles fit in one row at 1024x768 with titles not cut off.
- "Click only" and Start both work with `sound` off (no notes played, screen still moves on Start).

---

### Task 1: The box generator

**Files:**
- Modify: `src/core/theory.js` (add after `upDown`)
- Test: `tests/pentatonic.test.js` (create)

**Interfaces:**
- Produces: `pentShape(key, mode, n) -> { notes, from, to, root }`. `key` is the pitch class (0 to 11) of the root as named by the player; `mode` is `'min'` or `'maj'` (anything else means `'min'`); `n` is 1 to 5 (clamped). `notes` is 12 items `{ s, f, midi, iv }` rising in pitch, `s` 0 = low E, `iv` counted from `root`. `from`/`to` are the lowest and highest fret. `root` is the pitch class shown in red.

- [ ] **Step 1: Write the failing tests**

```js
import { describe, expect, it } from 'vitest';
import { pentShape } from '../src/core/theory.js';

const frets = sh => [0, 1, 2, 3, 4, 5].map(s => sh.notes.filter(x => x.s === s).map(x => x.f));

describe('pentShape', () => {
  it('A minor gives the five standard boxes', () => {
    expect(frets(pentShape(9, 'min', 1))).toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
    expect(frets(pentShape(9, 'min', 2))).toEqual([[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]]);
    expect(frets(pentShape(9, 'min', 3))).toEqual([[10, 12], [10, 12], [10, 12], [9, 12], [10, 13], [10, 12]]);
    expect(frets(pentShape(9, 'min', 4))).toEqual([[12, 15], [12, 15], [12, 14], [12, 14], [13, 15], [12, 15]]);
    expect(frets(pentShape(9, 'min', 5))).toEqual([[3, 5], [3, 5], [2, 5], [2, 5], [3, 5], [3, 5]]);
  });
  it('every key, mode and shape is two notes a string, rising, inside frets 0 to 15', () => {
    for (let key = 0; key < 12; key++) for (const mode of ['min', 'maj']) for (let n = 1; n <= 5; n++) {
      const sh = pentShape(key, mode, n);
      expect(frets(sh).every(f => f.length === 2)).toBe(true);
      expect(sh.notes.every((x, i) => i === 0 || x.midi > sh.notes[i - 1].midi)).toBe(true);
      expect(sh.from).toBeGreaterThanOrEqual(0);
      expect(sh.to).toBeLessThanOrEqual(15);
      const ints = mode === 'maj' ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10];
      expect(sh.notes.every(x => ints.includes(x.iv))).toBe(true);
    }
  });
  it('C major is the same frets as A minor, with C as the root', () => {
    for (let n = 1; n <= 5; n++) expect(frets(pentShape(0, 'maj', n))).toEqual(frets(pentShape(9, 'min', n)));
    expect(pentShape(0, 'maj', 1).root).toBe(0);
    expect(pentShape(9, 'min', 1).notes[0].iv).toBe(0);
  });
  it('bad input falls back, never throws', () => {
    expect(frets(pentShape(9, 'x', 9))).toEqual(frets(pentShape(9, 'min', 5)));
    expect(frets(pentShape(NaN, undefined, 0))).toEqual(frets(pentShape(0, 'min', 1)));
  });
});
```

- [ ] **Step 2:** Run `npx vitest run tests/pentatonic.test.js`. Expected: FAIL, `pentShape` is not exported.

- [ ] **Step 3: Implement `pentShape` in `src/core/theory.js`**

Algorithm: minor root `m = mode === 'maj' ? key + 9 : key`. The first note is `m + [0, 3, 5, 7, 10][n - 1]` at its lowest fret on the low E string. Walk up the minor pentatonic from there, two notes to each string, low E to high e (`f = midi - OPEN[s]`). If the lowest fret is below 1, move the whole box up 12 frets; if the highest fret then passes `MAXF`, move it back.

- [ ] **Step 4:** Run `npx vitest run tests/pentatonic.test.js`. Expected: PASS.

- [ ] **Step 5:** Commit: `Pentatonic shapes: the five boxes for any key`.

### Task 2: The five tools, on the home screen

**Files:**
- Create: `src/tools/pentatonic.js`
- Modify: `src/tools/index.js`, `src/shell/home.js`, `src/styles.css`, `src/core/glossary.js`, `CLAUDE.md`
- Test: `tests/pentatonic.test.js`

**Interfaces:**
- Consumes: `pentShape` (Task 1); `upDown`, `COL`, `INT`, `STR_NAME`, `noteName`, `mod` from `core/theory.js`; `handFret`, `positionFingers`, `fingerAt`, `FINGER_KEY` from `core/fingering.js`; `pluck` from `core/audio.js`; `fretboard` from `ui/fretboard.js`.
- Produces: `export const pentTools` (array of five tool objects, ids `pent-1` to `pent-5`, `group: 'Pentatonic Shapes'`, titles `Shape 1` to `Shape 5`).

- [ ] **Step 1: Write the failing tests** (append; mock `../src/core/audio.js` at the top of the file as `tests/lead-solo-tools.test.js` does)

```js
describe('pentatonic shape tools', () => {
  it('five tools in their own list on the home screen', () => {
    expect(pentTools.map(t => t.id)).toEqual(['pent-1', 'pent-2', 'pent-3', 'pent-4', 'pent-5']);
    expect(GROUPS.find(g => g.id === 'Pentatonic Shapes')).toMatchObject({ unit: 'shape' });
    expect(stepOf(pentTools[1])).toMatchObject({ n: 2, of: 5, next: pentTools[2], unit: 'shape' });
    expect(toolById('pent-5')).toBe(pentTools[4]);
    for (const t of pentTools) { expect(whatFor(t.id)).not.toBe(''); expect(wordsFor(t.id).length).toBeGreaterThan(0); }
  });
  it('starts in A minor, shares key and mode, has no scale or position control', () => {
    const t = pentTools[0];
    expect(t.defaults).toMatchObject({ key: 9, mode: 'min', label: 'order' });
    expect(t.shared).toEqual({ id: 'pent', keys: ['key', 'mode'] });
    const c = t.controls(t.defaults);
    expect(c.map(x => x.key)).toEqual(['key', 'mode', 'label', 'sound']);
    expect(c[0].options[0]).toEqual([9, 'A']);
    expect(t.subdiv()).toBe(1);
  });
  it('plays up and back down, one note a step, and draws without a clock', () => {
    for (const t of pentTools) for (const s of [t.defaults, { ...t.defaults, mode: 'maj', label: 'finger', sound: true }, { key: 'zz', mode: null }]) {
      const rt = t.build(s, {});
      expect(rt.length).toBe(22); // 12 up, 10 back down
      expect(rt.stepOn).toBe('tick');
      const el = { clientWidth: 680, clientHeight: 400, innerHTML: '' };
      for (let i = 0; i < rt.length; i++) { rt.draw(el, i, true); expect(el.innerHTML).toContain('<svg'); expect(rt.now(i).big).toBeTruthy(); rt.sound(i, { time: 0, sub: 0 }); }
      expect(rt.strip(0)).toHaveLength(12);
    }
  });
});
```

Imports: `pentTools` from `../src/tools/pentatonic.js`; `GROUPS`, `stepOf`, `toolById` from `../src/tools/index.js`; `whatFor`, `wordsFor` from `../src/core/glossary.js`.

- [ ] **Step 2:** Run `npx vitest run tests/pentatonic.test.js`. Expected: the new tests FAIL (module missing).

- [ ] **Step 3: Write `src/tools/pentatonic.js`**

Copy the single-position path of `tools/scale-positions.js` (`build`, `draw`, `now`, `strip`, `sound`, `tap`, `legend`) and drop the chord, the walk and Root to root. Decisions:
- Controls, in order: Key (`select`, pitch classes in the order A E D G C B F# Db Ab Eb Bb F, labelled with `noteName`), `mode` (`seg`: `['min', 'Minor'], ['maj', 'Major']`, label "Minor or Major"), `label` ("Show on dots": Order, Fingers, Intervals, Notes), `sound` ("Play the notes", toggle).
- Sequence: `upDown(shape.notes)`. While live the neck zooms to `from - 1` to `to + 1`.
- Region label over the box: `Shape N`, colored `COL.ring`.
- Readout line: `Note 3 of 12. Root, A string, fret 7` (add `, finger 3` in Fingers), as in scale-positions.
- Legend: root, "Play this one", and `FINGER_KEY` in Fingers. In Major add the text line `Same shape as <relative minor> minor pentatonic`.
- Blurbs: Shape 1 `Starts on the root. The one to learn first`; 2 to 5 `Starts on note N of the scale`.
- Tips (5): the five shapes are the same five notes in five places; red dots are the root, home; one note per click, raise the tempo to go faster; Minor and Major use the same shapes with a different home note; shape 5 joins back to shape 1 twelve frets up.

- [ ] **Step 4: Wire it in**

- `tools/index.js`: add `{ id: 'Pentatonic Shapes', unit: 'shape' }` to `GROUPS` after Exercises; add `...pentTools` to `tools`; fix the "Keep each area to 4 steps" comment to name both lists.
- `core/glossary.js`: `family()` maps ids starting `pent-` to `'pentatonic-shapes'`; add its `WHAT` line (`One of the five pentatonic shapes, up and down in time. Together the five cover the whole neck, so knowing them means you can solo anywhere.`) and `WORDS` (`['pentatonic', 'shape', 'root', 'position', 'majmin', 'relminor', 'fingers', 'bpm', 'clean']`).
- `shell/home.js` + `styles.css`: a page of exactly five tiles gets class `five`: `.steps-row.five { grid-template-columns: repeat(5, minmax(0, 1fr)); }`.
- `CLAUDE.md`: add the area to "Areas" (what it is, ids, shared `pent` settings, that it is a list like Exercises and why the boxes come from `pentShape`), and `Pentatonic Shapes` to the `group` list under "Adding a tool"; home grid now has one empty place.

- [ ] **Step 5:** Run `npm test` and `npm run build`. Expected: all pass, build succeeds. Fix any existing test that counts groups or tools.

- [ ] **Step 6:** Open `npm run dev` at 1024x768: home card, five tiles in one row, Shape 1 in A minor at frets 5 to 8, Start, Click only, Next link, Major, Fingers. Nothing scrolls.

- [ ] **Step 7:** Commit: `Pentatonic Shapes: a home card with the five shapes as timed drills`, then push to `main` (that is how the app goes live).
