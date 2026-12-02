# Sunpatch Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/DigitalDreams-Px/gardening-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/DigitalDreams-Px/gardening-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game that plays offline in a desktop browser from static files. Built for the [make.fun "Make the best gardening game" bounty](https://make.fun/c/best-gardening-game-20261201-2200).

## The game

You inherit a sunny little plot — Sunpatch Garden — and one year (28 days, four seasons) to earn 250 coins and throw the Harvest Festival.

- **Garden beds** of 24 plots where crops grow through four visible stages: seed, sprout, growing, ripe.
- **Four crops** with different schedules and payoffs: Crunchy Carrot (2 nights, 8 coins), Sunny Tomato (3 nights, 12 coins), Happy Sunflower (4 nights, 18 coins) and Golden Pumpkin (5 nights, 25 coins). Each crop loves one season — sow it then and it ripens a night sooner and pays a bonus.
- **Watering can in hand**: watered crops grow overnight; dry ones stand still. Rain waters everything for free, a heatwave stalls growth, and ripe crops wither if left unpicked for two nights.
- **Seed and harvest inventory**: buy seeds at the market, watch your basket fill, and track every coin against the goal.
- **Season calendar**: the current season, the day within it, and how many days are left in the year, always on screen.
- **Keyboard + mouse**: click a bed to use the tool in hand, arrow keys / WASD move the cursor, Enter uses the tool, 1–3 switch tools, 4–7 pick a crop, Q/E cycle crops, N ends the day, M mutes.
- **Sounds**: all synthesised with the Web Audio API — sowing pops, water splashes, harvest chimes. No audio files.

## Play it

Open `game/index.html` in desktop Chrome, or serve the folder with any static server:

```sh
python3 -m http.server 8080 --directory game
```

then open http://localhost:8080.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html`, `game/style.css` — the page and its look.
- `game/src/config.js` — crops, seasons, prices and tuning.
- `game/src/state.js` — the game state and calendar/bed helpers.
- `game/src/logic.js` — sowing, watering, picking, the market and overnight growth (pure rules, no DOM).
- `game/src/render.js` — the canvas art: sky, beds, crops at every stage, the watering can.
- `game/src/input.js` — mouse and keyboard.
- `game/src/scenes.js` — staged garden states for screenshots (`?scene=cover|mid|harvest`).
- `game/src/audio.js` — synthesised Web Audio sounds.
- `game/src/main.js` — boot, game loop and the DOM panels.

## Licence

MIT — see [LICENSE](LICENSE).
