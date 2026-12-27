---
paths:
  - "src/tools/**"
  - "src/shell/**"
  - "src/ui/**"
  - "src/styles.css"
  - "src/core/glossary.js"
  - "src/core/exercises.js"
---

# Screens and tools

The app sits on an iPad in landscape in front of someone holding a guitar. A laptop is second. Phones are not designed for.

## Layout
- No page scrolling. Everything fits at 1024x768 and looks right at 1180x820, the owner's iPad. Only two boxes may scroll inside themselves: the Exercises tiles and the backing track list.
- Extra settings go in the side panel or a popover, never further down the page. A panel holds about 6 controls, 7 if none is a long note.
- Everything the owner chooses goes in the side panel. No pickers beside the notes: rows of letters that mean different things confused him.
- Touch targets are at least 44px. Text shown while playing must be readable from behind a guitar.
- The top bar shows the title only, no subtitles.

## Playing
- After Start, nothing needs a tap until Stop.
- One note per click, always, and never a setting. To go faster, raise the tempo. `subdiv` above 1 is only for material with real notes between clicks, such as strumming and the Solo Lessons phrases, where the count (1 & 2 &) is shown under the notes.
- The instructor wants a metronome running whenever possible. Timed tools have the clock and "Click only"; every other screen has the floating metronome.

## Content
- Do not add a tool to the home screen unless he asks. Areas hold at most four steps. Exercises, Pentatonic Shapes and Solo Lessons are lists, not steps, so they may hold more.
- Dots show intervals (R, 3, 5) by default. Anything that draws a chord or scale position also offers Fingers, with `FINGER_KEY` in the legend.
- A dropdown opens on its first option, so put the best starting choice first.
- Define any new term once in `src/core/glossary.js`. The help popup must not scroll: at most 9 terms and about 5 tips per tool.
- Where there is a beginner shortcut and a better long-term habit, show the better habit and say why in a line.

## Adding a tool
- Copy `scale-positions.js` or `pentatonic.js`, and list it in `tools` in `src/tools/index.js`. `src/shell/stage.js` shows what the stage reads from a tool.
- Add its `WHAT` and `WORDS` entries in the glossary, and its id to `tests/saved-data.test.js`.
- `draw` runs again on every resize, so keep it cheap and keep no state in the page. Clear timers in `destroy`.
- To add an exercise, add an entry to `EXERCISES` in `src/core/exercises.js`. `tabOnly` means tab with no neck view.
- To add a solo phrase, add an entry to `LICKS` in `src/core/licks.js`. It must be written for this app and teach one thing.
- Use the color variables in `src/styles.css`, with tool CSS in a file beside the tool. Fonts are bundled: no web requests.
- Escape anything typed by the user or read from a file, with `esc` in `src/ui/dom.js`.
