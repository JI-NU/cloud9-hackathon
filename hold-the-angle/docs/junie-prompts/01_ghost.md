Read `docs/DESIGN.md` (sections 1, 4 and 5) and `.junie/guidelines.md` first.

Task: write the ghost core of the game, `js/core/ghost.js`, and its tests, `tests/ghost.test.js`. Touch only these two files (other files in this project are being written at the same time by someone else).

What it is for: while a person plays, their crosshair is recorded per slot (one target = one slot), relative to that slot's target. Later the recording is replayed against a different layout as the "ghost" opponent. It must be compact (it is stored in `localStorage` as one string), deterministic, and safe against damaged data.

Conventions
- Time is integer ticks (60 per second). Inside a slot, tick 0 is the start of the cue.
- `dx, dy` are the crosshair position minus the target's head centre, in logical pixels (the caller has already mirrored x). Clamp to -1600..1600 and round to integers.
- Shot outcomes: `'head' | 'body' | 'friendly' | 'wild'`.

API (attach to `HTA.Ghost` and `module.exports`, classic script, no dependencies)

```js
var rec = Ghost.createRecorder({ name: 'PLAYER 012', seed: 123 });
rec.beginSlot(index);                 // slots arrive in order 0,1,2,...
rec.sample(dx, dy);                   // called once per tick while the slot is active; keep every 2nd sample (ticks 0,2,4,...)
rec.shot(tick, outcome);              // tick is relative to the cue start
rec.endSlot({ points: 150, rt: 21, held: true, appear: 48, ax: 3, ay: -5 });
  // points: integer score for the slot (may be negative); rt: reaction in ticks from the appear tick, -1 if no scoring hit;
  // held: boolean; appear: tick (relative to cue start) at which the target appeared;
  // ax, ay: crosshair offset at the appear tick (used for the grouping card)
var ghost = rec.finish();             // { v: 1, name, seed, total, slots: [ { points, rt, held, appear, ax, ay, shots: [[tick, outcome], ...], path: [dx0, dy0, dx1, dy1, ...] } ] }
                                      // total = sum of points. A slot that was begun but not ended is dropped.

var text = Ghost.encode(ghost);       // compact string
var same = Ghost.decode(text);        // -> ghost, or null for anything invalid. Never throws.

var pl = Ghost.createPlayer(ghost);
pl.slotCount();
pl.info(index);                       // { points, rt, held, appear, ax, ay } or null if the ghost has no such slot
pl.at(index, tick);                   // { dx, dy } linearly interpolated between the stored samples (sample k belongs to tick 2k); clamps to the first / last sample; { dx: 0, dy: 0 } if the slot is missing or has no samples
pl.shots(index, fromTick, toTick);    // shots with fromTick <= tick < toTick, as [[tick, outcome], ...] in order
```

Encoding requirements
- A realistic run is 26 slots of 90-200 ticks each. `encode` of such a run must stay under 40,000 characters (store paths as deltas in a compact text form; do not store raw JSON number arrays for paths). Pick the format yourself and document it in a comment at the top of the file, with a version field so that the format can change later.
- `decode(encode(g))` must deep-equal `g` for every valid ghost.
- `decode` must return null (not throw) for: non-strings, empty string, truncated text, wrong version, more than 64 slots, a path longer than 2,000 samples, non-finite or out-of-range numbers, unknown shot outcomes, a name longer than 24 characters, and a `total` that does not equal the sum of slot points.
- No `Date`, no `Math.random`, no globals other than `HTA`.

Tests (`node --test tests/`)
- Round trip on a hand-made ghost and on 200 pseudo-random ghosts from a small seeded generator inside the test (including negative points, empty paths, slots without shots).
- Size limit on a realistic 26-slot run of smooth mouse-like paths.
- Recorder keeps every 2nd sample, clamps and rounds, drops an unfinished slot, computes total.
- Player interpolation (odd ticks are the mean of neighbours), clamping at both ends, missing slots, `shots` window boundaries.
- Rejection cases listed above, plus a fuzz test: flip, delete or insert characters at 500 seeded positions of a valid string; `decode` must never throw and must return either null or a ghost that passes the same validation.
- Determinism: recording the same input twice gives identical strings.

Finish with a short summary: the format you chose and why, the size you measured for the realistic run, anything you were unsure about.
