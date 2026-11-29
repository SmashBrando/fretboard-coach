# Fretboard Coach

A personal guitar practice app for an iPad or laptop: timed drills on a metronome, a log of how fast each drill was played and when, and a place for lesson notes.

## Run it

```
npm install
npm run dev      # laptop: open the address it prints
npm run ipad     # also serves it to the iPad on the same Wi-Fi
npm test
```

## Put it online

It is hosted on Cloudflare Workers as static files (`wrangler.jsonc`), at fretboard-coach.brandonkidd.io.

- From Cloudflare, connected to this repository: build command `npm run build`, deploy command `npx wrangler deploy`. Every push to `main` then goes live.
- From this computer: `npm run deploy` (asks you to log in to Cloudflare the first time).

There is no database. The practice log, lesson notes and songs are kept in the browser on each device, so the iPad and the laptop each have their own. Use Save a backup in History to move the log and notes between them.

See `CLAUDE.md` for how the code is organized and `PLAN.md` for what is planned.
