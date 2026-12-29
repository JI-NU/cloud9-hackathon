# AI_SHOWCASE — how TIMEOUT! was built with JetBrains Junie (and what Junie did not do)

Written while it was built (2026-12-24 and 25), updated on 2026-12-28. Costs and token counts are from Junie CLI's own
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
| `js/core.js`, `js/fields.js`, `js/demos.js`, `js/news.js`, `js/store.js`, `js/art.js`, `js/sfx.js`, `js/app.js`, `js/board.js` and their tests | Claude Code |
| **`js/qr.js`: a QR code maker, versions 1 to 20, with all masks and penalty rules; `tests/qr.test.js` with an independent reader** | **Junie (task 1)** |
| **`js/ticket.js`: packs a whole front page into about 100 letters, with a checksum; `tests/ticket.test.js`** | **Junie (task 1)** |
| `js/press.js`, `js/take.js`, `take.html`: the code on the screens and the page on the phone, `tests/smoke.test.js` | Claude Code |
| **`tests/promises.test.js`: four promises of the screen, and two repairs in `js/core.js`, which it had not written: the whistle and the time bonus** | **Junie (task 2)** |
| `tests/any_line.test.js`: any lines at all, and the repair they led to (looking at the lines in the pause could move one) | Claude Code |
| `js/how.js`: three small films without words that show how to play, added on 2026-12-28 after the entrant had asked for an explanation | Claude Code |
| Simulated coaches, choice of the 96 fields, browser playtests (headless Chromium with real mouse events, Chrome on Windows), screenshots | Claude Code |
| Reviews of earlier versions by "a first-time visitor and strict judge" | Separate AI agents that had not seen how the game was made. No people |

## Task log

| # | Prompt | What Junie did | Result | Tokens | Cost (USD) |
|---|---|---|---|---|---|
| 1 | `01_take_home.md` | Two pure modules from an interface spec: the QR code maker and the ticket | 275 lines and 13 tests, used as delivered, not a line changed since. Checked its own symbols with OpenCV as a second opinion: 93 of 93 read | 2.31 M | 1.17 |
| 2 | `02_promises.md` | Reviewer of a core it had not written: tried to break four promises the screen makes, with 6,700 games per run of its tests | 4 tests. Two promises held, **two were broken and are mended** (below). The run reached its cost limit after its tests had passed, so there is no closing report from Junie | 3.33 M | 1.52 |
| | | | **Total** (of the unrounded numbers) | 5.64 M | **2.70** |

## What Junie broke in task 2

**Broken: "the whistle never hurts".** After the whistle the players listen for two and a half seconds and follow no
habits. Junie blew it at 811 random moments and drew nothing new. In 103 of them somebody was lost who would have
got home without the whistle: a habit had been about to save them, such as the walk around a guard because of a
donut. Its repair is a few lines. The game plays both futures, and if the whistle alone would cost somebody, it
takes hold only with the first new line. Now it is 0 of 811, and in 80 the whistle alone saves somebody.

**Broken: "points add up".** The run goes on until the last ball has left the field, and so did the clock of the time
bonus. A squad that was already home lost points while everybody watched. The clock now stops with the last
player.

**Held: "a call can be answered".** Junie answered 242 calls the way a coach would: towards a buddy, away to the
emptier edge, later. There was a new line every time that brought the caller home (92%) or at least past this
danger, and the first idea that worked was most often the obvious one, towards the nearest buddy.

**Held: "no free points".** Running in circles for more guards, waiting at the exit, going through the guards on purpose,
sweeping the field with the big one: none of it beats the plan the game teaches by more than a quarter on more
than two of 32 fields.

The numbers in this section were checked by Claude Code by running Junie's tests against the core as it was before.

## What worked

- **A spec with a number in it.** "At most 160 characters, precision within 2 pixels" gave Junie something to
  measure against. It chose the bits for every field itself and reported the worst error of each.
- **Asking for an independent reader.** A QR code maker that is tested with its own helper functions proves
  little. The prompt demanded a reader in the test file that shares no code with the maker.
- **Saying what the caller needs to know.** Junie closed with the limits it had chosen: a typical front page fits
  version 8 behind an address of up to 52 characters, the largest one stays within version 10 up to 60.
  The booth instructions follow from that.
- **Junie as the second pair of eyes.** The author of the rules had played thousands of simulated games, always with a
  coach who draws after the whistle. The reviewer asked what happens to one who does not.
- **Parallel work without collisions.** Each prompt named the files Junie owned and said that the others were
  being edited at the same time. Junie stayed inside them.

## What needed the other agent or a person

- Everything visual, and every question of fun: how long the call for help comes before the disaster, what the
  headline says, whether the photo shows the joke.
- Playing it. The entrant did so on 2026-12-28 and asked first of all how it works; with the three films the rules were clear
  and the game was fun.
- Still to do by people: read the code with a real phone, watch strangers play it.
