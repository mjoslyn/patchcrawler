# Patch Crawler: notes for Claude Code

## What this is
A single-file browser game: `public/index.html` holds all HTML, CSS and JavaScript. There is no bundler, framework or dependency. Keep it that way unless asked.

## Deploy
- Use the `cf` CLI (Cloudflare CLI 1.x), not Wrangler. Do not add a Wrangler config file.
- Deploy: `cf deploy public`. Check first with `cf deploy public --dry-run`.
- The Worker name comes from `package.json` (`patchcrawler`). Live at https://patchcrawler.app.
- Pushing to `main` also deploys, through Cloudflare's Git integration. There is no GitHub Actions workflow.

## Code map (all inside the one script block in index.html)
- `CARDS`: every card. Modules have `ins`/`outs` jacks; skills have `type:'skill'`. `POOL`, `UNC` and `RARES` control reward rarity.
- `BEST`: every enemy (stats, weak/resist bands, rule text, sprite `draw`). `REDRAW` overrides sprites with the detailed versions.
- `computeSteps()`: turns the rack, cables and sequencer into per-step damage. `patchScore()` rates a patch.
- `ARCH`: build archetypes (Drums, Drone, Harmony, Heat, Mod). Tags show on cards; `topArch()` biases `rollCards()` toward the deck's main archetype. Each has rare payoff cards and a relic.
- Upgrades have two paths: `c.path` is 'a' or 'b'. Use `upA(c)`/`upB(c)`, not `c.up`, for effects. `upNoteA`/`upNoteB` hold the text; path B is applied generically at the end of `evalPort()`.
- Enemy rack attacks (intents): `fry`, `jam`, `drain`, `lock` (module off next turn), `flip` (weak/resist swap next turn), `tax` (modules cost more next turn), `eject` (module back to hand). See `rackIntents()`.
- `autoWire()`: simulated-annealing patch optimizer, plus a pass that tries to use idle modules and records why in `S.idle`.
- `playCard()`, `startTurn()`, `checkEnd()`: core turn flow. `openShop()`: the merchant.
- `CHARS`: playable characters and starting decks. `rollCards()` weights rewards per character.
- Audio: Web Audio only. `FLOORS` are per-floor fight tracks, `SONGS` are the title, shop, rest, event, elite and boss themes, and `songTrack()` plays them.
- Daily run: `startDaily()` sets `S.seed`. Run-shaping code (map, node picks, rewards, shops, events) runs inside `withSeed(tag,fn)` so `pickR`/`shuffle`/`rr()` are seeded per node. Audio and auto-wire must use `pickM`/`shuffleM`/`Math.random` so they never consume the seeded stream. Scores go to `PROF.daily`.
- `S` is the whole run state. Saves go to localStorage (`SAVEK`); the profile and unlocks to `PROF`.

## Rules the owner set
- Enemy names must not be musical terms, but enemy rules may use them.
- No patch presets.
- Auto-wire defaults to on. Hand patching pauses it for the current turn only.
- Every card should help against most enemies; avoid cards that can end up doing nothing.
- Dead draws are fine: decks may hold more modules than the rack can mount, so the hand never runs empty.
- Keep it playable on iPhone: tap targets of 44px or more, no text-selection on taps, and audio unlocked on the first touch.
- User-facing text: plain and short, no em dashes.

## Checking changes
Open the page and play a fight; watch the console for errors. A headless browser (Playwright) works well for smoke tests: start a new run, mount cards, fire a patch, and visit the shop.
