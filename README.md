# WORDSCALE — Balance the Scale with Two Words of Equal Weight

[![Play WORDSCALE](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Built for make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/durov001/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Word Game](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/durov001/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game with a twist nobody has built before: **every letter has a weight, and
you win by balancing the scale**. Build one word on each pan of a giant balance
scale — when both pans read the same weight, the scale balances and the round is
won. Vocabulary *and* mental arithmetic in a single move.

Bounty: [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## How to play

1. **Every letter weighs something.** A = 1, E = 1, T = 1 … J = 8, Q = 10, Z = 10 —
   Scrabble-style values, printed on every tile.
2. **Each round deals a rack of 14 letters and a target weight** (10, then 16, then
   22). Click a tile, then click a pan — or press **L** / **R** — to place it.
3. **The scale tips live** as letters land: each pan shows its weight as a huge
   number, and the readout tells you exactly how far off you are ("OFF BY 2").
4. **Press ENTER (or the BALANCE button)** to check. Equal weight at or above the
   target wins the round: score = balanced weight × 10 × streak. A **perfect
   balance** — both words straight from the dealt rack, no swaps — pays double.
5. **Three rounds, 60 seconds each.** One free tile swap per round (**S**). **Bksp**
   undoes a placement, **P** pauses, **Space** starts and restarts.

A solution always exists: every rack is dealt *from* a pair of equal-weight words,
so the answer is in your hand from the first second. Words are checked against a
curated dictionary of 2,080 common English words (3–7 letters) — every accepted
word earns a "✓ IN THE DICTIONARY" tick, and a word that isn't in the list has its
letters returned to the rack.

## Why it's new

No commercial word game makes **equal-weight balancing** the core move. Scrabble
prices letters but never asks two words to weigh the same; Wordle and anagram games
never use arithmetic at all. The scale is a new verb for word games — *balance,
don't guess* — and the twist is visible in a single screenshot: two big numbers,
one tipping beam.

## Play it

No build step, no network, no libraries. Serve the `game/` folder and open it in a
desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Mouse and keyboard both work. The game is a single self-contained page
(`game/index.html` + ES modules under `game/src/`).

## Layout

| File | Job |
|---|---|
| `game/src/config.js` | All tuning numbers, palette, letter weights, round table |
| `game/src/weights.js` | Pure letter/word arithmetic (`letterWeight`, `wordWeight`) |
| `game/src/dictionary.js` | Curated word list + `isWord`, `wordsOfWeight` |
| `game/src/rack.js` | Solvability by construction: pick a balanced pair, deal its letters |
| `game/src/rounds.js` | Round state machine: timer, streak, scoring, balance check |
| `game/src/scale.js` | Beam physics: spring angle from the weight difference, sway, flash |
| `game/src/input.js` | Keyboard + pointer: pick tiles, place on pans, undo, swap |
| `game/src/render-primitives.js` | Shared Canvas 2D helpers: paths, text, panels (no game state) |
| `game/src/render-scene.js` | The room: gradient backdrop, shelves, bench, vignette |
| `game/src/render-scale.js` | The balance scale, pans, bowls, and letter tiles |
| `game/src/render-hud.js` | HUD: top bar, stat strip, rack tray, banner, caption, buttons, popup, particles |
| `game/src/render-screens.js` | Screen compositions: title poster, play, tally |
| `game/src/render.js` | Orchestration only: canvas transform, screen switch, shared constants |
| `game/src/shots.js` | `?shot=` staging: plays the real rules forward to fixed scenes |
| `game/src/main.js` | Boot + fixed-step loop + screens (title / play / tally) |
| `game/src/random.js` | Seeded RNG (mulberry32) |
| `main.ts` | Hand-in: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |

## Screenshots

Staged from real game state only (`?shot=` hooks in `shots.json`):

1. **1-cover.jpg** — title over a live scale mid-swing (CAT 5 vs PIG 6, OFF BY 1)
2. **2-all-proofs.jpg** — mid-round-2 play, everything live at once
3. **3-signature.jpg** — the instant of balance: JACKPOT 22 = HIJACK 22, +1,320 PTS
4. **4-progression.jpg** — tally after all three rounds: TOTAL 2,160

## License

MIT — see [LICENSE](LICENSE).
