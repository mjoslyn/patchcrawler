# Patch Crawler: notes for Claude Code

## What this is
A single-file browser game: `public/index.html` holds all HTML, CSS and JavaScript. There is no bundler, framework or dependency. Keep it that way unless asked.

## Deploy
- Use the `cf` CLI (Cloudflare CLI 1.x), not Wrangler. Do not add a Wrangler config file.
- The site is static files in `public/` plus a small Worker in `worker/index.js` that serves the daily leaderboard under `/api/` from the D1 database `patchcrawler` (schema in `migrations/`, apply with `cf d1 migrations apply <id>`).
- Build and deploy: `npm run deploy` (runs `node scripts/build.mjs`, which writes Build Output to `.cloudflare/output/v1`, then `cf deploy --prebuilt`). Check first with `node scripts/build.mjs && cf deploy --prebuilt --dry-run`.
- The Worker name comes from `package.json` (`patchcrawler`). Live at https://patchcrawler.app.
- Pushing to `main` also deploys, through Cloudflare's Git integration (deploy command: `node scripts/build.mjs && npx cf@latest deploy --prebuilt`). There is no GitHub Actions workflow.
- The service worker (`public/sw.js`) must never cache `/api/`. Bump its cache name when its behavior changes.

## Code map (all inside the one script block in index.html)
- `CARDS`: every card. Modules have `ins`/`outs` jacks; skills have `type:'skill'`. `POOL`, `UNC` and `RARES` control reward rarity.
- `BEST`: every enemy (stats, weak/resist bands, rule text, sprite `draw`). `REDRAW` overrides sprites with the detailed versions. These painted sprites are now only a fallback.
- `computeSteps()`: turns the rack, cables and sequencer into per-step damage. `patchScore()` rates a patch.
- There is no clipping or damage ceiling. Heat (`heatGain()`, `HEATDIV`) is the only brake on big patches. Damage must stay roughly linear in rack size, so keep these guards: cable loops are refused (`hasLoop()` for auto-wire, `reaches()` by hand); copy effects never copy a voice that is already a copy (`v.copy`), and echoes never echo echoes; each multiplier applies once per voice (checked through `v.fx`); CV output is capped at `CVMAX`. A new copier or multiplier needs the same guard.
- Enemy attack comes from `BAL` in `startFight()`. Enemy HP uses the `BAL` preset only until your first fire of the run; after that it is `S.lastDmg` (a running average of each fire's planned damage, set in `runPatch()`) (or, if higher, the damage of the patch you carry in, re-scored against the new foe) × your live hit rate for this level (`liveF()`: `S.liveF[level]`, a running average of delivered over planned damage, starting from `LIVEG`) × target turns (4 normal, 5 elite, 8.5 boss) × a random 1 to 1.5, so some fights run long.
- Acts: Act I floors 1-8, Act II 9-16 (`startAct2`), Act III "The Dream" 17-24 (`startAct3`, offered on the Sleeper's ending screen). `OFF()` gives the floor offset; `NORMALS3`/`ELITES3`/`nightmare` are Act III foes built by `E3()` from earlier enemies (rules and fallback sprite). Act III and IV foes now have their own art strips (registered in `ART` just before the hue loop); the hue shift (`hue`, `hueRot()` in `artLoad()`) only applies to an `E3()` enemy that has no `ART` entry. `BIOMES` entries may set `as` to reuse an earlier floor rule's effect id (`bio()` returns it; `biomeAt()` is for display).
- Act IV "The Surface" 25-32 (`startAct4`, offered after the Nightmare): `NORMALS4`/`ELITES4`/`hushprime`. Its boss leads to an ending choice: Act V or the `encore` ending.
- Act V "The Broadcast" 33-40, the final act (`startAct5`, `ACT5`): `NORMALS5`/`ELITES5`/`transmitter`, ending `broadcast`. Act V foes have their own art too.
- Practice links: `?act=2` to `?act=5` (optional `&char=`) start that act with a mid-run kit (`jumpAct()`); `S.practice` turns off saving and scoring.
- Live play (acts 2+): `LV()` gives the level (1 taps in Act II, 2 notes in Act III, 3 8th notes in Act IV, 4 16th notes in Act V). Firing runs on a beat grid in `liveStart()` (4-beat count-in that shows the pattern, click track on the audio clock, one beat per step). A miss deals half. Input is the lane (`#lane`, drawn by `laneDraw()` from `LANE`): a waveform line across the screen; notes ride it from the right to the hit point at the center, and you tap the top third for HIGH, middle for MID, bottom for LOW (anywhere at level 1; keys 1/2/3, A/S/D, J/K/L, space). Players drag the lane up or down from the how-to guide (MOVE THE LINE); its center is saved as `PROF.laneC` and applied by `lanePlace()`. Level 3: each damaging step has a 50% chance of an extra & cue. Level 4: each of the e, & and a 16ths has a 40% chance of a cue, with a tighter window (-70/+66 ms). A step splits its value across its cues. Taps are judged by the event's `timeStamp`. The lane lights the target for the note due now and flashes the next one. `liveHelp()` is the per-level how-to modal (`PROF.liveSeen['v'+level]`). `window.__autoLive=true` makes it always hit (for bots).
- Output Expansion (reward `outjack`) adds Output input jacks: `S.outx` (0 to 3), read through `outJacks()` in `insOf()` and `computeSteps()`.
- `ARCH`: build archetypes (Drums, Drone, Harmony, Heat, Mod). Tags show on cards; `topArch()` biases `rollCards()` toward the deck's main archetype. Each has rare payoff cards and a relic.
- Upgrades have two paths: `c.path` is 'a' or 'b'. Use `upA(c)`/`upB(c)`, not `c.up`, for effects. `upNoteA`/`upNoteB` hold the text; path B is applied generically at the end of `evalPort()`.
- Enemy rack attacks (intents): `fry`, `jam`, `drain`, `lock` (module off next turn), `flip` (weak/resist swap next turn), `tax` (modules cost more next turn), `eject` (module back to hand). See `rackIntents()`.
- `autoWireG()`: simulated-annealing patch optimizer (a generator), plus a pass that tries to use idle modules and records why in `S.idle`. `autoWireBg()` runs it in ~10ms slices so big racks never freeze the page (used for turn start, mounts and the button); `autoWire()` runs it at once (bots); `runPatch()` calls `awFinish()`. A slice job stops if `awSig()` changes (rack, turn, pause, phase).
- `playCard()`, `startTurn()`, `checkEnd()`: core turn flow. `openShop()`: the merchant.
- `CHARS`: playable characters and starting decks. `rollCards()` weights rewards per character.
- Audio: Web Audio only. `FLOORS` are per-floor fight tracks, `SONGS` are the title, shop, rest, event, elite and boss themes (Acts II to V use `shop2` to `shop5`, `rest2` to `rest5`, `event2` to `event5`; keep these dark and bare), and `songTrack()` plays them. Acts III to V have their own songs in `SONGS` (`f16` to `f38`, `m16` to `m39`, `elite3` to `elite5`, bosses), which override the `FLOORS` riffs there (name and root still come from `FLOORS`). Their tempo is the live beat grid (`LIVEB(act)`), and `Music.sync()` in `liveStart()` locks the song to the count-in; keep that tempo for any song that plays during live fights.
- Any per-note audio feedback loop (a delay feeding itself, like comb and flanger in `voice()`) must be disconnected after the note ends: Safari never frees audio nodes in a cycle, and leaked loops pile up into stutter.
- Daily run: `startDaily()` sets `S.seed`. Run-shaping code (map, node picks, rewards, shops, events) runs inside `withSeed(tag,fn)` so `pickR`/`shuffle`/`rr()` are seeded per node. Audio and auto-wire must use `pickM`/`shuffleM`/`Math.random` so they never consume the seeded stream. Scores go to `PROF.daily`.
- Scene (first-person view): `buildBG()` ray-traces the corridor once (camera in `CAM`, `proj()` maps world to screen, props in `CY`/`BX`, lights in `LI`). Enemy art lives in `public/assets/enemies/{normal,elite,bosses,other}/<slug>/` as one horizontal webp strip per state, stored at `ARTU` (2) times the `fw`/`fh` in `ART`, (`idle`, `move`, `attack`, `hit`, `death`; the Sleeper also has `dormant-*` for before it wakes). `ART` in index.html mirrors `manifest.json` there (frame size, frames, fps, `k` = screen px per art px); bump `ART_V` when the files change. `artLoad()` loads a fight's strips in `startFight()`. `Scene.drawFoe()` picks the state and frame, copies it into the slot canvas, and adds spawn walk-in, knockback, tints, bloom and reflection; `paint()` also writes a bloom canvas (`cv._g`). Each floor has a painted background, `public/assets/dungeons/floor-NN.webp` (800x480), drawn by `dungeon()` in `Scene.loop`; the ray-traced corridor and its light overlays are the fallback. The cannon is `public/assets/cannon.webp` (`WEAPON` pixel map is the fallback); recoil, muzzle flash and energy LEDs are in `Scene.drawWeapon()`.
- Story pages (`tell()`) show art in `.sart`: `paintStory()` draws the corridor (`Scene.bg`) tinted per act (`STORYTINT`) with an idling foe from `storyKey()` (page `art`, the boss being introduced, a foe named in the text, else one from the act pool). Custom art: `public/assets/story/<storyId(page)>.webp` (all 65 pages have one), fetched only for ids listed in `STORY_ART`.
- `S` is the whole run state. Saves go to localStorage (`SAVEK`); the profile and unlocks to `PROF`.

## Rules the owner set
- Enemy names must not be musical terms, but enemy rules may use them.
- No patch presets.
- Auto-wire defaults to on. Hand patching pauses it for the current turn only.
- Every card should help against most enemies; avoid cards that can end up doing nothing.
- The rack holds at most 9 modules (`MAX_SLOTS`), plus the Output; effects slots (`FX_MAX`) and the rail are separate. Playing a module into a full rack arms `SWAP`: tapping × on a mounted module swaps it out.
- Dead draws are fine: decks may hold more modules than the rack can mount, so the hand never runs empty.
- Keep it playable on iPhone: tap targets of 44px or more, no text-selection on taps, and audio unlocked on the first touch.
- User-facing text: plain and short, no em dashes.

## Checking changes
Open the page and play a fight; watch the console for errors. A headless browser (Playwright) works well for smoke tests: start a new run, mount cards, fire a patch, and visit the shop.

## Ideas (not built yet)
- Kaos Pad round or run: an XY touch pad (like a Korg Kaoss Pad) in place of the note lane. X and Y would drive effect amounts (filter, delay, pitch) live while a patch fires. Could be one special fight, an event, or a whole run mode.
