# The question that 67 green tests never asked

**In Leave a Trap your mouse is a light, and a thief runs after it through a trophy room full of traps. When a cannon stood
exactly between the two, he could lean against it and never arrive. Next to a wall it was worse: the game itself could push him
into the cannon, and he got stuck there. One of our 67 green tests had sent him straight at a cannon or a laser 126 times, far
from the walls. It checked that he never ends up inside. It never asked whether he gets past. Then our prompt asked, and eight
minutes later JetBrains' coding agent Junie had the answer: 1,750 broken cases.**

![Before the repair the thief is stuck at the cannon and never reaches the light. After it he runs around the cannon and arrives.](docs/pictures/before_after.jpg)

*The pink ball with the crown is the cannon. Left: next to the wall, the thief is pushed into the cannon and stays there. Right:
after Junie's repair he runs around it. (A case from Junie's test. We made the picture for this page, but the game itself
calculated both paths, with its rules from before and after the repair.)*

- **The prompt that worked:** "Nobody gets stuck", one of five promises that Junie had to try to break.
- **The bugs that Junie caught:** a thief who runs straight at a cannon or a laser can get stuck there. And then one in its own
  repair: some thieves were now too fast.
- **The change that was rejected:** Claude Code threw out one line of that repair, because it made thieves jump.

**Who made it:** one human and two AI agents. Claude Code wrote the rules and most of the game, the prompts for Junie, and this
page. **Junie CLI**, which had not written the rules, was asked to break them, and that run is this story. Before it, Junie had
built the security camera of the game. (Two runs, 24 minutes, 2.91 US dollars. [Junie's part of our
video](https://youtu.be/xor9nxftDCM?t=140).) The human chose the idea and played. The links in this text lead to the exact
places in [Junie's session records](docs/junie-sessions/).

## The prompt that worked

Junie got the rules, and five promises that the screen makes to the player. It had to try to break them, write one test for
each, and make the smallest possible repair where one was broken ([the whole prompt](docs/junie-prompts/02_promises.md)). This
was the third promise. (`follow` moves the thief towards the light. A body is a trap that is solid: a cannon or a laser.)

> **Nobody gets stuck.** Steering with `follow` towards any point from any point, a thief never enters a solid body, never
> leaves the room and never comes to rest somewhere else while the way is free (two bodies side by side, a body in a corner, a
> body exactly between thief and light).

So our prompt had already named the most common of the broken cases: a body exactly between thief and light. Junie brought the
cause, the proof and the repair.

## The bug that Junie caught

**First it [saw the bug in the code](docs/junie-sessions/02_promises.md#pinned)**, before it had run a single test:

> The thief would step toward the light, get pushed straight back out along the same line, and end up pinned there forever, even
> though the way around is open.

**Then it proved it.** The repair was already planned in its notes, but the test came first. It steers thieves to 5,277 lights,
many of them straight behind a cannon or a laser, and it said [`1750 broken`](docs/junie-sessions/02_promises.md#1750-broken).
In most of these cases the thief leaned against the trap, and in the open a tiny move of the light nearly always freed him. But
in about 400 of them, always at the edge of the floor, he was trapped inside, and even a move of the light by 100 pixels hardly
ever got him out. (`node docs/before/count.js` counts again, with the rules of that day.)

**Then it repaired it.** Now the thief who follows your light goes around: on the shorter side, or on the open side if there is
a wall. The same test said [`0 broken`](docs/junie-sessions/02_promises.md#0-broken).

**And then it attacked its own repair.** Our prompt had not asked for this. Junie wrote a second, harder test in a temporary
folder, with 70,587 cases in random rooms. Nobody got stuck. But this test also measured how far a thief runs in one step. The
rules allow 5 pixels, and [now it was up to 5.42](docs/junie-sessions/02_promises.md#too-fast): some thieves were too fast.
Whose mistake was that? Junie sent the old rules through the same test, "[to see whether the 5.42 is
mine](docs/junie-sessions/02_promises.md#is-it-mine)". There, thieves got stuck in thousands of cases, but [no step was longer
than 5.01](docs/junie-sessions/02_promises.md#old-rules). So the mistake was its own. Junie [limited the
step](docs/junie-sessions/02_promises.md#capped) and ran both tests again: no bad case, and nobody too fast.

![Terminal: 1750 broken. After the repair: 0 bad, fastest step 5.42. After the second repair: 0 bad, fastest step 5.00.](docs/pictures/junie_terminal.jpg)

*What Junie printed on 25 December, redrawn from the saved output. The yellow bars are ours, `[...]` marks lines left out, and
long commands and local paths are cut.*

## The change that was rejected, and why

After the theft you set a trap of your own, and other thieves run in on recorded paths. Your trap may stand in their way. For a
trap near a wall, Junie's repair had one line that put such a thief on the open side of the trap, from one frame to the next.
Junie [saw the jump and accepted it](docs/junie-sessions/02_promises.md#open-side):

> rather than pushing them back inside it, I'd send them to the open side, accepting a visible jump as they first touch the
> body. That jump already happens in the current code when a runner crosses the body's center line, so it isn't a new kind of
> artifact.

![Left, the line that was rejected: a thief who runs along the wall is suddenly below it, at the lower edge of the cannon, one frame later. Right, today: he runs around the cannon.](docs/pictures/the_jump.jpg)

*The same path and the same cannon. Left: with Junie's line he is 53 pixels further down one frame later. Right: today's rules.*

Junie was right: the old rules had the same kind of jump. And Junie's test stayed green: about these thieves it asks only
whether one is inside a trap, not how far he moves from one frame to the next. But a thief who jumps looks like a bug, the old
way and the new way. So Claude Code threw the line out, let these thieves run along the edge of the trap instead, and added a
test that asks just that. Today nobody jumps.

## What no agent found

On 25 December you also had to lead the thief out of the room again, past the trap that you had just set. Junie had tested that
there is always a way out. Three days later the human played for the first time and could not tell what the way back was for. We
took it out, and the human played again: "It still goes on for ever, so I did not know where to stop." No test had ever asked
that. Now the game has three nights, and it ends on a beach. (The words are translated from Japanese.)

## Put the bug back yourself

All it takes is Node.js (we use version 20) and this folder. In `js/core.js` change `var SLIP = 2;` to `var SLIP = 0;`. That
takes away the push that gets a thief around a body. Then:

```
$ node --test --test-reporter=tap tests/promises.test.js
# promise 3: 5393 lights steered to, 742720 runner positions, 1151 broken
not ok 3 - promise 3: nobody gets stuck
    +   'from 550,411, light at 850,411: rests at 651,411, bodies cannon 700,411',
```

There he leans again: the cannon is at 700, his light is at 850, and he rests at 651. (On 25 December it was 1,750. This edit
brings back only the thieves who lean, and the rules have changed since.) Put the 2 back, and it says `0 broken`. It takes about
six seconds.

---

# The record

**Setup.** Junie CLI 26.12.2 on WSL2 Ubuntu, run from the terminal (not inside an IDE) with our own Anthropic key, model
`claude-sonnet-5-6`. Junie gave small side jobs to `claude-haiku-5-5`, and the numbers include them. It worked from one file per
task in [`docs/junie-prompts/`](docs/junie-prompts/) and from [`.junie/guidelines.md`](.junie/guidelines.md): small steps, run
the tests after each step, and when a number matters, the test prints it. A small script stopped a run when it reached its cost
limit. Nothing had been committed to git yet when Junie worked on it, and the public history begins on 29 December. So the
times, tokens and costs on this page come from Junie CLI's own session data, and so do the old versions of the files that we
compared with today's.

**Who did what.** 17 of the 115 tests are Junie's.

| Part | Author |
|---|---|
| `js/cctv.js` (the security camera: it records a fall, judges what was funny about it, picks the programme and replays it) and `tests/cctv.test.js` | **Junie, task 1** |
| `tests/promises.test.js`, and the way around a body in `js/core.js` | **Junie, task 2** |
| Design, the other rules, art, sound, screens, the other tests, playing it in real browsers, the prompts | Claude Code. The human chose the idea from a list, and played three versions of the game |
| The second half of the game, the three nights and the ending: all from 28 December, after the human had played | Claude Code. Junie's camera and its two test files were not touched, except that promise 2 was cut down to the way in, and one word changed in a comment |

**Task log.**

| # | Task | Result | Time | Tokens | US dollars |
|---|---|---|---|---|---|
| 1 | [The camera, with one property to defend](docs/junie-prompts/01_cctv.md) | 327 lines and 12 tests. Not a line has been changed since | 10 min | 2.51 M | 1.40 |
| 2 | [Break five promises of the screen](docs/junie-prompts/02_promises.md) | 5 tests. One promise was broken and is repaired. The other four held, one of them with exceptions (see below) | 13 min | 1.76 M | 1.51 |
| | **Total** (of the unrounded numbers) | | 24 min | 4.26 M | **2.91** |

Both runs reached their cost limit during a last command, so there is no closing report. We ran all tests again afterwards, and
they passed. The numbers of the story are from the days of the runs. The rules have changed since, so the same tests print other
numbers now.

**Task 1: the thieves were too gentle.** When a trap gets a thief, the security camera has it on tape, and the best falls of the
day run on a second screen for the people in the queue. The prompt named the one thing that must not go wrong:

> **The queue must be able to believe the camera.** Property to defend: in 300 falls made with the real rules, the replay is
> true.

The camera stores only fifteen points a second, and the clock of a slowed trap only in whole steps. So a replay can be a little
off, and then it could show a thief in a laser beam a moment before he was really caught. Junie's camera looks for such places
on its own tape and corrects them by a few pixels.

But did it need that at all? Without the correction [only 1 of 6,000 replays was
wrong](docs/junie-sessions/01_cctv.md#never-breaks). Junie [did not take that for good
news](docs/junie-sessions/01_cctv.md#too-gentle):

> After fixing the sampling, the naive replay broke in only 1 of 6,000 runs, so my test thieves were too gentle to stress the
> repair. I'm now adding thieves that wait at a laser's or crusher's edge and dart through when it switches off, to match how
> players time it.

("The sampling" was a mistake in Junie's own test. The naive replay is the one without the correction. A crusher is one of the
traps.) With thieves who play like people, [97 of 6,000 replays were wrong without the
correction](docs/junie-sessions/01_cctv.md#97-of-6000), and none with it. The camera is in the game exactly as Junie delivered
it.

**The 1,750 broken cases, sorted.** In 1,108 of them the thief leans against a body. In 514 he is pushed into one. In 406 of
these he stays there as long as the light stands still, and a move of the light by 100 pixels frees him in only 7 of 100 tries.
The last 128 of the 1,750 are about the thieves who run in at the end. Junie's test had sent some of them along the wall, and
there they ended up inside a trap.

**The other four promises of task 2.** Three held: there is always a way in and a way out, nobody is hit at the start or at the
loot, and a trap counts every thief only once. The first one, that the number on the screen is what a click gets, holds with
exceptions. One small exception is named in [`docs/DESIGN.md`](docs/DESIGN.md). Two more questions were left open
([one](docs/junie-sessions/02_promises.md#late-click), [two](docs/junie-sessions/02_promises.md#ran-through)) when the cost
limit stopped Junie's last script. We have run that script since. A trap that goes off by itself often catches fewer thieves
than its number said a moment before, and the game is meant to be like that: whoever clicks in time gets the number. And while
you place a trap, the screen says how many thieves run through that spot. In 2 of 290 cases (a spot and a kind of trap) a click
can catch one who is not in that number.

**What we would do again**

- **One sharp property instead of a list of cases.** "The queue must be able to believe the camera" gave Junie something to
  count, and the count is what showed that its first test thieves proved nothing.
- **Jokes as data.** The camera makes a joke about every fall. The jokes, and what counts as funny, were a table in our prompt.
  Junie wrote the code that picks one.

**What Junie did not do.** Everything visual, and every question of fun: which traps, what a fall costs, how the tape looks.
Still to do: watch strangers play it. So far only the human of this team has played it, on 28 and 29 December.
