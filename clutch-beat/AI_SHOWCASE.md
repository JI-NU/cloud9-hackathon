# The agent that wanted to see its own game

**In Clutch Beat you shoot targets to a song, and your hits draw a big GG. A target that you miss leaves a hole in the letters.
After one test game the screen said 29 SHOTS MISSING, and all 57 tests were green. Then Junie, JetBrains' coding agent, opened a
screenshot that nobody had asked it for, and saw "about 22 or 23" holes. There were 23. Our prompt had asked for the wrong
number, and one of Junie's own tests made sure that it was shown.**

![Left: the result screen that Junie opened, with its 23 holes numbered. Right: the caption said 29 shots missing before the repair and says 23 after it.](docs/pictures/before_after.jpg)

*On the left is the screenshot that Junie took and opened. Only the rings around the holes and their numbers were added for this
page ([the same screenshot without them](docs/pictures/junie_screenshot.jpg)). The other six misses came from a part of the song
in which you followed an orb with the mouse. That part had no place in the letters.*

- **The bug that Junie caught:** a wrong number on the screen, and a green test that demanded it.
- **The prompt that worked,** after a bug that Junie had missed: "Make the layout testable instead of eyeballed."
- **What was thrown out:** two things of ours that Junie had built as ordered. The game was far too hard, and one part of it,
  following an orb with the mouse, was boring.

**Who made it:** one human and two AI agents. **Junie CLI** wrote the first version of the game: five runs on 23 December, 31
minutes, 4.63 US dollars ([Junie's part of our video](https://youtu.be/s6n9bm40uj8?t=124)). [The first
command](docs/junie-sessions/00_smoke.md) went out at 10:26, and at 10:45 there was [a whole
game](docs/junie-sessions/02_game.md), from the title to the result screen. Claude Code wrote the specification, the prompts and
this page, ran the game in a real browser, and later made it nearly twice as large. (Three quarters of the lines that Junie
wrote in `src/` are still there.) The human chose what to build, and played. The links in this text lead to the exact places in
[Junie's session records](docs/junie-sessions/).

## The bug that Junie caught

One of our prompts was a list of nine repairs. One of them was a line under the letters: "show the missed count as `N SHOTS
MISSING` when there are gaps". We had taken the missed count and the gaps for the same number. They were not. Junie [took the
number from the statistics](docs/junie-sessions/03_polish.md#the-miss-stat), and its test demanded it.

Nobody had asked Junie to look at the game. The prompt only mentioned that we had run it in a browser without a window (headless
Chromium). Junie found one on the disk, wrote a remote control for it in about 60 lines, let a simulated player play, took three
screenshots, and opened them. This is from [its notes](docs/junie-sessions/03_polish.md#29-or-23):

> I'm also noticing the MISS count of 29 is higher than the gray circles I can see, about 22 or 23 across both G's, so the orb
> misses might be explaining the gap.

Half a minute after it had opened the pictures, the caption counted the holes, and so did the test. In that test a player hits
one target and misses all the others, so the caption has to say "all but one":

```js
// only tap targets are part of the GG: missed orb beats leave no hole
assert.ok(game.texts.has(`${built.notes.length - 1} SHOTS MISSING`));
```

![Terminal: All 57 tests pass. Opened file results.png. Then the smoke test was changed, and the missing-shots message now reads the gaps.](docs/pictures/junie_terminal.jpg)

*What Junie printed on 23 December, redrawn from the saved output. (It does not print its notes, so "22 or 23" is not in the
picture.) The yellow bars are ours, `[...]` marks lines left out, and long commands and local paths are cut.*

## It was not the first time that Junie wanted to look

About ten minutes earlier it had to do without a browser. Our prompt for the playable game said "You cannot open a browser
here", and asked for a test that plays a full game in a simulated one. Junie wrote a file with ten tests, and all ten passed on
the first try. But it [had not seen its game yet](docs/junie-sessions/02_game.md#not-checked):

> All 10 smoke tests pass, but I haven't checked the layout yet; next I'll look for an SVG rasteriser to render frames from a
> stub canvas.

In plain words: it looked for any program that could paint the game. It found no browser, but a library for pictures, and wrote
[two throw-away scripts](docs/junie-sessions/02_game_scripts/). One plays the game and notes every drawing command, the other
paints those commands. Then it looked at ten moments of its game, and [found three things to
repair](docs/junie-sessions/02_game.md#three-fixes):

> The frames look right and the "GG" reveal reads clearly, but three fixes are needed: leaderboard text overlaps on RESULTS,
> orb-beat words and bursts cover the orb, and the attract demo is too dim.

(RESULTS is the result screen. An orb-beat word is the PERFECT that appears at the orb, and the attract demo is the game that
plays by itself behind the title.)

![Left, what Junie saw: the word PERFECT hides the orb, and the name runs into the score. Right, after its repair: both are easy to read.](docs/pictures/junie_drew.jpg)

*Two details, before and after the repair. We made them again with Junie's two scripts and the code of that moment.*

## The prompt that worked: make the layout testable

One bug slipped past Junie's eyes. The ring around the button PLAY AGAIN grows and fades, and at its largest it ran through the
caption with the missing shots. Junie had thought of this while it planned the caption: the ring "[might brush the second
line](docs/junie-sessions/03_polish.md#brush)". But its screenshot caught the ring while it was small, and it [noted that the
layout looks fine](docs/junie-sessions/03_polish.md#looks-fine). Claude Code saw it on a later screenshot, the left one here:

![Left, 23 December: the ring around PLAY AGAIN runs through the words 23 SHOTS MISSING. Right, today: the ring stays clear of the caption.](docs/pictures/ring_and_caption.jpg)

*Two screenshots by Claude Code, of 23 and 30 December. In both of them the ring has nearly reached its full size.*

So a look is not enough either. The next prompt said ([all of it](docs/junie-prompts/04_results.md)):

> Make the layout testable instead of eyeballed

It asked for a list of boxes, one for each thing on the screen at its largest size, and for a test that no two boxes overlap.
Junie built both, and [added a test of its own](docs/junie-sessions/04_results.md#every-frame): it draws the whole animation and
complains about everything that leaves its box. Both tests are still in the game, nearly unchanged.

## What was thrown out, and why

**The difficulty.** Junie had warned us, in [the report of its second run](docs/junie-sessions/01_logic.md#playtest):

> **Playtest this:** off-beat notes use the long "flick" jumps, leaving about 0.2 s to travel half the screen height or more.
> That may be too hard.

(A note is a target. Off-beat notes come between two beats, and the player has those 0.2 seconds to get there.) We had it
shorten these jumps, and never asked how many targets a real person would hit. Five days later 92 tests were green, and the
human played for the first time and said: far too hard, no fun at that level. The specification was ours, and Junie had built it
as written. A simulated beginner with human reaction times hit 13% of the targets. Today it hits 93% ([the whole
table](docs/DESIGN.md#the-first-time-far-too-hard)).

**The orb.** Later that day 104 tests were green. The human played again, could enjoy it now, and found one part monotonous: the
19 seconds in which the mouse follows an orb, without a click and without a decision. It is gone, and the crowd throws a beach
ball instead.

So this is what we learned about green tests. One of them can ask for the wrong number. They do not see the screen. And they are
never bored.

## Put a bug back yourself

The wrong number cannot come back, because the orb is gone and every miss is a hole now. But you can bring back the ring that
ran through the caption. All it takes is Node.js (we use version 20) and this folder. In `src/screens.js`, line 9, the button
PLAY AGAIN has `y: 0.845` and `reach: 0.35`. Give it its old place and its old ring, `y: 0.83` and `reach: 0.55`. Then:

```
$ node --test --test-reporter=tap tests/layout.test.js
not ok 2 - no two boxes intersect and all are inside the 16:9 field with a margin
  error: 'again (x 0.730..1.048, y 0.671..0.989) {...} meets caption (x 0.636..1.141, y 0.672..0.693)'
```

What we had to find in a picture, the test now says in words: the button with its ring (`again`) meets the line under the
letters (`caption`). It takes about a second.

---

# The record

**Setup.** Junie CLI 26.12.2 on WSL2 Ubuntu, run from the terminal (not inside an IDE) with our own Anthropic key, model
`claude-sonnet-5-6`. Junie gave small side jobs to other Claude models, and the numbers include them. It wrote
[`.junie/guidelines.md`](.junie/guidelines.md) in its first run and worked from it afterwards. One rule there: the logic of the
game never touches the page, and that is why it could be tested without a browser. The prompts are in
[`docs/junie-prompts/`](docs/junie-prompts/), word for word except for one local path. (The song that they mention, with a
licence of its own, was replaced on 25 December. Everything here is MIT now.) Nothing had been committed to git yet when Junie
worked on it, and the public history begins on 29 December. So the times, tokens and costs on this page come from Junie CLI's
own session data, and so do the old versions of the files that we compared with today's.

**The loop.** Claude Code writes the specification, Junie builds it and runs its tests, Claude Code plays it in a real browser,
and what it finds is the next task.

**Task log.**

| # | Task | Result | Time | Tokens | US dollars |
|---|---|---|---|---|---|
| 0 | [A skeleton](docs/junie-prompts/00_smoke.md) | 4 files | 0:24 | 0.06 M | 0.10 |
| 1 | [The rules as pure functions](docs/junie-prompts/01_logic.md) | 5 modules, 27 tests: the letters, the list of targets, judgement and score, the leaderboard | 4:13 | 0.69 M | 0.64 |
| 2 | [The whole playable game](docs/junie-prompts/02_game.md) | 6 scripts, 50 tests. In the first run in a real browser there were no console errors | 9:50 | 2.21 M | 1.57 |
| 3 | [Nine repairs after a playtest](docs/junie-prompts/03_polish.md) | 57 tests, and the README | 8:37 | 2.08 M | 1.13 |
| 4 | [The result screen as data](docs/junie-prompts/04_results.md) | 64 tests, `tests/layout.test.js` among them. Junie checked its own screenshots in Chromium | 7:51 | 2.03 M | 1.20 |
| | **Total** (of the unrounded numbers) | | 31 min | 7.07 M | **4.63** |

**Who did what.**

- **Junie** wrote every script in `src/` and every test of the first version. (The file with the measured data of the song was
  given to it.) `src/main.js` has not changed at all since then.
- **Claude Code** wrote `docs/DESIGN.md`, which Junie kept up to date in tasks 2 to 4, and changed the game in five passes
  without Junie: sound and light, a crowd and a second screen, a song of our own, easier targets, and the beach ball in place of
  the orb.
- **The human** chose what to build, and played. "Far too hard" and "monotonous" were the two verdicts that changed the game
  most.

**What else worked**

- **Junie drops its own ideas quickly.** Its first list of targets had some on top of each other. Its first repair, a rule of
  thumb, still left three overlaps. After twenty seconds it threw that rule out [and took another
  one](docs/junie-sessions/01_logic.md#density): swap two targets, keep the swap if it helps, go on until nothing helps. That
  one is still in the game, as the last step of a longer repair.
- **Test first.** For the jumps that "may be too hard", Junie wrote the test, [saw it fail](docs/junie-sessions/02_game.md#jump)
  at a jump of 0.62 screen heights, and then shortened the jumps.
- **Two agents in one folder.** Task 4 named the files that Claude Code was changing at the same time: "do not change those
  files, and if the smoke test fails for a reason inside them, say so instead of fixing it." It did fail, because the new
  backdrop used a drawing command that the simulated browser of the test did not know. Junie left it alone and [wrote it in its
  report](docs/junie-sessions/04_results.md#not-mine).

**What did not work at first.** Junie saw on its drawings that the demonstration behind the title was too dim. It made the
demonstration a little brighter, but did not look at a new drawing of it. In a real browser it was still "almost invisible", and
it became an item of the next prompt.
