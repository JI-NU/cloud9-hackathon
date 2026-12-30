# TIMEOUT!

**[▶ Play it in your browser](https://ji-nu.github.io/cloud9-hackathon/timeout/)** · [video](https://youtu.be/dx5dezPX2MU) (2:47) · [second screen](https://ji-nu.github.io/cloud9-hackathon/timeout/board.html) · mouse only · 3 rounds · 90 seconds to 2 minutes

[![TIMEOUT!, playing by itself](docs/pictures/demo.webp)](https://ji-nu.github.io/cloud9-hackathon/timeout/)

A minute-and-a-half coaching game for an esports event booth. You are the coach. You draw a line for every
player, you press GO, and then they do what they are like instead: the show-off stops to pose, the
angry one charges at a guard, the sleepy one goes AFK. When somebody shouts for help, **one click
stops time**, and you draw again.

The play ends with tomorrow's front page about *your* match, with a photo of the moment it all went
wrong or right. A code on the screen puts that page on your phone.

Mouse only. Plain HTML, canvas and JavaScript. No dependencies, no build step, no server, no image or
audio files (everything is drawn and synthesised at run time).

| ![Draw a line for every player](docs/pictures/draw.jpg) | ![One click stops time: draw again until the crosses are gone](docs/pictures/stop.jpg) |
|---|---|
| Draw a line for every player | One click stops time: draw again until the crosses are gone |
| ![Two together send the guard flying](docs/pictures/bonk.jpg) | ![Tomorrow's front page about your match](docs/pictures/front_page.jpg) |
| Two together send the guard flying | Tomorrow's front page about your match |

## How a play goes

1. **Title**: a run that goes wrong, a call for help, the whistle, two new lines, and more of them get
   home. That is the whole game, shown before you touch anything. Click
   anywhere: three short clips without words show how to play, and the next click starts.
2. **Three rounds.** The squad has to get from the left to HOME on the right, past the guards.

   | Round | Squad | What is new |
   |---|---|---|
   | 1 | 3 | Alone you get caught, a pair sends the guard flying. The hand shows how to draw a pair. It says nothing about the third player |
   | 2 | 4 | The bowler: three or more together go down like pins, and his ball comes down one lane every three seconds |
   | 3 | 5 | The dog bites whoever enters his circle, and a donut lies on the field. HUNGRY + DONUT = BIG. Points count double |

3. **One timeout per round.** Up to two and a half seconds before a player would be lost, that player shouts
   COACH!!. Click, and everybody stands still. Crosses show who is going to be lost, where and why.
   Draw until there is no cross left.
4. ***The Daily Whistle***: a headline about what really happened, a photo taken at that moment, your
   score, your stars and your place today.

100 points for each player who gets home. Guards sent flying pay 20, 40, 60 and so on within a round.
Bringing the whole squad home pays 200 and a bonus for time.

## The front page goes home with you

The coach on the front page holds up a card: TAKE IT HOME. The code on it opens the same front page on
a phone, photo included, ready to be saved or shared.

Nothing is uploaded. The code holds the address of [`take.html`](take.html) and, behind the `#`, a
ticket of about 100 characters (113 at most) that says what happened and who stood where on the photo. The
phone draws the page again from that. There is no server, no account and no personal data: coaches get a funny name
(COACH WAFFLES), nobody types anything.

The code needs an address that a phone can reach. If the game is served from a public address, it is
there without any setup. If the booth runs from files, write the public address of the folder into
`<meta name="site" content="">` in `index.html` and `board.html`. Without an address there is no code,
only the button KEEP THIS PAGE, which opens the page in a new tab.

## Run it

Double-click `index.html` in this folder, or serve the folder from any static host. Use a current desktop browser
(checked in Chrome on Windows and, on Linux, in Chromium, Firefox and WebKit, the engine of Safari). The layout is 16:9 and scales to any window.

## Booth setup

- **Keys for the operator**: `F` full screen, `M` sound, hold `R` for two seconds to go back to the title
  from anywhere, hold it on the title for a new day.
- **Second screen**: open `board.html` in another window of the same browser and drag it to the second
  display. It shows today's ranking, the latest front page and its code, and updates by itself. No
  network: both pages read the same `localStorage`. (Firefox and Safari may keep the storage of every
  file apart when opened from disk; not tested. Serve the folder locally there.)
- **Everybody who plays within the same hour gets the same fields**, so scores can be compared and the
  queue learns by watching.
- **Unattended**: a coach who walks away is asked STILL THERE? after 20 seconds, and eight seconds later
  the machine is free again. The front page returns to the title by itself.
- Keep the same browser and profile all day (the ranking is per local date), turn off display sleep, keep
  the game in the front tab.

## URL parameters

| Parameter | Effect |
|---|---|
| `?auto=5&start=play` | Plays one game by itself (the number is how hard it thinks). Nothing is saved. Without `start=play` it waits on the title for two clicks |
| `?start=play` | Skips the title |
| `?seed=<n>` | Fixed fields |
| `?mute=1` | No sound |
| `?site=https://...` | Opened from disk or localhost only: shows the code for that address |

They can be combined with `&`.

## Project structure

```
index.html              the game
board.html              second screen
take.html               the front page on a phone
js/core.js              the rules: pure, deterministic, 60 steps per second, no DOM
js/fields.js            the 96 fields that are played (picked by simulation, see docs/DESIGN.md)
js/demos.js             the runs on the title
js/how.js               how to play: three short clips without words
js/news.js              headlines: what happened, told by a newspaper
js/press.js             the photo and the ticket of a front page, and the page drawn from a ticket
js/ticket.js            packs a front page into letters, with a checksum
js/qr.js                QR codes, written for this game
js/take.js              the page on the phone
js/store.js             scores and names of the day (validated on read)
js/art.js, js/sfx.js    drawing and synthesised sound
js/app.js, js/board.js  scenes and input, second screen
tests/                  node:test suites
docs/DESIGN.md          design notes, with everything that was measured
docs/junie-prompts/     the prompts given to JetBrains Junie
docs/junie-sessions/    Junie's session records, made readable: notes, commands, results
docs/pictures/          the pictures on this page and in AI_SHOWCASE.md
```

## Tests

With Node.js 20 or newer, no install step:

```sh
node --test
```

## Credits and licences

- Everything in this folder: MIT, see [LICENSE](LICENSE). © 2026 JP RECORDS, the personal label of the entrant, who is an
  individual.
- The game has no image, font or audio files. Everything is drawn and synthesised by the code and is part of
  it. The text uses fonts that are installed on the machine.
- Names, characters and sounds are original. No third-party trademarks or assets are used. "QR Code" is a
  registered trademark of DENSO WAVE INCORPORATED.

## Built with JetBrains Junie

The QR code maker (`js/qr.js`), the ticket that carries the front page (`js/ticket.js`) and their tests were
written by JetBrains Junie (CLI). It then reviewed the rules, which it had not written, and mended two of
the four promises it had been asked to break (`tests/promises.test.js`). A second AI agent, Claude Code, wrote the rest.
The story, the real prompts and the costs are in [AI_SHOWCASE.md](AI_SHOWCASE.md): the whistle that made things worse.
[`.junie/`](.junie/) has the guidelines Junie worked from, and [`docs/junie-sessions/`](docs/junie-sessions/) what it thought, ran and saw,
minute by minute.
