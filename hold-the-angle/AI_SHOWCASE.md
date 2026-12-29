# AI_SHOWCASE — how Hold the Angle was built with JetBrains Junie (and what Junie did not do)

Written on the day of the build (2026-12-23), updated on 2026-12-24 and 28. Costs and token counts are from Junie CLI's own
`--log-prompt-usage` output. This file is honest about the split: two agents built this game, and
only part of it is Junie's.

## Setup

- **Junie CLI 26.12.2** on WSL2 Ubuntu, run headless (`junie "<task>"`) with Bring Your Own Key
  (Anthropic, model `claude-sonnet-5-6`). No IDE was open.
- **Claude Code** (a second agent) was the designer, the author of everything outside Junie's two
  tasks, and the tester with a real browser.
- Junie worked from [`.junie/guidelines.md`](.junie/guidelines.md) and
  [`docs/DESIGN.md`](docs/DESIGN.md). The exact prompts are in
  [`docs/junie-prompts/`](docs/junie-prompts/).

## Who did what

| Part | Author |
|---|---|
| Game design, `docs/DESIGN.md`, `.junie/guidelines.md` | Claude Code |
| **`js/core/ghost.js`: recorder, compact text format with checksum, validating decoder, player; `tests/ghost.test.js`** | **Junie (task 1)** |
| `js/core/rng.js`, `site.js`, `schedule.js`, `duel.js`, `bot.js` (first version) | Claude Code |
| **Review of that core, 42 tests (`schedule`, `duel`, `fairness`), and seven fixes in `site.js`, `schedule.js`, `duel.js`, `ghost.js`** | **Junie (task 2)** |
| `js/app.js`, `js/paint.js`, `js/sfx.js`, `js/store.js`, `index.html`, `board.html`, CSS, `tests/store.test.js`, README | Claude Code |
| Second pass on 2026-12-24, no Junie: `js/core/rival.js`, `js/core/tea.js`, `js/ghostart.js`, `js/scenery.js`, `tests/rival.test.js` (6 tests), `tests/tea.test.js` (7 tests), a rewrite of `js/paint.js` (the grouping card is unchanged), and the matching parts of `js/app.js`, `js/sfx.js`, CSS and `board.html` | Claude Code |
| Third pass on 2026-12-28, no Junie, after the entrant had played the game and found the runners too fast: half the speed, a first runner that teaches, a new house ghost (`js/core/site.js`, `schedule.js`, `bot.js`, `tea.js`, `js/paint.js`, `js/app.js`, `js/store.js`, `assets/default_ghost.js` and tests), and `js/how.js` with the three small films that show how to play. One of Junie's tests in `tests/schedule.test.js` was changed with the rule it checks: a runner now has a fixed lane | Claude Code |
| Browser playtests (headless Chromium with real mouse events), screenshots, tuning | Claude Code |

## Task log

| # | Prompt | What Junie did | Result | Tokens | Cost (USD) |
|---|---|---|---|---|---|
| 1 | `01_ghost.md` | Ghost core from an interface spec: per-slot recorder, `HTAG\|1\|…` format (zigzag base64url deltas, FNV-1a checksum), decoder that returns `null` for anything invalid, interpolating player | 303 lines, 18 tests green first time; a 26-slot run encodes to about 4,600 characters (limit was 40,000) | 313,945 | 0.40 |
| 2 | `02_fairness.md` | Reviewer and test author for a core it had not written: 42 new tests, a 9,000-replay stress run, rank simulation | **Found and fixed 7 bugs** (below); 60 tests green | 1,502,643 | 1.27 |
| | | | **Total** | 1.82 M | **1.67** |

## What Junie found when it reviewed the rules (task 2)

The brief was one property: *a ghost recorded on one layout must replay truthfully on any other
layout: same points, and every shot it claims must visibly be on the target.* Junie turned that
into a test over 30 layouts. This test and the rest of its review brought up seven defects that the author had
not seen. Six were in code written by the other agent, one (number 3) was in Junie's own recorder:

1. On swings, the two lanes had different lengths, so the ghost could "hit" a target that was not
   hittable at that tick. Fix: swing paths scale with the lane.
2. A slot could be a sideways peek on one seed and an upward peek (crate, window) on another, so a
   recorded body shot could land on a head-only target. Fix: the direction is fixed per slot index.
3. The path is stored every second tick; a quick flick between two samples replayed as a miss.
   Fix: the recorder keeps the exact position of each hit.
4. Sub-pixel positions made edge hits flip after encoding. Fix: whole pixels in the simulation.
5. The ghost's wild shots vanished when the new layout had a shorter cue. Fix: they fire on the
   slot's first or last tick.
6. The body hit zone was narrower than the drawing. Fix: it matches the drawing.
7. Body hits got half the speed bonus, against the spec. Fix: full bonus.

None of these showed up in the browser playtest that had "passed" just before: the ghost's score
was always right; what the audience saw was sometimes untrue. That is exactly the kind of defect a
booth game cannot have, and exactly the kind a property test finds.

## What worked

- **Interface first.** Task 1 was given only an API and constraints (size limit, never throw,
  reject damaged strings). Junie picked the format itself, measured it, and listed the limits it
  had to invent (shots per slot, tick range) so the caller could check them.
- **Parallel work without collisions.** Each prompt named the files Junie owned and said that the
  others were being edited at the same time. Junie stayed inside them both times.
- **Junie as the second pair of eyes.** Giving Junie code it did not write, plus one sharp
  property to defend, produced more value per dollar than asking it to write more code.
- **`.junie/guidelines.md`** carried the hard constraints (file://, classic scripts, no
  `Math.random` in the core, validated storage) across sessions.

## Why there was a second pass

A strict look at the finished game showed that four of its five rounds had the same flat backdrop, and
that the ghost, the idea the whole game rests on, was a dashed circle with a label. The rules did not
change: the four test files Junie had written ran unmodified and still passed. The same check found a wrong sentence on the
second screen ("beat it and the next player fights you", while the real condition is rank C) and
replaced it.

## What needed the other agent or a person

- Everything visual: Junie did not run a browser in these tasks. The look, the sound and the
  screen flow were built and checked by Claude Code with headless Chromium.
- Decisions about fun: how long a target stays out, how strong the house ghost is, whether a
  rank D run may replace the ghost.
- Playing it. The entrant did so on 2026-12-28: clear rules, enjoyable, but the runners too fast. The simulated beginners had
  missed two runners out of three as well, and we had read that as a number, not as a feeling.
- Still to do by people: play it at a real booth distance.
