# Patch Crawler

A roguelike deckbuilder where every card is a modular synth module. Build a rack, patch it with cables, and fire a sequencer at pixel-art demons while the patch plays real sound.

The whole game is one file: `public/index.html`. It has no build step and no server code.

## Play locally

```bash
npx serve public
```

Then open the address it prints. Opening `index.html` straight from disk also works.

## Deploy to Cloudflare

The site deploys as a static-assets Worker named `patch-crawler` (the name comes from `package.json`).

### From your computer

```bash
npm install --global cf@latest
cf auth login
cf deploy public
```

`cf deploy` prints the live URL, which looks like `https://patch-crawler.<your-subdomain>.workers.dev`.

### Automatically on every push

Cloudflare's Git integration deploys each push to `main`. It is set up in the Cloudflare dashboard, with the deploy command `npx cf@latest deploy public`.

## Play it like an app on iPhone

Open the deployed URL in Safari, tap Share, then Add to Home Screen. It launches full screen with its own icon.

## Saves

Progress, unlocks and settings live in the browser's local storage, so they are kept per device and per domain. Moving to a new domain starts a fresh profile.
