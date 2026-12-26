# Task 3: tests for scoring and the ghost race

Read `.junie/guidelines.md` and `app.js` first. Show a short plan, then implement.

1. Move the pure logic (`clamp`, `lin`, `avg`, `computeAxes`, `rankOf`, `ghostAt`, `raceResult`, name cleaning and HTML escaping) from `app.js` into `scoring.js`. Load it with a normal script tag before `app.js`, and make it loadable from Node too. Behavior must stay identical.
2. Add tests in `tests/` using only Node's built-in `node:test` and `node:assert`. No packages.
3. Cover: a perfect run, an idle run with zero hits, too few hits for stamina, early clicks in React, ghost progress over time, win, loss and tie for each round, and player names with HTML or Cyrillic letters.
4. Add a WebStorm run configuration for the tests as a shared project file in `.run/`.
5. Add a short "Tests" section to `README.md`.

If a test shows a real bug, do not hide it: describe it and propose a fix.
