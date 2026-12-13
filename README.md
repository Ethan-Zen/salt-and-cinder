# salt-and-cinder

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ethan-Zen/salt-and-cinder/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ethan-Zen/salt-and-cinder/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Salt & Cinder** is a turn-based tactics game that runs in a desktop browser from plain
static files. The bell on the drowned causeway has been ringing for eleven years and the tide
has been rising for all of them. Four of the saltwatch came ashore with one low road across the
bay and eight rounds of stone: break the bell before the sea takes the crossing.

It is a grid, not a corridor. Every unit walks, then acts, and every drowned thing shows what
it means to do before it does it. The road has three heights — the sunken island, the raised
lanes, the bell's high steps — and the tide eats them from the bottom up: the island goes under
at tide III, the lanes at IV. A unit caught on stone that drowns is dragged to dry ground and
lashed for it. Hold the wrong lane for one round too long and the way back is water.

## Run it

```sh
node serve.ts
```

Open http://localhost:8080, or open `game/index.html` through any static server. No build step,
no network request, no dependencies: `game/index.html` and the ES modules beside it are the
whole game.

- **Click** a figure, then **click blue stone** to walk; the number on each stone is the cost.
- **Click a foe** inside the red band to strike; striking ends that unit's turn.
- **Art** spends the unit's one art (Bulwark, Barbed Hook, Powder Charge, Cinderfall), then click
  its gold target.
- **Space** holds the turn, **Esc** clears a choice, **R** starts over.

## How it is put together

- `game/src/rules/board.js` — the causeway itself: heights, channels, the tide line, and the
  breadth-first walk that answers "where can this unit stand".
- `game/src/rules/units.js` — the four saltwatch and the drowned garrison, each a row of
  numbers and one art.
- `game/src/rules/battle.js` — initiative, movement, damage, the four arts, the hazards they
  leave, the tide that takes the road and the bell that ends it.
- `game/src/rules/ai.js` — the drowned's one plan: close on the nearest living thing, strike it,
  and stay off burning stone. The same plan draws the intent badge over its head.
- `game/src/render/terrain.js` — the bay, the stone, the ranges, the coast, the header strip.
- `game/src/render/figures.js` — every figure, drawn from paths and one warm rim light, so a
  silhouette is enough to tell a warden from a husk.
- `game/src/render/effects.js` — the arc of a strike, the number that lands and floats, the ring
  of a blast, the toll rolling across the water.
- `game/src/render/scene.js` — one frame: ground, ranges, figures sorted by the row they stand
  in, effects, and the vignette that keeps the eye on the stone.
- `game/src/ui/hud.js` — the objective, the tide clock, the turn-order spine, the unit card and
  the three things a body can do.
- `game/src/ui/screens.js` — the two cards that are not the board: the opening and the ending.
- `game/src/stage.js` — the four positions the screenshots are taken of, laid into a real battle
  object and drawn by the same renderer the player sees.
- `main.ts` — the hand-in: copies `game/` and `screenshots/` into `/output` and writes
  `dossier.json` with the kit's own library.

Nothing in the rules rolls a die: a turn is your choices, and the same turn plays the same way
twice.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rywn2b8e&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
