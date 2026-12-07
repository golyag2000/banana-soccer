# banana-soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/golyag2000/banana-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/golyag2000/banana-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Banana Soccer is a top-down arcade soccer match: the Bananas (yellow) against the Rotten Apples (brown and green), four a side on a striped pitch with two goals, a live scoreboard and a 90-second clock. You control the banana striker — dribble past the press, pass to a teammate, sprint on stamina, and shoot for the corners. The first side to 3 goals wins, or the best score when the clock runs out. After every goal the crowd roars, a GOOOAL banner flies, and the conceding side kicks off again. When the whistle blows for full time, the result screen shows the score, the shot count and your best match, and one key restarts it.

## How to play

You are the banana striker with the white ring around him. Chase the ball, run into it to dribble, and shoot when the goal is in range. Your three banana teammates hold their shape, press the ball when the Apples have it, and make runs for a pass; the Apples do the same, and their goalkeeper dives across the mouth and clears the ball upfield after a save.

- **Move:** WASD or arrow keys
- **Sprint:** hold Shift (drains the stamina bar under your striker)
- **Shoot:** Space — aims at the goal, bending with the way you are running
- **Shoot at a spot:** click anywhere on the pitch
- **Pass:** X — finds the best-placed teammate
- **Pause:** P (or Esc)

## Run it

Open `game/index.html` in a desktop browser — it plays offline, with no network requests. Keyboard and mouse only; no sound files, the whistle, kicks and goal cheer are synthesised in the browser.

## How it is handed in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
