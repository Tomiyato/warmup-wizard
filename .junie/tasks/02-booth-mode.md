# Task 2: booth mode

Read `.junie/guidelines.md`, `README.md` and `app.js` first. Show a short plan, then implement.

At an event the screen is often empty, and nobody walks up to a static menu. Make the game attract people by itself.

1. **Attract mode.** After 30 seconds without input on the menu, show a full-canvas demo: Coach Bot plays short pieces of all four rounds in a loop, with the sky changing. Overlay "CLICK TO PLAY" and the top 3 scores. Any click, key press or mouse move returns to the menu. The demo must never save a run, touch the leaderboard or play sound.
2. **Full screen.** A button on the menu and the F key toggle full screen for the whole game. F must not trigger while the player is typing a name. Scale the canvas to fit the screen while keeping its proportions. Mouse hits must stay accurate at any size.
3. **Today and all time.** The leaderboard on the game page and on `board.html` can switch between today's scores (local date) and all time. Default to today. Old entries already have a `date` field.
4. **Mute.** A small sound on/off button. Remember the choice.

Do not change scoring, round length, target sizes, hit detection or ghost logic.

When done, list the changes per file and what to check by hand.
