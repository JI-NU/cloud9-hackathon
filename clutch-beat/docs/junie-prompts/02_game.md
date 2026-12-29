Read `docs/DESIGN.md`, `.junie/guidelines.md`, `assets/song.js` and the existing `src/logic/*.js` first.

Task 2 of 3 — the playable game. Implement everything in DESIGN §2, §3, §4, §5, §6, §7 and §8 on top of the existing logic.

Requirements
- Classic scripts only, loaded from `index.html` in order; must work when `index.html` is opened via file:// (no fetch, no ES modules). Music through one `<audio>` element (`SONG.file`), sound effects synthesised with WebAudio.
- One full-window canvas, devicePixelRatio aware, letterboxed 16:9 play field, scales from 1024x576 to 4K. Hide the system cursor during PLAY and draw a crosshair-free simple ring cursor instead.
- Suggested files: `src/audio.js` (music clock per §3 + sfx), `src/render.js` (drawing helpers, effects/particles), `src/game.js` (state machine ATTRACT / PLAY / RESULTS, input, bot), `src/main.js` (boot + URL parameters). Keep judgement/scoring in `src/logic` (extend it there, with tests, if you need more pure logic).
- ATTRACT: title, big pulsing `CLICK TO PLAY` target (hit-tested like a normal target), dimmed demo with a ghost cursor playing the real chart on a silent clock, `TODAY'S BEST` top 5. The first click both unlocks audio and starts PLAY.
- PLAY: all three note kinds (tap, burst with visible order numbers, tracking orb), approach rings, guide line to the next target, judgement words, combo with milestone flashes, score, section label that announces each rule change in big letters for about one bar (`WARM-UP`, `RUSH`, `TRACK — STAY ON THE ORB`, `CLUTCH x2`, `LAST SHOT`), time bar, lyric caption, hit dots left on the field (faint).
- RESULTS: score count-up, accuracy %, max combo, PERFECT/GOOD/MISS counts, rank letter + rank line, `PLAYER 0xx`, top 5 with the current run highlighted, and the GG reveal: the hit dots light up one after another (missed notes stay as dim hollow rings so gaps are visible). `PLAY AGAIN` target is clickable after 3 s; auto-return to ATTRACT after 20 s.
- Abandon rule (12 s without pointer activity during PLAY -> ATTRACT, nothing saved). The bot (`?auto=`) must not count as pointer activity unless `auto` is set, in which case the abandon rule is disabled.
- URL parameters and `window.__CB` exactly as in §8. `window.__CB` must be a live object: `{ state: 'attract'|'play'|'results', time, score, combo, maxCombo, counts: {perfect, good, miss}, rank }`.
- With `?mute=1` or if the audio fails to load/play, fall back to a `performance.now()` clock so the game still runs.

One change to the existing chart: off-beat notes (the ones between beats) must be placed close to the previous target (short jump), because 0.2 s is too short for a long flick. Update `chart.js` and its tests.

Quality bar
- It must be obvious without reading anything: targets you should click look alive (lime), judged ones burst or crack. 60 fps on a laptop: no per-frame allocations of large arrays, no layout thrash.
- No console errors. Run `node --test tests/` and keep it green. You cannot open a browser here; instead add `tests/smoke.test.js` that loads all scripts in a `node:vm` context with minimal fake `window`/`document`/canvas 2D stubs, advances a fake clock through a full `auto=1` run (ATTRACT -> PLAY -> RESULTS -> ATTRACT), and asserts: no exception, final score equals `maxScore`, rank S, state transitions happen at the right times, and that a run with no input is abandoned after 12 s.

Finish with a summary: files, how each DESIGN section was covered, anything not done.
