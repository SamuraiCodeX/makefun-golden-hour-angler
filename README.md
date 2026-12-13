# Golden Hour Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/SamuraiCodeX/makefun-golden-hour-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/SamuraiCodeX/makefun-golden-hour-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An evening of fishing on **Danau Senja** — a lake at sunset. Pick a spot,
cast a line, watch the bobber, and reel the fish in before the sun is gone.
Entry for the [make.fun "Make the best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

## How to play

- **Pick a spot** (1/2/3 or click): Reeds, Deep Center, or Lily Pads. Each
  holds different fish — koi feed at dawn and dusk in the reeds, catfish hunt
  the deep at dusk.
- **Pick a bait** (B or click): Worm, Spinner, or Dry Fly. Baits change which
  species bite.
- **Cast** (SPACE or click the water): lock the power meter — a farther cast
  reaches bigger fish.
- **Watch the bobber**: nibble… nibble… when it plunges, **strike** (SPACE or
  click) while the red FISH ON callout is up.
- **Fight**: hold SPACE or the mouse to reel. Keep the line tension in the
  **green** — yellow is hot, and sitting in the red snaps the line. The fish
  runs in bursts and leaps when it is close.
- **The day is worth what you catch**: the log (top right) records every fish
  with its weight and coins. The day ends after 8 fish or when the clock runs
  out — then the summary shows the day's worth.
- **Tackle Shop** (S): spend coins on longer, kinder rods and better bait.
  A spare line saves one snapped catch per day; a lucky bucket pays +10%.

## The fish of Danau Senja

| Fish | Where | When | Notes |
| --- | --- | --- | --- |
| Sunny Bluegill | Reeds, Lilies | any time | small, common, a good warm-up |
| Sunset Carp | Deep, Reeds | Morning, Midday | deep-bodied, strong pull |
| Emerald Bass | Lilies, Deep | Morning, Dusk | hides under the pads, loves spinners |
| Mud Catfish | Deep | Dusk, Dawn | whiskered, heavy, night hunter |
| Golden Koi | Reeds | Dawn, Dusk | rare, worth a fortune, loves the dry fly |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files. Screenshots of the
game's own scenes: `http://localhost:8080/?shot=cast|bite|fight|daylog`.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the kit's
`buildDossier`.

## Layout

- `game/index.html` — the page; `game/styles.css` — page chrome
- `game/src/config.js` — species, spots, gear, prices, sky palettes
- `game/src/random.js` — seeded random (mulberry32)
- `game/src/species.js` — drawing each fish so it looks like its species
- `game/src/world.js` — sky, sun, hills, water, dock, angler, spots
- `game/src/fishing.js` — cast / wait / bite / fight state machine
- `game/src/shop.js` — the tackle shop (buy / equip)
- `game/src/log.js` — the day log and the end-of-day summary
- `game/src/render.js` — one frame: lake, HUD, meters, cards, overlays
- `game/src/audio.js` — synthesised WebAudio sounds (no sound files)
- `game/src/shots.js` — the four deterministic screenshot scenes
- `game/src/main.js` — loop, input, phases, the `?shot=` hook
- `main.ts` — the build program; `vendor/makefun-game.ts` — the kit's library

## License

MIT — see [LICENSE](LICENSE).
