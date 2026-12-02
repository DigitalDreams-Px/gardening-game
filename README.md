# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/DigitalDreams-Px/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/DigitalDreams-Px/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A cozy little gardening game for the make.fun Best Gardening Game bounty. Plant seeds in the beds, water them, harvest when ripe, and sell the harvest — earn 200 coins across a 28-day season of spring, summer, autumn and winter.

## How to play

- **Plant:** pick a seed in the seed shop (click its card), then click an empty bed.
- **Water:** press **W** (or the watering-can button) and click a planted bed. Dry soil grows nothing, and summer dries it fast.
- **Harvest:** ripe crops glow gold — click one to pick it into the basket.
- **Sell:** the Sell button (or **S**) turns the basket into coins.
- **End Day:** press **N** (or the End Day button). Crops with wet soil grow overnight; the season moves on.
- **Win:** reach 200 coins earned by the end of Day 28. Crops love some seasons and sulk in others — lettuce and strawberries love spring, tomatoes and sunflowers love summer, pumpkins love autumn, and winter slows everything down.

## Controls

Mouse to plant, water and harvest. Keys `1`–`6` pick seeds, `W` toggles the watering can, `N` ends the day, `S` sells the harvest, `M` mutes the sound.

## Running it

Serve `game/` with any static file server and open `game/index.html` in a desktop browser — no build step, no network requests, all sounds synthesized in the browser.

```sh
cd game && python3 -m http.server 8080
```

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html`, `game/style.css` — the page.
- `game/src/config.js` — crops, seasons, layout and tuning.
- `game/src/state.js` — the game state model.
- `game/src/logic.js` — planting, watering, growth, harvest, selling, days.
- `game/src/input.js` — mouse and keyboard.
- `game/src/render.js` — everything drawn on the canvas.
- `game/src/audio.js` — synthesized WebAudio sounds.
- `game/src/scenes.js` — title, day summary and end screens.
- `game/src/main.js` — boot and game loop.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged from the kit.
- `screenshots/` — renders of the game itself.
