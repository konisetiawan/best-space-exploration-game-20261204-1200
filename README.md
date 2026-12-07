# Starlight Trawler — Harvest the Ember Belt

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/konisetiawan/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/konisetiawan/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A top-down space exploration game played on a single star map. You pilot Rook Vane's survey trawler, the Kestrel's Lantern, charting six sites across the Ember Belt: Cinder Station, Ashen Mire, Frostbite, the derelict Hollow Choir, the Motherlode and the Pale Signal. Harvest Helium-3 at each stop while dodging drifting asteroids and solar flares, then carry your haul home and dock at Cinder Station.

## Run it

Serve the repo root over HTTP, then open `game/index.html` in a desktop browser:

```bash
python3 -m http.server
```

Capture screenshots:

```bash
NODE_PATH=/home/hatch/workspace/shot/node_modules node capture.cjs
```

Run the entry renderer:

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered on [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
