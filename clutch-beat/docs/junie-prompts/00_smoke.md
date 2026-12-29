This is an empty repository for a small browser game (static files only, no build step, no dependencies).
Do exactly this and nothing else:
1. Create `LICENSE` with the standard MIT license text, copyright line: `Copyright (c) 2026 JP RECORDS`.
2. Create `index.html`: a single full-window `<canvas id="game">` on a near-black background, loading `src/main.js` as an ES module. English UI, `<title>Clutch Beat</title>`.
3. Create `src/main.js`: resizes the canvas to the window (devicePixelRatio aware) and draws the text "CLUTCH BEAT" centered, with a ring that pulses once per second using requestAnimationFrame.
4. Create `.junie/guidelines.md` with short project guidelines: vanilla JS ES modules, no dependencies, no build step, mouse-only input, all UI text in English, no third-party trademarks or assets, keep game logic in pure functions that can be tested with `node --test`.
Do not run a browser. Finish by listing the files you created.
