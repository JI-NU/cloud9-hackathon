# AI_SHOWCASE — how Clutch Beat was built with JetBrains Junie

> Written on day 1 of the build (2026-12-23), last updated on 2026-12-28. Numbers are from Junie CLI's own
> `--log-prompt-usage` log.

## Setup

- **Junie CLI 26.12.2** on WSL2 Ubuntu, installed with the official script, run **headless**
  (`junie "<task>"`) with **Bring Your Own Key** (Anthropic, model `claude-sonnet-5-6`).
  No IDE was open. See "Who did what" below for the split between Junie and the second agent.
- A second agent (Claude Code) acted as the designer and tester: it measured the song of the first
  version, wrote the spec (`docs/DESIGN.md`) and the data file (`assets/song.js`), ran the game in a real
  headless Chromium, looked at screenshots, and turned what it saw into the next Junie task.
- The prompts given to Junie are in `docs/junie-prompts/`, word for word except for one local path that was replaced by a
  placeholder. (`../verify.js`, which one of them mentions, was a helper script outside of this folder.)

## The loop

```
measure song -> write spec -> Junie task -> node --test (Junie) -> headless browser playtest
                                   ^                                        |
                                   +---------- findings as next task -------+
```

## Task log

| # | Prompt | What Junie did | Result | Tokens | Cost (USD) |
|---|---|---|---|---|---|
| 0 | `00_smoke.md` | Scaffold: LICENSE, index.html, pulsing canvas, `.junie/guidelines.md` | 4 files, worked first time | 59,821 | 0.10 |
| 1 | `01_logic.md` | Pure logic: seeded RNG, "GG" stroke sampler, chart generator, judgement/score reducer, leaderboard; tests | 5 modules, 27 tests green; 148 notes + 48 tracking beats | 694,625 | 0.64 |
| 2 | `02_game.md` | Whole playable game: audio clock, renderer, 3 screens, bot, URL hooks; a `node:vm` smoke test that plays a full run with a fake clock | 1,783 lines, 50 tests green; **first real-browser run had 0 console errors and the bot reached max score** | 2,205,605 | 1.57 |
| 3 | `03_polish.md` | 9 playtest fixes (rank retune by simulation, attract demo, milestone effect, off-beat jumps, fullscreen, unattended-run leaks) + README | 57 tests green; verified again in Chromium | 2,079,947 | 1.13 |
| 4 | `04_results.md` | RESULTS screen rebuilt as data: `resultsLayout()` returns a named box for every element at its largest animated size; `tests/layout.test.js` asserts that no two boxes intersect and that every drawn frame stays inside its box; rank as a hexagon badge, pen-order reveal of the GG | Overlap bug from the playtest gone; 64 tests green; Junie checked its own screenshots in headless Chromium, including a 1024x576 worst case | 2,031,401 | 1.20 |
| | | | **Total** | 7.07 M | **4.64** |

## What worked

- **Spec first, then one large task.** Junie built the whole state machine from `DESIGN.md`
  in a single run and reported every place where it had to choose ("bursts are due on
  consecutive beats", "the multiplier counts the current hit"). Those notes were more useful
  than the code diff for deciding the next step.
- **Junie tested what it could not see.** It had no browser in task 2, so it wrote a smoke test
  that loads every script into a `node:vm` context with a fake canvas and advances a fake clock
  through ATTRACT -> PLAY -> RESULTS -> ATTRACT. That test is why the first browser run was clean.
  It also recorded the drawing calls, turned them into pictures with a small script of its own,
  looked at them and fixed three things it saw there: names that overlapped on the results board,
  a hit word that covered its target, and a demonstration that was too bright. (The scripts were
  temporary, Junie removed them again.)
- **Junie flagged design risks on its own**: "off-beat notes leave 0.2 s to travel half the
  screen — playtest this", and after the fix, "the note *after* the off-beat has the same problem".
  Both became rules in the chart generator.
- **Simulation as a design tool.** The rank curve was retuned by asking Junie to simulate bots at
  50/65/80/90/97% hit rate and to keep the simulation as a test (`tests/rank.test.js`).
- **`.junie/guidelines.md`** kept the hard constraints (file://, classic scripts, no
  dependencies, English UI, no third-party marks) in force across all four sessions without
  repeating them.

## Who did what (honest split)

- **Junie** wrote the game: every file in `src/`, `tests/`, `README.md`, `LICENSE` and
  `.junie/guidelines.md` in tasks 0-3, and the RESULTS screen and its layout test in task 4.
- **Claude Code** wrote `docs/DESIGN.md` and `assets/song.js`, measured the music, ran the
  playtests, and after task 3 made one polish pass by hand: layered sound effects and a limiter in
  `src/audio.js`, the backdrop (glow, heavier grid lines, vignette), richer hit bursts and outlined
  judgement words in `src/render.js`, and the matching stubs in `tests/smoke.test.js`. It also ran
  the difficulty simulation below.
- **Second pass by Claude Code (2026-12-24, no Junie):** `src/venue.js` (lights, section colours,
  crowd), `src/logic/gallery.js`, `board.html` (second screen), `tests/gallery.test.js`, and small
  edits in `src/screens.js` (hit traces fade, dark band behind the caption, smaller labels on the
  two buttons so that wider fonts fit), `src/game.js` (keeps the drawing) and
  `tests/browser.test.js` (one more module); then the title logo and heavier fonts in `src/render.js`
  (they looked thin in Chrome on Windows), the matching stub in `tests/smoke.test.js`, and louder combo
  chime and tracking tick in `src/audio.js`. Reason for the first part: a check of the running game showed that the
  letters were readable long before the ending, although our own text called them a surprise, and
  that the lower third of the screen was empty.
- **Third pass by Claude Code (2026-12-25, no Junie): the song.** The first version used an existing
  song. It was replaced by one written for the game, for two reasons: every part of the entry should be
  ours to publish, and with a score of its own the song can react to the player. (The licence
  line about the old song in `docs/junie-prompts/03_polish.md` is history: everything here is MIT now.) New: `tools/song/`
  (score, instruments, arrangement, signal processing) and `tools/make_song.js`, a rewritten
  `src/audio.js` (two halves, melody gate, clock), `assets/song.js`, `tests/song.test.js`,
  `tests/audio.test.js`; the fake browser moved from `tests/smoke.test.js` to `tests/fake_browser.js` and
  learned to say what would be heard. Small edits in `src/game.js`, `src/screens.js` (the bar on top
  records the run) and `src/logic/play.js`. Junie's chart generator was not touched: the new song only
  gave it other data, and it still built 148 targets and 48 tracking beats.
- **Fourth pass by Claude Code (2026-12-28, no Junie): the difficulty.** The entrant played the game and found it far too
  hard. `src/logic/chart.js` was rebuilt around Junie's generator (its placement of targets on the two letters and its
  pair swapping are still there): 77 targets at an even pace, numbers in fours, and gold on top. `src/logic/judge.js` got wider
  windows, the heat that brings the gold, and a rank that follows from the accuracy alone; `src/logic/play.js` the gold and a
  small tolerance around the edge. In `src/screens.js` only the next target is lit. The tests of these files were rewritten to match.
  A second Claude agent that had not seen the making then played it as a first-time visitor; its findings (a mouse resting at the
  orb was taken for an empty booth, the word `CLICK` came too early, no clear end) are fixed as well. `src/how.js`, the three small films
  that show how to play, is from the same day. 104 tests passed then.
- **Fifth pass by Claude Code (2026-12-28, no Junie): the beach ball.** The entrant played again and said that the game can
  be enjoyed now, but that the part with the orb is monotonous. The orb came from our spec, not from Junie; Junie had built it as
  it was written there. It is gone, with its code and its tests. In its place the crowd throws a beach ball
  (`docs/DESIGN.md`, sections 4b and 10). New: `src/logic/ball.js` (the flight of the balls), `src/beachball.js` (what they
  look like), `tests/ball.test.js`. Changed: `src/logic/chart.js` (91 targets, the places of the balls, new places for the
  others; the pair swapping now also accepts a swap that makes it a little worse at first), `src/logic/play.js` and
  `src/logic/judge.js` (a click on a ball in the air, the pumping, no heat from the balls), `src/game.js`, `src/screens.js`,
  `src/render.js`, `src/venue.js` (hands go up), `src/audio.js` (five new sounds), `src/how.js` (the third film), and the
  tests that go with them. Small things: `src/logic/shape.js` (the path of the orb is gone, distances are worked out
  faster), `src/logic/board.js` and `src/logic/gallery.js` (new keys, because older scores do not compare), `assets/song.js`
  (name and caption of the section; the music is the same) and one or two script lines in `index.html` and `board.html`. The
  simulated players had to be mended as well: whoever waited for a ball did not see the gold that came up
  meanwhile. Only then did they show that the easy balls made everybody too hot for the last chorus. Another Claude agent
  that had not seen the making then played the new version as a visitor and as a judge (a script moved the mouse). It found
  that a double click on a ball was called too early, that the full giant ball stopped answering, that nobody could have the
  whole melody, and that the play stood still for two silent seconds at the end. All of that is mended too, mostly in
  `src/logic/play.js`, `src/game.js` and `src/screens.js`, and `tests/screen.test.js` is new. 135 tests pass.

## Difficulty check of the first version (simulation, not a human playtest)

What we looked at before a person had played it. 200 simulated runs per row; "good %" is the share of hits that are
GOOD instead of PERFECT.

| Hit rate | Good 0% | Good 30% | Good 50% |
|---|---|---|---|
| 50% | C (156) / D (44) | D | D |
| 65% | C | C | C (125) / D (75) |
| 80% | B | C | C |
| 90% | A | B | C |
| 97% | S | A (89) / B (111) | B (141) / C (59) |
| 100% | S | A (151) / S (49) | B (164) / A (36) |

Reading: the ranks are well spread when every hit is PERFECT, but GOOD hits are punished hard (a
third of the value, and a third in the accuracy). A real player who hits everything but is often
70-150 ms off would see B or C. We left it unchanged until a person had played it.

**What this check missed:** it asks what rank a hit rate gets, not what hit rate a person gets. When the entrant played the
game, it was far too hard. The second simulation has a hand that needs time and eyes that need time (400 plays each):

| Simulated person | Targets hit, first version | Targets hit now |
|---|---|---|
| never plays games | 2% | 91% |
| first time with this kind of game | 13% | 93% |
| average | 20% | 95% |
| plays shooters | 51% | 98% |
| very good | 93% | 100% |

## What needed a human or a second agent

- The idea that the shots should play the melody, and a song that allows it.
- Looking at the screen: "the demo is too dim", "the combo banner hides targets", "60% accuracy
  should not be rank D". None of these can be found by unit tests.
- Playing it. "Far too hard" came from the first person with a mouse in the hand, after 92 green tests. "Monotonous" came from
  the same person, after 104.
