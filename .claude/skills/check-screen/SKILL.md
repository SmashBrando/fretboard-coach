---
name: check-screen
description: Check how a Fretboard Coach screen looks at iPad size and take screenshots. Use after any change that shows on screen, before pushing it.
---

1. Run `npm run dev` in the background and open the changed screen in a browser tool. Tools are at `#/tool/<id>`, areas at `#/area/<name>`.
2. Look at it at 1180x820 (the owner's iPad) and at 1024x768 (the smallest size that must fit).
3. For a timed tool, look at it before Start and also while playing, after the count-in. Playing hides the side panel and makes everything bigger, so problems often show in only one of the two.
4. Try the longest content: the setting with the most notes, the longest names, any switch that adds labels.

Look at the pictures for what he keeps having to correct:
- cut off, overlapping, cramped or misaligned
- anything that makes the page scroll. The page hides overflow, so check that no element ends below or beyond the window.
- text nobody asked for
- a control whose effect is not clear from the screen

Fix what you find and look again. Save the pictures outside the repo and give him the full paths, with one line on what each shows. A desktop browser cannot prove sound, the microphone, or anything only Safari on the iPad does, so say when a change depends on one of those.

Stop the dev server when finished.
