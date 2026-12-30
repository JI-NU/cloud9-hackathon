# The score was right, the picture lied

**In Hold the Angle you shoot at targets that peek around corners, side by side with a ghost: the replay of an earlier player.
The ghost got the right points for every shot. But the screen could show it shooting at the sky while it said GHOST HEAD, a hit
on the head. JetBrains' coding agent Junie caught the lie, and the culprit was a file that Junie itself had finished a quarter
of an hour earlier.**

![Left: the ghost's crosshair is in the sky, above the target, and the screen says GHOST HEAD. Right: after the repair the crosshair is at the edge of the target's head.](docs/pictures/before_after.jpg)

*The blue circle is the crosshair of the ghost, and the round pictures show it three times as large. Left: 142 points for a hit
on the head, but the crosshair is in the sky. Right: after Junie's repair the same shot is where it belongs, at the very edge of
the head, just inside the yellow line. (The same player on the same layout. We made the picture for this page, but the game
itself calculated both places, with its code from before and after the repairs. The player is not a person, Junie made it up for
its test.)*

- **The prompt that worked:** when the ghost claims a head, its crosshair must really be on that head, at that very moment.
- **The bug that Junie caught:** its own recorder kept only every second position of the crosshair, just as our first prompt had
  ordered. A second one, in our own code, would have shown up in about one of three duels against the ghost that comes with the
  game.
- **The change that was rejected:** an easy repair for another bug. Junie thought of it, and dropped it, because then a click on
  the floor would have counted as a hit.

**Who made it:** one human and two AI agents. Claude Code designed the game and wrote most of it, the prompts for Junie, and
this page. **Junie CLI** built the recorder that turns a player into a ghost, and then reviewed the rules, which it had not
written. (Two runs on 23 December, 11 minutes, 1.67 US dollars. [Junie's part of our
video](https://youtu.be/L4fDcc26Qr0?t=128).) The human played the game and said what had to change. The links in this text lead
to the exact places in [Junie's session records](docs/junie-sessions/).

## The prompt that worked

A ghost is recorded on one layout of targets and replayed on another. That works because its crosshair is stored as a distance
from the place where the target's head comes out. It is easy to check that the ghost gets the same points there. We also wanted
the picture to be true. Our prompt asked for both under the title "Ghost fairness (the important one)" ([the whole
prompt](docs/junie-prompts/02_fairness.md)). This is the sentence about the picture (a slot is one target, a tick is a sixtieth
of a second, exposed means out of its cover, and a zone is the head or the body):

> every `ghostShot` event with a scoring outcome must happen while that slot's target is exposed, and at that tick the ghost
> crosshair must really be on the zone it claims

The ghost had to prove this on 30 other layouts. If it failed, Junie had to repair the rules, "so that what the booth audience
sees is true". The prompt also named four places where it might break. The bug in the picture was in none of them.

## The bug that Junie caught

Junie read the rules, and [wrote the test before it changed anything](docs/junie-sessions/02_fairness.md#own-eyes):

> Before touching anything, I want to see the fairness failures with my own eyes, so I'm writing the fairness test first and
> running it against the current code.

The computer players that we use in our tests are too tidy to find this bug: when they shoot, their crosshair rests or moves
smoothly. So Junie made up a wild one. This is its comment in the test:

> A player who does everything a person could do and a bot does not: throws the crosshair around every tick, fires on the first
> or last ticks a target can be hit, clips the very edge of the head or body, and wastes shots while waiting.

[7 of the 15 tests were red](docs/junie-sessions/02_fairness.md#seven-red), and [one line of the
output](docs/junie-sessions/02_fairness.md#the-line) is the shot in the picture: the ghost claims a head, and its crosshair is
155 pixels away from it. (The last two brackets are the two places on the screen.)

```
seed 5000 slot 3 (PL-stand, peek), tick 44 after appear: claims head, crosshair (617.5, 370), head (655, 520)
```

**The bug was in Junie's own recorder.** It stored every second position of the crosshair, and replayed the one in between as
the average of its two neighbours. That is how our first prompt had ordered it. But the wild player was at the left edge of the
screen, one tick later on the head, and one tick later at the upper right. The place on the head was not stored, and halfway
between the other two is a point in the sky. Junie had [suspected this](docs/junie-sessions/02_fairness.md#quick-flick) when it
read its own file again. Now the recorder keeps the place of every hit.

**Would our visitors have seen it?** This one hardly: it takes a very wild hand to put the crosshair into the sky. But the test
had found a second one of its kind. A target could slide out sideways on one layout and upward on another, and then a shot at a
head on its way out or back landed beside it. The first visitor plays against a ghost that comes with the game. We let this
ghost play 1,000 duels with the code of that morning. Its score was right every time, and in 353 of them at least one hit on the
head was shown just beside the head. (`node docs/before/count.js` counts again.)

Three minutes after the first red run [all 60 tests were green](docs/junie-sessions/02_fairness.md#60-green). But "[the chosen
seeds alone don't prove much](docs/junie-sessions/02_fairness.md#stress)", Junie noted, and it let ghosts play 9,000 more games.
[Every hit was on its target](docs/junie-sessions/02_fairness.md#9000).

## The easy repair that Junie turned down

Another bug of that morning: a click on the feet of a standing target did not count. Junie made the feet count, and then some of
its own tests [turned red](docs/junie-sessions/02_fairness.md#four-red). The ghost may have hit the feet of a standing target,
and in the replay a crouching one is in its place. The crouching body is shorter, so the same shot ended up below the floor.

The easy repair was to give every target the same tall hit area, standing or crouching. We have tried it for this page: all 60
tests stay green, and a click on the floor under a crouching target counts as a hit. Junie [had seen that
coming](docs/junie-sessions/02_fairness.md#same-length). It dropped the idea, and [let the crosshair of the ghost stop at the
floor](docs/junie-sessions/02_fairness.md#the-floor) instead:

> The fix is a single Math.min plus a comment, and it keeps the rule that the body is what you see.

![Terminal: a fairness test that fails 7 of 15 cases. Then: two of the four failing tests were mistakes in my new tests, while the other two exposed a real bug. Then: 60 tests, all of which passed.](docs/pictures/junie_terminal.jpg)

*What Junie printed on 23 December, redrawn from the saved output. The second yellow bar is this repair. (Two of the four red
tests were mistakes in the tests themselves, and [Junie says so](docs/junie-sessions/02_fairness.md#two-mistakes).) The yellow
bars are ours, `[...]` marks lines left out, and long commands and local paths are cut.*

## Put the bug back yourself

All it takes is Node.js (we use version 20) and this folder. In `js/core/ghost.js`, in the function `shot`, replace `at % 2 ===
1` with `false`. Then the recorder forgets the hits in between again:

```
$ node --test --test-reporter=tap tests/fairness.test.js
[...]
    seed 5000 slot 3 (PL-stand, peek), tick 44 after appear: claims head, crosshair (617.5, 370), head (655, 520)
```

It is, letter for letter, the line that Junie saw on 23 December. All four games of the wild player turn red, tests 5 to 8, and
the bots do not notice a thing. (Test 13 turns red as well: it checks that the ghost that comes with the game is up to date.) It
takes about a second.

---

# The record

**Setup.** Junie CLI 26.12.2 on WSL2 Ubuntu, run from the terminal (not inside an IDE) with our own Anthropic key, model
`claude-sonnet-5-6`. Junie gave small side jobs to `claude-haiku-5-5`, and the numbers include them. It worked from one file per
task in [`docs/junie-prompts/`](docs/junie-prompts/), from [`docs/DESIGN.md`](docs/DESIGN.md) and from
[`.junie/guidelines.md`](.junie/guidelines.md). One rule there keeps the rules of the game apart from everything on the screen,
and that is why Junie could test them without a browser. Nothing had been committed to git yet when Junie worked on it, and the
public history begins on 29 December. So the times, tokens and costs on this page come from Junie CLI's own session data, and so
do the old versions of the files that we compared with today's.

**Who did what.**

| Part | Author |
|---|---|
| `js/core/ghost.js` (recorder, a text format with a checksum, a decoder that refuses damaged texts, player) and `tests/ghost.test.js` | **Junie, task 1** |
| Review of the rules: `tests/schedule.test.js`, `duel.test.js` and `fairness.test.js`, and seven repairs in `js/core/` | **Junie, task 2** |
| Design, the first version of the other rules, pictures, sound, screens, playing it in real browsers, the prompts | Claude Code. The human played the game and asked for slower runners |
| Two later passes on 24 and 28 December: a stage for every round, a face and a voice for the ghost, a handicap for a ghost that is ahead, slower runners | Claude Code, no Junie. One of Junie's tests changed together with the rule that it checks |

**Task log.**

| # | Task | Result | Time | Tokens | US dollars |
|---|---|---|---|---|---|
| 1 | [The ghost, from a description of its interface](docs/junie-prompts/01_ghost.md) | 303 lines, and 18 tests green at the first run | 2:20 | 0.31 M | 0.40 |
| 2 | [Review of rules it had not written](docs/junie-prompts/02_fairness.md) | 42 new tests, seven bugs found and repaired, 9,000 replays, a table of the ranks that players of different skill reach ([Junie's closing report](docs/junie-sessions/02_fairness.md#report)) | 8:17 | 1.50 M | 1.27 |
| | **Total** (of the unrounded numbers) | | 11 min | 1.82 M | **1.67** |

**The seven bugs.** Numbers 3 and 4 came from Junie's recorder, built the way our prompt had ordered it. (Number 4 was repaired
in the rules.) The other five were in code that Claude Code had written. Numbers 1 to 5 are about the ghost, the last two about
every shot at a body, whoever fires it.

1. The two lanes of the runners had different lengths, so the ghost could hit a runner who could not be hit at that moment.
2. A target could come sideways on one layout and upward on another, so the ghost shot beside heads (the second bug of the
   story). In the 1,000 duels it is 385 of 19,000 hits, about 2 of 100.
3. A hit between two stored positions was replayed as their average (the first bug of the story).
4. Fractions of a pixel could turn a hit at the very edge into a miss.
5. Wasted shots of the ghost cost it points, but were not always shown.
6. The body that counts was not the body that is drawn. It was too narrow, and it ended above the feet of a standing target and
   below the floor under a crouching one.
7. A hit on the body got half the speed bonus, and the design gives the full one. Junie repaired it and added: "If halving was
   intended, it's a one-line revert."

**What we would do again**

- **Leave something open.** Task 1 gave Junie the functions to offer, the limits (size, never crash, refuse damaged texts), the
  rule to keep every second position, and a list of tests. The text format was left open. Junie chose one, measured it, and
  listed the limits that it had to choose itself.
- **A checksum, and a test that gets past it.** The checksum was [Junie's own idea](docs/junie-sessions/01_ghost.md#checksum).
  With one, nearly every damaged text is refused at the door, and the code behind it is hardly tested. So Junie gave half of its
  500 damaged texts [a fresh, matching checksum](docs/junie-sessions/01_ghost.md#fresh-checksum).

**What Junie did not do.** It ran no browser in these tasks, and said so in its report. The look, the sound, and every question
of fun came from Claude Code and the human. And no test found what the human saw in the first game, five days later: the targets
that run from corner to corner were too fast. Our simulated beginners had missed at least two of three, and we had never looked
at that number. Now the runners have half the speed. Junie's fairness test has not changed by a letter, and it is still green.
Still to do: play it at a real booth, from a real distance.
