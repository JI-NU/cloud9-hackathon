# The whistle that made things worse

**TIMEOUT! is a game about coaching. You draw a line for each of your players, and they have to get past the guards to the other
side of the field. But every player has a silly habit: HUNGRY runs off to donuts, SCARED runs away from guards. When it goes
wrong, one click blows the whistle. The match stops, and you can draw again. When it goes on, the players forget their habits
for two and a half seconds and follow your lines. The whistle is there to save players. But JetBrains' coding agent Junie blew
it at random moments of many games, and when nothing new was drawn, about one whistle in eight made things worse. All 92 of our
tests were green.**

![The same whistle twice. Before the repair HUNGRY obeys and runs into the guard. After the repair he eats his donut and gets home.](docs/pictures/before_after.jpg)

*HUNGRY smells a donut next to his line. The coach blows the whistle, but draws nothing new. Left, before the repair: HUNGRY
obeys, leaves the donut alone and runs into the guard. Right, after Junie's repair: the game sees that this whistle would lose a
player. The match still stops, but if the coach draws nothing, it goes on as if there had been no whistle. HUNGRY gets his
donut, and that saves him. (A case from Junie's test, and the numbers are from its final version. We made the picture for this
page, but the game itself calculated both paths, with its rules from before and after the repair.)*

- **The prompt that worked:** "the screen makes promises to the player, try to break them."
- **The bug that Junie caught:** after the whistle the players obey, and now and then a silly habit is what would have saved one
  of them.
- **The changes that were rejected:** three other repairs. Junie thought of them, and dropped each one for a reason. (We had
  nothing to reject: its final repair is in the game as Junie wrote it.)

**Who made it:** one human and two AI agents. Claude Code wrote the rules and most of the game, the prompts for Junie, and this
page. **Junie CLI**, which had not written the rules, was asked to break them, and that run is this story. Before it, Junie had
built the QR code that visitors take home. (Two runs, 31 minutes, 2.70 US dollars. [Junie's part of our
video](https://youtu.be/dx5dezPX2MU?t=141).) The human chose the idea and played. The links in this text lead to the exact
places in [Junie's session records](docs/junie-sessions/).

## The prompt that worked

The tests of the rules were green, and the author of the rules had written them. So the prompt did not ask for more of the same
([the whole prompt](docs/junie-prompts/02_promises.md)):

> You did not write this core. Act as its reviewer: **the screen makes promises to the player, try to break them.**

Four promises followed. Junie had to write one test for each, and the smallest possible repair where one was broken. This was
the second promise:

> **The whistle never hurts.** Blow it (`listen`) at any moment of a run and draw nothing new: fewer players may be lost than
> without it, but never more. Count how often that is broken, find out why, and say whether the player [the coach] could have
> known.

## The bug that Junie caught

**It counted before it changed anything.** A quick script stopped 1,597 games at a random moment and played each of them to its
end twice, with the whistle and without it. [With it, 213 went worse and 187 went
better](docs/junie-sessions/02_promises.md#counted). The promise had said: never worse.

**Then it looked for the reason.** Junie switched off the effects of the whistle [one by
one](docs/junie-sessions/02_promises.md#apart). In seven of ten bad cases the harm was gone as soon as the players did not obey
any more. SCARED would have run away from the guard in front of him, and HUNGRY would have gone for the donut. They are silly,
and every now and then that is what brings them home.

**And it caught a false green of its own.** Junie wrote the test before the repair, so the test had to fail. [The report was
green](docs/junie-sessions/02_promises.md#too-early), but it listed only the file and none of the tests inside it. Junie
noticed, ran the file directly "to see what actually happens", and [saw red](docs/junie-sessions/02_promises.md#red-by-hand). It
had started the test in the same moment in which it wrote the file, and Node counts a file that is still empty as passed. In the
picture the green report stands above the line "Created tests/promises.test.js":

![Terminal: the single test passed. Then: whistle, 1883 moments, 237 more lost. Then Junie's words: I found that the pass I saw earlier was a mistake.](docs/pictures/junie_terminal.jpg)

*What Junie printed on 25 December, redrawn from the saved output. The yellow bars are ours, `[...]` marks lines left out, and
long commands and local paths are cut. (At that moment the test blew 1,883 whistles. The final one blows 811.)*

## Three repairs that Junie turned down, and why

Junie wrote them down in its notes ([here](docs/junie-sessions/02_promises.md#drop-it) and
[here](docs/junie-sessions/02_promises.md#one-ear)), weighed them, and dropped them before it had built one:

| The idea | Why not |
|---|---|
| Cancel the whistle whenever it would cost a player | The whistle also wakes a sleeping player and stops the guards, and the line that the coach draws next needs both |
| Let the whistle do nothing until a new line is drawn | One of our tests says that it works at once: a sleeping player wakes up, line or no line |
| Only the player with the new line obeys | Then the test with the sleeping player would no longer check what it was made for |

Then Junie [joined the first two](docs/junie-sessions/02_promises.md#fallback):

> I'm settling on a fallback: the whistle gets full effect, but if that would cost someone compared to staying silent, its
> effects are held back until the player first redraws a line, at which point they apply as usual.

This is Junie's code, comment included (only the line break in the comment is ours):

```js
// A habit can save a skin. So when the whistle alone would cost somebody,
// it takes hold only with the first new line.
function listen(g) {
  var heard = JSON.parse(JSON.stringify(g)); blow(heard);
  g.unheard = ahead(heard).home < ahead(g).home; if (!g.unheard) blow(g); return g;
}
```

The game runs ahead twice, with the whistle and without it, and compares how many get home. [In a test of 811
whistles](docs/junie-sessions/02_promises.md#811-whistles) the harm went from 103 cases to none, and the 80 cases in which the
whistle alone saves somebody are still there.

The repair has a limit. As soon as the coach draws one new line, the whistle works on all players, and that can still cost one
who would have got home without it. Junie [saw that and accepted it](docs/junie-sessions/02_promises.md#the-limit), because the
coach sees the danger on the screen and can answer with one more line.

## Put the bug back yourself

All it takes is Node.js (we use version 20) and this folder. In `js/core.js`, in the function `listen` shown above, replace
`ahead(heard).home < ahead(g).home` with `false`. Then:

```
$ node --test --test-reporter=tap tests/promises.test.js
# whistle: 811 moments, 1622 games; 103 times more lost, 80 times fewer, 0 times kept back until a line
not ok 2 - the whistle never hurts: blown at any moment, with nothing new drawn
```

Put Junie's words back, and the same command says `0 times more lost`. It takes about ten seconds.

---

# The record

**Setup.** Junie CLI 26.12.2 on WSL2 Ubuntu, run from the terminal (not inside an IDE) with our own Anthropic key, model
`claude-sonnet-5-6`. Junie gave small side jobs to `claude-haiku-5-5`, and the numbers include them. It worked from one file per
task in [`docs/junie-prompts/`](docs/junie-prompts/) and from [`.junie/guidelines.md`](.junie/guidelines.md). A small script
stopped a run when it reached its cost limit. Nothing had been committed to git yet when Junie worked on it, and the public
history begins on 29 December. So the times, tokens and costs on this page come from Junie CLI's own session data, and so do the
old versions of the files that we compared with today's.

**Who did what.** 17 of today's 97 tests are Junie's: 13 from task 1 and 4 from task 2. (The 13 were already among the 92 green
tests of the story. One test is newer.)

| Part | Author |
|---|---|
| `js/qr.js` (QR codes, versions 1 to 20) and `tests/qr.test.js` with an independent reader | **Junie, task 1** |
| `js/ticket.js` (a whole front page in about 100 characters, with a checksum) and `tests/ticket.test.js` | **Junie, task 1** |
| `tests/promises.test.js`, and two repairs in `js/core.js`: the whistle and the time bonus. The file has not changed since | **Junie, task 2** |
| Design, the rules, art, sound, screens, the page on the phone, the other tests, playing it in real browsers, the prompts | Claude Code. The human chose the idea from a list, played the game, and asked for something that explains it at the start |

**Task log.**

| # | Task | Result | Time | Tokens | US dollars |
|---|---|---|---|---|---|
| 1 | [Two modules from a specification](docs/junie-prompts/01_take_home.md) | 275 lines and 13 tests. Not a line has been changed since | 14 min | 2.31 M | 1.17 |
| 2 | [Break four promises of the screen](docs/junie-prompts/02_promises.md) | 4 tests that play 6,700 games per run. Two promises held, two were broken and are repaired | 17 min | 3.33 M | 1.52 |
| | **Total** (of the unrounded numbers) | | 31 min | 5.64 M | **2.70** |

The cost limit stopped task 2 just after Junie's last edit, so there is no closing report. Claude Code ran all tests the same
morning, and those of the two broken promises on the old rules as well. The repairs stayed in the game as they were.

**Task 1: a QR code from scratch.** The game ends with the front page of tomorrow's newspaper, about your match, and a visitor
can take it home on a phone. This booth has no server, so the whole page has to fit into the QR code itself, and the project
allows no libraries. Junie wrote the maker, and a reader of its own to test it. But a maker and a reader by the same author can
share a mistake. Junie [saw that while it was still planning](docs/junie-sessions/01_take_home.md#outside-reader):

> I'm checking whether a QR decoder like zbarimg or OpenCV is installed, since an external reader would verify the output better
> than my own test reader, which I wrote myself and could share the same misreadings.

OpenCV was there, and it read 93 of 93 codes in the end. On 30 December the human held a real phone to the screen, and the page
opened.

**The other three promises of task 2**

- **"Points add up" was broken too.** A run goes on until the last ball has left the field, and so did the clock of the time
  bonus. A squad that was already home lost points while everybody watched. Now the clock stops with the last player.
- **"A call can be answered" held.** When a player shouts for help, is there a line that saves him, or at least brings him past
  this danger? Junie tried what a coach would try on 242 calls, and in 239 of them one of these answers worked. For the other
  three a search with random lines found one.
- **"No free points" held.** In the test that stayed, running in circles, waiting at the exit and going through the guards on
  purpose each bring fewer points on average than the plan that the game teaches. (In Junie's larger search some of these tricks
  came out ahead, but by less than 2%.) One trick does pay in round 1: all three players together. Junie [left it
  alone](docs/junie-sessions/02_promises.md#bare-pair): "That gap is meant to be broken in round two". There a bowler rolls
  balls at them.

**What we would do again**

- **Ask about promises, not about code.** The author of the rules had played thousands of simulated games, nearly always with a
  coach who draws after the whistle. The prompt asked about one who does not.
- **Tests that forge.** A changed QR ticket is refused because of its checksum, so a test that only damages tickets proves
  nothing about the rules behind it. Junie wrote [a forger](docs/junie-sessions/01_take_home.md#forger), which our prompt had
  not asked for: it puts 30 February, or 5 players home out of 4, into a ticket and signs it again. All 13 forgeries are
  refused.

**What Junie did not do.** Everything visual, and every question of fun. The human's first question was how the game works, and
the three short clips that explain it are by Claude Code. Still to do: watch strangers play it.
