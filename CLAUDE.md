# Fretboard Coach

A personal guitar practice app. One student (the owner) uses it to follow lessons from an instructor: CAGED, chord progressions, scales, soloing and technique drills. Not for sale or public use. New tools get added as new things are taught.

## How it is used
- iPad in landscape in front of the player, guitar in hands. A laptop is the second target. Phones are not designed for.
- The player taps Start, then does not touch the screen again until they stop. Every timed tool also has "Click only" beside Start: the metronome runs with no count-in, the screen stays still and nothing is played for them.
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
- `src/core/store.js`: settings in `localStorage` (`fretcoach2`). A tool can share some settings with other tools (`shared: { id, keys }`), which is how the chord or scale picked in one step is still there in the next. The practice log, lesson notes and History screen were removed at the owner's request (December 2026): nothing is recorded any more. The store still has the old log and notes code and still loads what is already saved in IndexedDB (`fretcoach`), but no screen shows it or adds to it. Do not delete the saved data.
- `src/core/fingering.js`: which finger plays each note. `gripFingers(v)` for a chord grip, `positionFingers(notes)` for a scale in one position. Open chords come from a small table of the usual beginner fingerings; everything else is worked out. Unit tested.
- `src/core/awake.js`: keeps the screen on for the whole app (Wake Lock), taking the lock again whenever the app comes back to the front. Screens do not manage it.
- `src/core/stats.js`: practice log maths. No longer used by any screen (see the store).
- `src/ui/`: `fretboard.js` (SVG neck that fills its container, can zoom to a fret range, can be made tappable), `chordbox.js`, `chart.js`, `dom.js`.
- `src/shell/`: `home.js` (the areas and their steps), `stage.js` (the practice screen every tool runs in), `widgets.js` (the floating metronome and tuner), `words.js` (the Terms page), `song.js` (one song: text tabs run on the stage, Guitar Pro files use the alphaTab player), `songs.js` (adding songs).
- `src/tools/`: one file per tool, listed in `tools/index.js` together with the home screen groups.

## Areas
The home screen is a grid of cards (four across, two down): the three areas, Exercises, then Chords and Backing Tracks, with the empty places left for future features. Metronome and Tuner are buttons in every screen's top bar (they open floating panels, see Metronome and tuner below) and Terms is a link in the home top bar. An area card opens that area's page (`#/area/<name>`, `area` in `shell/home.js`), which shows its numbered steps in the order to learn them; Back inside a step returns there. A step is a tool of its own. Its place in `tools` in `tools/index.js` is its step number. Inside a tool the top bar says "Scales, step 2 of 4" and has a Next step link.
- CAGED: 1 The open chords (`caged-open`), 2 One shape at a time (`caged-slide`), 3 The whole neck (`caged-all`), all three made by `cagedStep` in `tools/caged.js`, then 4 Shape changes in time (`tools/shape-changes.js`). Steps 2 to 4 share the chord, major or minor, and the Play choice.
- Scales: 1 The scale and its chord (`tools/scale-chord.js`: the chord shape shown inside the scale position), 2 One position in time (`scale-positions`), 3 Every position (`scale-all`, the same code walking all five positions, each ending on its chord). They share the key and scale; steps 1 and 2 also share the position. The point of this area is pairing each scale position with its chord.
- Chord progressions: 1 The chords of a key (`keys-chords`), 2 Progressions in time (`chord-progressions`).
- Exercises: 16 warm-ups: 14 from the instructor's "Exercise Tabs" sheet and two from a handwritten one, Pentatonic Groups of 3 and String Skipping (`core/exercises.js`, each made into a timed tool by `tools/exercise.js`, ids `ex-<name>`). It is a list to work through, not steps to learn in order (`unit: 'exercise'` on its group), so it is the one area allowed more than four tools: its page shows 16 tiles in four rows, and with more than 16 the tiles scroll inside their own box while the page stays still (the owner asked for it, December 2026). Tiles are numbered without the word Step, and the top bar says "Exercises, 3 of 16" with a Next link. Most are stored as the tab text the instructor wrote and read by `core/texttab.js`; where the sheet says "continue the pattern" the rest is generated. The handwritten two are written going up only and `down: true` plays them back down (`topTwice` repeats the top note so groups stay whole). Two settings are shared by every exercise: `view` (on the neck, or as tab drawn by `runTab` in `ui/tab.js`, with the row being played on top and `group` notes between divider lines) and `order` (number the notes in the order they are played; on the neck a dot lists every time it is still to be played on this way up or down, `turnsAhead`, with a + when they do not all fit). To add one, add an entry to `EXERCISES`. The neck can show past fret 15 for these (`max` in `fretboard`).

Backing tracks (`tools/backing-tracks.js`, list in `core/backing.js`) has its own home card, not a place in an area, because it goes with chords and scales alike. It is real recordings by Tim Thurau (TGuitar), picked by key. The app holds no audio: tapping a track loads Bandcamp's own embedded player for it, which streams from the artist's page. The player is drawn 1.1 times its size and takes the right 57% of the box. To its left are the key, tempo, style and scale, and under those the track's chord progression, one box per bar (`core/backing-chords.js`: chord names copied from each track's description on Bandcamp, by track number; tracks not listed there fall back to the chords in their title). Each track card shows the first line of its chords. The track list is one of two places allowed to scroll (the owner asked for it, December 2026; the other is the Exercises tiles): cards have a fixed height so their three lines are never cut off, and the list scrolls inside its own box when a key has more tracks than fit. The page itself still never scrolls. Three side-panel buttons swap the track list for a view of the picked track (setting `view`: `scale`, `solo` or `chords`; tabs along the top of the view switch between them and Back to tracks returns the list). Scale ("Show the scale to play", and "Show it" beside the Play line) is the track's recommended scale on the neck (`scaleOnNeck` in `core/backing.js`): the whole neck or one of the five positions, with a chooser when the track has two scales. Solo ("Make up a solo for me") is a solo written by `makeSolo` in `core/improv.js` and drawn as tab by `ui/tab.js`: about 16 bars taken from the track's chords (a 12-bar blues stays 12), eight eighth-note slots to a bar, notes only from the scale in one position, a chord note at the start of each bar and after each chord change, with hammer-ons, pull-offs, slides and bends added. It is seeded (`soloSeed`), so it does not change on redraw; New solo picks a new seed. While the solo is open the chord boxes beside the player are hidden to make room (the tab has the chord names over each bar). Chords ("Show the chords to play") draws one diagram for each different chord in the track (`trackChords`, grips from `core/chords.js`, nearest type when the written chord is fancier) for playing rhythm. While a view is open the top bar's Back button closes the view and returns to the track list, the same as Back to tracks; it only leaves the screen from the list (the owner kept hitting it when he meant to close the view). Each view has an Expand button (setting `big`): the view is then laid over everything under the top bar, player and side panel included, so it is as large as the screen allows; Shrink puts it back. Expanded, the Chords view shows the bar-by-bar progression above the diagrams. The player is never rebuilt by any of this (when expanded it is only covered), so the music keeps playing. That is deliberate. The owner bought the tracks, but a purchase is a personal copy, not a right to republish, so the files must never be committed or put on the site (the `tracks/` folder is git-ignored for that reason). The older synthesised backing (`tools/solo-targets.js`, `bandBeat` in `core/solo.js`) is put away in `retired`.

Backing tracks, Chords (`tools/chord-finder.js`, a lookup of chord diagrams for any root and type; the grips are in `core/chords.js`) and Terms (definitions) are reached from home: Chords and Backing Tracks as cards, Terms in the top bar. Everything else is put away, not deleted: `tools/index.js` keeps the other tools in `retired` and says how to bring one back. Do not add a tool to the home screen unless the owner asks for it. Keep each area to four steps.

In CAGED steps 2 and 4, "Play" switches between the proper shape (every string) and the common grip, the part most players really use (`commonGrip` in `tools/caged.js`): E and A minor shapes in full, A major and C without the high e string, G on the D, G and B strings, D on the top three.

## Definitions
Every guitar term is defined once in `src/core/glossary.js`, in one or two plain sentences. It is meant to cover what a beginner or intermediate player meets, not only what the app uses. The Terms page shows one area at a time in a 3 by 4 grid with no scrolling, so an area holds at most 12 terms of about 200 characters each. The same file holds one line per tool saying what it is and why (`WHAT`) and which terms each tool should explain (`WORDS`), shown in each tool's "What is this?" popup. The popup has a title, a Close button and two tabs (How to Use It, Terms Used Here) and must not scroll, so a tool lists at most 9 terms and about 5 tips. When a tool uses a new term, add it there.

## Metronome and tuner
Both are floating panels (`src/shell/widgets.js`, December 2026, at the owner's request), not screens, so they can be used on top of any page. Every screen's top bar has a Metronome and a Tuner button (`launchers()`); each opens or closes its panel. A panel is dragged by its title, remembers where it was left, and stays open when the screen behind it changes. They live in `#widgets`, outside `#app`. The old addresses (`#/metronome`, `#/tool/tuner`) open the panel over home.

The owner's instructor wants a metronome running whenever possible. Timed tools have the clock (and "Click only"); everywhere else the floating metronome is the one to use (explore tools no longer have a metronome bar of their own). It keeps its own tempo (remembered between visits), every control works while it is running, it keeps running when its panel is closed (its top-bar button then shows the tempo), and under Options it can speed up by itself every N bars (default 5 BPM every 5 bars). A tempo set by hand is saved; tempo gained from the automatic speed-up is not, so the next start returns to the set tempo. There is still only one clock: whoever starts it takes it, and the previous user is told through `onStop` (starting a drill stops the floating metronome, and the other way round).

The tuner panel runs the tuner tool (`tools/tuner.js`: `build`, `draw`, `act`) with its Tuning and Listen for dropdowns above it. Closing the panel turns the microphone off.

## Songs
There is no Songs area. The built-in public-domain melodies (`core/tunes.js`, `tools/tune.js`, ids `tune-<id>`) and the code that plays uploaded songs (`shell/song.js`, `shell/songs.js`, `tools/song-tool.js`, `core/texttab.js`, alphaTab) are put away but still in the repo and still tested. If melodies come back, only add ones in the public domain.

## Adding a tool
Write a file in `src/tools/` that exports a tool object and add it to `tools` in `tools/index.js`, in step order within its area. Copy `scale-drill.js` (timed, with a neck) or `metronome.js` (timed, no neck). The stage (`src/shell/stage.js`) gives every tool the layout, settings panel, clock and count-in. Settings are saved under a tool's `id`, so do not change it. Keep each area to 4 steps or fewer.

Tool object:
- `id`, `group` (one of `GROUPS` in `tools/index.js`: CAGED, Scales, Chord Progressions, Exercises), `title`, `blurb` (one short line for the home tile), `tips` (array of strings, shown in the "How to use it" popover).
- `shared`: optional `{ id, keys }`. The named settings are read from and saved to a place shared with every tool that names the same `id`.
- `defaults`: this tool's settings. The stage adds `bpm`, `auto`, `autoInc`, `autoBars`, `autoMax`, `sound` for timed tools.
- `controls(s)`: array for the side panel. Each is `{ key, label, type: 'seg' | 'select', options: [[value, text], ...] }`, `{ key, label, type: 'toggle' }`, `{ type: 'row', items: [{ key, label, options }, { key, label, options }] }` (two dropdowns side by side, each under its own label, the first one short), `{ type: 'range', label, keys: [lowKey, highKey], min, max, step }` (one slider with two handles, a low and a high setting), `{ type: 'note', text }` or `{ type: 'button', label, act, value, big }` (calls `rt.act(act, value)`; `big: true` for the one main action of an explore tool). At most about 6 (7 if none is a long note) so the panel never scrolls at 1024x768.
- `mode`: leave out for a timed tool. `'explore'` for a tool with no clock of its own (no Start, no steps): explorers and quizzes. It has no bar along the bottom; the floating metronome is used with it.
- Timed only: `subdiv(s)` clock steps per click (1 for almost everything; see Conventions), `beats(s)` beats per bar (default 4), `noAuto: true` to hide auto speed-up. (`pace`, `paceUnit`, `describe`, `track`, `headline` and `history` are left over from the practice log and do nothing now.)
- `build(s, api)` returns the runtime `rt`:
  - `length`: number of steps. `stepOn`: `'tick'` (every subdivision), `'beat'`, or `'bar'` (with `barsPerStep`).
  - `draw(el, i, live)`: draw step `i` into the main area. `live` is true during count-in and playing. Usually calls `fretboard(el, {...})`, but may set any HTML. It is called again whenever the window resizes, so it must be cheap and must not keep state in the DOM.
  - `now(i)`: `{ big, line, sub, color, aside }` for the readout above the main area, or `null` to hide it.
  - `strip(i)`: `[{ top, main, bottom, on, root, color, step }]` for the row of step buttons, or `[]`.
  - `soundOn: 'beat'`: call `sound` on every beat even when steps are bars (used for the strummed backing).
  - `sound(i, ev)`: schedule this step's sound at `ev.time` (use `pluck`, `strum`, `chuck`, `tone` from `core/audio.js`). `ev` also has `sub`, `beat`, `bar`, `tick`, `bpm`.
  - `tap(midi)`: a dot on the neck was tapped in setup.
  - `act(name, value, element)`: an element with `data-tool="name" data-v="value"` was tapped. The stage redraws afterwards unless this returns `false`. `fretboard(el, { hit: true })` makes every fret tappable as `data-tool="fret" data-v="string:fret"`.
  - The top bar shows only the title. Tools still set `heading`, but the stage no longer shows it (the owner did not want subtitles there).
  - `onTick(ev)`, `everyTick: true`, `legend: [[color | 'ring', text]]`, `destroy()` (clear any timers; called when settings change or the screen is left).
- `api`: `toast(text)`, `redraw()`, `setStep(i)`, `set(key, value)` changes a setting and rebuilds. (`log` and `best` still exist and do nothing.)

Rules for tools: no page scrolling, everything fits at 1024x768; in a timed tool nothing needs a tap while playing; touch targets at least 44px; tool-specific CSS goes in a `.css` file next to the tool and is imported by it, using the color variables in `src/styles.css`.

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
