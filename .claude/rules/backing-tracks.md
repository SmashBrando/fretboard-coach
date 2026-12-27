---
paths:
  - "src/core/backing.js"
  - "src/core/backing-chords.js"
  - "src/core/improv.js"
  - "src/tools/backing-tracks.*"
---

# Backing tracks

- The recordings are Tim Thurau's (TGuitar). They only ever play through Bandcamp's own embedded player, streamed from his page. The owner's bought copies in `tracks/` are never committed or served.
- Never rebuild the player when the view changes. It is only covered, so the music keeps playing.
- While the scale, solo or chords view is open, the top bar's Back button closes the view. It leaves the screen only from the track list. The owner kept hitting it when he meant to close the view.
- Track cards have a fixed height so their three lines are never cut off, and the list scrolls inside its own box.
- The made-up solo is seeded (`soloSeed`) so it does not change on redraw. Only New solo picks another.
- Chord names are copied from the artist's Bandcamp descriptions. Do not guess chords for a track that has none listed.
