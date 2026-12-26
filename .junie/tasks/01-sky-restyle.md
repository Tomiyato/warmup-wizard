
This is Warm-Up Wizard, a browser mini game for an esports booth (vanilla JS + Canvas, no build step, no dependencies). Read README.md, app.js, index.html and style.css first and show me a short plan before editing.

Task: give the game its own visual identity. Right now it looks like a tidy prototype on a plain dark grid.

Theme: a climb through the sky. Each round is one altitude layer:
1. Flick: low storm clouds, before dawn
2. Track: moving cloud layer at sunrise
3. React: lightning storm (keep the clear WAIT / CLICK! text and the red / green difference)
4. Switch: clear sky above the clouds

What to change:
- Draw a layered, slowly drifting background for each round in code on the canvas.
- Restyle the targets so they fit the theme but stay easy to see on every background.
- Add a short transition between rounds that feels like rising to the next layer.
- Make the menu, results screen and board.html match the same style.

Rules:
- Do not change scoring, round length, target sizes, hit detection, ghost logic or the localStorage format.
- No external libraries, fonts, images or network requests. The game must work offline.
- Do not use Cloud9, JetBrains or Riot logos, names, characters or artwork.
- Keep it smooth at 60 fps: pre-render heavy background layers to an offscreen canvas.
- Respect prefers-reduced-motion: turn off drifting and transitions.
- The results screen must fit in 1366x768 without scrolling.

When done, list what you changed in each file and what I should check by playing.

