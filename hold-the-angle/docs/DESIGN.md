# Hold the Angle — design spec

An 85-second crosshair-placement duel for an esports event booth. You watch the corners of a small
site; targets peek out; you shoot them with the mouse. You are not alone: the **ghost** of the
person who played just before you plays the same site next to you, and each peek is a race between
the two of you. When you finish, your run becomes the ghost that the next person in the queue has
to beat.

The skill it teaches is the one coaches call *holding an angle*: put the crosshair where the head
will be, before it is there. Flicking late always loses to a crosshair that was already waiting.

## 1. Hard constraints

- Static files. No build step, no dependencies, no network requests. Runs by double-clicking
  `index.html` (file://): classic `<script src>` tags only, no ES modules, no `fetch`.
- Mouse only (pointer events; touch works). No keyboard anywhere, no name entry.
- English UI. Original names, shapes and sounds only: no third-party names, logos, characters,
  maps or audio. All sound is synthesised with WebAudio at run time.
- A play lasts under 3 minutes (about 85 s). The machine resets itself and can run all day.
- The simulation is deterministic and runs on a fixed 60 Hz tick, independent of frame rate. All
  rules live in `js/core/` as pure code (no DOM) that also exports through `module.exports`, and
  is tested with `node --test`.

## 2. Flow

```
ATTRACT --click the start plate--> HOW (three small films) --click--> DUEL (5 rounds, ~85 s) --last peek--> DEBRIEF
HOW     --mouse not moved for 28 s--> ATTRACT
DUEL    --no pointer activity for 12 s--> ATTRACT (nothing saved)
DEBRIEF --click REMATCH (after 3 s)--> DUEL against the run that was just played
DEBRIEF --25 s--> ATTRACT
```

- **ATTRACT**: the site with the current ghost playing it alone (this is the tutorial: you see a
  crosshair wait at a corner, a target peek, a shot). Title, `CLICK TO CHALLENGE`, and who the
  ghost is (`GHOST OF PLAYER 012 · 2,340 PTS`). Today's top 5. Fullscreen icon. A `SECOND SCREEN`
  link opens `board.html`.
- **DUEL**: section 4.
- **DEBRIEF**: `YOU BEAT THE GHOST` / `THE GHOST HOLDS`, both totals, peeks won, best reaction,
  rank letter, the grouping card (section 6), today's top 5, the player's figure and the ghost on
  either side (3.6 s in, a run that takes over turns the figure into a ghost), and the hand-over line
  `YOUR RUN IS NOW THE GHOST — NEXT PLAYER FIGHTS YOU`.

## 3. The site (logical canvas 1600 x 900, floor at y = 760)

Side-on paper-theatre look: pale sky, flat ink-blue cover, one warm accent for you and one cool
accent for the ghost. Cover and the spots where a head can appear:

| Spot | Where | Head centre (x, y) | Emerges |
|---|---|---|---|
| `L-stand`, `L-crouch` | right edge of the left wall (x = 300) | (345, 520), (345, 640) | to the right |
| `P-left` stand / crouch | left edge of the pillar (x = 700) | (655, 520), (655, 640) | to the left |
| `P-right` stand / crouch | right edge of the pillar (x = 820) | (865, 520), (865, 640) | to the right |
| `crate` | top of the crate (x 1040-1200, top y = 650) | (1120, 605) | upward |
| `R-stand`, `R-crouch` | left edge of the right wall (x = 1340) | (1295, 520), (1295, 640) | to the left |
| `window` | window in the right wall | (1450, 330) | upward |

Head radius 34. The body is a capsule under the head (half-points zone).

## 4. A peek ("slot")

```
cue (footsteps behind the cover, 0.5-1.2 s) -> APPEAR -> exposed 0.75-1.3 s (runners 1.4-2 s) -> gone
```

- **Cue**: step ripples on the floor at the cover and synthesised steps. Tells *where*, never the
  height. You move the crosshair there and wait.
- **Appear**: the target slides out in 0.1 s. A click on the head = `HEAD` (100), on the body =
  `BODY` (50), plus a speed bonus of up to 100 (full at 0.2 s or faster, zero at the end of the
  exposure).
- **HELD**: if your crosshair was already inside the head zone at the moment the target appeared
  and you score a `HEAD`, you get +50, a short freeze frame, a bright ring and a different sound.
  This is the thing the game is about.
- **Escaped**: not hit before it slides back: 0.
- **Wild shot**: a click that hits nothing: -10 and the trigger locks for 0.25 s (no spamming).
- Kinds of slot: `peek` (above), `swing` (the target runs from the cover to the next one during the
  exposure; a waiting crosshair must be placed ahead of the cover, not on it), `friendly` (a
  team-mate with a hollow outline and a tick mark steps out; hold fire: +50 `DISCIPLINE`,
  shooting them costs 150).
- The ghost's crosshair (cool colour, dashed) does the same slot at the same time. Whoever scores
  more on the slot wins the peek: one pip on the duel bar.

### Rounds: the same click, a new question every round

| # | Banner | Slots | What is new |
|---|---|---|---|
| 1 | `HOLD THE ANGLE` | 4 peeks | Standing height only, long cue, long exposure |
| 2 | `HEAD HEIGHT` | 5 peeks | Crouch, crate and window: the height is the question |
| 3 | `CHECK YOUR FIRE` | 4 peeks + 2 friendlies | Do not shoot the team-mate |
| 4 | `WIDE SWING` | 2 peeks + 3 swings | Lead the runner. The first one shows how: ring, dashed line, `CLICK!` |
| 5 | `CLUTCH x2` | 4 peeks + 1 swing + 1 friendly | Short cue, short exposure, double points, neon night set |

Runners get faster one by one. Speed and lane belong to the slot, only the end they start from is drawn:

| Runner | Lane | Speed | In the open | Window for a crosshair that waits in the middle of the lane |
|---|---|---|---|---|
| round 4, first | left of the pillar | 4.5 px per tick (268 px/s) | 1.48 s | 0.25 s |
| round 4, second | right of the pillar | 5 (299 px/s) | 1.73 s | 0.23 s |
| round 4, third | left | 5.5 (328 px/s) | 1.23 s | 0.20 s |
| round 5 | right | 6 (358 px/s) | 1.45 s | 0.18 s |

For comparison, a head that peeks stays under a waiting crosshair for 0.78 s in round 4 and 0.63 s in round 5. A runner is
heard and seen as one: quicker steps that move up to the corner, and two arrows on the badge.

**Playtest, 2026-12-28.** The first person to play it said that the rules were clear and the level enjoyable, but the runners too
fast. They ran 517 to 860 px/s, and a waiting crosshair had 0.07 to 0.15 s. Since then they run at about half the speed, at the
same speed on both lanes, and the first one teaches: the ring stands in the middle of his lane, a dashed line shows
which way he runs, and `CLICK!` appears as soon as his head touches the ring. His head reaches the crosshair 0.18 s later and leaves
it after 0.42 s, so a hand that follows the word (0.2 to 0.4 s) hits. From the ring on the word stays above him while he is out.
A runner now counts as soon as half of his head is out, like a peek. Because the ticks of the runners changed, ghosts and boards stored before
that day are removed (`js/store.js`).

26 slots. The kinds per round are fixed; which spot, the cue length and the gap are drawn from a
seeded generator, new for every play. The ghost stays fair on a different layout because it is
recorded *relative to each target* (section 5).

## 5. The ghost

- While you play, the recorder stores for every slot your crosshair path relative to the target's
  head (mirrored so that "in front of the cover" is always +x), every shot, the reaction time, and
  the points you scored on that slot.
- When someone else plays, the path is re-anchored to wherever *their* target is. The ghost shows
  the same habits (early or late, tight or loose, falls for the friendly or not) and scores exactly
  the points it scored when it was recorded, unless it is having tea (below).
- Storage: `localStorage`, one compact string. Only the latest finished run of rank C or better is
  kept (a rank D run goes on the board but leaves the ghost alone, so the next player always has a
  real opponent); abandoned runs are never stored. A damaged or missing record falls back to the bundled `assets/default_ghost.js`
  (a hand-tuned "house" ghost: decent reactions, two peeks and the first runner get away; falls for one friendly).
- With `REMATCH` you fight the run you just made.
- **Tea time** (`js/core/tea.js`). A ghost that is far ahead gets bored: before rounds 2 to 5 it
  picks up a cup of tea if it leads by 50, 150 or 400 points, and then moves and shoots 14, 28 or 36
  ticks later (on a runner, who is out for longer, later in proportion). A shot that comes too late gets away; the others score what the later moment is worth.
  It is never hidden: the ghost holds the cup, says so, the bar reads `TEA TIME`, and the debrief
  counts the cups. It never drinks when the visitor leads, and the visitor's own points are untouched,
  so the leaderboard is not affected.

  Why: the house ghost was too strong for a first try. 400 simulated duels per row, against the house:

  | Visitor | Runners hit | Wins without tea | Wins with tea | Close finish (under 400 points) |
  |---|---|---|---|---|
  | first time with a mouse game | 56% | 0% | 32% | 0% -> 46% |
  | beginner | 66% | 1% | 40% | 5% -> 42% |
  | average | 75% | 21% | 54% | 38% -> 49% |
  | used to shooters | 86% | 80% | 85% | 39% -> 34% |
  | very good | 93% | 99% | 100% | 6% -> 5% |

  These visitors are models with a hit rate and a delay, not people. Before the playtest the same models hit 13%, 32%, 58%, 81%
  and 91% of the runners.

## 6. Score, rank, ending

- Total = sum of slots (round 5 doubled). Win = your total > the ghost's total.
- Rank letter from your share of the maximum possible score: S >= 0.80, A >= 0.65, B >= 0.50,
  C >= 0.30, else D (thresholds are checked by bot simulation in `tests/`).
- **Grouping card** (the ending): a paper target showing where your crosshair was, relative to the
  head, at the instant each target appeared: your 26 marks in the warm colour, the ghost's in the
  cool colour. A tight cluster in the bull means you held the angle; marks far out mean you were
  flicking. The marks land one by one. Caption: `WHERE YOUR CROSSHAIR WAS WAITING`.
- Then your figure turns into a ghost and says `NOW BEAT ME.`: you are the opponent now.
- Leaderboard: today's top 5 in `localStorage` (key contains the local date), player numbers
  instead of names. `board.html` shows the same board, the current ghost and the day's
  challenger / ghost win counts on a second window or screen of the same machine, and updates live
  without any network (storage events plus polling).

## 7. Feedback

- Your crosshair: warm orange plus sign with a gap. Ghost: cool blue, dashed, never hides targets. Both have a white rim, so they
  can be read on every set.
- **The ghost is the main character** (`js/core/rival.js`, `js/ghostart.js`). A sheet ghost with the
  headgear of the player it comes from (nine kinds, seven colours, chosen by the player number; the
  house ghost wears a top hat) floats beside its crosshair and holds it on a string. Moods: calm,
  smug (well ahead), worried (well behind), laugh, shock, angry, caught looking away. Lines are at
  most a few words, never repeat at once, and disappear before a target comes out. It stands on the
  cover side of the target and turns transparent near your crosshair.
- **Five stage sets** (`js/scenery.js`): 1 training yard, 2 old town, 3 docks, 4 snow, 5 neon night.
  Only the looks change; the cover rectangles are fixed, because the rules and all recorded ghosts
  depend on them. A new set is pulled across during the round banner and its covers rise from the
  floor. Each set is painted once into two cached layers.
- **Streaks**: three peeks won in a row or more are called out in big letters; draws do not break a
  streak.
- Hit: the target tears in two like paper, the word `HEAD` / `BODY` / `HELD!` and the points pop at the
  head. The faster shooter's colour flashes on the duel bar.
- Miss / escape: the target ducks back, the word `ESCAPED` in grey.
- Duel bar (top): 26 pips fill warm (you won the peek), cool (ghost), or grey (draw). Both totals.
- Sound (all synthesised): steps, shot, paper-fold hit, HELD chime, friendly-fire buzz, round
  sting, a low pulse that speeds up in CLUTCH, win / lose stingers.

## 8. Operator hooks (URL parameters)

- `?auto=1` a bot plays (perfect), `?auto=0.85` (85% of targets, human-like delay), `?auto=0`
  (no input at all, abandon rule switched off). Bot runs are not saved unless `&save=1`.
- `?start=duel` skip ATTRACT. `?debrief=1` jump to DEBRIEF with a simulated run.
- `?mute=1` no sound. `?seed=<n>` fixed layout. `?fast=<n>` run the simulation n times faster.
- `?reset=1` clear the stored ghost and board.
- `window.__HTA` = `{ scene, tick, round, slot, you, ghost, pips, rank, saved }`.

## 9. The five checks

1. **No explanation needed**: click-to-shoot; the attract screen shows the ghost doing it; three small films without words
   (`js/how.js`) come after the first click and wait for the next one; round 1
   is slow. The card says what to do (`AIM WHERE THE HEAD WILL BE. CLICK WHEN IT SHOWS.`), and the first two
   targets and the first runner show a `WAIT HERE` ring at the head position, then `CLICK!` when the head is there (a runner: when it touches the ring).
2. **Repetition changes**: five rounds, five questions (where, how high, should I, how far ahead,
   all of it fast).
3. **Success / failure is obvious**: per shot (word, fold, sound), per peek (pip), per run (banner).
4. **Something to listen to all the way**: steps are the information; the pulse carries the tension.
   The one-trick check (200 simulated duels each against the house ghost): doing nothing, clicking
   without aiming, and holding the right corner while clicking all the time never win once
   against a ghost without tea. Against tea, the first two still never win.
5. **The ending means something**: the grouping card is a picture of how you played, and the
   hand-over makes you part of the booth.
