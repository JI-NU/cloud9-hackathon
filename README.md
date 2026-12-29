# Booth Games

Four small games for an esports event booth. Mouse only, no sign-up, and nobody has to explain the rules. A usual game takes
between 85 seconds and about two minutes.

**[▶ Play them in your browser](https://ji-nu.github.io/cloud9-hackathon/)**

| [![TIMEOUT!](timeout/docs/pictures/bonk.jpg)](timeout/) | [![Leave a Trap](leave-a-trap/docs/pictures/catch.jpg)](leave-a-trap/) |
|---|---|
| **TIMEOUT!** · [play](https://ji-nu.github.io/cloud9-hackathon/timeout/) · [folder](timeout/)<br>You are the coach. Draw every player a line, press GO, and stop time when it goes wrong.<br>3 rounds, 90 seconds to 2 minutes | **Leave a Trap** · [play](https://ji-nu.github.io/cloud9-hackathon/leave-a-trap/) · [folder](leave-a-trap/)<br>A heist in three nights. Steal the loot, leave a trap, catch the thieves who want it too.<br>one player, about 2 minutes |
| [![Hold the Angle](hold-the-angle/docs/pictures/held.jpg)](hold-the-angle/) | [![Clutch Beat](clutch-beat/docs/pictures/giant.jpg)](clutch-beat/) |
| **Hold the Angle** · [play](https://ji-nu.github.io/cloud9-hackathon/hold-the-angle/) · [folder](hold-the-angle/)<br>A crosshair duel against the ghost of the person who played just before you.<br>5 rounds, 85 seconds | **Clutch Beat** · [play](https://ji-nu.github.io/cloud9-hackathon/clutch-beat/) · [folder](clutch-beat/)<br>Aim and rhythm. Your shots play the melody of the song.<br>one song, 90 seconds, sound on |

## Four entries, four folders

The games were made in December 2026 for the Cloud9 x JetBrains "Sky's The Limit" hackathon (category 3, event mini-game).
Each one is an entry of its own, and each folder is complete in itself: the game, a second screen for the booth, the tests, the
design notes, and an honest account of what JetBrains Junie, a second AI agent and a person did.

| Entry | Read first | How it was built | Design notes | What Junie worked from |
|---|---|---|---|---|
| TIMEOUT! | [README](timeout/README.md) | [AI_SHOWCASE](timeout/AI_SHOWCASE.md) | [DESIGN](timeout/docs/DESIGN.md) | [guidelines](timeout/.junie/guidelines.md), [prompts](timeout/docs/junie-prompts/) |
| Leave a Trap | [README](leave-a-trap/README.md) | [AI_SHOWCASE](leave-a-trap/AI_SHOWCASE.md) | [DESIGN](leave-a-trap/docs/DESIGN.md) | [guidelines](leave-a-trap/.junie/guidelines.md), [prompts](leave-a-trap/docs/junie-prompts/) |
| Hold the Angle | [README](hold-the-angle/README.md) | [AI_SHOWCASE](hold-the-angle/AI_SHOWCASE.md) | [DESIGN](hold-the-angle/docs/DESIGN.md) | [guidelines](hold-the-angle/.junie/guidelines.md), [prompts](hold-the-angle/docs/junie-prompts/) |
| Clutch Beat | [README](clutch-beat/README.md) | [AI_SHOWCASE](clutch-beat/AI_SHOWCASE.md) | [DESIGN](clutch-beat/docs/DESIGN.md) | [guidelines](clutch-beat/.junie/guidelines.md), [prompts](clutch-beat/docs/junie-prompts/) |

## Run them

Download or clone, then double-click `index.html`. Plain HTML, canvas and JavaScript: no build step, no server, no dependencies.

## Tests

With Node.js 20 or newer, no install step. Here it runs the tests of all four games, inside a folder those of one game. It takes
a few minutes, because many of the tests play whole games.

```sh
node --test
```

## Licence

MIT, see [LICENSE](LICENSE). © 2026 JP RECORDS, the personal label of the entrant, who is an individual. No third-party
trademarks, characters, music or other assets are used in the games.
