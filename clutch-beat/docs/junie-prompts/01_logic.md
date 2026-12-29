Read `docs/DESIGN.md` (the full spec) and `assets/song.js` (measured song data) first.

Task 1 of 3 — pure game logic and its tests. Do NOT build the rendering/game loop yet.

1. Update `.junie/guidelines.md` so it matches DESIGN.md §1 (classic scripts that work on file://, no ES modules, no fetch, each logic file attaches to `window.CB` and also `module.exports`; tests with `node --test`; English UI; no third-party names or assets). Keep it short.
2. Remove the placeholder `src/main.js` content dependency on ES modules: `index.html` must load classic scripts (it can stay a stub for now, but must not use `type="module"`).
3. Create these logic files (no DOM access in them):
   - `src/logic/rng.js` — small seeded PRNG (mulberry32 or similar).
   - `src/logic/shape.js` — returns N points (normalised 0..1 coordinates inside the play field described in DESIGN §6) sampled along the strokes of the capital letters "GG". Define the letter as polylines/arcs in code (no fonts). Points must be roughly evenly spaced along the strokes, and two points should not be closer than a minimum distance where avoidable. Also return the tracking path (a smooth line under the letters) as a function of progress 0..1.
   - `src/logic/chart.js` — `buildChart(song, opts)` returns `{ notes, trackBeats, maxScore }`. Notes follow DESIGN §4 exactly (sections, densities, off-beats from `halfBeatStrength` with the cap, the Re:Re:Re: triple at beats 68-70 and 164-166, bursts every 4th bar of CLUTCH with order numbers, LAST SHOT). Each note: `{ id, beat, time, x, y, kind: 'tap'|'burst'|'last', section, radiusScale, approachBeats, order?, value }`. Positions come from `shape.js` with the jump-distance rule of §6. Fully deterministic.
   - `src/logic/judge.js` — judgement windows, `judgeTap(dtSeconds)`, score/multiplier/combo reducer (`applyResult(state, note, result)`), `rankFor(score, maxScore)`, rank lines, per DESIGN §4 and §7.
   - `src/logic/board.js` — leaderboard helpers operating on a plain storage object passed in (so they are testable without localStorage): add a result, top 5 of a given date, next player number.
4. Tests in `tests/*.test.js` using `node:test` and `node:assert`. Cover at least: chart is deterministic; notes are sorted and none shares a beat with another except burst members; every note is inside the allowed field (clear of HUD bands, radius considered for 16:9); off-beat cap per bar; section densities; triple hook exists; maxScore equals a simulated all-PERFECT run through the reducer; judgement windows edges; multiplier cap; rank thresholds; leaderboard ordering and date separation; shape points count and minimum spacing.
5. Add a `package.json` with only `"scripts": {"test": "node --test tests/"}` and `"private": true` (no dependencies).
6. Run `node --test tests/` and make it pass. Report the number of notes per section and maxScore.

Constraints: no dependencies, no network. Do not edit `assets/song.js` or `docs/DESIGN.md`; if the spec is ambiguous or impossible somewhere, choose the simplest reading and list the decision in your final summary.
