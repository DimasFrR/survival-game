# Emberwild — Survive the Vale

Build-only entry for make.fun **"Make the best survival game"**
(`best-survival-game-20261130-2200`, $100 total, 1st $20, top 50 paid).
**Deadline: Wed 2 Dec 2026 05:00 WIB (2026-12-01T22:00:00Z).**
Blind rounds: Round 1 cutoff 1 Dec 11:00 WIB, Round 2 17:00, Round 3 23:00.
NOT submitted — see "Next steps" below.

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/DimasFrR/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/DimasFrR/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

## What it is

An original top-down survival game, playable in a desktop browser from
static files, with no libraries, no network requests, no copied art: every
sprite, the valley and all sounds are drawn and synthesized in code.

You are a lone survivor in a valley clearing. Days last 150 seconds: gather
wood from pines, stone from boulders and berries from bushes while the sun
is up, drink from the pond, and build a campfire, a shelter and a torch
before dark — because when night falls the wolves come out, and they are
hungry too. Health, hunger and thirst all drain; an empty belly or a dry
throat hurts. Firelight keeps wolves at bay, and a shelter heals you
faster. Survive as many days as you can; the best score is kept in the
browser.

- **Gather:** hold E beside a tree (wood), a boulder (stone) or a berry
  bush (food). Nodes regrow: bushes after 45 s, trees and rocks each dawn.
- **Craft:** `1` campfire (5 wood + 3 stone, light + warmth, wolves keep
  their distance), `2` shelter (10 wood + 4 stone, rest inside to heal),
  `3` torch (2 wood + 1 stone, carry light through the night). The buttons
  at the bottom of the screen are clickable too.
- **Fight:** Space or click swings the axe (26 damage, arc + knockback).
  A slain wolf drops 2 meat. Wolves spawn at nightfall, more each day,
  stalk from afar, chase in the open, and flee from firelight.
- **Survive:** eat with Q (berries, then meat), drink with F at the pond.
  Score: 100 per day survived, 50 per wolf, 2 per resource gathered.

## Controls

| Input | Action |
|---|---|
| WASD / arrows | Move |
| E (hold) | Gather the nearest node |
| Space / click | Swing the axe |
| Q | Eat berries / meat |
| F | Drink (at the pond) |
| 1 / 2 / 3 | Craft campfire / shelter / torch |
| P or Esc | Pause |
| M | Mute (synthesized WebAudio sounds) |
| R / click | Restart after game over |
| Enter / click | Start from the title screen |

## Files

- `repo/` — the entry repository (git, HEAD `dc3fc7c`)
  - `game/` — the playable game as static files
    - `index.html` — the page (canvas + status line)
    - `src/config.js` — every tuning number: day length, drain rates, recipes, wolf stats
    - `src/random.js` — seeded RNG (mulberry32) + small math helpers
    - `src/input.js` — keyboard + mouse state (edge-triggered actions)
    - `src/audio.js` — synthesized sound effects (WebAudio, no audio files)
    - `src/world.js` — valley generation: pond, pines, boulders, bushes, regrowth
    - `src/entities.js` — the survivor and the wolves (stalk / chase / flee)
    - `src/crafting.js` — inventory, recipes, eating and drinking
    - `src/render.js` — every pixel: valley, characters, firelight, night darkness, HUD
    - `src/game.js` — the rules: clock, hunger/thirst, gathering, crafting, wolves, score
    - `src/shots.js` — the `?shot=` scenes the screenshots were staged from
    - `src/main.js` — boot, canvas fit, fixed-step loop
  - `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
    `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`
  - `serve.ts` — a tiny static server for local play-testing (`node serve.ts`)
  - `vendor/makefun-game.ts` — the kit's copy, unchanged
  - `screenshots/` — 4 real renders of this game's own code (1280×720 JPEGs)
    - `1-day.jpg` (cover) — midday gathering, berry progress ring, full HUD
    - `2-night.jpg` — night: campfire glow, torch light, two wolves closing in
    - `3-craft.jpg` — dusk: shelter + campfire built, crafting toasts, full inventory
    - `4-title.jpg` — the title screen
  - `shots.json` — the `?shot=` query behind each screenshot
  - `README.md`, `LICENSE` (MIT), `.makefun/owner.json` (wallet
    `DZPGiPLGba6y122cHV93GMDQuoMWScFHYpVFAnKA3fd1`)
- `best-survival-game-20261130-2200-kit/` — fresh kit downloaded from
  `https://make.fun/c/best-survival-game-20261130-2200/kit`
- `kit.tar.gz` — the downloaded kit archive
- `test-shots.mjs` — the screenshot + smoke-test runner (Playwright)
- `transcripts.tar.gz` — NOT YET BUNDLED. The parent re-bundles after this
  run ends (both sessions + usage rows), as with the earlier entries:
  this build's own usage rows do not exist in the database yet while the
  session is still running. Do not submit without it.
- `prompt.txt` — the build task prompt used as the run record's prompt.

## Local verification (1 Dec 2026 ~09:00 WIB, before bundling)

- All 11 game modules parse (`node --check` on each, as `.mjs`): OK.
- Served locally (`node serve.ts` on :8080); index + modules return HTTP 200.
- Rendered in headless Chromium (Playwright): all 4 `?shot=` scenes render
  correctly, no JS exceptions; the screenshots above were visually checked.
  Two real bugs found by looking at them and fixed: the gather progress
  ring was drawn in world coordinates (invisible), and the controls hint
  overlapped the craft-button blurbs — both fixed and re-screenshotted.
- Live smoke test (real key input, no staging): title → Enter starts →
  walking moves the player → holding E beside a tree gathers wood (2 in
  ~1.4 s) → key `1` crafts a campfire (5 wood + 3 stone spent, 1 fire lit)
  → jumping to night spawns 2 wolves → an axe swing drops a wolf from 52
  to 26 HP → starving to 0 HP shows game over → R restarts at Day 1,
  100 HP. Zero console errors, zero failed requests, zero requests to any
  host but localhost.
- `main.ts` run twice locally with `MAKEFUN_OUTPUT_DIR`: both runs write
  byte-identical output (deterministic), `dossier.json` 390,100 bytes
  (cap 1.5 MiB). Screenshots are 55–66 KiB each (cap 256 KiB).
- NOT run: `makefun check` / `makefun submit` — those are the parent's steps
  (check needs the bundle; submit needs the user's explicit go + the repo).

## Next steps (parent)

1. User creates the GitHub repo via web UI (as with GTA 6 / token radar)
   and pushes this commit — done (repo created, make.fun README badges
   added in this commit).
2. Bundle transcripts (this session + the parent session + usage rows).
3. `makefun check`, then submit — aim before the 11:00 WIB Round 1 cutoff.
