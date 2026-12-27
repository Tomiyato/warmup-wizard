# How AI helped build Warm-Up Wizard

Play: https://tomiyato.github.io/warmup-wizard/

## Setup
One entrant, two AI agents, one rule: every change by Junie gets reviewed.
- **Claude Code** wrote the first prototype and the task briefs, reviewed Junie's work and made the fixes.
- **Junie in JetBrains Air (WebStorm 2026.3)** made the redesign, the booth mode and the scoring tests.
- **I** chose the idea, played the game, passed the briefs to Junie and decided what stayed.

## Step 1: from prototype to game
After playing the prototype I asked for a "play again" button and a choice of opponent. Both are now central to the game: you can race yourself, the top run or a bot.

## Step 2: a brief instead of a chat
The game worked but looked like a prototype on a dark grid. Junie got a written brief: the theme (a climb through the sky), what to change and, just as important, what not to touch: scoring, timing, hit detection and stored data. The brief is in `.junie/tasks/01-sky-restyle.md`.

## Step 3: what Junie delivered
In one pass it changed four files. It pre-rendered clouds on separate canvases to keep the frame rate up, added transitions between rounds and support for reduced motion. The scoring code was not touched.

## Step 4: what review caught
- Text disappeared on the bright sky of the last round.
- The round title ran into the opponent's name.
- The brief asked for a plan first, but in auto mode Junie went straight to the code.

The fixes are a separate commit, so the history shows who did what.

## Step 5: booth mode
The second brief (`.junie/tasks/02-booth-mode.md`) asked for an attract demo, full screen, a daily leaderboard and mute. Junie built all four. Review and test runs then found:
- the new buttons covered the round timer
- the demo drew Switch targets without circles, and Coach Bot always aimed beside the target
- full screen would stretch the picture
- the F key failed on non-Latin keyboard layouts
- the daily leaderboard could lose players once 50 higher all-time scores existed

Takeaway: the brief said what to build, but not how to prove it works. A better brief lists the checks too.

## Step 6: tests that found a bug
The third brief (`.junie/tasks/03-tests.md`) asked for tests of the scoring and the ghost race. Junie moved that logic into `scoring.js`. A comparison on 50,000 random runs showed no difference from the old code.

Junie's tests exposed a real bug: a run without a single reaction sample got 100 for reaction. Junie recorded it in a test name ("currently awards 100"), and the review fixed it.

Then we tested the tests by breaking the scoring on purpose in 17 places. Junie's tests caught 8. They checked only perfect and empty runs, so most formula changes in between went unnoticed. One added test for an ordinary run and a few stricter checks brought it to 17 of 17.

## What I learned
I did not write the code myself. I chose the idea, played the game, and said what was missing, like a "play again" button and a choice of opponent. Claude wrote the task briefs, and I passed them to Junie in WebStorm. The biggest change I noticed was the look: Junie made the game much more attractive. One AI built, another one checked, and I decided what to keep.
