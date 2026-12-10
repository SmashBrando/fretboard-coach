# Fretboard Coach

A personal guitar practice app. One student (the owner) uses it to follow lessons from an instructor: CAGED, chord progressions, scales, soloing and technique drills. Not for sale or public use. New tools get added as new things are taught.

## How it is used
- iPad in landscape in front of the player, guitar in hands. A laptop is the second target. Phones are not designed for.
- The player taps Start, then does not touch the screen again until they stop. Every timed tool also has "Click only" beside Start: the metronome runs with no count-in, the screen stays still and nothing is played for them. It is logged as practice time, never asked "was it clean".
- No page scrolling. Every screen fills the window exactly. If a tool has too many settings, they go in the side panel or a popover, never further down the page.

## Run it
- `npm run dev` for the laptop, `npm run ipad` to also serve it to the iPad over home Wi-Fi.
- `npm test` (Vitest), `npm run build` (Vite, output in `dist/`).
- Hosted on Cloudflare Workers as static files only (`wrangler.jsonc` serves `dist/`, no Worker script, no database) at fretboard-coach.brandonkidd.io. `npm run deploy` builds and publishes.

## Architecture
Vite, plain JavaScript modules, no framework.

- `src/core/theory.js`: notes, CAGED shapes, voicings, keys, progressions, scales, drill sequences. Pure functions, no DOM, no app state. Unit tested. Other pure helpers sit beside it (`rhythm.js`, `solo.js`, `lead.js`, `intervals.js`, `ear.js`, `pitch.js`, `texttab.js`).
- `src/core/clock.js`: the master clock. Sound is scheduled ahead on the Web Audio clock; visuals fire from an animation frame loop, delayed by the speaker latency so they match what is heard. Handles count-in, beats per bar and auto speed-up. Never add a second musical timer.
- `src/core/audio.js`: `click`, `pluck`, `strum`, `chuck`, `tone`. All take a start time. Must be unlocked by a tap (`ensureAudio`).
- `src/core/store.js`: settings in `localStorage` (`fretcoach2`); practice log, lesson notes and songs in IndexedDB (`fretcoach`); JSON backup of the log and notes (song files are not in the backup).
- `src/core/fingering.js`: which finger plays each note. `gripFingers(v)` for a chord grip, `positionFingers(notes)` for a scale in one position. Open chords come from a small table of the usual beginner fingerings; everything else is worked out. Unit tested.
- `src/core/awake.js`: keeps the screen on for the whole app (Wake Lock), taking the lock again whenever the app comes back to the front. Screens do not manage it.
- `src/core/stats.js`: practice log maths (best clean run, trend, minutes per week, streak). Unit tested.
- `src/ui/`: `fretboard.js` (SVG neck that fills its container, can zoom to a fret range, can be made tappable), `chordbox.js`, `chart.js`, `dom.js`.
- `src/shell/`: `home.js` (one row of tiles), `stage.js` (the practice screen every tool runs in), `history.js`, `notes.js`, `metronome.js`, `words.js`, `song.js` (one song: text tabs run on the stage, Guitar Pro files use the alphaTab player), `songs.js` (adding songs).
- `src/tools/`: one file per tool, listed in `tools/index.js` together with the home screen groups.

## Areas
The home screen is one row of three tiles and nothing else to pick from. The owner cut it down in December 2026 to what he is working on: chords through the CAGED shapes, and scales.
- Chords: CAGED shapes. One page in four steps: 1 Open, 2 Slide, 3 All, 4 In time. Steps 1 to 3 are `tools/caged.js` (an explore tool). Step 4 is the timed drill `tools/shape-changes.js`, a tool of its own that is not on the home screen. Both show the same Step control (`STEPS`), and each has a `go(key, value, s)` hook: the stage calls it before a setting changes, and if it returns a hash the stage goes there. That is how tapping a step moves between the two, taking the chord, major or minor, and the Play choice along. Runs are logged under `shape-changes`; the CAGED tile shows them through `statsFrom`.
- Scales: Scale positions, Backing tracks. Backing tracks has a Band feel (drums, bass and a plucked-string guitar from `core/audio.js`: `drum`, `bass`, `string`, `strumStrings`; the pattern is `bandBeat` in `core/solo.js`). All of it is synthesised, with no sound files.

The metronome, tuner, Words (definitions), lesson notes and history are in the top bar. Everything else is put away, not deleted: `tools/index.js` keeps the other tools in `retired` (so runs already logged still show in History) and says how to bring one back. Do not add a tool to the home screen unless the owner asks for it.

In CAGED shapes steps 2 and 4, "Play" switches between the proper shape (every string) and the common grip, the part most players really use (`commonGrip` in `tools/caged.js`): E and A minor shapes in full, A major and C without the high e string, G on the D, G and B strings, D on the top three.

## Definitions
Every music term the app uses is defined once in `src/core/glossary.js`, in one or two plain sentences. The same file holds one line per tool saying what it is and why (`WHAT`) and which terms each tool should explain (`WORDS`). They appear on the Words page and in each tool's "What is this?" panel. When a tool uses a new term, add it there.

## Metronome
The owner's instructor wants a metronome running whenever possible, so every practice screen has one: timed tools have the clock (and "Click only"), and explore tools get a slim metronome bar from the stage that shares its tempo with the Metronome screen (`noMetronome: true` leaves it off; only the tuner does). `src/shell/metronome.js` is its own screen, not a stage tool, and is independent of every drill. It keeps its own tempo (remembered between visits), every control works while it is running, and it can speed up by itself every N bars (default 5 BPM every 5 bars, switchable). A tempo set by hand is saved; tempo gained from the automatic speed-up is not, so the next start returns to the set tempo.

## Songs
There is no Songs area any more. Backing tracks (`tools/solo-targets.js`, id kept from its first name) now sits under Scales: a chord progression in any of the twelve keys, strummed on the clock, with the scale on the neck to improvise over. The built-in public-domain melodies (`core/tunes.js`, `tools/tune.js`, ids `tune-<id>`) and the code that plays uploaded songs (`shell/song.js`, `shell/songs.js`, `tools/song-tool.js`, `core/texttab.js`, alphaTab) are put away but still in the repo and still tested. If melodies come back, only add ones in the public domain.

## Adding a tool
Write a file in `src/tools/` that exports a tool object and add it to `tools` in `tools/index.js`. Copy `scale-drill.js` (timed, with a neck) or `metronome.js` (timed, no neck). The stage (`src/shell/stage.js`) gives every tool the layout, settings panel, clock, count-in, logging and history. Do not change a tool's `id` once it has logged runs. Keep each group to 8 tools or fewer.

Tool object:
- `id`, `group` (one of `GROUPS` in `tools/index.js`: Chords, Scales), `title`, `blurb` (one short line for the home tile), `tips` (array of strings, shown in the "How to use it" popover).
- `defaults`: this tool's settings. The stage adds `bpm`, `auto`, `autoInc`, `autoBars`, `autoMax`, `sound` for timed tools.
- `controls(s)`: array for the side panel. Each is `{ key, label, type: 'seg' | 'select', options: [[value, text], ...] }`, `{ key, label, type: 'toggle' }`, `{ type: 'row', label, items: [{ key, options }, { key, options }] }` (two dropdowns side by side that read as one choice, the first one short; add `step: 'key'` for back and next buttons that move the first dropdown one choice at a time), `{ type: 'note', text }` or `{ type: 'button', label, act, value }` (calls `rt.act(act, value)`). At most about 6 (7 if none is a long note) so the panel never scrolls at 1024x768.
- `mode`: leave out for a timed tool. `'explore'` for a tool with no clock of its own (no Start, no steps): explorers and quizzes. It still gets the plain metronome bar unless `noMetronome: true`.
- Timed only: `subdiv(s)` clock steps per click (1 for almost everything; see Conventions), `beats(s)` beats per bar (default 4), `pace(s, bpm)` the comparable speed number, `paceUnit`, `describe(s)` a short label saved with each run, `track: 'time'` to log minutes without asking "was it clean", `noAuto: true` to hide auto speed-up.
- `headline(run)`: optional, returns `{ num, unit }` for the home tile and history when BPM is not the right number (for example a quiz score).
- `history: false` for tools that never log anything.
- `build(s, api)` returns the runtime `rt`:
  - `length`: number of steps. `stepOn`: `'tick'` (every subdivision), `'beat'`, or `'bar'` (with `barsPerStep`).
  - `draw(el, i, live)`: draw step `i` into the main area. `live` is true during count-in and playing. Usually calls `fretboard(el, {...})`, but may set any HTML. It is called again whenever the window resizes, so it must be cheap and must not keep state in the DOM.
  - `now(i)`: `{ big, line, sub, color, aside }` for the readout above the main area, or `null` to hide it.
  - `strip(i)`: `[{ top, main, bottom, on, root, color, step }]` for the row of step buttons, or `[]`.
  - `soundOn: 'beat'`: call `sound` on every beat even when steps are bars (used for the strummed backing).
  - `sound(i, ev)`: schedule this step's sound at `ev.time` (use `pluck`, `strum`, `chuck`, `tone` from `core/audio.js`). `ev` also has `sub`, `beat`, `bar`, `tick`, `bpm`.
  - `tap(midi)`: a dot on the neck was tapped in setup.
  - `act(name, value, element)`: an element with `data-tool="name" data-v="value"` was tapped. The stage redraws afterwards unless this returns `false`. `fretboard(el, { hit: true })` makes every fret tappable as `data-tool="fret" data-v="string:fret"`.
  - `onTick(ev)`, `everyTick: true`, `heading`, `legend: [[color | 'ring', text]]`, `destroy()` (clear any timers; called when settings change or the screen is left).
- `api`: `log({ pace, label, seconds, clean, bpm })` saves a result for explore tools, `best()` returns the best logged run, `toast(text)`, `redraw()`, `setStep(i)`, `set(key, value)` changes a setting and rebuilds.

Rules for tools: no page scrolling, everything fits at 1024x768; in a timed tool nothing needs a tap while playing; touch targets at least 44px; tool-specific CSS goes in a `.css` file next to the tool and is imported by it, using the color variables in `src/styles.css`.

## Practice log
Every run of 10 seconds or more is saved when it stops: time, tool, settings, start tempo, top tempo, pace, duration, and clean (yes, no, or not rated). `pace` is the number that compares across settings (notes per minute for note drills).

## Conventions
- Interval labels (R, 3, 5...) by default, note names optional.
- Any tool that draws a chord or a scale position has a "Show on dots" control with a Fingers choice (1 index to 4 little finger, 0 open). `gripDots(v, label)` and `chordBox(v, scale, fingers)` take it; add a text-only legend line (`[null, FINGER_KEY]`) so the numbers are explained on screen.
- Colors: root `#e8604c`, 3rd `#4ea5e6`, 5th `#5cc287`, current note `#f0b44c`. Background is pine green `#0f1f1b`.
- Type: Bricolage Grotesque for headings and big numbers, Instrument Sans for everything else. Both bundled, no web requests.
- Playing state text must be readable from behind a guitar. Setup controls are at least 44px tall.
- A dropdown always opens on its first option unless the owner has chosen something (the stage enforces this), so put the most sensible starting choice first in the list.
- One note per click, always. No tool has a "Notes per click" setting (removed at the owner's request so the metronome is as plain as possible); to go faster you raise the tempo. `subdiv` above 1 is only for tools whose material really has notes between clicks (strumming counts "1 and", the built-in songs have quick notes) and is never a setting.
- Everything the owner chooses goes in the side panel. Do not put pickers (a row of key buttons, for example) in the main area next to the notes: rows of letters that mean different things confused him.
- Changes go live by pushing to `main` (Cloudflare builds and deploys it). The owner wants a commit and push at the end of each batch of edits, once tests and the build pass.
- Copy style: plain, beginner-friendly, no em dashes.
- Escape anything typed by the user or read from a backup file (`esc` in `ui/dom.js`).
- Do not hardcode copyrighted song riffs or melodies. Built-in songs must be in the public domain. Chord-name progressions are fine.

## Roadmap
See `PLAN.md` for what is done and what is left.
