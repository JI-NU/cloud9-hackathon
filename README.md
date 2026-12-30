# Booth Games

Four small games for an esports event booth. Mouse only, no sign-up, and short clips without words show the rules. A usual game
takes between 85 seconds and about two minutes.

**[▶ Play them in your browser](https://ji-nu.github.io/cloud9-hackathon/)**

**For the JetBrains bonus prize:** [four stories about Junie](#all-tests-were-green-and-junie-still-found-bugs). Start with [The
agent that wanted to see its own game](clutch-beat/AI_SHOWCASE.md).

| [![TIMEOUT!](timeout/docs/pictures/bonk.jpg)](timeout/) | [![Leave a Trap](leave-a-trap/docs/pictures/catch.jpg)](leave-a-trap/) |
|---|---|
| **TIMEOUT!** · [play](https://ji-nu.github.io/cloud9-hackathon/timeout/) · [video](https://youtu.be/dx5dezPX2MU) · [folder](timeout/)<br>You are the coach. Draw every player a line, press GO, and stop time when it goes wrong.<br>3 rounds, 90 seconds to 2 minutes | **Leave a Trap** · [play](https://ji-nu.github.io/cloud9-hackathon/leave-a-trap/) · [video](https://youtu.be/xor9nxftDCM) · [folder](leave-a-trap/)<br>A heist in three nights. Steal the loot, leave a trap, catch the thieves who want it too.<br>one player, about 2 minutes |
| [![Hold the Angle](hold-the-angle/docs/pictures/held.jpg)](hold-the-angle/) | [![Clutch Beat](clutch-beat/docs/pictures/giant.jpg)](clutch-beat/) |
| **Hold the Angle** · [play](https://ji-nu.github.io/cloud9-hackathon/hold-the-angle/) · [video](https://youtu.be/L4fDcc26Qr0) · [folder](hold-the-angle/)<br>A crosshair duel against the ghost of an earlier player.<br>5 rounds, 85 seconds | **Clutch Beat** · [play](https://ji-nu.github.io/cloud9-hackathon/clutch-beat/) · [video](https://youtu.be/s6n9bm40uj8) · [folder](clutch-beat/)<br>Aim and rhythm. Your shots play the melody of the song.<br>one song, 90 seconds, sound on |

## Four entries, four folders

The games were made in December 2026 for the Cloud9 x JetBrains "Sky's The Limit" hackathon (category 3, event mini-game). Each
one is an entry of its own, and each folder is complete in itself. It has the game, a page for a second monitor for the people
in the queue, the tests and the design notes. It also says who did what: JetBrains Junie, another AI agent (Claude Code), or the
one human.

| Entry | Read first | Story about Junie | Design notes | Junie's files |
|---|---|---|---|---|
| TIMEOUT! | [README](timeout/README.md) | [AI_SHOWCASE](timeout/AI_SHOWCASE.md) | [DESIGN](timeout/docs/DESIGN.md) | [guidelines](timeout/.junie/guidelines.md), [prompts](timeout/docs/junie-prompts/), [session records](timeout/docs/junie-sessions/) |
| Leave a Trap | [README](leave-a-trap/README.md) | [AI_SHOWCASE](leave-a-trap/AI_SHOWCASE.md) | [DESIGN](leave-a-trap/docs/DESIGN.md) | [guidelines](leave-a-trap/.junie/guidelines.md), [prompts](leave-a-trap/docs/junie-prompts/), [session records](leave-a-trap/docs/junie-sessions/) |
| Hold the Angle | [README](hold-the-angle/README.md) | [AI_SHOWCASE](hold-the-angle/AI_SHOWCASE.md) | [DESIGN](hold-the-angle/docs/DESIGN.md) | [guidelines](hold-the-angle/.junie/guidelines.md), [prompts](hold-the-angle/docs/junie-prompts/), [session records](hold-the-angle/docs/junie-sessions/) |
| Clutch Beat | [README](clutch-beat/README.md) | [AI_SHOWCASE](clutch-beat/AI_SHOWCASE.md) | [DESIGN](clutch-beat/docs/DESIGN.md) | [guidelines](clutch-beat/.junie/guidelines.md), [prompts](clutch-beat/docs/junie-prompts/), [session records](clutch-beat/docs/junie-sessions/) |

## All tests were green, and Junie still found bugs

JetBrains Junie (the CLI) worked on all four games: 11 runs, about an hour and a half, 12 US dollars. It wrote the first version
of Clutch Beat. In the other three it built one part (the QR code to take home, the security camera, the ghost), and then it had
to look for holes in the rules, which Claude Code had written. One agent writes, another one looks for the holes, and a human
plays.

This is what Junie found in its own first version of Clutch Beat, where your hits draw a big GG and a target that you miss
leaves a hole:

![Left: the result screen that Junie opened, with its 23 holes numbered. Right: the caption said 29 shots missing before the repair and says 23 after it.](clutch-beat/docs/pictures/before_after.jpg)

*Left: a screenshot that Junie took and opened, although nobody had asked it to. (The rings and the numbers are ours.) Right:
the game said 29 where 23 are missing, and one of 57 green tests demanded this way of counting. After Junie's repair it says
23.*

There is a story like this for each game: the prompt that worked, the bug that Junie caught, the change that was rejected, and a
small edit that brings a bug back, so that you can watch a test fail. Junie's session records of all 11 runs are in the folders
`docs/junie-sessions/`.

| The story | Why everything looked fine | What Junie found |
|---|---|---|
| Clutch Beat<br>**[The agent that wanted to see its own game](clutch-beat/AI_SHOWCASE.md)** | 57 green tests, one of them wrong | The screen said 29 shots missing, and only 23 were missing |
| TIMEOUT!<br>**[The whistle that made things worse](timeout/AI_SHOWCASE.md)** | 92 green tests | The coach's whistle is there to save players. Blown at a random moment, with nothing new drawn, about one in eight made things worse |
| Leave a Trap<br>**[The question that 67 green tests never asked](leave-a-trap/AI_SHOWCASE.md)** | 67 green tests | Your mouse is a light, and your thief runs after it. When a cannon stood exactly between the two, he could get stuck. A green test had sent him at cannons and lasers 126 times, but it never asked whether he gets past them |
| Hold the Angle<br>**[The score was right, the picture lied](hold-the-angle/AI_SHOWCASE.md)** | 18 green tests, all by Junie | You play against a ghost, the replay of an earlier player. It got the right points for a hit on the head, while the screen could show it aiming at the sky. The bug was in a file that Junie itself had written |

## Run them

Download or clone, then double-click `index.html`. Plain HTML, canvas and JavaScript: no build step, no server, no dependencies.

## Tests

With Node.js 20 or newer, no install step. Run it here to test all four games, or inside the folder of one game to test only
that one. All four take a few minutes, because many of the tests play whole games.

```sh
node --test
```

## Licence

MIT, see [LICENSE](LICENSE). © 2026 JP RECORDS, the personal label of the entrant, who is an individual. No third-party
trademarks, characters, music or other assets are used in the games.
