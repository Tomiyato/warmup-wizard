# Warm-Up Wizard: project guidelines

Browser mini game for an esports booth. Vanilla JavaScript and Canvas, no build step, no dependencies.

- Must run offline, both from `file://` and from a static server. Classic scripts only, no ES module imports in the page.
- No external libraries, fonts, images, audio files or network requests. Draw art and synthesize sound in code.
- No Cloud9, JetBrains or Riot logos, names, characters or artwork inside the game.
- A run (about 80 seconds) must stay under 3 minutes and reset cleanly for the next player.
- Scoring, difficulty and stored runs are linked. If one changes, bump `VERSION` in `app.js` so old runs are not compared.
- `localStorage` keys: `ww_sessions` (every finished run) and `ww_board` (published scores). Keep both readable.
- Escape player names before putting them into HTML.
- Text must stay readable on all four skies. Respect `prefers-reduced-motion`.
- Menu and results must fit in 1366x768 without scrolling.
