Read `.junie/guidelines.md`, `docs/DESIGN.md` (the parts "Rules", "The finale", "The promise" and "Why the room can never become impossible") and `js/core.js` first. `tests/core.test.js` shows how the rules are driven.

You did not write this core. Act as its reviewer: **the screen makes promises to the player, try to break them.**

You own `tests/promises.test.js` (new) and `js/core.js`. Do not edit anything else, the rest is being worked on at the same time. Report defects elsewhere in your summary.

Write `tests/promises.test.js` with rooms that visitors could really build (start from `house()`, place traps with `survey` and `near`, make room with `makeRoom`; seeded generator inside the test). One test per promise:

1. **The number is what the click gets.** In the finale the player sees "5 IN REACH" (`aim`) and clicks. The strike that follows catches exactly that many, for all five kinds, for many places and moments, also for a click up to `GRACE` ticks late, and also when the trap's own body stands in somebody's way.
2. **Everybody can get in and out.** Whatever sixty visitors in a row place, there is a way from the start to the loot and one back, found by `nav` and then really walked with `follow` and `hit` step by step: the walking thief is never hit on it.
3. **Nobody gets stuck.** Steering with `follow` towards any point from any point, a thief never enters a solid body, never leaves the room and never comes to rest somewhere else while the way is free (two bodies side by side, a body in a corner, a body exactly between thief and light).
4. **The start and the loot are quiet.** No trap that may be placed can ever hit a thief who waits at the start or at the loot, at any tick, and none can be bumped into there.
5. **A trap counts each thief once, and every trap meets its eight.** Through 300 visitors with falls in any order: `kills` never exceeds `seen`, `e` never exceeds 8, `makeRoom` never sends away a visitor's trap that has not met its eight thieves unless every trap in the room is such a one, and the traps of the house go first.

If a promise is broken, find the cause, fix it in `js/core.js` with the smallest change that makes the promise true, and keep the test that would have caught it. Do not change sizes, speeds, prices or periods that decide the balance; if you think one of them is wrong, say so instead.

The new file has to finish in under 25 seconds, printing how many cases it tried. Run `node --test tests/promises.test.js` while you work and `node --test tests/core.test.js` once at the end.

Finish with: how many cases you tried per promise, every defect you found with its cause and your change, and what you could not check.
