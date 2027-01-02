# Plan

## Goal
Keep up with the owner's guitar lessons: add and adjust tools as his instructor teaches new things. No end date.

Current focus: warm-up exercises, pentatonic shapes, CAGED and chords, and soloing.

## In progress (at most 3)
- Solo Lessons: twenty-two phrases. 1 to 5 beginner, 6 to 10 one technique each, 11 to 14 vibrato, release, two notes at once and an 8 bar solo, 15 to 22 a 12 bar blues, a 12 bar walk up and down the neck, bends on the thin strings, a ballad over chords, fast patterns, a 16 bar solo with three speeds, one that goes up to fret 22, and a metal solo in triplets that ends in tapping. Lessons 1 to 8 and 11 come in two shapes. For him to try. His instructor has not checked the fingering yet, and may offer a phrase.

## Inbox
Ideas only. Do not start any of these until the owner picks one.
- Use the app offline
- A suggested daily practice routine
- Custom finger patterns, and saving drills the instructor sets
- A chord chart editor
- Ear training for chord progressions
- The rock guitar sound in other tools
- A left-handed neck
- Scale positions with three notes per string
- Find any note from one you know, using octave shapes, with arrows between the matching notes (`arrows` in `src/ui/fretboard.js`). The put-away tools `neck-notes.js` and `intervals.js` cover part of it
- Solo Lessons in shape 5 (an octave lower), if two shapes turn out not to be enough
- The scrolling view from Solo Lessons (`src/ui/scroll.js`) on other screens where timing matters most. Shapes stay on the neck and patterns stay as tab

## Decisions
Newest first.

- **1 Jan 2027, the louder first click can be turned off.** He finds it distracting for some things. The switch is in the metronome's options and in a drill's Clock Options, and each is remembered on its own, like the click switches beside them. It stays on to start with.
- **27 Dec 2026, Solo Lessons put in a better order.** He asked if the lessons really build on each other. 1 to 16 did. Power Ballad was easier than the three before it, so it moved up to 18. Every bend before Face Melter was the same one, so High Bends (17) is new and comes first. Intermediate is now 6 to 14 and Advanced 15 on. Lesson numbers in older notes below are the old ones. Not added: lessons for nonstop picking, triplets and tapping, because those bars can already be played alone and the words now say to learn them first. The list has room for three more.
- **27 Dec 2026, Metal Storm (21).** The fast half of what he asked for. Each click is split into three (`per: 3`), counted 1 & a, with low chords struck on every click. The fretting hand stays at one place on the neck. Tapping is only in bars 13 to 16, so it can be practised alone; a tap is finger 5 in the code and T on screen, and no finger lights on the hand. Columns are too narrow for the words, so picking is shown with arrows. The full list of 21 is five rows of five, with no scrolling, and has room for four more. The notes are our own.
- **27 Dec 2026, Power Ballad (20).** The slow, singing half of what he asked for. The first note of every bar is in the chord behind it. It uses the full minor scale, and G# over the E chord. Bends stay on the notes he already bends. The notes are our own.
- **27 Dec 2026, chords behind the long solos.** He said Face Melter and Top of the Neck felt like something was missing. They were single notes over a click, so each bar now has a chord, struck on 1 and 3, made from the same guitar notes through a second amp with less drive. One switch, Play the chords. With the notes off he can solo over them. The chord name moves above the strings while playing, one a bar. A tapped note is heard alone.
- **27 Dec 2026, Top of the Neck (19).** He asked for one step above Face Melter that reaches fret 22: slow singing bends, blue notes, then a run up the neck. The notes are our own. It adds a bend held with vibrato. Only A and G minor fit under fret 22, so it keeps its own key. Two higher recordings were added from the same public domain set.
- **27 Dec 2026, Face Melter (18).** He asked for a long, fast rock solo with quick repeats and big changes of speed. The notes are our own. The click stays steady: notes are held for two clicks or more, then one a click, then two a click, so the count and the picking rule stay the ones he knows. Four notes a click was left out, because it needs a new way to count and would show half as much on the page.
- **27 Dec 2026, Solo Lessons name the key and the shape, and the key can be changed.** The scale is beside the hand, and the shape above the strings comes from where the hand is, so it changes when the hand moves. The keys are A, G, B and C minor: lower runs into open strings, higher runs out of neck. In the words of a phrase, frets and notes are written `{7}` and `{D}` so they move with the key.
- **27 Dec 2026, a level filter on the Solo Lessons list.** Beginner is 1 to 5, Intermediate 6 to 10, Advanced the rest. The numbers do not change, and the choice is remembered.
- **27 Dec 2026, longer solos, 15 to 17.** He wanted to get better at remembering longer solos, and missed blues, moving along the neck, and speed. Your Second Solo grew from 4 bars to 8, then Slow Blues (12 bars), Up and Down the Neck (12, shapes 1 to 3) and Shred Starter (8). Any four bars can be played alone. He did not need to see a whole solo at once, so with All chosen the page before Start shows the first four bars and playing scrolls through the rest.
- **27 Dec 2026, Solo Lessons sound like a rock guitar.** He compared six samples and picked real strings with heavy drive. The strings are single notes from FreePats, in the public domain, and the amp is made in the app (`src/core/lead-guitar.js`). He allowed recordings of single notes, never song audio, so the push check lets only `public/guitar/` through. Other tools keep the plain sound.
- **27 Dec 2026, Solo Lessons 11 to 14.** Vibrato, bend and release, two notes with one flat finger, then all of it in Your Third Solo: bars 1 to 4 in shape 1, bars 5 to 8 in shape 3. Eight bars do not fit before Start with fingers, picks and counts, so all 8 show as an overview and each half can be picked, shown in full and repeated on its own. Only Vibrato has the shape switch: 12 and 14 bend, and one flat finger does not reach the same pairs in shape 3.
- **27 Dec 2026, tests may take up to a minute each.** Long ones ran out of time and stopped a push when other work was using the computer. What they check did not change.
- **27 Dec 2026, no changing words above a Solo Lesson.** The note name, finger and pick line changed too fast to read, so the hand has that place, at the left. The hand is the key to the fingers, and the key under the strings has only signs such as b for bend.
- **27 Dec 2026, Solo Lessons 1 to 8 can be played in shape 1 or shape 3.** One switch, shared by all eight. Shape 3 is the same tune one string thicker. Its fingers follow the Pentatonic Shapes screen (hand over frets 9 to 12), except in lessons 1 and 8, where no fret 9 is needed and the first finger sits at fret 10. Lessons 9 and 10 stay in shape 1 because the bends would land on thicker strings. He is happy to have things to work on slightly ahead of his lessons, and will adjust as he goes.
- **27 Dec 2026, the tempo number can be typed**, in the metronome and on every timed screen, for big jumps such as 60 to 120.
- **27 Dec 2026, Solo Lessons 6 to 10 teach techniques.** The owner asked for hammer-ons, pull-offs, bends and so on. One technique each, then all together, in the same places on the neck as 1 to 5 so only the technique is new. The only bend is fret 7 on the G string, because its target can be checked against fret 5 on the B string. Vibrato is left out for now.
- **27 Dec 2026, Solo Lessons grew to five phrases and scrolls while playing.** He said the first one felt right. The whole phrase is on the page before Start, and scrolls while playing, with no setting to choose. Each finger has its own color, and a drawn hand lights up the finger to use. The look follows what he likes in the Gibson app: ringed circles on bare strings, words above the strings, and no boxes behind anything. Order: finger choice, gaps, repeating an idea, string skips, then all of it together.
- **27 Dec 2026, Solo Lessons starts with one phrase.** He can play scales and drills but not turn them into solos. Finger choice only matters when the hand moves, so the first phrase plays the same fret with two different fingers. Phrases are our own, in a familiar slow rock style, never a copy or imitation of a real solo. Notes on the "&" are allowed here because the count is on screen.
- **27 Dec 2026, made-up solos removed from Backing Tracks.** They did not work the way the owner hoped. The trouble is turning scales and drills into solos: fingers, timing and picking. Solo Lessons is for that. The old code is in git before this date.
- **27 Dec 2026, "How it's built" on the Chords screen.** It adds a chord's notes one at a time up one string, then shows the shape. It counts frets and does not name the jumps "major 3rd" and "minor 3rd", because the jump from the 3 to the 5 is also a 3rd and two meanings would confuse. Idea from videos the owner found; the wording and design are our own.
- **27 Dec 2026, open source under GPL v3.** Anyone can use and change the code, and versions they distribute must stay open. The instructor agreed to his exercises being public. Most of the app is the owner's own way of practicing the lessons.
- **27 Dec 2026, tests are part of the build.** Cloudflare runs `npm run build`, so a failing test stops the deploy.
- **27 Dec 2026, no staged tests, lint or typecheck.** The whole suite takes a few seconds and the project is small.
- **Dec 2026, Bumblebee and the two handwritten exercises are tab only.** The neck view was messy for them.
- **Dec 2026, Pentatonic Shapes has its own home card.** He wanted a shape two taps away with nothing to pick through. The boxes come from `pentShape`, because the CAGED positions give a messy shape in some open positions. They do not end on a chord. Design: `docs/superpowers/specs/2026-12-18-pentatonic-shapes-design.md`.
- **Dec 2026, backing tracks are real recordings on Bandcamp.** They replaced the synthesised band. They have their own home card because they go with chords and scales alike.
- **Dec 2026, the metronome and tuner are floating panels.** They can be used over any screen. Tempo gained from the automatic speed-up is not saved, so the next start returns to the tempo he set.
- **Dec 2026, the practice log, lesson notes and History were removed.** The owner asked. The saved data stays in the browser.
- **Dec 2026, the home screen shows only what he is working on.** Other tools are put away, not deleted. The place left empty went to Solo Lessons, so the grid of eight is now full.
- **Dec 2026, CAGED has a "common grip" beside the full shape.** Away from the nut, most players use only part of most shapes.
- **Dec 2026, the Scales area pairs each position with its chord.** That pairing is the point of the area.
- **Nov 2026, one note per click everywhere.** Two or three notes per click looked like a broken metronome.
- **Nov 2026, the open A chord is fingered 2, 1, 3.** The owner's choice.
- **Nov 2026, plain JavaScript, static files, no server.** Nothing to run or pay for, and saved data stays on each device.
