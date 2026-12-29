Read `.junie/guidelines.md`, `docs/DESIGN.md` (the parts "The timeout", "Rules" and "Points") and `js/core.js` first. `tests/core.test.js` shows how the rules are driven. `tests/any_line.test.js` already holds that every run ends and adds up, that looking changes nothing, that a copy goes on like the original, and that the crosses name everybody who will be lost. Do not repeat those.

You did not write this core. Act as its reviewer: **the screen makes promises to the player, try to break them.**

You own `tests/promises.test.js` (new) and `js/core.js`. Do not edit anything else, the rest is being worked on at the same time. Report defects elsewhere in your summary.

Write `tests/promises.test.js`: many of the fields in `js/fields.js`, all three rounds, a seeded generator inside the test. One test per promise:

1. **No free points.** Search for lines that earn far more than the plan the game teaches (round 1: a pair, round 2: two pairs beside the ball's lane, round 3: two pairs and HUNGRY with his donut): running in circles to meet guards again, waiting near the exit, using the big one to sweep the field, everybody through the guards on purpose. Points are `score(g)`. Report the best trick you find per round next to the taught plan. It is a defect only if it beats the taught plan by more than a quarter on most fields.
2. **The whistle never hurts.** Blow it (`listen`) at any moment of a run and draw nothing new: fewer players may be lost than without it, but never more. Count how often that is broken, find out why, and say whether the player could have known.
3. **A call can be answered.** The screen shouts `LEAD` ticks before somebody would be lost (`ahead`). From that moment, is there always a new line that brings this player home, or at least past this danger? Try what a coach would try: towards the nearest buddy, away to the emptier edge, straight on but later, the same for the buddy. Report the share per round, and which reason of loss is the hardest to answer.
4. **Points add up.** 100 for each one home, 20, 40, 60 ... for guards within one round, 200 and the time bonus only for a full squad, more for whoever is faster with the same result, and never less for one more player at home.

If a promise is broken, find the cause and fix it in `js/core.js` with the smallest change that makes the promise true, and keep the test that would have caught it. Do not change speeds, distances or times that decide the balance; if you think one of them is wrong, say so instead, and let the test hold what is true today with a comment.

The new file has to finish in under 25 seconds, printing how many games it played. Run `node --test tests/promises.test.js` while you work and `node --test tests/core.test.js` once at the end.

Finish with: how many games you tried per promise, every defect you found with its cause and your change, the best trick you found for promise 1 with its numbers, and what you could not check.
