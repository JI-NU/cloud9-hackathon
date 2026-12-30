# Hold the Angle

**[▶ Play it in your browser](https://ji-nu.github.io/cloud9-hackathon/hold-the-angle/)** · [video](https://youtu.be/L4fDcc26Qr0) (2:35) · [second screen](https://ji-nu.github.io/cloud9-hackathon/hold-the-angle/board.html) · mouse only · 5 rounds · 85 seconds

[![Hold the Angle, playing by itself](docs/pictures/demo.webp)](https://ji-nu.github.io/cloud9-hackathon/hold-the-angle/)

An 85-second crosshair-placement duel for an esports event booth. Targets peek around the corners
of a small site and you shoot them with the mouse, but you never play alone: the **ghost** of an earlier
player plays next to you, and every peek is a race between the two of you. Reach rank C or better,
and your run becomes the ghost that the next person in the queue has to beat.

The skill is the one coaches call *holding an angle*: put the crosshair where the head will be
before it is there. A crosshair that was already waiting beats a fast flick, and the game says so
out loud (`HELD!`).

Plain HTML, canvas and JavaScript. No dependencies, no build step, no network, no audio files
(every sound is synthesised at run time).

| ![A crosshair that was already waiting beats a fast flick](docs/pictures/held.jpg) | ![Every round has its own stage and its own question](docs/pictures/window.jpg) |
|---|---|
| A crosshair that was already waiting beats a fast flick | Every round has its own stage and its own question |
| ![Runners: wait ahead of the cover, not at it](docs/pictures/swing.jpg) | ![Where your crosshair was when each target appeared](docs/pictures/debrief.jpg) |
| Runners: wait ahead of the cover, not at it | Where your crosshair was when each target appeared |

## How a play goes

1. **Attract screen**: the current ghost plays the site alone, so you see the rule before you
   touch anything. Click `CLICK TO CHALLENGE`: three short clips without words show how to play, and
   the next click starts.
2. **Five rounds, 26 peeks, about 85 seconds.** Footsteps and a `!` badge tell you which corner.
   They never tell you how high.

   | Round | What is new |
   |---|---|
   | 1 `HOLD THE ANGLE` | Standing targets, slow. A `WAIT HERE` ring shows where to put the crosshair |
   | 2 `HEAD HEIGHT` | Crouching targets, a crate, a window: the height is the question |
   | 3 `CHECK YOUR FIRE` | Hollow figures with a tick are team-mates. Hold fire |
   | 4 `WIDE SWING` | Targets run from cover to cover. Aim ahead of the cover, not at it. For the first runner a ring and a dashed line show where to wait and which way he runs |
   | 5 `CLUTCH x2` | Short warning, short exposure, double points, at night |

   Every round has its own stage set. Three peeks won in a row or more are announced in big letters
   (`5 IN A ROW!`).

3. **Debrief**: who won, both totals, your rank (S to D), and the **grouping card**: a paper target
   that shows where your crosshair was, relative to the head, at the instant each target appeared.
   Your marks are orange, the ghost's are blue. A tight cluster in the middle means you held the
   angle. Then your figure turns into a ghost: with rank C or better, the next player will fight it.

Scoring: `HEAD` 100, `BODY` 50, up to +100 for speed, +50 `HELD` if the crosshair was already on
the head when it appeared. A wild shot costs 10 and locks the trigger for a quarter of a second.
Shooting a team-mate costs 150; holding fire earns 50. Whoever scores more on a peek wins its pip
on the bar at the top.

## The ghost

- Your crosshair is recorded for every peek **relative to that peek's target**, with every shot and
  the points you scored.
- The next player gets other timings and, after the first round, other corners. The recording is
  re-anchored to their targets, so the ghost shows the same habits and scores exactly what it scored when it was recorded (unless it is having tea, see below). `tests/fairness.test.js` checks this on 30 layouts.
- **Tea time**: a ghost that leads by 50 points or more before a round picks up a cup of tea and plays that round
  slower, and the more it leads, the slower. You see the cup, the bar says `TEA TIME`, and the debrief counts the cups. Your own points
  are not touched.
- It is kept in the browser's `localStorage` as one compact string (about 5,500 characters) and
  validated when it is read. Until somebody finishes a run of rank C or better, the opponent is a
  bundled house ghost (`assets/default_ghost.js`). The ghost stays overnight; `?reset=1` brings the house
  ghost back.
- It has a face: `js/core/rival.js` turns what happens in the duel into a mood and a short line. It
  only reads events, so it can never change a result. It floats on the cover side of the target and
  fades when your crosshair comes near, so it does not hide anything you have to shoot. The headgear
  comes from the player number.
- A finished run of rank C or better replaces the ghost. Rank D runs and abandoned runs do not.

## Run it

Double-click `index.html` in this folder, or serve the folder from any static host. Use a current desktop browser
(checked in Chrome on Windows and, on Linux, in Chromium, Firefox and WebKit, the engine of Safari).
The layout is 16:9 and scales to any window.

## Booth setup

- **Fullscreen**: the icon at the bottom right of the attract screen (`Esc` leaves).
- **Mouse only**: nothing needs a keyboard. Touch screens work too.
- **Self-resetting**: 12 s without any mouse activity during a play returns to the attract screen
  and saves nothing. The debrief returns to the attract screen after 25 s. `REMATCH` (after 3 s)
  starts the next play at once.
- **Second screen**: open `board.html` (link on the attract screen) in another window of the same
  browser and drag it to a second display. It shows today's top 5, the ghost to beat and the
  day's counts, and updates by itself after every play. No network is involved: both pages read
  the same `localStorage`.
- **Sound**: browsers allow audio only after a click, so the attract screen is silent.
- Keep the same browser and profile all day (the board is per local date), turn off display
  sleep, keep the game in the front tab.

## URL parameters

| Parameter | Effect |
|---|---|
| `?auto=1` | A bot plays perfectly. `?auto=0.85` is a human-like bot that gets 85% of the targets. `?auto=0` sends no input and switches the abandon rule off. Bot runs are not saved unless `&save=1`. Add `&start=duel` to start at once, otherwise the bot takes over after the two start clicks |
| `?start=duel` | Skip the attract screen |
| `?debrief=1` | Jump to the debrief with a simulated run (nothing is saved) |
| `?seed=<n>` | Fixed layout |
| `?fast=<n>` | Run the simulation n times faster |
| `?mute=1` | No sound |
| `?reset=1` | Clear the stored ghost and today's board |

`window.__HTA` exposes `scene`, `tick`, `round`, `slot`, `you`, `ghost`, `pips`, `rank`, `saved`
and the current `target` for automated checks.

## Project structure

```
index.html              the game
board.html              second-screen leaderboard
css/style.css           look of the HUD, attract and debrief screens
js/core/                the rules: pure, deterministic, fixed 60 Hz tick, no DOM
  rng.js                seeded generator
  site.js               cover, spots, where a head is at a given tick, hit zones
  schedule.js           the 26 slots of a play from a seed
  duel.js               the simulation: input in, events out
  ghost.js              recorder, compact encoder / decoder, player
  tea.js                slows a ghost down while it is ahead
  bot.js                plays through the same input as a person
  rival.js              the ghost's moods, lines and streaks (reads events only)
js/store.js             localStorage: ghost, daily board, counters (validated on read)
js/sfx.js               WebAudio synthesis
js/ghostart.js          drawing of the ghost, the player and the speech bubbles
js/scenery.js           the five stage sets, painted once and cached
js/paint.js             canvas painter: targets, crosshairs, effect pools
js/how.js               how to play: three short clips without words
js/app.js               scenes, input, loop
assets/default_ghost.js the bundled house ghost (generated by tools/make_default_ghost.js)
tests/                  node:test suites
docs/DESIGN.md          design spec
docs/junie-prompts/     the prompts given to JetBrains Junie
docs/junie-sessions/    Junie's session records, made readable: notes, commands, results
docs/pictures/          the pictures on this page and in AI_SHOWCASE.md
docs/before/            the rules as they were before Junie's review, and a script that counts the wrong hits
```

## Tests

With Node.js 20 or newer, no install step:

```sh
node --test
```

## Credits and licences

- Everything in this folder: MIT, see [LICENSE](LICENSE). © 2026 JP RECORDS, the personal label of the entrant, who is an
  individual.
- Sound: there are no audio files. All sound is synthesised by `js/sfx.js` and is part of the
  code.
- Names, shapes and sounds are original. No third-party trademarks, characters, maps or assets are
  used.

## Built with JetBrains Junie

The ghost core (`js/core/ghost.js`) and the fairness tests were written by JetBrains Junie (CLI). It also reviewed the
rules, most of which it had not written, and mended seven defects in them. A second AI agent, Claude Code, wrote the rest.
The story, the real prompts and the costs are in [AI_SHOWCASE.md](AI_SHOWCASE.md): the score was right, the picture lied.
[`.junie/`](.junie/) has the guidelines Junie worked from, and [`docs/junie-sessions/`](docs/junie-sessions/) what it thought, ran and saw,
minute by minute.
