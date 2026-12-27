# Fretboard Coach

A free guitar practice app for an iPad or laptop: timed drills on a metronome for chords, scales, warm-ups and pentatonic shapes, with backing tracks and a tuner. It is built around one beginner's lessons, and anyone is welcome to use or change the code.

Try it at https://fretboard-coach.brandonkidd.io

## Run it

```
npm install
npm run dev      # laptop: open the address it prints
npm run ipad     # also serves it to the iPad on the same Wi-Fi
npm test
```

Installing also turns on a check that runs before each `git push` (`.githooks/pre-push`).

## Put it online

It is hosted on Cloudflare Workers as static files (`wrangler.jsonc`). Cloudflare is connected to this repository: build command `npm run build`, deploy command `npx wrangler deploy`. Every push to `main` goes live if the tests and the build pass.

There is no database. Settings are kept in the browser on each device, so an iPad and a laptop each have their own.

`PLAN.md` has the current goal, the ideas and the decisions so far.

## Credits and license

The code is licensed under the GNU General Public License, version 3 (`LICENSE`).

- Many of the warm-up exercises come from the owner's guitar instructor and are included with permission.
- The backing tracks are by Tim Thurau, [TGuitar](https://tguitar.bandcamp.com). They stream from Bandcamp, are not part of this repository and are not covered by its license. The chord names shown with them come from his track descriptions.
- The Bravura music font and the Sonivox sound bank in `public/` keep their own licenses, included beside them.
- The guitar notes in `public/guitar/` are from [FreePats](http://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html), in the public domain (CC0).
- The hand in Solo Lessons (`src/ui/hand.js`) is adapted from [Twemoji](https://github.com/jdecked/twemoji), copyright Twitter, Inc and other contributors, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
