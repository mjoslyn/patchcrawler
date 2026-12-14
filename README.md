# Patch Crawler

A roguelike deckbuilder where every card is a modular synth module. Build a rack, patch it with cables, and fire a sequencer at pixel-art demons while the patch plays real sound.

The whole game is one file: `public/index.html`. A small Worker (`worker/index.js`) serves the daily leaderboard from a D1 database.

## Play locally

```bash
npx serve public
```

Then open the address it prints. Opening `index.html` straight from disk also works. The leaderboard needs the deployed Worker, so it shows as offline locally.

## Deploy to Cloudflare

The site deploys as a Worker named `patchcrawler` with static assets, plus the leaderboard code and a D1 database binding. `scripts/build.mjs` writes the build output; `cf deploy --prebuilt` uploads it.

### From your computer

```bash
npm install --global cf@latest
cf auth login
npm run deploy
```

The live site is https://patchcrawler.app (custom domain on the Worker).

### Automatically on every push

Cloudflare's Git integration deploys each push to `main`. It is set up in the Cloudflare dashboard, with the deploy command `node scripts/build.mjs && npx cf@latest deploy --prebuilt`.

## Play it like an app on iPhone

Open the deployed URL in Safari, tap Share, then Add to Home Screen. It launches full screen with its own icon.

## Leaderboard database

The daily leaderboard uses the D1 database `patchcrawler`. The table is defined in `migrations/`. Apply new migrations with `cf d1 migrations apply <database id>`.

## Saves

Progress, unlocks and settings live in the browser's local storage, so they are kept per device and per domain. Moving to a new domain starts a fresh profile.
