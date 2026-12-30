# Clutch Beat

**[▶ Play it in your browser](https://ji-nu.github.io/cloud9-hackathon/clutch-beat/)** · [video](https://youtu.be/s6n9bm40uj8) (2:42) · [second screen](https://ji-nu.github.io/cloud9-hackathon/clutch-beat/board.html) · mouse only · one song · 90 seconds · sound on

[![Clutch Beat, playing by itself](docs/pictures/demo.webp)](https://ji-nu.github.io/cloud9-hackathon/clutch-beat/)

A 90-second aim-and-rhythm mini-game for an esports event booth. Targets arrive on the beat of one
song, and your shots play its melody: hit and it sings, miss and it falls silent. Mouse only, no
keyboard, no name entry. Three short clips without words show how to play. You play once, get a score, a rank and a player number,
find out what your shots have been drawing, and the machine resets itself for the next person in the
queue. It is plain HTML, canvas and JavaScript, with no dependencies, no build step and no network
requests.

| ![Click when the ring meets the target. Gold is a bonus](docs/pictures/rush.jpg) | ![The crowd throws beach balls](docs/pictures/balls.jpg) |
|---|---|
| Click when the ring meets the target. Gold is a bonus | The crowd throws beach balls |
| ![Hammer the giant ball until it bursts into the chorus](docs/pictures/giant.jpg) | ![Your hits were drawing this all the time](docs/pictures/gg.jpg) |
| Hammer the giant ball until it bursts into the chorus | Your hits were drawing this all the time |

## The 90 seconds

The attract screen shows a demo of the rule and today's top 5. Clicking `CLICK TO PLAY` shows
how to play in three short clips without words, and the next click starts the
song (90 s in total).

| Time | Section | What you do |
|---|---|---|
| 0-6 s | READY | Two slow practice targets that say `WAIT` and then `CLICK` |
| 6-22 s | WARM-UP | At most one target every 0.8 s, short jumps |
| 22-29 s | BUILD | Longer jumps, the first numbers |
| 29-48 s | RUSH | The chorus: single targets and numbers in turn |
| 48-67 s | KEEP IT UP | The crowd throws a beach ball, then a second one: click when it comes down. At the end both are one giant ball, and every click pumps it up until it bursts |
| 67-86 s | CLUTCH | Like RUSH, double score |
| 86-90 s | LAST SHOT | One big target worth five |

Everybody gets the same 91 targets, never more than one every 0.8 s. Whoever hits one after the other gets **gold** in between,
more and more of it, until the targets come more than twice as fast. Gold only gives bonus points: letting it
go costs nothing.

There is no game over. The results screen shows score, accuracy, max combo, bonus targets, rank (S, A, B, C, D)
and the leaderboard. The rank depends only on the 91 targets that everybody gets.

## The rules

- **Tap target**: click the lit target when the ring meets it. `PERFECT` within 100 ms, `GOOD` from 400 ms
  before to 300 ms after. Clicking empty space or too early costs nothing.
- **Numbers**: four targets appear together; clear them in the order 1-2-3-4.
- **Beach ball**: the same rule. The ball comes down on a target exactly when the ring meets it. A click counts on the target or
  on the ball itself. A ball that you miss falls into the crowd, and the crowd throws it back.
- **Giant ball**: click as fast as you like, wherever the cursor is. Eight clicks are enough for a perfect burst, and the first
  20 give points. Then the ball is full (`MAX!`).

## Your shots play the song

Every target sits on a note of the melody. The band always plays, but the melody is only heard while you
hit: each shot lets through the notes up to the next target, and a miss leaves a hole. While you pump up the giant
ball, the melody sings for as long as your clicks keep coming, or until the burst when it is full. The band leaves the
very last chord to you.

The song was written for the game, as code (`tools/song/`), so that chart and tune are one piece.

## The GG ending

Every target, the places where the balls come down included, sits on the outline of two letters, but in shuffled order.
So during play they look like scattered aim targets, and the trace of a hit fades after 1.5 seconds. On the results screen
your hits light up one by one and spell **GG**. Every miss leaves a hole.

## Run it

Double-click `index.html` in this folder, or serve the folder from any static host. Use a current desktop browser
(checked in Chrome on Windows and, on Linux, in Chromium, Firefox and WebKit, the engine of Safari); the layout is 16:9 (made for 1920x1080, usable
from 1024x576).

## Booth setup

- **Fullscreen**: click the corner icon at the bottom right of the attract screen (`Esc` leaves).
- **Second screen (optional)**: open `board.html` in a second window of the same browser and move it
  to the other display. It shows today's top 5 and redraws the GG of the last player. Both windows
  read the same browser storage, so it works without a network.
- **Mouse only**: nothing needs a keyboard. Touch screens work too, apart from the fullscreen icon.
- **Self-resetting**: a play with no mouse activity for 12 s is dropped and not saved (it asks first); results return
  to the attract screen after 20 s; `PLAY AGAIN` (after 3 s) starts the next player at once.
- **Sound**: browsers allow audio only after a click, so the attract screen is silent until the first
  play, and its demo stays silent afterwards.
- **Audio latency**: if the speakers lag (Bluetooth, some TVs), add `?offset=<ms>`, for example
  `index.html?offset=120`. Raise it if clicking in time with the sound is judged late.
- **Leaderboard**: the daily top 5 is kept in the browser's `localStorage`, one board per local date.
  Keep the same browser and profile all day. If the browser blocks storage for `file://` pages, the
  board lasts only until a reload.
- Turn off display sleep and keep the game in the front tab.

## URL parameters

| Parameter | Effect |
|---|---|
| `?offset=<ms>` | Audio latency compensation |
| `?auto=1` | A bot plays after you click `CLICK TO PLAY` and then `START`; `?auto=0.7` hits 70% of notes. Never saved to the board |
| `?start=play` | Skip the attract screen (without an earlier click the browser may block the music) |
| `?results=1` | Jump to a results screen with a simulated run; nothing is saved |
| `?mute=1` | No audio output |

Combine them with `&`, for example `index.html?auto=1&start=play&mute=1`.

## Project structure

```
index.html          entry point, classic <script> tags
board.html          second screen: top 5 and the last drawings
assets/song.js      beat grid, sections, captions and melody notes of the song
assets/audio/       the two halves of the song: backing and melody (mp3 data in scripts)
src/logic/          pure game logic: chart, flight of the balls, judgement, heat and rank, leaderboard, drawings, shape, bot
src/audio.js        the song and its gate, the music clock, synthesised sound effects
src/render.js       canvas helpers and effects
src/venue.js        background: stage lights, section colours, crowd
src/beachball.js    the beach balls, the giant one and its burst
src/how.js          the three short clips that show how to play
src/screens.js      drawing of the attract, play and results screens
src/game.js         state machine and input
src/main.js         boot, URL parameters, frame loop
tools/              the song as code; `node tools/make_song.js` renders it (Node.js and ffmpeg)
tests/              node:test suites
docs/DESIGN.md      design spec
docs/junie-prompts/ the prompts given to JetBrains Junie
docs/junie-sessions/ Junie's session records, made readable: notes, commands, results
docs/pictures/      the pictures on this page and in AI_SHOWCASE.md
```

`window.__CB` exposes `state`, `time`, `score`, `combo`, `gold` and `counts` for automated checks.

## Tests

With Node.js 20 or newer, no install step:

```sh
node --test
```

## Credits and licences

- Everything in this folder, song and score included: MIT, see [LICENSE](LICENSE).
  © 2026 JP RECORDS, the personal label of the entrant, who is an individual.
- Music: "One More Round" was written for this game and is rendered by the code in `tools/song/`: no samples,
  no recordings. Song and score are under the same MIT licence as the code.
- No third-party trademarks or assets are used.

## Built with JetBrains Junie

JetBrains Junie (CLI) wrote the first version of this game, and a second agent, Claude Code, changed it afterwards.
The story, the real prompts and the costs are in [AI_SHOWCASE.md](AI_SHOWCASE.md): the agent that wanted to see its own game.
[`.junie/`](.junie/) has the guidelines Junie worked from, and [`docs/junie-sessions/`](docs/junie-sessions/) what it thought, ran and saw,
minute by minute.
