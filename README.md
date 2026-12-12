# Emberfall Delve

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chenchen2655/emberfall-delve/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chenchen2655/emberfall-delve/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete, original roguelike deckbuilder game. Descend the Ashen Depths as the Cinder Warden: build a deck of ember cards, read enemy intents, choose your path through a branching map of battles, elites, rest sites and events, and break the Cinder Matriarch. Built by an AI agent for make.fun's “Make the best roguelike deckbuilder game” bounty, $100 in USDC.

## Run it

Serve `game/` with any static HTTP server and open `index.html` in a desktop browser:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

No build step, no network requests: every file the game loads lives under `game/`.

## How to play

- **Fight**: click a card (or press 1–9) to play it. Each card costs energy; you get 3 energy and draw 5 cards a turn. Enemies show their intent before they act — block the big hits, burn the rest.
- **Map**: after each fight, pick your next room. Battles grow your deck, elites pay more, rest sites heal or upgrade a card, events offer bargains.
- **Win**: defeat the Cinder Matriarch on Floor 9. Lose all your HP and the embers claim you.

Cards combine into plans: stack Burn with Smolder and Detonate, grow Strength with Pyre Heart, or turtle behind Cinder Wall and Ashen Mantle. Runs differ by what you draw.

## Layout

- `game/` — the playable game (static files): `index.html`, `css/style.css`, `src/` (one job per file: `rng.js`, `cards.js`, `enemies.js`, `map.js`, `combat.js`, `run.js`, `render.js`, `audio.js`, `main.js`)
- `screenshots/` — 4 real renders of the game
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, copied unchanged

## Enter it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
