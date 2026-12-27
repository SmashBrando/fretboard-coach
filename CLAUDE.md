# Fretboard Coach

A guitar practice app built for one player, its owner, a beginner taking lessons. His lessons decide what gets built. The repo is public and open source (GPL v3) and others may use the code, but nothing is designed for them. Everything written here, `PLAN.md` included, can be read by anyone.

`PLAN.md` holds the current goal, what is in progress, the idea inbox and past decisions with their reasons. Read it before proposing or starting anything new.

## Commands
- `npm ci` installs, and turns on the push check in `.githooks/`.
- `npm run dev` runs it. `npm run ipad` also serves it over home Wi-Fi.
- `npx vitest run tests/pentatonic.test.js` runs one test file. `npm test` runs them all in a few seconds.
- `npm run build` runs every test, then builds. This is the check for done.
- There is no typecheck or lint.

## Done
A change is done when `npm run build` passes. If it changes anything on screen, it also needs the `check-screen` skill: look at it at iPad size, fix what is wrong, and give the owner the screenshots. Show the command and its result, and say plainly what was not checked.

Then commit and push to `main` without asking. That is the deploy: Cloudflare builds `main` and publishes it to fretboard-coach.brandonkidd.io within a minute or so. Push finished batches, not half-done work. Do not use `npm run deploy`.

`main` is production. If work happens on a branch, delete the branch here and on GitHub as soon as it is merged. Cloudflare's build fails on every branch except `main`; the owner is fine with that.

## When the owner asks for a change
Restate it in four lines first:
1. What he wants, and where in the app.
2. The problem or goal behind it.
3. What done means.
4. What is out of scope.

Fill in what his words and the code already tell you. Ask only for what is missing, one question at a time. If done and scope are already clear, start, and show the four lines as you go.

- Small, clear changes: just do them.
- A new tool, a new screen or a removal: send a short brief built from the four lines and wait for his OK.
- Questions and exploration: just answer. No four lines.
- Ideas ("maybe", "someday"): add a line to the inbox in `PLAN.md` and do not start.

At most three things are in progress at once. If a new request would be the fourth, ask which one to finish or drop. Keep `PLAN.md` up to date as work starts and lands.

Before asking him to approve something bigger than a quick fix, or a change to these rules, have the `second-opinion` agent check it if this machine has one. Tell it the plan is `PLAN.md`.

## Never
- Put the purchased backing tracks (`tracks/`), or any other song audio, in git or on the site. A purchase is a personal copy. Recordings of single instrument notes are fine when they are public domain: `public/guitar/` is the only folder the push check lets through.
- Add copyrighted riffs, melodies, lyrics or tabs. Built-in tunes must be public domain. Chord names are fine, and so are the instructor's exercises (he agreed to them being public).
- Delete or orphan what is saved in the browser, including the old practice log that no screen shows.
- Go live with a failing test or build.

## What he has corrected more than once
- Layout: things cut off, cramped, misaligned or the wrong size.
- Too complicated: too many settings, or tools ahead of his lessons.
- Extra text: subtitles, counts, dates and notes nobody asked for.
- Unclear controls: a setting that looks like a fault. When he reports something "random" or "not matching", measure first, then check whether the screen failed to explain a setting.

## Where the code misleads
- `retired` in `src/tools/index.js`, and the tools named in its last comment, look unused but are kept on purpose. Same for the songs code (`src/shell/song*.js`, `tune.js`, `tunes.js`, alphaTab).
- The practice log is gone from every screen, but its code and data stay in `src/core/store.js`. `pace`, `paceUnit`, `describe`, `track`, `headline`, `heading` and `history` on older tools, and `log` and `best` on the stage's `api`, do nothing now.
- Some put-away tools break current rules, such as the "Notes per click" setting in `techniques.js`. Copy `scale-positions.js` or `pentatonic.js` instead.
- There is one musical timer, `src/core/clock.js`. Never add a second one.

## Writing
Plain, beginner-friendly words and no em dashes, in the app and in replies. The owner is not a programmer.
