# AI_SHOWCASE — how Leave a Trap was built with JetBrains Junie (and what Junie did not do)

Written while it was built (2026-12-24 and 25), updated on 2026-12-28 and 29. Costs and token counts are from Junie CLI's own
session records. This file is honest about the split: two agents built this game, and only part of it is
Junie's.

## Setup

- **Junie CLI 26.12.2** on WSL2 Ubuntu, run headless with Bring Your Own Key (Anthropic, model
  `claude-sonnet-5-6`). No IDE was open. A small script stopped a run when it reached its cost limit.
- **Claude Code** (a second agent) was the designer, the author of everything outside Junie's tasks, and
  the tester with a real browser.
- Junie worked from [`.junie/guidelines.md`](.junie/guidelines.md). The exact prompts are in
  [`docs/junie-prompts/`](docs/junie-prompts/).

## Who did what

| Part | Author |
|---|---|
| Idea, game design, `docs/DESIGN.md`, `.junie/guidelines.md` | Claude Code. The entrant chose this idea out of a list and decided to submit it |
| `js/core.js`, `js/walks.js`, `js/names.js`, `js/store.js`, `js/sample.js`, `js/art.js`, `js/beach.js`, `js/gags.js`, `js/sfx.js`, `js/how.js`, `js/app.js`, `js/board.js` and their tests | Claude Code |
| **`js/cctv.js`: the security camera. It records a fall, judges what was funny about it, picks the programme and replays it; `tests/cctv.test.js`** | **Junie (task 1)** |
| `js/tv.js`: draws the tape on the title, at the end and on the second screen | Claude Code |
| **`tests/promises.test.js`: five promises of the screen, and the defects it found in code it had not written: the way around a body in `js/core.js`** | **Junie (task 2)**. On 2026-12-28 the way out of the room was dropped from the game, and Claude Code cut promise 2 down to the way in. Nothing else in it has been changed |
| The thieves of the finale run around a body instead of hopping over it (`track` and `where` in `js/core.js`, more tests) | Claude Code, after task 2 had shown the spot. Written anew for up to three bodies on 2026-12-28 |
| The second half of the game, rebuilt on 2026-12-28 after the entrant had played it for the first time: no way out any more, three steps, stars, the three small films that show how to play | Claude Code, no Junie |
| **Three nights and an end**, built later on the same day after the entrant had played it a second time: the nights with their treasures, own traps that stay, copycats, several ropes, the cards between the nights, the beach, the smaller room of the day, the sample day, new tests for all of it | Claude Code, no Junie. `js/cctv.js` and Junie's two test files were not touched, and all 17 of their tests pass as they are |
| **What an outside review of the three nights had asked for**, mended on the same day: lights out on the third night, a calmer finale (one click is one trap, the chosen trap is bright, slower on the first night), an end that holds, copycats that say of which night they are, the names of the people who left the traps, 16 new tests | Claude Code, no Junie. `js/cctv.js` and Junie's two test files were not touched this time either, and their 17 tests pass |
| **The last repair of the finale**, on the evening of 2026-12-28: as long as a rope can still get somebody, nothing hides those who are running. Thieves who are batted away fly into their own picture on the wall, the money stands above the pictures, and the big faces wait for the last rope; one more test. The entrant approved this version on 2026-12-29 | Claude Code, no Junie |
| Simulated players (2,010 whole games in the last round of measuring), browser playtests (headless Chromium with real mouse events, Chrome on Windows), screenshots | Claude Code |
| Reviews by "a first-time visitor and strict judge", the last one of the version with the three nights | Separate AI agents that had not seen how the game was made. No people |

## Task log

| # | Prompt | What Junie did | Result | Tokens | Cost (USD) |
|---|---|---|---|---|---|
| 1 | `01_cctv.md` | The camera as a pure module from a spec, with one property to defend: the queue must be able to believe it | 327 lines and 12 tests, used as delivered, not a line changed since. The run reached its cost limit while the last tests were being run, so there is no closing report from Junie; the tests were run again afterwards and pass | 2.51 M | 1.40 |
| 2 | `02_promises.md` | Reviewer of a core it had not written: tried to break five promises the screen makes | 5 tests. Four promises held, **one was broken and is fixed** (below). The run reached its cost limit after its five tests had passed, so there is no closing report from Junie | 1.76 M | 1.51 |
| | | | **Total** (of the unrounded numbers) | 4.26 M | **2.91** |

The numbers in the next two sections are those of the day of the run. The rules of the game have changed since, so the same
tests print slightly different ones now (9 of 300 instead of 7 with the plain tape, still 0 after the repair).

## The property of task 1: a tape must not lie

The camera writes down where the thief was only fifteen times a second and in whole pixels. So a replay could show
a thief standing in a beam a moment *before* the fall. The prompt gave Junie the property (at no step
before the fall does a trap in the picture hit the thief, at the fall the right one does) and 300 falls to
prove it on.

With the plain tape 7 of 300 falls broke it. Junie's repair moves single points of the way by up to 8 pixels, and
only if that is not enough the tape starts a little later. After the repair it is 0 of 300, and one more test
holds the case that no nudge can save.

## What Junie broke in task 2

The prompt listed five promises and asked Junie to break them in rooms that visitors could really build. Four
held: 4,270 clicks got exactly the number on the screen, 136 ways through 68 rooms were walked without a hit,
nobody was hit at the start or at the loot in 9.5 million moments, and through 300 visitors every trap met its
eight.

The third one, "nobody gets stuck", did not. Junie steered a thief to 5,277 lights, many of them straight behind
a cannon or a laser, the bodies one bumps into:

- in 1,108 cases the thief leaned against the body and never arrived,
- in 514 cases he was pushed into the body, always at the edge of the floor,
- and 128 thieves of the finale ran through the body of the new trap.

All three are 0 now. Junie wrote the way around a body into `js/core.js`: by the shorter side, by the open
side at a wall, never faster than he runs. No browser playtest had shown it: a person moves the mouse a
little and is free again.

Its repair of the last point still let thieves of the finale hop from one side of the body to the other, up to 98 pixels in one
picture, as before. Claude Code measured that and replaced this one line by a run along the rim. Then
both agents' tests passed, and 48 simulated days showed that nothing about the difficulty had changed.

## What worked

- **One sharp property instead of a list of cases.** "The queue must be able to believe the camera" found a defect
  that no screenshot would have shown.
- **A size limit from the start.** At most 520 characters for a clip: twelve clips fit into the storage of the
  day without a thought. The longest one in the tests has exactly 520.
- **Jokes as data.** The prompt held the table of what counts as funny, how much, and the lines. Junie built the
  judge; the taste stayed in the prompt.
- **Junie as the second pair of eyes.** Code it had not written, five promises, and the order to break them: that
  found in a quarter of an hour what 2160 simulated visitors had not, because those never steer straight at a body.
- **Parallel work without collisions.** Each prompt named the files Junie owned and said that the others were
  being edited at the same time. Junie stayed inside them.

## What needed the other agent or a person

- Everything visual, and every question of fun: which traps, what a fall costs, how the tape looks.
- Playing it. The entrant was the first person to do so (2026-12-28), liked the pictures, and asked in the second half: what
  am I doing here, and when is it over? No simulated visitor had ever asked. The answer was to take a whole part away.
- Playing it again. Later that day the entrant found it much easier to understand, and asked whether it was not a game to be enjoyed alone.
  It still went on for ever. The agents had put up a bigger sign at the finish, but the reason was that nothing added up to
  anything. That is where the three nights, the own traps that stay and the beach come from.
- Still to do by people: a playtest with many of them. So far only the entrant has played it, the two earlier versions and this one
  (2026-12-29).
