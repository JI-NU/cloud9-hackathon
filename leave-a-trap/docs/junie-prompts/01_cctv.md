Read `.junie/guidelines.md` and `js/core.js` first (nothing else is needed; `docs/DESIGN.md` if a word is unclear).

Feature: **the museum's security camera.** People in the queue look at the second screen. From now on it replays the best falls of the day, like security footage: who fell into whose trap, the last three seconds of it, and one dry line about what went wrong. You build the pure module that records, judges and replays. The drawing and the screens are made by somebody else at the same time.

You own exactly these files: `js/cctv.js` (global `CCTV`) and `tests/cctv.test.js`. Read whatever you need, but do not edit anything else.

## Recording

```
rec = CCTV.recorder()
rec.start(from, to)      // a run begins at from and wants to get to `to`, both { x, y }
rec.note(x, y)           // once per step, 60 per second, also while the thief stands still
clip = rec.fall({
  id,                    // whole number, grows during the day
  v,                     // number of the thief
  own,                   // true: the trap belongs to this very person
  times,                 // how often this very trap got this thief before (0: first time)
  min,                   // minutes since midnight
  by,                    // index in traps: the one that did it
  traps: [{ k, x, y, n, t, r }]   // everything in the room (1 to 13). n: number of the owner, negative for the house. t: the tick
})                       // LT.hit gets for this trap at the moment of the fall. r: how fast its clock runs (1, slowed .6, asleep 0)
```

`fall` returns a plain object that survives `JSON.stringify`, at most 520 characters long as JSON: the last 180 steps of the run or fewer (use `LT.pack`, one point every `LT.STRIDE` steps, the place of the fall always included exactly as far as `LT.pack` can write it), the trap that did it first, then at most four others that can be seen in the picture, plus `why` and `w` (below). Nothing the caller passed in may be changed.

## Judging: what was funny about it

All that are true count. `why` is the first true one in this order, `w` is its value plus 3 for every other true one.

| why | value | true when |
|---|---|---|
| `own` | 100 | `own` |
| `close` | 90 | less than 130 from `to` |
| `dodge` | 80 | in the recorded time the thief was within reach of at least two other traps that are not asleep and got through (within reach: there is a tick of that trap's period at which `LT.hit` would be true for this place) |
| `waited` | 70 | stood still for at least 60 steps in a row (never more than 14 from where the wait began) and fell within 75 steps after setting off |
| `back` | 60 | had already got away from this trap and came back: the distance to it had grown by 70 or more after a closest point under 170, and then shrank again by 50 or more |
| `again` | 50 | `times > 0` |
| `quick` | 40 | fell within 100 steps after `start` |
| `plain` | 20 | always |

`CCTV.caption(clip)` returns the line, always the same one for the same clip, at most 34 characters, numbers filled in (whole seconds, counts as words up to TWELVE):

- own: `LEFT IT THERE. FORGOT ABOUT IT.` / `TESTED IT PERSONALLY.`
- close: `ONE STEP TO GO.` / `COULD ALREADY SMELL IT.`
- dodge: `DODGED TWO. MET THE THIRD.` (with the real numbers)
- waited: `WAITED 2 SECONDS. FOR THIS.`
- back: `WAS ALREADY PAST IT.` / `FORGOT SOMETHING. FOUND IT.`
- again: `SAME THIEF. SAME TRAP.` / `TRAP TWO, THIEF NIL.` (with the real number)
- quick: `THAT WAS QUICK.` / `1 SECOND. NEW RECORD?`
- plain: `IT LOOKED SAFE.` / `NOTHING TO SEE HERE.` / `THE PLAN HAD ONE FLAW.`

## The programme

- `CCTV.keep(list, clip)` returns a new list, newest first, at most `CCTV.KEEP` = 12. The new clip is always in it. At most two clips of the same thief and at most three with the same `why`. What has to go is the one with the lowest `w`, the older one if equal.
- `CCTV.next(list, shown)` returns the clip to show now, or `null` for an empty list. `shown` is an array of ids, the latest last. A clip newer than everything in `shown` comes first (the newest of them). Otherwise the one that has not been shown for the longest time; if several were never shown, the highest `w`.

## Replaying

- `CCTV.steps(clip)`: steps from the first recorded point to the fall.
- `CCTV.at(clip, u)`: the picture `u` steps after the first point (fractions allowed, negative counts as 0): `{ x, y, lx, ly, mv, down, ticks }`. `lx`, `ly`: direction of movement, length 1 or 0. `mv`: is moving. `down`: true from the fall on; the thief then stays where it happened. `ticks`: the tick of every trap of the clip, in its order. Before the fall it runs with `r`, and it goes on after the fall.
- `CCTV.view(clip)`: `{ x, y, w: 640, h: 360 }`, the part of the stage to show, inside x 0..1600 and y 330..900. The fall is at least 100 away from every edge of it where the stage allows, and as many recorded points as possible are inside.
- `CCTV.valid(x)`: is this a clip `fall` could have made? Never throws, whatever it gets.

**The queue must be able to believe the camera.** Property to defend: in 300 falls made with the real rules, the replay is true. At the fall `LT.hit(trap, Math.floor(tick), x, y, 3)` is true for the trap that did it. At no step before the fall does a trap in the picture that is awake hit the thief when `LT.hit` is asked with a pad of `-5`. Make the falls in the test with `LT.follow`, `LT.hit` and a seeded generator: thieves in rooms of 4 to 12 legal traps, who run towards the loot with detours, sometimes stand still, sometimes turn round, with clocks at 1 and at .6.

Print in the tests how often each `why` came up in those 300 falls, the longest JSON of a clip, and how many falls broke the property before and after whatever you had to do about it.

Finish with a short summary: those numbers, and every limit or rule you had to choose yourself.
