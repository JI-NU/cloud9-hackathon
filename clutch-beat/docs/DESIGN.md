# Clutch Beat — design spec (v3, after the first person has played it twice)

A 90-second aim-and-rhythm mini-game for an esports event booth. One song, one play, mouse only.
Fans queue, play once, see a score and a rank, and the machine resets itself for the next person.

## 1. Hard constraints

- Static files only. No build step, no dependencies, no network requests at runtime.
- Must run by **double-clicking `index.html` (file://)** and from any static host. Therefore:
  classic `<script src>` tags (no ES modules, no `fetch`), the song as mp3 data inside two scripts,
  everything played and the sound effects synthesised with WebAudio.
- Mouse only (pointer events, so touch screens also work). No keyboard needed anywhere.
- All UI text in English. No third-party names, logos, characters or assets. Original look only.
- Pure logic (chart generation, judgement, scoring, rank, shape layout) lives in files that also
  export through `module.exports`, and is covered by `node --test` tests in `tests/`.
- Landscape 16:9 is the target (1920x1080 booth screen); must stay usable from 1024x576 up.

## 2. Screen flow (state machine)

```
ATTRACT --click start target--> HOW (three small films) --click--> PLAY (90 s, the song) --song ends--> RESULTS
HOW     --mouse not moved for 28 s (asks after 20 s)--> ATTRACT
PLAY    --no pointer activity for 12 s (asks after 7 s)--> ATTRACT
RESULTS --click PLAY AGAIN--> PLAY
RESULTS --20 s without that click--> ATTRACT
```

- **ATTRACT**: title "CLUTCH BEAT", one big pulsing target labelled `CLICK TO PLAY`, and behind
  it a demo at 60% brightness, in front of the dimmed crowd (section 5): closing rings, a ghost cursor moving from target to target, hit
  bursts (this is the tutorial: the player sees the rule once before touching anything). The demo
  loops the WARM-UP and BUILD rhythm with smaller targets and thicker lines; it keeps to the free space
  left of the start button, and it leaves no hit dots. Caption under the start target:
  `HIT THE TARGETS ON THE BEAT  ·  90 SECONDS  ·  MOUSE ONLY`. `TODAY'S BEST` (top 5) is on the
  right. A small corner icon toggles fullscreen (mouse click only; failures are ignored). No audio
  before the first user gesture; after a play has happened the demo runs silent. The song is loaded
  after the page is drawn: until it is there (about 3.7 MB) the button says `LOADING`, for 20 s at
  most, then the game starts without music.
- **HOW** (`src/how.js`): three small films without words, one after the other: click when the ring meets the target
  (and what happens if nobody clicks), clear the numbers in order, and the same click once more, this time on a beach ball
  that comes flying out of the crowd and flies on. Any click after the first half second starts the song. `PLAY AGAIN`
  skips it.
- **PLAY**: the song plays once from 0 to the end, its melody only where the player hits (section 3a). The results come at
  90.0 s (`resultsAt` in `assets/song.js`), when the last chord has died away.
  No pause, no game over. The section label (WARM-UP / RUSH / KEEP IT UP / CLUTCH) is always visible, and
  so is a thin bar on top that records the run: lime where the melody was played, coral where it was
  missed.
- **RESULTS**: score count-up, accuracy, max combo, rank letter, player number, top 5, and the
  "GG" reveal (section 6). `PLAY AGAIN` target becomes clickable after 3 s (prevents an accidental
  click from the last note) and starts a new PLAY at once, so the next player in the queue needs
  one click. Returns to ATTRACT after 20 s without a click.
  - Layout: player number and score (largest text) centre-top; small stats in one row beside them
    (accuracy, max combo, bonus left; PERFECT, GOOD, MISS right); rank in the left column, the top 5 in
    the right one, the GG between them, its caption in one line below, and `PLAY AGAIN` alone at
    the bottom on the centre line.
  - Nothing overlaps at any moment: `resultsLayout()` in `src/screens.js` returns a box per
    element, covering its largest animated size, and the screen is drawn from it
    (`tests/layout.test.js`).
  - Rank as an event: a hexagon badge is traced while the score counts up; at 2 s the letter slams
    in with a shockwave and a flash in the rank colour (lime, coral for D), then the rank line
    appears below it.
  - `PLAY AGAIN` is greyed out for the 3 s, with a countdown arc; then it pulses (radius 0.1 of
    the screen height, ring shorter than on ATTRACT).
- **Abandon**: during PLAY, 12 s with no pointer move or click -> fade to ATTRACT, nothing saved. For the last
  5 s the screen asks `STILL THERE?  MOVE THE MOUSE` and counts down.
- **Unattended**: the machine runs for hours. Nothing may grow without bound (effects are a fixed
  pool, finished audio nodes are disconnected, the stored leaderboard is pruned).

## 3. Timing

- Clock = position of the sound that is being heard: `AudioContext.currentTime` minus the moment the
  song was started minus `outputLatency`. It moves in steps, so the game follows it smoothly with
  `performance.now()`. Never accumulate frame deltas.
- Beat `b` happens at `firstBeat + b * beatPeriod` (values in `assets/song.js`: 150 BPM, beat 0 at
  1.6 s, exact by construction).
- An mp3 decoder may put silence in front of the sound, and how much differs from browser to browser.
  A single click precedes each half of the song; the game looks for it and starts 0.15 s after it.
- If there is no usable audio, or it stops, the clock runs on `performance.now()` and the game is silent.
- Optional URL parameter `offset=<ms>` shifts judgement for a laggy audio device.

## 3a. The song belongs to the player

The song, "One More Round", was written for this game, as code: `tools/song/score.js` holds the chords
and the melody, `instruments.js` and `arrange.js` play it, `tools/make_song.js` renders it. Song and
chart are one piece:

- **Every target sits on a note of the melody.** The song comes in two halves that start on the same
  sample. The backing always plays. The melody goes through a gate that the shots open.
- **A hit opens the gate** from its note to the next target (an early hit opens it on the note, a late
  one when it comes). If the next hit does not follow within 0.1 s, the gate closes: a miss is heard as
  a hole in the tune, and the band loses its brightness for a moment when a combo breaks.
- **While the giant ball is pumped up, the melody belongs to the clicks.** Each one lets 0.45 s of it through, so three clicks a
  second keep it going. Stop clicking and the voice stops. Nobody clicks at once, so a hit on the last ball carries the
  melody over the first two beats (0.8 s). When the ball is full, after 20 clicks, the melody goes on by itself until the burst.
- **The last note is the player's.** On beat 212 the band plays one blow; the closing chord is only
  there if the last shot hits.
- Echo and hall come after the gate, so the melody dies away instead of being cut.
- Whatever a hit adds rings in tune: its sparkle is an octave of the melody note it was aimed at.

`tests/song.test.js` checks that data, score and chart agree, `tests/audio.test.js` that a perfect run
hears the whole melody, that a run without a hit hears none of it, and that one miss is one hole.

## 4. Rules — three kinds of notes, introduced one at a time

**Everybody gets the same easy chart: one target every 0.8 s, never more, 91 in all.** What makes the
song faster comes on top and only for those who are doing well (gold, section 4a). Until 2026-12-28 it
was the other way round, one dense chart for all; section 10 says why that changed.

| Section (beats) | What the song does | What everybody gets |
|---|---|---|
| READY 0-12 | instrumental pick-up | 2 slow targets (beats 4 and 8) that say `WAIT` and then `CLICK`. |
| WARM-UP 12-52 | verse | **Tap targets.** The first two still one a bar and with `WAIT` / `CLICK`, then one every 2 beats. Short jumps. |
| BUILD 52-68 | pre-chorus; on its last beat the band is silent | Medium jumps. From beat 60 the first **numbers**: 1-2-3-4 are on the screen together, side by side, to be cleared in this order. |
| RUSH 68-116 | chorus | Three times the same phrase of 8 targets: 4 single ones, 4 numbers. |
| KEEP IT UP 116-164 | the band steps back, the melody sings | **The crowd throws a beach ball.** One ball, then two, then one giant ball that every click pumps up. Section 4b. |
| CLUTCH 164-212 | final chorus, a whole tone higher | The giant ball bursts on the first beat. That bar is only for the burst, then it goes on like RUSH, score x2. |
| LAST SHOT 212-220 | outro | One big target on beat 212 worth 5 normal hits. Nothing after it. |

Tap target presentation (the well-known approach-circle convention):
- A target appears 4 beats (1.6 s) before its beat, so the next one is always there while the hand is still
  at the present one. A thin guide line connects the two.
- **Of these targets only one is lit: the one to hit now.** The ones after it are shades without a ring. The
  white ring belongs to the lit one alone.
- The white ring starts 2 beats before the beat and meets the target exactly on it: one ring after the other.
- The first four say `WAIT`, and `CLICK` from 0.25 s before the beat (about what a hand needs to follow the
  word); the word grows until the rings meet.
- After its beat a target fades until it is gone.
- Radius: 9.5% of the short screen side (13% for LAST SHOT). A click up to 15% outside the edge counts.

Judgement (time difference between click and the note's beat):
- `PERFECT` within 100 ms. `GOOD` from 400 ms before the beat to 300 ms after it: whoever does not wait
  for the ring plays the song too, only not as well.
- Earlier: the target shakes and says `TOO EARLY` (no penalty). A number out of turn shakes, and the one
  whose turn it is flashes.
- Not hit by +300 ms: `MISS`, combo resets.
- Clicking empty space: no penalty.

## 4a. Gold — the chart grows with the player

- Every hit adds **heat** (`PERFECT` 2, `GOOD` 1). From 16 on gold targets come in the gaps, about one a
  bar; from 32 on every beat; from 54 on the strong off-beats of the melody as well. Together with the 91 targets
  that is the density of the first version, for those who can use it. Only hits on the balls of KEEP IT UP add none: nearly
  everybody keeps them up (section 10 says what happened when they did).
- Gold is smaller (6.6%), has a star and a thin golden ring instead of the white one, and lies beside the way
  from one target to the next, never on top of one. The first three say `BONUS`.
- **It is a present.** It adds points and combo. Left alone it fades: no `MISS`, no break in the combo or in
  the melody, no effect on accuracy, rank or drawing. But it stops for about three targets, and for about six and
  eight if the next ones are left alone too: whoever does not want it sees little of it.
- Order does not matter: gold hit after the target that follows it takes nothing away from the melody.
- A real miss takes the heat down to a quarter of the first level: 6 perfect hits until gold comes back.
- Combo number and cursor turn gold with the first level and stay gold until a real miss.
- While the balls fly there is little of it: one while a single ball is high up, and from level 2 on one a bar between
  the two balls, never in the way of a ball. There is none while the first ball is thrown, and none from the giant ball
  to the first numbers after the burst: something else is to be seen then.

## 4b. KEEP IT UP — the beach ball

Everybody knows it from concerts: a beach ball comes flying out of the crowd, and nobody lets it fall. **The rule is the one
of all the other sections, click when the ring meets the target. What is new is that a ball comes down there**, exactly when the
ring closes. Ring and ball say the same thing: whoever watches only one of them plays right. It changes every six seconds.

| Beats | What happens |
|---|---|
| 115.5 | The crowd throws the first ball. A long, high arc: time to look and to breathe. |
| 120, 124, 126, 128, 132, 134, 136, 140 | One ball: high flights across the stage (4 beats) and quick hops (2 beats). |
| 138 | The crowd throws a second one: `TWO!` |
| 142, 144 ... 154 | Two balls, hit in turn. The hand has the same pace as before, but there are two arcs in the air. |
| 154-156 | Both fly to the middle and become one giant ball. |
| 156-164 | `CLICK! CLICK! CLICK!` Every click pumps it up, wherever the cursor is. |
| 164 | It bursts, on the first beat of the last chorus. |

- The 15 places on which a ball comes down are targets like all the others: same value, same windows, same part in accuracy,
  rank, combo and GG. They are chosen by hand (`BALLS` in `src/logic/ball.js`), in the lower half of the
  letters, so that there is room above them, and so that the two balls pass without touching.
- **The way of a ball is a function** of its places and of the moments at which they were hit (`ballAt`): from where it was hit
  it flies in an arc to its next place and is there on the beat. The longer it has, the higher it goes, up to just below the score.
- A click counts on the place **or on the ball itself**, wherever that is, within the usual windows. There is room around the ball
  (1.6 times its radius), and where it was 0.07 s ago still counts: the hand is always a little behind the eye. Who clicks on
  it far too early sees the ball itself shake, and `TOO EARLY` stands beside it, not at the place where it will come down.
  For 0.35 s after a hit the ball is still under the hand and cannot be caught: the second click of a double click means nothing,
  as on every other target.
- **The ball always comes back.** One that is missed falls into the crowd, hands throw it back, and it is in time for its next place.
- **The giant ball needs neither aim nor timing.** The first 20 clicks are worth 100 points each, times the multiplier, and one
  combo. Then it is full, and `MAX!` takes the place of `CLICK!`. More clicks are fun, but worth nothing: each one still sounds,
  makes the word jump and strikes a golden spark. The burst is a target too. It comes by itself on the beat: `PERFECT` for 8
  clicks or more, `GOOD` for 3 or more. With fewer the ball flies off with a `PFFFFT`: a `MISS`.
- A click too many hits nothing. The next target comes a whole bar after the burst and is clear of the middle, and
  up to the next numbers the ways are short.

## 5. Feedback (success and failure must be readable from across the booth)

- After the last shot: `FINISH!` across the screen and confetti, while the song rings out. It stands alone, `LAST SHOT` and the
  caption are gone by then. The results come 3.6 s after the last shot.
- Hit: the melody (section 3a), a ring burst in the accent colour, a short click with a sparkle on
  PERFECT, the background grid pulses.
- Judgement words are small, appear just above the target (never on its ring; below it when a ball flies off from there), rise
  and fade within 0.45 s. Gold says what it was worth (`+450`) and sounds like a coin.
- The name of a new section stands under the targets, not behind them. `KEEP IT UP!` stands in the middle, which is empty then,
  `TWO!` above the targets, on the side from which the second ball comes, and `CLUTCH x2` comes with the burst, not before it.
- **The beach ball** (`src/beachball.js`) has curved panels in the colours of the game: lime, coral, cyan and white. It spins in
  the air, is flat for a moment when it is hit, and draws a short trail; small dots show the way that is still ahead of it.
  Nothing lies on top of a ball that is in the air. The crowd plays along: hands go up under it, it comes out from behind the
  front row, and it disappears there when it is missed.
- **The giant ball** grows with every click, from 17% to 30% of the screen height. Light comes out of its seams, it begins to
  shake, just before the beat it holds its breath, and then: a flash, six panels that fly off, three rings, 240 slips of paper, and
  the whole picture jumps.
- Miss: the melody stops, the target cracks to grey and falls, low thud, combo number shatters.
- Combo counter centre-top; at 10/25/50/100 the number swells and two thin lime bars sweep along
  the top and bottom edges. A milestone never hides a target.
- Score top-right, the recording of the run top, captions bottom-centre (`SONG.captions`): seven short
  lines. The first tells how to play (`CLICK WHEN THE RINGS MEET`), most of the others explain the melody (`YOUR SHOTS PLAY THE MELODY`, `MISS ONE AND IT FALLS SILENT`, ...).
- A ball sounds hollow and friendly, a boing on the melody note it was aimed at. The pump climbs in pitch with the song.
- Sound effects are layered (a low body, a noise edge, a short pitch) and go through a limiter; song and
  effects together go through a soft curve that rounds off the rare peaks.
- Backdrop: a faint lime centre glow that breathes with the hits, a fine grid with heavier lines
  every fifth step, and a vignette that keeps the eye in the field.
- Venue (`src/venue.js`, background only): seven stage beams and a floor wash in two colours per
  section, so that every part of the song looks different; two rows of people along the bottom edge.
  The share of people holding up a light follows the combo (everybody from 24 on). It drops at once
  when the combo is lost and comes back slowly. At a combo milestone confetti flies from both
  corners. The caption gets a dark band so that it stays readable. On RESULTS the crowd
  reacts to the rank.
- Colours: charcoal `#0d0f14`, lime `#c6ff3d` (perfect / main), coral `#ff5a4f` (danger / miss),
  white text; cyan `#3de0ff` for the beach ball; section colours only in the venue. Geometric shapes only; no imagery.

## 6. The ending — your shots spell "GG"

The positions of all targets are sampled from the outline strokes of two capital letters, **GG**, laid out across the play
field (order shuffled so it reads as scattered aim targets while playing). The balls come down on points of the letters too,
and the burst is the point next to the middle. A hit leaves a dot that fades within 1.5 s; a miss leaves nothing. (The dots
first stayed for the whole play. A check of the screen showed that both letters could be read from about 36 s on, which gave
the ending away.) On RESULTS the dots light up over 10 beats in stroke order (not play order): a bright pen with a short
trail writes the first G, then the second, joining neighbouring hits into a line, and the player sees the word they have
been drawing all along. A perfect run gives a complete "GG"; grey rings and breaks in the line show exactly where shots were
missed. A caption under the letters says `EVERY HIT YOU LANDED DREW THIS` and, when there are gaps, `N SHOTS MISSING`.

Layout rules for the generator:
- Jump distance between consecutive notes follows the section (short 0.2-0.34, medium 0.24-0.44 of the
  screen height): pick the next unused point whose distance from the previous one falls in the section's
  range; fall back to the nearest-to-range point, then swap pairs until nothing gets better (at first also swaps that
  make it a little worse, or it gets stuck). The seed is one of the few that end with no jump longer than 0.44 at all. Only
  a ball may fly farther, 0.45-0.85: it has 1.6 s. Numbers lie along the stroke of a letter.
- Keep every target fully on screen and clear of the HUD bands (top 12%, bottom 14%).
- Deterministic: seeded PRNG, same chart on every play.

## 7. Score and rank

- PERFECT 300, GOOD 150, MISS 0. Multiplier `1 + 0.1 * floor(combo / 10)`, capped at 2.0.
  CLUTCH section doubles the base value, the burst included. LAST SHOT = 1500 / 750. A click on the giant ball
  is worth 100, the first 20 of them. `maxScore` is computed from the chart (all PERFECT, all the gold, 20 clicks): 117,400.
- The **rank** follows from the accuracy alone, `(PERFECT + GOOD / 2) / 91`: S >= 0.93, A >= 0.78,
  B >= 0.62, C >= 0.42, else D. Gold and the clicks on the giant ball do not matter for it, so everybody
  can reach every rank with the easy chart. Hammering on every target gives 90 x GOOD and the burst: C.
- The **score** decides the place in the top 5. Here gold counts, so the board still tells good players apart.
- Rank lines: S `ON FIRE` (without a single miss `FLAWLESS`), A `CLUTCH`, B `SOLID`, C `WARMING UP`, D `GG, GO NEXT`.
- Leaderboard: top 5 of the day in `localStorage` (key includes the local date, and a number that changes with the chart). No name entry;
  each play gets the next player number (`PLAYER 017`). Only the top 5 and the newest entry are
  stored.
- Second screen: `board.html` shows the top 5 and redraws the GG of the newest player; the three
  drawings before that stay on a small wall. `src/logic/gallery.js` stores one character per target
  for the last seven plays of the day.

## 8. Test / operator hooks (URL parameters)

- `?auto=1` — a bot plays (hits every note at the exact beat, pumps 20 times). Used for demos and
  automated checks. `?auto=0.7` hits 70% of notes (deterministic).
- `?start=play` — skip ATTRACT (needs a prior gesture in real browsers; fine under automation).
- `?results=1` — jump straight to RESULTS with a simulated run.
- `?offset=<ms>` — audio latency compensation.
- `?mute=1` — no audio output; the clock falls back to `performance.now()`.
- `window.__CB` exposes `{ state, time, score, combo, gold, counts }` for automated checks.

## 9. The five checks this design must pass

1. **Controls need no explanation** — three small films without words (HOW), the demo behind the title, a start button
   that is itself a target, and four slow targets that say `WAIT` and `CLICK`.
2. **Repetition changes** — tap -> numbers -> gold in between -> a ball in the air -> two of them -> one giant ball that
   bursts -> everything twice as much worth.
3. **Success / failure is obvious** — colour, word, sound and motion differ for hit and miss.
4. **The song is heard all the way** — and the player is the one who plays it; the chorus arrives as
   the RUSH reward.
5. **The ending means something** — the hit marks assemble into "GG".

## 10. What the first person changed (2026-12-28)

### The first time: far too hard

The first person to play it, the entrant, understood the rules and said: far too hard, no fun at that level.
The numbers agree. In the old chart a target came every 0.2 to 0.4 s from BUILD on, in RUSH on average half a
screen height away from the one before, and was visible for only 0.6 s. That is a chart for people who play such
games every day.

Our simulations had asked the wrong question. In 200 runs for each of 18 cases they told us which rank a hit rate gets (50% of
the targets: C or D, 97%: S or A), and never which hit rate a person gets.

So the question became: what does somebody get who has never played this? A simulated person
answers it, with a hand that needs time to move (Fitts's law), eyes that need time to see, a sense of rhythm that is
off by some milliseconds, and the habit of clicking too early. 400 plays each:

| Simulated person | Targets hit, old chart | Targets hit now | Gold hit | Usual rank |
|---|---|---|---|---|
| never plays games | 2% | 91% | 2 | B |
| first time with this kind of game | 13% | 93% | 7 | B |
| average | 20% | 95% | 27 | A |
| plays shooters | 51% | 98% | 49 | S |
| very good | 93% | 100% | 72 | S |

These are models, not people: they are good for comparing two charts, not for predicting a visitor.

What changed: only half as many targets in the same parts of the song, 1.5 times as big, seen 1.6 s ahead; only the next one lit;
an early click counts; numbers at the pace of all the others instead of four in 1.6 s; the density of the old chart
is now the gold of section 4a.

A second look, by a reviewer who had not seen the making and played it as a visitor, found what the numbers could
not show: whoever rested the mouse for 12 s was sent back to the title, without a word and without the
score; `CLICK` came earlier than the ring asked for; gold looked as important as the next target; and after the last
shot nobody could tell whether it was over. All four are changed as described above.

### The second time: one part is monotonous

On the same day the entrant played the new version: it could be enjoyed now, but one part was monotonous. That was the middle
of the song, which was called TRACK then: for 19 seconds the cursor had to rest on an orb that glided along a wave. No click, no
decision, no change. The entrant had even held the button down, so the rule was not clear either.

So the orb is gone, and the crowd throws a beach ball (section 4b). The part keeps what was good about it, room to breathe
between two loud choruses. But now there is something to do on the beat, no new rule to learn, and it changes every six seconds.

The simulated people have played it, 400 times each. Now and then they click on the ball itself instead of the place on which it
comes down, the weakest one every second time, the best one every tenth time. On the giant ball they click 3.5 to 8 times a second.

| Simulated person | Balls hit | Clicks on the giant ball | It bursts | Chorus before it | Chorus after it |
|---|---|---|---|---|---|
| never plays games | 92% | 11 | always | 89% | 91% |
| first time with this kind of game | 97% | 14 | always | 91% | 92% |
| average | 98% | 17 | always | 92% | 94% |
| plays shooters | 99% | 21 | always | 96% | 98% |
| very good | 100% | 25 | always | 100% | 100% |

The other parts of the song are as easy as they were: for the same simulated people none of them differs by more than three
points in a hundred, for most of them by one at the most. The simulation also found two mistakes that no picture had shown:

- Fifteen balls are easy, and every hit made the player hotter. So everybody came out of this part as if any pace suited him, and
  after the burst the gold came for people who cannot keep up with it. The weakest person hit the third number only 43% of
  the time, the average one the target on beat 186 only 57%. Now the balls add no heat, and the least hit targets are
  about as safe as they were. The simulation had not shown this at first: the mean of the whole chorus looked fine, and
  a simulated person who waited for a ball never saw the gold that came up meanwhile. Both are mended.
- Who aims at the ball itself is always a little behind it. The weakest person hit 82% of the balls. With the room around the
  ball it is 92%.

The first bar of the last chorus belongs to the burst alone. Everybody is still hammering then, and a target two beats
after the burst would have to appear beside the giant ball while that is being pumped up. After this bar the ways are short, and gold
waits until the first numbers have come.

### A visitor who did not know the ball

On the evening of that day the new version was played by somebody who had not seen the making, as a visitor and as a judge. It was
an AI agent with a script for a hand, not a person. The balls explained themselves, and the giant one burst for every kind of player
it tried. But it found five things that no test had shown. All are mended, each with a test that fails without the mending:

| What the visitor saw | What is different now |
|---|---|
| Who double-clicks read `PERFECT` and `TOO EARLY` at once, on 13 of the 15 balls: the second click met the ball that was just flying off. | For 0.35 s after a hit the ball cannot be caught. It happens on none of them. |
| At 11 clicks a second the giant ball stopped answering 1.4 s before the burst. | `MAX!`, and every further click still does something. |
| Nobody could have the whole song. Even in a run without a mistake the melody stopped until the first click on the giant ball, and the bar on top showed a gap. In 2,000 simulated plays it was never whole there. | The last ball and the full ball carry it. It is whole in 1,974 of them: in every one in which the last ball was hit. |
| After the last shot the picture stood still for 5.6 s, the last two of them silent, and `FINISH!` came between two other texts. | The results come after 3.6 s, and `FINISH!` stands alone. |
| `TWO!` and its line lay on a target. | They stand above it. |

