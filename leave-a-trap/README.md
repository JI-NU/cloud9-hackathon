# LEAVE A TRAP

**[▶ Play it in your browser](https://ji-nu.github.io/cloud9-hackathon/leave-a-trap/)** · [video](https://youtu.be/xor9nxftDCM)
(2:50) · [second screen](https://ji-nu.github.io/cloud9-hackathon/leave-a-trap/board.html) · one player · 3 nights · about 2
minutes · mouse only

[![LEAVE A TRAP, playing by itself](docs/pictures/demo.webp)](https://ji-nu.github.io/cloud9-hackathon/leave-a-trap/)

A heist in three nights, for one player and about two minutes. You break into the champions' trophy room: first for the donut,
then for the golden mouse, then for the big trophy. But other thieves want the loot too, and they are already at the door. Put
**one trap** in their way, stand on the pedestal with the rope in your hand, and let them come. Wait for the crowd. Click.

Your traps stay. The next night they catch thieves for you again, and they stand in your way to the next treasure. After the
third night you lie on a beach with everything you stole. THE END.

The room was built by the players before you, and your best trap stays for the next eight, with your hat on it.

Mouse only. Plain HTML, canvas and JavaScript. No dependencies, no build step, no server, no image or audio files (everything is
drawn and synthesised at run time).

| ![1. Steal it: the thief follows your light](docs/pictures/steal.jpg) | ![2. Set a trap in the way of the others](docs/pictures/trap.jpg) |
|---|---|
| 1. Steal it: the thief follows your light | 2. Set a trap in the way of the others |
| ![3. Catch them: one click pulls one rope](docs/pictures/catch.jpg) | ![After three nights: THE END](docs/pictures/the_end.jpg) |
| 3. Catch them: one click pulls one rope | After three nights: THE END |

## How a game goes

The first click shows how to play, in three short clips without words. START starts. A donut, a golden mouse, a trophy and an
island stand at the top of the screen all the time: that is the whole game, and you always see how far you are.

| | night 1 | night 2 | night 3 |
|---|---|---|---|
| to steal | the champion's donut | the golden mouse | the big trophy |
| traps of others in the room | 4 | 6 | 8 |
| your own traps in your way | 0 | 1 | 2 |
| thieves who come | 4 | 6 | 8 |
| ropes in your hand | 1 | 2 | 3 |
| the light on the way in | on | on | **out** |

Every night has three steps:

1. **Steal it.** The thief follows your light. Reach the loot. 45 seconds. If you get caught you start again from the door, and
   every fall costs $1,000 of tonight's treasure.
2. **Set a trap.** Tonight's thieves stand at the door and want it too. Pick one of three traps, put it on a lit tile between
   them and you. The floor shows their footprints, and the trap says how many of them will run through its reach.
3. **Catch them.** Here they come. The number at your trap is what a click would get right now. One click pulls one rope, always
   the one that catches the most: its number is big and bright. Take two, or hold out for four? Whoever does not click sees the
   traps go off by themselves, at the last moment.

From the second night on one of them is a **copycat**: a thief in your colour with the ears of a cat, who runs the way you ran
on the night before, without your stops and detours. On the third night there are two, one for each of your ways.

On the third night the lights go out. You carry the only one.

Three stars are always *everybody*. The stars of the three nights give you a title, from CLUMSY THIEF to LEGEND, and the money a
place among the most wanted of the day. Then come real people: $1,000 more for each of the next eight players that your best
trap catches while you are away.

The five traps are a saw, a spinner that swings a club, a cannon, a crusher and a laser. Each one repeats exactly and can be
read by watching it.

After three falls in a night (in the dark after two) the traps feel sorry for you and slow down. After five they fall asleep.
Everybody gets to the loot, and everybody gets to the beach.

## The security camera

Every fall is recorded: the last three seconds, as half a kilobyte of numbers. The camera judges what was funny about it
(already past it and came back, waited two seconds for this, the same trap twice) and plays the best one at the end, and the
best of the day on the second screen, like the tape of a night guard: the scene, the catch, once more in slow motion, a red
circle and one dry line. There is no video and no picture of anybody.

## Why the room never becomes impossible

Every trap is a pure function of time, so the game can search the room in space *and* time. A tile is lit only if there is still
a way to the loot with your trap standing there, past all traps of all three nights. The mouse snaps to the nearest lit tile, so
there is no wrong click.

## Run it

Double-click `index.html` in this folder, or serve the folder from any static host. Use a current desktop browser (checked in
Chrome on Windows and, on Linux, in Chromium, Firefox and WebKit, the engine of Safari). The layout is 16:9 and scales to any
window.

`?sample=1` opens a sample day with 23 *simulated* visitors, labelled on screen and kept apart from real data.

## Booth setup

- **Keys for the operator**: `F` full screen, `M` sound, hold `R` for two seconds to break a game off without a trace, hold it
  on the title for a new day.
- **Second screen**: open `board.html` in another window of the same browser and drag it to the second display. It shows the
  most wanted thieves, every trap with the real visitors it caught, and the camera. It updates by itself. No network: both pages
  read the same `localStorage`. (Firefox and Safari may keep the storage of every file apart when opened from disk; not tested.
  Serve the folder locally there.)
- **Unattended**: the game ends on the title by itself, and somebody who just goes on clicking does not start the next one.
  While a thief is on the way, the screen asks ARE YOU STILL THERE? after 10 seconds without the mouse, and the game is broken
  off after 25. A game that is broken off leaves nothing behind.
- **The room is per calendar day.** It holds eight traps and starts with eight of the house. Every trap that stays meets the
  next eight players before it is replaced, as long as another trap can go instead.
- Keep the same browser and profile all day, turn off display sleep, keep the game in the front tab.

## URL parameters

| Parameter | Effect |
|---|---|
| `?auto=0&start=play` | Plays one game by itself. `?auto=3&start=play` falls three times first, every night. Nothing is saved |
| `?start=play` | Skips the title |
| `?seed=<n>` | Fixed cards and moments |
| `?mute=1` | No sound |
| `?sample=1` | The sample day. Works for the second screen too: `board.html?sample=1` |

They can be combined with `&`.

## Project structure

```
index.html              the game
board.html              second screen
js/core.js              the rules: pure, deterministic, 60 steps per second, no DOM.
                        traps, the search through space and time, the nights, the ropes, the money
js/walks.js             eight thieves of the house (simulated, and their names say so)
js/names.js             names, looks and titles of the players
js/store.js             the room of the day (validated on read)
js/sample.js            the sample day
js/cctv.js              the security camera: records, judges and replays a fall
js/tv.js                draws the tape
js/art.js, js/gags.js   drawing, and the ways of getting caught
js/beach.js             THE END
js/sfx.js               synthesised sound
js/how.js               how to play: three short clips without words
js/app.js, js/board.js  scenes and input, second screen
tests/                  node:test suites
docs/DESIGN.md          design notes, with everything that was measured
docs/junie-prompts/     the prompts given to JetBrains Junie
docs/junie-sessions/    Junie's session records, made readable: notes, commands, results
docs/pictures/          the pictures on this page and in AI_SHOWCASE.md
docs/before/            the rules as they were before Junie's review, and a script that sorts the broken cases
```

## Tests

With Node.js 20 or newer, no install step:

```sh
npm test
```

## Credits and licences

- Everything in this folder: MIT, see [LICENSE](LICENSE). © 2026 JP RECORDS, the personal label of the entrant, who is an
  individual.
- The game has no image, font or audio files. Everything is drawn and synthesised by the code and is part of it. The text uses
  fonts that are installed on the machine.
- Names, characters and sounds are original. No third-party trademarks or assets are used.

## Built with JetBrains Junie

The security camera (`js/cctv.js`) and its tests were written by JetBrains Junie (CLI). It then reviewed the rules, which it had
not written: of five promises it had been asked to break, one was broken, thieves got stuck behind a cannon or a laser, and it
mended that (`tests/promises.test.js`). A second AI agent, Claude Code, wrote the rest. The story, the real prompts and the
costs are in [AI_SHOWCASE.md](AI_SHOWCASE.md): the question that 67 green tests never asked. [`.junie/`](.junie/) has the
guidelines Junie worked from, and [`docs/junie-sessions/`](docs/junie-sessions/) what it thought, ran and saw, minute by minute.
