# Plan

## Goal
Keep up with the owner's guitar lessons: add and adjust tools as his instructor teaches new things. No end date.

Current focus: warm-up exercises, pentatonic shapes, CAGED and chords, and soloing.

## In progress (at most 3)
Nothing right now.

## Inbox
Ideas only. Do not start any of these until the owner picks one.
- Use the app offline
- A suggested daily practice routine
- Custom finger patterns, and saving drills the instructor sets
- A chord chart editor
- Ear training for chord progressions
- A more realistic guitar sound
- A left-handed neck
- Scale positions with three notes per string
- Show how a chord is built from stacked 3rds, on the Chords screen: root, then the 3rd, then the 5th (then the 7th), first along one string and then as the shape you play. `CHORD_TYPES` in `src/core/chords.js` already has the notes
- Find any note from one you know, using octave shapes. The put-away tools `neck-notes.js` and `intervals.js` cover part of it

## Decisions
Newest first.

- **27 Dec 2026, open source under GPL v3.** Anyone can use and change the code, and versions they distribute must stay open. The instructor agreed to his exercises being public. Most of the app is the owner's own way of practicing the lessons.
- **27 Dec 2026, tests are part of the build.** Cloudflare runs `npm run build`, so a failing test stops the deploy.
- **27 Dec 2026, no staged tests, lint or typecheck.** The whole suite takes a few seconds and the project is small.
- **Dec 2026, Bumblebee and the two handwritten exercises are tab only.** The neck view was messy for them.
- **Dec 2026, Pentatonic Shapes has its own home card.** He wanted a shape two taps away with nothing to pick through. The boxes come from `pentShape`, because the CAGED positions give a messy shape in some open positions. They do not end on a chord. Design: `docs/superpowers/specs/2026-12-18-pentatonic-shapes-design.md`.
- **Dec 2026, backing tracks are real recordings on Bandcamp.** They replaced the synthesised band. They have their own home card because they go with chords and scales alike.
- **Dec 2026, the metronome and tuner are floating panels.** They can be used over any screen. Tempo gained from the automatic speed-up is not saved, so the next start returns to the tempo he set.
- **Dec 2026, the practice log, lesson notes and History were removed.** The owner asked. The saved data stays in the browser.
- **Dec 2026, the home screen shows only what he is working on.** Other tools are put away, not deleted. One place is left empty for a future feature.
- **Dec 2026, CAGED has a "common grip" beside the full shape.** Away from the nut, most players use only part of most shapes.
- **Dec 2026, the Scales area pairs each position with its chord.** That pairing is the point of the area.
- **Nov 2026, one note per click everywhere.** Two or three notes per click looked like a broken metronome.
- **Nov 2026, the open A chord is fingered 2, 1, 3.** The owner's choice.
- **Nov 2026, plain JavaScript, static files, no server.** Nothing to run or pay for, and saved data stays on each device.
