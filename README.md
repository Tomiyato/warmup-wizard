# Warm-Up Wizard

An 80-second pre-match warm-up for esports players, built as a Cloud9 x JetBrains booth mini game (Category 3).

**[Play in your browser](https://tomiyato.github.io/warmup-wizard/)** (desktop with a mouse, Chrome or Edge)

**Play loop:** name → 4 rounds (Flick, Track, React, Switch) → skill profile → leaderboard → reset for next player.

## Features
- **Reflex Relay:** four micro-rounds, each one a higher layer of the sky.
- **Ghost race:** live race bars. Pick your opponent: your own best run, the top run on this machine, or a fixed-pace Coach Bot. One click to go again.
- **Rising tempo and streaks:** Flick and Track speed up during the round. Streaks are feedback only and do not change the score.
- **Telemetry profile:** radar chart over 6 skills (flick speed, precision, tracking, reaction, target switching, stamina).
- **Digital twin:** compares you with your own rolling average (last 5 finished sessions under the same name; the default name PLAYER is shared, so it has no twin) and flags "below your usual form".
- **Sens Finder:** pointer-locked test of 5 sensitivity multipliers (2 passes each, randomized order) with a recommendation. It is relative to your current mouse setting and does not read in-game settings.
- **Attract mode:** after 30 seconds without input on the menu, Coach Bot plays a demo of all four rounds.
- **Full screen and sound:** button or F key for full screen, sound on/off, leaderboard for today or all time.
- **Booth-ready:** fully offline, no install, localStorage leaderboard, `board.html` for a second monitor, auto-reset after 45 s idle, Esc to abort, CSV export of every finished session. Every finished run is stored automatically; the button only publishes it to the leaderboard.

## Run
Open `index.html` in Chrome or Edge, or serve the folder:

```
python -m http.server 8080
```

Open `http://localhost:8080`. For the booth board, open `board.html` in a second window of the **same browser**.

## Tests
Run the scoring tests with `node --test` from the project root. They use only Node.js built-ins; the shared WebStorm run configuration is `.run/Scoring tests.run.xml`.

## Tech
Vanilla JavaScript + Canvas, no dependencies, no build step. All art is drawn in code (no third-party or Riot assets).

## Built with JetBrains tools
- **WebStorm** is the project IDE (`.idea` is included).
- **Junie in JetBrains Air** made the sky redesign: backgrounds, targets, transitions, menu, results and booth board. The brief is in `.junie/tasks/01-sky-restyle.md`, the result is commit `8ebf714`.
- **Junie** also added booth mode: demo, full screen, daily leaderboard and mute. Brief: `.junie/tasks/02-booth-mode.md`, result: commit `84fcd0e`.
- **Junie** moved the scoring into `scoring.js` and wrote its tests. Brief: `.junie/tasks/03-tests.md`, result: commit `ca03fc9`.
- The first prototype and the reviews were done with Claude Code.

## License
MIT
