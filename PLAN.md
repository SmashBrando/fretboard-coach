# Fretboard Coach: Build Plan

This is the working plan for growing Fretboard Coach from a single-file prototype into a full practice app. Work through it phase by phase. Each feature has acceptance criteria so it's clear when it's done.

See `CLAUDE.md` for how the code is organized.

## Status (21 November 2026)

Direction: a personal app used on an iPad in landscape (or a laptop), with no page scrolling. The phone-first notes further down are out of date wherever they conflict with this.

Done:
- Vite project, modules, unit tests. Clock with lookahead scheduling, count-in, beats per bar, tempo changes while running.
- Home with four areas that match lessons (Drills, Chords, Scales, Songs); practice stage with setup and playing states, tap anywhere to stop.
- Practice log: every run saved, clean or not yet, per-tool chart, minutes this week, streak, JSON backup. Lesson notes page.
- Drills: alternate picking, CAGED shape changes (shows the next shape faded on the neck), one-minute changes. The C and A major scale drills were folded into Scale positions.
- Chords: CAGED shapes, keys and chords, chord progressions, power chords, strumming patterns.
- Scales: scale positions, notes on the neck, play a scale over chords.
- Songs: backing tracks in all twelve keys, and six public-domain melodies in C with chords. Uploading Guitar Pro files and text tabs was built and then taken off the home screen (29 November 2026); the player code remains.
- Metronome (own screen, remembers its tempo, adjustable while running, optional speed-up every N bars) and tuner.
- Definitions: a Words page and a "What is this?" panel in every tool.
- The old single-file app has been retired.

Built but put away until lessons reach them: intervals, connect two positions, techniques, phrase prompts, major or minor (ear), name the interval (ear).

Not done:
- Hosting is set up for Cloudflare Workers at fretboard-coach.brandonkidd.io (`wrangler.jsonc`). Still to check on the real iPad once it is live: the tuner's microphone, keeping the screen awake, and installing to the home screen. The address is open to anyone who has it; Cloudflare Access could limit it to the owner.
- Offline use (service worker).
- From the plan below: today's practice routine, custom finger patterns and saved instructor drills (5.1), chord chart editor (7.4), ear training for progressions, Karplus-Strong guitar tone, left-handed neck, 3-notes-per-string scales.

---

## The student's goals (from the instructor)

1. **Learn each chord shape** (CAGED, open chords, power chords).
2. **Learn how to move between shapes** (in time, up and down the neck).
3. **Learn scales and get faster** (major scale in C and A, pentatonic, alternate picking drills).

Every feature should serve at least one of these. The dashboard should make that link visible.

## Guiding principles

- **Beginner first.** Plain language, one idea per screen, a "How to practice" card on every screen.
- **iPad first, hands off.** Practice happens with an iPad in landscape in front of the player. Tap Start, then nothing needs touching until Stop. No page scrolling. The playing state is sized to read from behind a guitar.
- **One master clock.** The metronome drives everything (chords, scale walks, drills, songs). Never add a second timer.
- **Sound is optional but available.** Click, notes and chords can each be turned on or off.
- **Copyright.** Never hardcode copyrighted riffs, melodies, lyrics or tabs. Built-in songs must be in the public domain. Chord-name progressions are fine.
- **Writing style.** No em dashes in app copy.

---

## Phase 0: Project setup

Move from one HTML file to a small, maintainable project before adding big features.

- [ ] `git init`, add `.gitignore` (node_modules, dist).
- [ ] Set up **Vite** with vanilla JS (or TypeScript if preferred). No framework needed yet.
- [ ] Split `index.html` into modules:
  ```
  src/
    main.js              app start, router
    state.js             state object, load/save, migrations
    theory/
      notes.js           OPEN tuning, note names, spelling, intervals
      shapes.js          CAGED + power chord shapes, voicings(), pickVoicing()
      scales.js          SCALES, positionNotes(), trimRoots(), upDown()
      progressions.js    PROGS, progChords(), key ladder
    audio/
      context.js         ensureAudio()
      clock.js           master clock, subdivisions, auto speed-up
      sounds.js          click, pluck, strum
    ui/
      fretboard.js       SVG neck (realistic spacing)
      chordbox.js        chord diagrams
      metronome-bar.js   bottom bar + settings
      components.js      seg(), cards, strips
    sections/
      dashboard.js
      theory/ (caged.js, keys.js, intervals.js, neck-notes.js)
      rhythm/ (progressions.js, power-chords.js, strumming.js, changes.js)
      lead/ (scales.js, solo.js, techniques.js)
      drills/ (scale-drill.js, picking.js, shape-changes.js)
      ear/ (ear-training.js)
      songs/ (library.js, player.js, gp-import.js, text-tab.js)
      tools/ (tuner.js, log.js)
  ```
- [ ] Add **Vitest** and unit tests for the theory layer (see Testing below).
- [x] Hosting: Cloudflare Workers, static files only (`wrangler.jsonc`).
- [ ] **Accept:** `npm run dev` runs the app with the same behavior as today's `index.html`. Tests pass.

### Clock upgrade (do in Phase 0)
The current clock uses `setTimeout` with drift correction. Under load, visuals and sound can drift.
- [ ] Move to **Web Audio lookahead scheduling**: schedule clicks and notes about 100ms ahead on `AudioContext.currentTime`, and drive visuals from a `requestAnimationFrame` loop that reads the scheduled times.
- [ ] Keep the public API: `start()`, `stop()`, `setBpm()`, `onBeat(cb)`, `onBar(cb)`, `onSub(cb)`, `subdiv`.
- [ ] **Accept:** at 200 BPM with 4 notes per click, clicks stay even (check by recording the output or logging scheduled times).

---

## Phase 1: Dashboard home

Replace the top tabs with a home screen where the student picks what to work on.

- [ ] Home shows section cards: **Theory, Rhythm, Lead, Drills, Ear, Songs** (Songs and Ear can show "coming soon" until built).
- [ ] Each card has: title, one-line "what you'll learn", goal tags (1, 2, 3 from the goals above), and progress (e.g. "4 of 9 lessons done" or "Top BPM: 96").
- [ ] **"Today's practice"** card at the top: a suggested 15 to 20 minute routine built from the student's goals (e.g. 5 min shape changes, 5 min C major scale, 5 min picking drill, 5 min soloing). Tapping starts the first item; a "Next" button moves through the routine.
- [ ] Inside a section: a list of lessons/tools, then the tool screen. Back button returns to the section, and home is one tap away.
- [ ] Keep hash routing with readable names (`#home`, `#theory/caged`, `#drills/picking`).
- [ ] Metronome bar stays on every screen, including home.
- [ ] **Accept:** on a 390px-wide phone, any tool is reachable in two taps from home, and the metronome is always visible.

### Section map (what moves where)

| Section | Contains |
|---|---|
| **Theory** | CAGED (steps 1 to 3), Keys and roots (key ladder), Intervals, Notes on the neck |
| **Rhythm** | Chord progressions (current Chords tab), Power chords, Strumming patterns, Chord change trainer |
| **Lead** | Scale positions (current Scales tab), Soloing over progressions (current Solo tab), Techniques |
| **Drills** | C and A major scale drills, Alternate picking triplets, CAGED shape changes, Practice log |
| **Ear** | Major vs minor, intervals, chord progression ID |
| **Songs** | Upload library, player, chord charts |

---

## Phase 2: Theory

### 2.1 CAGED (exists, move in)
- [ ] Keep steps 1 to 3 as-is.
- [ ] Add "Mark as learned" per shape; feeds dashboard progress.

### 2.2 Keys and roots (exists inside Chords, move here)
- [ ] Interactive key ladder: tap a degree to hear its chord and see it on the neck.
- [ ] Add **relative minor** explainer: same 7 notes, starting on note 6.

### 2.3 Intervals
- [ ] Pick a root on the neck; show where R, 2, b3, 3, 4, 5, 6, b7, 7 and the octave sit (as shapes, e.g. "the 5th is one string up, two frets up").
- [ ] Tap any interval to hear root then interval.
- [ ] Note the B-string shift (one fret higher on the B string).
- [ ] **Accept:** every interval shape is correct on all string pairs, including across G to B.

### 2.4 Notes on the neck
- [ ] Learn mode: show natural notes on the low E and A strings, then all strings.
- [ ] Quiz mode: a dot lights up, student picks the note name (multiple choice), or a note name shows and student taps the fret. Timed rounds, best score saved.
- [ ] Landmarks hint: frets 3, 5, 7, 9, 12.
- [ ] **Accept:** quiz scores save per string and show on the Theory card.

---

## Phase 3: Rhythm

### 3.1 Chord progressions (exists, move in)
- [ ] **Strum the chord** when it changes (strum synth, see Audio), toggle in settings.
- [ ] Tap any chord diagram to hear it.
- [ ] Add power chord voicing option ("Where on the neck" + "Chord type: full / power chords").

### 3.2 Power chords
- [ ] Root-6 and root-5 power chord shapes (R, 5, octave), plus 2-note versions.
- [ ] Interactive: pick a note, see both shapes, hear them.
- [ ] Muting tips: index finger lightly touches strings you're not playing.
- [ ] Practice: move a power chord shape between frets on the beat (like CAGED Slide step).
- [ ] Preloaded **chord-name charts** (names and bar counts only, no riffs) for the student's song list where the progressions are verified, e.g. "Smells Like Teen Spirit" uses F5, Bb5, Ab5, Db5. Verify each chart against a licensed source before adding.
- [ ] **Accept:** power chord root names are correct on both strings for all 12 notes.

### 3.3 Strumming patterns and counting
- [ ] Teach counting: "1 & 2 & 3 & 4 &" with downstrokes on numbers and upstrokes on "&".
- [ ] Pattern grid: 8 slots per bar (eighth notes), each slot is Down, Up, Miss (hand moves but doesn't hit), or Mute (palm/fret-hand mute, shown as X).
- [ ] Preset patterns: all downs, down-up eighths, "D D U U D U" (folk), and a muted-strum pattern for grunge-style playing.
- [ ] Playback highlights the current slot in time with the master clock; optional strum sound plays the current chord.
- [ ] Custom pattern editor (tap slots to cycle D/U/miss/mute), saved to localStorage.
- [ ] Combine with progressions: play a progression using a chosen strum pattern.
- [ ] **Accept:** at any BPM, the highlighted slot matches the click, and "&" slots land exactly halfway between clicks.

### 3.4 Chord change trainer (one-minute changes)
- [ ] Pick two chords; count how many clean changes in 60 seconds (student taps a big button each change).
- [ ] Save best score per chord pair; show a chart over time.
- [ ] **Accept:** history persists and shows on the Rhythm card.

---

## Phase 4: Lead

### 4.1 Scale positions (exists, move in)
- [ ] Add **3-notes-per-string** major scale option alongside CAGED positions.
- [ ] "Connect positions" mode: show two neighboring positions and the shared notes.

### 4.2 Soloing (exists, move in)
- [ ] Add simple **phrase prompts**: "Play 3 notes, end on a target", "Repeat a 2-note idea", "Use one bend".
- [ ] Optional backing: strummed chords of the progression (synth) so solos have something to sit on.

### 4.3 Techniques
- [ ] Lessons with a short explanation, a fretboard example (generic exercises, not song riffs), and a metronome exercise for each:
  - Hammer-ons and pull-offs
  - Slides
  - Bends (half step and whole step, with target pitch played for reference)
  - Vibrato
  - Palm muting (needed for Enter Sandman style chugs)
- [ ] **Accept:** each technique has at least one exercise that runs on the master clock.

---

## Phase 5: Drills and practice log

### 5.1 Existing drills (move in)
- C and A major scales, Alternate picking triplets (1-4-2-1-3-2-4-3, moving string B to G to D to A to low E with high e held), CAGED shape changes.
- [ ] Let the student add **custom finger patterns** (e.g. 1-2-3-4, 1-3-2-4) and string pairs, using the same engine as the triplet drill.
- [ ] "Instructor drills" list: student can name and save any drill setup (key, position, pattern, subdivision, tempo range) to recall at the next lesson.

### 5.2 Practice log
- [ ] When the clock stops after at least 30 seconds on a drill, offer a one-tap log: "Clean at 92 BPM?" Yes / Not yet.
- [ ] Store entries: `{ id, date, drillId, drillSettings, bpm, subdiv, clean, durationSec }`.
- [ ] Per-drill chart of top clean BPM over time (simple SVG line chart, no library needed).
- [ ] Dashboard shows streak (days practiced in a row) and minutes this week.
- [ ] Export log as JSON (copy to clipboard) for backup.
- [ ] **Accept:** log survives reloads; chart updates after each entry.

---

## Phase 6: Ear training

- [ ] Major vs minor chord: play a chord, student picks which.
- [ ] Interval ID: play two notes, student picks the interval (start with R, 3, 5, octave; add more as scores improve).
- [ ] Progression ID: play a I-IV-V style progression, student picks which one from 3 choices.
- [ ] Adaptive difficulty: add options after 80% accuracy over 20 questions.
- [ ] **Accept:** scores save and show on the Ear card.

---

## Phase 7: Songs (user-uploaded tabs)

The student buys tabs (recommended: Songsterr Plus, which exports Guitar Pro files) and uploads them.

### 7.1 Library
- [ ] Song list stored in **IndexedDB** (files can be large): `{ id, title, artist, source, fileBlob, format, addedAt, lastPracticedAt, partIndex, notes }`.
- [ ] Upload button accepting `.gp`, `.gp3`, `.gp4`, `.gp5`, `.gpx`, `.txt`. Also a "Paste tab text" box.
- [ ] Delete and rename songs.

### 7.2 Guitar Pro import and player
- [ ] Use **alphaTab** (`@coderline/alphatab`) to parse and render Guitar Pro files and play them with its soundfont.
- [ ] **Part picker:** list the file's tracks (e.g. Rhythm Guitar, Lead Guitar, Bass) and let the student choose theirs; option to mute or solo tracks.
- [ ] Sync alphaTab tempo to the master clock BPM, or offer "song tempo %" (50%, 75%, 100%) plus the auto speed-up.
- [ ] **Loop a section:** select bars to repeat.
- [ ] Show the current notes on our fretboard component alongside alphaTab's tab view.
- [ ] **Accept:** a Songsterr-exported .gp file loads, shows all tracks, plays the chosen part at 60% speed, and loops 4 bars cleanly.

### 7.3 Text tab import
- [ ] Parser for standard ASCII tab (`e|---3---|`), six lines per system, handles multiple systems, bar lines, two-digit frets, and common symbols (h, p, /, \, b, x, ~). Ignore lyrics and chord-name lines.
- [ ] Text tab has no rhythm, so step through notes on each click (subdivision setting applies) or let the student set notes per beat.
- [ ] **Accept:** unit tests cover a sample tab with all symbols and two-digit frets.

### 7.4 Chord charts
- [ ] Simple chart editor: sections (Intro, Verse, Chorus), chords per bar, strum pattern per section.
- [ ] Plays on the master clock with strum sound.

---

## Phase 8: Tuner

Needs microphone access, so it only works in the hosted app (not in the claude.ai artifact).
- [ ] `getUserMedia` audio input, pitch detection (autocorrelation or YIN) in an `AudioWorklet`.
- [ ] Show nearest string (E A D G B e), cents sharp or flat, and a needle.
- [ ] **Accept:** within ±3 cents of a reference tuner on all six strings.

---

## Phase 9: Polish

- [ ] **PWA:** manifest + service worker so it installs on the phone home screen and works offline.
- [ ] Settings page: left-handed neck (mirror), label default, sound toggles, reset data.
- [ ] Accessibility: buttons have labels, colors are not the only signal (labels inside dots), respects reduced motion.
- [ ] Optional later: account and sync across devices.

---

## Audio engine notes

- **Click:** short square-wave blip, accented on beat 1 (exists).
- **Note:** current triangle + sine pluck works. Upgrade to **Karplus-Strong** plucked string for a more guitar-like tone.
- **Strum:** play chord notes low to high with 12 to 20ms between strings (reverse for upstrokes), shorter decay for muted strums.
- All sound starts from a user gesture (`ensureAudio()` on first tap).

## Data and storage

- `localStorage` key `fretcoach`: settings and lightweight state (versioned with `state.v`; add migrations when the shape changes).
- **IndexedDB:** practice log, song files, custom drills, quiz scores.
- Never store anything that must not be lost only in localStorage; offer JSON export.

## Testing

- **Unit tests (Vitest):**
  - `voicings()` for all 12 roots x major/minor x every shape: correct notes, frets within 0 to 15.
  - `pickVoicing()` open mode returns standard open chords for C, A, G, E, D, Am, Em, Dm.
  - `spell()` spells every major key correctly (e.g. F# major has E#, Db major has Gb).
  - `positionNotes()` produces strictly rising pitches with no duplicates.
  - Triplet drill sequence: correct finger/string/fret for each step and string pair.
  - Power chord shapes and text tab parser.
- **Manual checks each phase:** 390px phone width and desktop; metronome visible on every screen; sound toggles work; no console errors.

## Open questions for the student

- Which positions did the instructor show for the C and A major scales? (Set as defaults in the drills.)
- Starting fret for the triplet picking drill? (Default is fret 5.)
- Right or left handed?
- Practice routine length to suggest on the dashboard (15, 20, 30 minutes)?
