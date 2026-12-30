# Junie at work: 02_promises

25 December 2026, 08:00:30 to 08:13:52 (Japan time). The prompt: [02_promises.md](../junie-prompts/02_promises.md)  
Model: claude-sonnet-5-6, with small side jobs for claude-haiku-5-5. 1.76 million tokens, 1.51 US dollars.

This is the record that Junie CLI kept of its run, put in order by a script. The words, the numbers and the times are untouched.

- A time in a heading is the moment at which Junie had decided on a step. The results came seconds or minutes later.
- **On the screen** is what Junie told us while it worked. **Notes** are what it writes down for itself while it thinks.
- *Terminal:* is the one-sentence summary that the terminal prints after a step. A small side model writes these, and they are not always right.
- A ☞ marks a passage that [AI_SHOWCASE.md](../../AI_SHOWCASE.md) links to. These marks are ours.
- Junie often writes the same thought down several times. We left that as it was.
- Left out are the contents of the files that it opened and wrote, what the terminal said about opened files, and remarks about the form of its own messages.
- `[...]` marks a cut in a long command or a long output. The paths and the user name of our computer are replaced.

## 08:00:34

- opened `.junie/guidelines.md`
- opened `docs/DESIGN.md`
- opened `js/core.js`
- opened `tests/core.test.js`

## 08:00:38

**On the screen**

> I'm reading the remaining supporting files to see how the core is used, so I can trace how aim, strike, and where feed into the finale and check that the click really produces the number it promises.

**Notes**

> I'm going to read the remaining supporting files, walks.js, names.js, and store.js, plus app.js, to see how the core gets used. These are read-only, so any defects I find I'll note separately. Next I want to trace how aim, strike, and where feed into the finale, since that's what backs the promise that the number is what the click gets.

```sh
$ wc -l js/*.js tests/*.js && node --version && git status --short | head -30
```

```
   445 js/app.js
   204 js/art.js
    73 js/board.js
   327 js/cctv.js
   220 js/core.js
    28 js/gags.js
    14 js/names.js
    70 js/sample.js
    39 js/sfx.js
    50 js/store.js
    71 js/tv.js
    16 js/walks.js
   297 tests/cctv.test.js
   136 tests/core.test.js
    43 tests/day.test.js
   109 tests/smoke.test.js
  2142 total
v20.19.1
fatal: not a git repository (or any of the parent directories): .git
```

*Terminal:* The bash command ran successfully and reported line counts for the JavaScript source and test files (2,142 lines total) and Node.js version v20.19.1, but the directory is not a git repository, so no git status was available.

- searched `js` for `\b(T|LT)\.(aim|strike|crowd|where|last|peak|makeRoom|follow|nav|planner|survey|legal|fair|zone|passers|struck|meet|caugh`

## 08:00:43

- opened `js/app.js`
- opened `js/store.js`
- opened `js/walks.js`

## 08:05:32

**Notes**

> I'm taking the first promise on its own: the number the player sees should be the number the click actually uses. The `aim` function picks the best strike in a window just before the click time, and `pull` then sets the click's timing and due point from that same aimed time.
>
> I'm checking whether the click reproduces the aimed strike: `aim` and the click both run `strike` with the same integer tick, so the count should match, and `pull` caps `z.t` at the aimed time so a later `at` leaves the timing unchanged.
>
> I'm checking the `seen` cache next: it's keyed only by tick and stores the try-mode strike count, which doesn't depend on `g.hit`, so it stays valid even after a pull with no catches resets the trap. I'm also confirming that `where` depends only on the body position and `them`, so the cached values hold.
>
> I'm checking the clamping edge case: near the top or bottom, `clampY` can push a body-blocked position back into the body itself, so a cannon near the top edge would land inside the walker's footprint. Since `aim` and the click both go through the same `where` and `strike` functions, the two still agree, and the gap is only in how the position looks on screen.
>
> I'm checking whether the thief can end up inside a solid body near the top or bottom edge: the clamp at the wall can push the position back into the body, and the gap between the body and the wall is smaller than the body's radius. That would break the promise that a thief never enters a solid body, so I need to fix it. I'm also wondering whether `where` in the finale has the same problem when it pushes bodies.
>
> I'm checking whether the body-blocked positions near the top and bottom walls could drop a runner inside a solid body. Laser timing is the other thing left to verify, and I'm working through how its tick is derived from the shot.
>
> I'm checking the laser timing next: its tick comes from the shot's offset plus the speed times the steps, wrapped by the phase, and the phase is rounded from the position. Since the traps sit on whole-number grid points, that rounding shouldn't cause any mismatch. I'm also making sure the spinner's fixed timing is deterministic too.
>
> I'm checking whether runners caught at the end of their route get revived correctly: `pull` sets `free` back to false for any runner already hit, so a strike that lands at or after `g.hit` gags them as intended. Since only one catching strike can happen before the trap resets, the logic holds.
>
> I'm checking whether `reach()` can return a stale number: it only recomputes when the aimed key changes, but after an empty pull `z.t` drops back to `at`, so `ready()` stays false until the reset window passes and the cached value won't be used in the meantime.
>
> I'm confirming that the number on screen and the click both come from the same `aim` then `strike` computation at the same tick, and nothing in `strike` or `where` changes `g.hit` or the body positions between them, so they match. I'm also checking the `since` bound: after an empty strike, `ready()` won't turn true until the reset window passes, so `aim` never looks before that point.
>
> I'm checking the auto-pull next, since `z.last` is meant to stop the clock from running past the final runner. A click that lands just after `z.end` won't count, so the number on screen should read NOBODY! in that window too.
>
> I'm checking whether the auto-pull can fire at all: `pull` needs the clock to be before the end of the zone, but `last()` can return exactly the final runner's end tick, so the check would never pass. That would mean the trap never goes off by itself at that point.
>
> I'm checking whether the walk's end lands inside the trap's zone, and it doesn't: the walks finish near the loot, far to the right of where the last trap can reach. So the automatic pull at the end of the route has nothing to strike, and the clock doesn't run past the final runner.
>
> I'm checking the `since` bound and the auto-pull at the end of the zone: the pull should fire at the last strike tick without being skipped by a frame jump, and since the final runner is far from the zone's end, the arithmetic holds.
>
> I'm checking whether the integer-tick cache in `aim` and the trailing-edge clamp on `z.t` could ever let the number and the click diverge, and I'm confirming that `strike` doesn't mutate `g.hit` in between, so they stay in step.
>
> I'm checking how `where` computes the position for drawing versus how `strike` does it, to make sure the body positions match between what's shown and what the click uses.
>
> I'm checking the body-position wording in the drawn crowd against the strike path: runners still waiting at the door aren't catchable, since the strike only starts counting from their departure tick, and the trap zone doesn't reach that far.
>
> I'm now looking at whether the "7 OF 8 RAN THROUGH HERE" count can disagree with the click, since `passers` computes its zone from the raw walk points rather than the body-pushed positions. For the cannon the ball's path starts left of the body and its reach overlaps the body's radius, so that part looks fine, and I'm still working through the laser's zone.
>
> I'm checking whether `passers` can miss a runner that the strike actually catches: it samples the walk every 4 ticks, about 20px apart, while `strike` steps through every tick. The laser's zone is only about 50px wide, so a sparse sample could skip a corner. I'm also confirming that the zone's integer ticks match the ones `strike` evaluates, which they do.
>
> <a name="ran-through"></a>☞ I'm checking whether the on-screen "7 OF 8 RAN THROUGH HERE" count can miss a runner that the click actually catches, since it samples the walk coarsely. That's a separate promise from the one I'm testing, so I'll note it as an observation. I'm also looking at whether `where()` jumps a runner sharply when the body pushes it across its center line, which would make the position discontinuous but still identical for both the number and the click.
>
> I'm confirming the auto-pull at the end of the route also holds: the last runner's end tick is far enough from the zone's edge that the clock can't jump past it, and `aim` caches its results per tick, so reusing them across different `since` bounds doesn't change the answer.
>
> I'm checking the auto-pull against the shown number: when the clock reaches the last runner's tick, the trap fires there and may catch only one runner, even though a few ticks earlier the number on screen showed a better strike within the grace window. That would mean a click slightly late gets the auto-pull's result instead of the number promised.
>
> I'm now checking whether the auto-pull at the last runner's tick cuts short the grace window, so a click a few ticks after the best moment would get the auto-pull's weaker result instead of the number that was shown.
>
> I'm working out whether a fix in `last()` could keep the auto-pull from taking a weaker strike than the number on screen. One option is to pick a tick where the strike count is at least as high as everything in the grace window before it, but a count that only falls after a peak would never qualify, so that doesn't fully settle it.
>
> I'm now weighing whether the auto-pull at the last runner's tick could undercut a click that comes just after it. If someone is still inside the grace window when the trap fires on its own, they'd get that weaker strike instead of the number shown earlier. That breaks the promise, but only in a narrow case where the best moment came before the final runner and the click lands after it.
>
> I'm weighing whether the auto-pull at the last tick could undercut the number that was shown a moment earlier, since the grace window before the final runner can carry a stronger strike than the one at that last tick. I'm now checking how much of a gap there is by measuring the strike count just before the end against the count the auto-pull would take.
>
> I'm checking whether the auto-pull at the last runner's tick can fire before a player's late click, leaving them with a weaker strike than the number they saw. <a name="late-click"></a>☞ I'll measure how often that gap actually shows up before deciding whether it's a core fix or an app.js ordering issue.
>
> I'm now turning to the second promise: that a path from start to loot and back always exists, and that a walking thief is never hit along it. I'm checking whether the planner's safety test, which only looks at the endpoints of each step, could approve a route whose in-between positions get caught.
>
> I'm following the thread about whether a saved route found from time zero still holds at other times, and I'm noting that the start is quiet, so a thief can wait there until the route's timing lines up.
>
> I'm working through the grid layout now: the walkable cells run from y 406 to 866 in steps of 20px, with a little spare room above, and the goal sits at x 1490, so a path from the start can reach it. Since the nav uses 4-neighbor moves and each step is 20px at speed 5, the walker covers one cell in exactly four ticks. I still need to check how the first move from the starting point lines up if the start isn't on a cell.
>
> I'm checking that the walk's safety holds between the sampled positions, not just at the cell centers. The padding around solid bodies is eight pixels, and the gap between neighboring cells is twenty, so the nearest point on the straight segment still clears the body's limit, roughly 48 against 41 for the player and 56 against 49 for the cannon.
>
> I'm checking whether the walk itself stays clear of the bodies between the sampled cell centers, since a point partway along a step sits up to 10px from the nearest cell. I'm testing whether the eight-pixel padding around solid bodies still covers that in-between offset.
>
> I'm checking the midpoint between two neighboring cells: the walker sits about 10px from each, and for a circular body the padding still keeps it clear. For the rectangular hazards I still need to confirm that stepping between two safe cells never passes through the box's corner.
>
> I'm checking whether the thief's walk holds between the sampled ticks, since the cannonballs and spinner are only checked at integer ticks, and the walk is only sampled there too, so that part looks consistent. I'm still working through how the game's own loop steps the walker when it runs the found path.
>
> I'm checking the planner's memory of saved routes: a route found while the base room plus one obstacle was present should still be safe once another obstacle is added, since it avoids the room as a whole. I'm also noticing that the safety check for stored routes looks only at the start and end of each step, not the positions in between, and that start-of-route timing is assumed to be zero.
>
> I'm checking the remaining pieces of the path search: whether the goal cell itself has to pass the safety test, and whether the search can end at the start when the thief is already there. I'm also confirming that waiting in place is one of the allowed moves and that the grid edges are handled correctly.
>
> I'm checking whether the planner can ever leave a room with no route: the placement path only accepts spots the planner has already cleared, so I'm now tracing where a spot could slip through without that check.
>
> I'm checking that removing a trap can never block a route, since it only takes bodies and hits away, and I'm also confirming that the room the planner builds on is the same one the store ends up with after a finish.
>
> I'm checking whether the pity slowdown breaks the path: the traps in the room slow to 0.6 speed after three falls, while the player's own trap keeps full speed, so their timings stop lining up with the route planned at normal speed.
>
> I'm checking whether the pity slowdown breaks the path guarantee: the room's traps drop to 0.6 speed after three falls while the player's own trap keeps full speed, so the planned timings no longer line up, and a thief can't count on the same windows.
>
> I'm checking whether the trap slowdown breaks the path guarantee: if every trap slows uniformly, a thief can still wait out any timing, but the player's own trap stays at full speed, so the relative phases shift and the planned windows no longer hold.
>
> I'm checking whether the planner's cached maps stay correct across time: the cache is keyed by the clock modulo the cycle length, and since the trap periods divide that cycle evenly, reusing a map at the same key should be safe.
>
> I'm checking the collision reach for the rotating blade and saw: the bounding box around each body is padded by its own extent plus the body radius and slack, so any cell that could touch the body falls inside the box. I still need to confirm that the spinner's arm length plus its body padding covers the same box.
>
> I'm checking the cannon's reach on the left and right: the balls can sit anywhere from the cannon's firing point out to just short of the player's side, and the padded bounding box covers that span plus the solid body's radius.
>
> I'm checking the cannon's ball reach once more: the balls span from a fixed offset left of the cannon out to just short of its right side, and the padded box around it still covers that range with the body's radius included.
>
> I'm checking the cannon's ball span against the cell grid and the pad, and it still holds. The deadly-cell map skips cells already marked solid and tests the rest against the hit windows for the next few ticks, so the planner's route-following looks consistent.
>
> I'm going through the walker's path search and the planner's room-building, checking the goal test, the start handling, and whether adding a visitor to a room of up to twelve still leaves enough space for the survey's spare room.
>
> I'm confirming that the walker's path holds at full trap speed: each step is checked at both its start and end cell across the ticks it covers, which matches how the navigation search builds the route. The goal cell is quiet once reached, so that part is settled too. Whether the way back still works once the room traps have slowed, while the player's own trap runs at full speed, is still an open question I haven't checked.
>
> I'm checking that the walker can wait at the goal cell, which is quiet, until the right tick. The wait fits the timer: up to about 600 ticks of waiting plus 600 for the path stays well within the 2100-tick limit. The grid used for navigation only covers y from 406 up, so the start area is consistent with that.
>
> I'm now testing the third promise, that nobody gets stuck: the follow-steering rule moves the thief toward the target and then pushes it radially out of any solid body it touches. The case I'm worried about is a body sitting exactly between the thief and the light, where the pushes would line up along one axis and pin the thief in place forever.
>
> I'm now pressing on the third promise with a specific case: a body sitting dead center between the thief and the light. <a name="pinned"></a>☞ The thief would step toward the light, get pushed straight back out along the same line, and end up pinned there forever, even though the way around is open. A body near the top wall is another trouble spot, since pushing the thief out of it can drive it into the wall, and the gap above is too narrow to slip through.
>
> I'm checking the two-body case now: with a gap of 100 between trap centers, the expanded circles of a cannon and a laser leave a 10px window a point can pass through, but the cannon alone with its own radius would nearly touch the next body, so pushing out of one could drive the thief into another.
>
> I'm checking whether pushing the thief out of one body could shove it into a neighbor: the pushed point sits just outside the first body's edge, and with the legal spacing of at least 100 between trap centers, that point stays clear of the second body. The margin holds for the cannon and laser pairs, so the only remaining question is whether the house layouts keep that same spacing.
>
> I'm checking the clamp on y after a push, since a clamped position could land back inside a body, and I'm noting that the x range of the bodies sits well clear of the side walls.
>
> I'm checking whether two bodies stacked near the top wall form a barrier, leaving a pocket the thief could get stuck in even though the way around below is open.
>
> I'm now looking at whether a steering controller can avoid getting stuck in concave pockets formed by several bodies. A wall of lasers from y=411 down to about 811 leaves a 14px gap at the bottom, so the way around is open, yet a thief steering straight toward a point on the far side could settle into the hollow between two circles. That would mean steering alone can't guarantee the promise, and it would take path-finding to handle it.
>
> I'm weighing whether "the way is free" means only the straight line to the light, or any route around the bodies. The examples suggest the second: a body sitting right between thief and light should still let the thief go around it. Two bodies placed side by side, about 100 apart, would leave a gap the thief can pass through, so that case seems workable too.
>
> I'm checking whether the thief could get stuck with its push-out direction opposing its movement, which happens when the target, the thief, and a body's center line up. A wall close to the body could also push the thief back into it.
>
> I'm noticing that a body pressed against the top wall can create a pocket with the wall itself, since pushing the thief out of it could drive the thief into the wall. Two bodies placed side by side never leave a concave pocket between them, because their expanded circles don't overlap, so any trouble is limited to a body meeting the wall.
>
> I'm working out what a thief should do when a body sits in its way: it should slide around the body on the side toward its target, and switch sides if the wall blocks that one. The pockets that could trap it only form where a body meets a wall, since bodies spaced 100 apart never leave a concave gap between themselves. I'm now asking what condition would make the thief stop for good.
>
> I'm working out how the thief should slide around a body that blocks its path: it follows the tangent on the side nearest its target, and if a wall is in the way it takes the other side. I'm checking the case where the body sits head-on between thief and target, where the side has to be picked by room to move, and how the thief avoids oscillating near a wall.
>
> I'm settling the walled case: when a body nearly touches the top wall, the thief has to go around underneath, so it keeps the same downward side as it rounds the body. Once it clears the circle, a straight path to the target may cut back across the body, and then it should slide along the lower side again, rotating toward the target through the bottom.
>
> I'm settling the follow step: the thief first tries to move straight toward the light, clamped to the walls. If that spot lands inside a body, it slides along that body's edge, taking the shorter way around, with ties broken toward the middle of the room.
>
> I'm now asking when the straight step toward the target would not land inside a body, since that's the case where no sliding is needed. If the target lies on the same ray beyond the thief, the thief just moves straight away from the body, so only the angle-matching cases need the sliding rule.
>
> I'm checking whether the straight step can re-enter a body once the target is visible: from a boundary point where the target lies outside the tangent, the ray moves away from the center and never loops back. I'm also checking the clamp on y, since a target above the wall could pull the straight step into a wall-hugging position.
>
> I'm checking whether clamping the target first fixes this: with an unclamped target above the wall, the thief drifts along the wall at reduced speed and only slowly converges on the target's x, so I'd rather clamp the target to the room before computing anything.
>
> I'm keeping the existing speed along walls when the mouse sits above the floor, so only the body handling uses the clamped target for its angle.
>
> I'm checking how the thief should slide along a body when the target sits above the wall: the clamped target sets the free arc's end, so the thief heads toward that point. Moving upward into the body triggers the slide, and once it has passed the body the straight path takes over again. The open question is whether that alternation can oscillate near the wall.
>
> I'm checking whether clamping the target first would cause the thief to oscillate: a straight step toward the unclamped target could enter a body while a slide toward the clamped target pulls the other way. I'm weighing whether to use the clamped target for the slide whenever the straight step collides, so both rules agree.
>
> I'm checking the fallback for when the straight step toward the clamped target also lands inside a body: if that happens, the thief slides instead, and a point directly on the circle with matching angle is safe because moving radially outward is always free.
>
> I'm working out the free arc around a walled body: the thief has to go around underneath, and the arc's endpoints are set by where the circle meets the top wall, so I'm parameterizing it by angle.
>
> I'm working out the free arc by measuring angles from the bottom of the circle: the thief can move along it as long as it stays within a set half-width, and once the target's angle falls past that edge, the straight path along the wall takes over.
>
> I'm handling the case where a body sits off the wall: the thief picks a sliding direction from the angle to its target, taking the shorter way around, and if the target sits directly opposite, it breaks the tie toward the middle of the room. I'm also noting that a body near a wall has to keep the sliding direction it already chose, so the thief doesn't flip sides and oscillate.
>
> I'm checking whether two bodies sitting close together could trap the thief, and I'm confirming that the gap between bodies still leaves room for the slide to clear the other circle.
>
> I'm checking the narrow gap between two walled bodies: a 2px slot runs from below up to the wall, and above it there's a small free pocket. I'm working out whether the thief could reach a target in that pocket by steering straight up through the slot, or whether it would have to approach from the side.
>
> I'm checking how the thief gets around two walled bodies when the target sits in the small pocket between them. The thief can reach the pocket by sliding under the first body to the slot, and the second body stays clear of the path.
>
> I'm working through the case where the thief slides on one body's boundary and then hits another body, since that could bounce it back and forth between the two. I'm checking whether a target sitting in the 2px slot between two walled bodies would make it oscillate, and how the tangent at the slot entrance affects the slide direction.
>
> I'm now testing whether the thief actually converges in practice: I'd run random rooms with random start and target points for a fixed number of ticks and check that it reaches the clamped target, since a maze of stacked bodies could still trap it.
>
> I'm checking whether the thief's sliding around a body and toward the target can actually get it through a gap. The worry is a stack of disjoint bodies with small gaps: if the thief hits one, it slides around toward the shorter side, and I want to know if that always leads it through the opening rather than back and forth. I'm also asking whether the distance to the target keeps shrinking the whole way, since that's what would guarantee it doesn't loop.
>
> I'm seeing that straight steps always shrink the distance to the target, and sliding along a full circle toward the target's angle shrinks it too, so the thief can't cycle. It only stops when the target is inside a body or the straight step is already free. With walled bodies I still need to work out the free arc's parameterization.
>
> I'm checking whether the thief can get trapped on the long way around a walled body: if the target lies on the far side of the blocked arc, the distance to it may grow before it shrinks, so the monotonic argument no longer holds. I'm asking whether it could leave the walled body early, or bounce back to it after sliding around another body.
>
> I'm checking whether the thief can still reach a target in the pocket from the side when it has to go under the walled body first. Going the long way round, its distance to the target can grow before it shrinks, so the monotonic argument only holds once it is close enough to see the target. It seems to stay clear of the other body on the way.
>
> I'm checking whether the thief could loop back into the first walled body after deflecting around the second one, since the straight line to the target might cross it again. I'm also noting that a target just beside a walled body near the top wall should be fine, but a target inside a walled body would rest at the nearest point on the free arc rather than reach it.
>
> I'm checking the step size next: a chord over an angle of s/R is never longer than s, so the thief can't exceed its speed limit. The earlier version only moved the tangential part of the motion, so sliding at full speed along the circle is a change in behavior I still need to account for.
>
> I'm settling on the smallest change: keep the radial push-out wherever it already makes progress, and only step in for the head-on case and the walled-body case where it stalls.
>
> I'm weighing a tangential step of fixed length along the circle against the existing radial push-out, since the slide speed otherwise drops to nearly nothing near a head-on contact. The open question is what minimum per-tick angle keeps the slide from stalling without changing the speed in any other case.
>
> I'm now working out how to change the push-out so the thief keeps its current sliding speed where it already works. I'm planning to keep the radial projection for the normal case and only take an explicit tangential step, with the direction chosen by the wall and the blocked arc, when the projection would stall or cross a wall.
>
> I'm planning a tangential step with a minimum angle per tick, so the slide keeps moving instead of stalling near a head-on contact. The radial push-out stays as it is whenever it already moves the thief the right way and fast enough. Only when it doesn't do I take the step in the chosen direction, and if the remaining angle is smaller than that minimum I go straight to the target angle.
>
> I'm settling the slide rule: the thief keeps the radial push-out wherever it already moves it the right way and fast enough, and only when that projection would stall or re-enter a walled body does it take an explicit step, capped at the remaining angle to the target.
>
> I'm settling on a minimum angular step per tick so the slide never stalls: the radial projection stays when it already rotates the thief the right way and fast enough, and otherwise the step is at least MIN/R in the chosen direction, capped at the remaining angle to the target. For unwalled bodies this leaves the existing behavior intact, and the distance to the target still shrinks, so convergence holds. I still need to pick the value of MIN and check what happens with walled bodies going the long way round.
>
> I'm weighing a fixed minimum of about 2px per tick for forced slides, so head-on and walled cases don't crawl, while ordinary oblique slides keep the radial projection speed.
>
> I'm working out whether the straight step can still be trusted near a walled body: if the step doesn't hit the circle, the thief is just moving normally, but if its heading points back toward the wall side, it could slip back into the blocked arc.
>
> I'm checking the blocked arc on a walled body: the shortest angle between thief and target only passes through the wall when both sit near the arc's ends, and for the cannon at this height the arc spans about 118 degrees.
>
> I'm checking the wall case for a less-walled body: when the blocked arc is tiny and the thief and target sit on opposite sides of the top, the straight step can push the clamped point back inside the circle, so the slide would go the long way and might oscillate.
>
> I'm considering a fix for the walled-body oscillation: when the short way around is blocked by the wall, force the thief to slide along the free arc even if the straight step doesn't collide. I'm checking which side of the body the clamped target sits on, left or right, to decide the direction.
>
> I'm considering treating a walled body as extending down to the wall, so the blocked region is the circle plus the strip between it and the top, which would stop the thief from sliding the long way round.
>
> I'm checking the corner case between the circle and the wall: the thief moving from one corner to the other would collide with the circle and slide down its free arc, and then head toward the target again, so it shouldn't oscillate there. The open concern is a boundary point where the straight step is clear yet the short way round is blocked by the wall.
>
> I'm working out the blocked arc for the walled case: with the wall at height h below the center, the blocked arc is 2·acos(h/R) wide. If the thief and target sit on opposite sides of it, the short way round is blocked, and I need a visibility test against that arc rather than a plain angle check.
>
> I'm testing whether the visibility check can still go wrong on a walled body: the target sits on the far side of the blocked arc, so the angle between the two points has to clear the blocked width plus the tangent limit. With the wall at height h and radius R, the blocked arc half-width is acos(h/R), and I'm comparing that against acos(R/D) for the target's distance D.
>
> I'm checking whether the visibility test can ever point through the wall: since the target's angle from the body's center is at least as wide as the blocked arc's edge, the sum of those angles always exceeds the tangent limit, so the straight step can't loop back through the wall.
>
> I'm checking whether the slide can oscillate near a walled body: the straight step can clip the circle only slightly if the heading is nearly tangent, and the margin in the visibility test could be tiny when the body barely touches the wall, so a small back-and-forth might still occur in that narrow case.
>
> I'm checking where the walled rows of the grid fall: the top and bottom rows sit about 25px from the wall, so their blocked arcs are wide, while the middle rows are too far from the wall to count as walled.
>
> I'm checking the case where the target's unclamped position is far above a walled body while the thief sits at the wall corner on the other side. The clamped target lands inside the circle, on the left side of the blocked arc, so the slide angle should be forced to the left to keep the thief from being pushed away.
>
> I'm checking the moves near a walled body: a straight step from the corner toward the target clamps to the left, stays outside the circle, and then collides and slides under the body to the left end. Heading up from below or from the left side also collides, so the slide keeps going the right way.
>
> I'm checking the left end of the arc: once the thief reaches it, the clamped target sits inside the body, so each straight step collides and the slide leaves it in place. That makes the left end a stable resting point, which is the nearest reachable spot.
>
> I'm handling the head-on case for an unwalled body: if the angular gap to the target is nearly a half-turn, I pick the slide direction that moves the thief's height toward the target's height, defaulting to the positive sense when the thief sits directly above or below the center. A full half-turn of slide is enough, and the next step won't see the gap that large because the thief will already have moved a few pixels.
>
> I'm checking the head-on case for an unwalled body: if the thief and target are nearly opposite across the center, the slide direction is picked from the sign of the target's height relative to the center, and a threshold well below the per-step angle keeps the choice from flipping back and forth.
>
> I'm checking where the runner ends up once the clamp is applied: in `where()`, the y coordinate is pushed back to the boundary of the body, so a walled runner stays inside it and the x extent is unaffected since the bodies sit well away from the room edges.
>
> I'm applying the same fix to the finale runners, since they walk on screen and could end up clamped inside a walled body. If the side they'd normally step toward is past the wall, I'd send them around the other way instead, and the same rule would hold in the strike count, so aim and strike stay consistent.
>
> I'm considering a walled body: rather than clamping the runner back inside it, I'd route them to whichever side is open. If the top of the body is too close to the top wall, they go below, and if the bottom is too close to the bottom wall, they go above, so the sideways move never jumps across the body.
>
> I'm weighing a smooth transition for the walled runner: pushing it to the open side means an instant jump of about 50px when it first touches the body. That jump looks inherent to a vertical push-out, so I'm accepting it rather than trying to smooth it.
>
> I'm weighing a simpler fix for runners near a walled body: <a name="open-side"></a>☞ rather than pushing them back inside it, I'd send them to the open side, accepting a visible jump as they first touch the body. That jump already happens in the current code when a runner crosses the body's center line, so it isn't a new kind of artifact. I'm treating it as a one-line change that keeps runners out of solid bodies, though I'm not sure it counts as one of the listed promises.
>
> I'm now checking promise 4, that the start and the loot stay quiet: a trap placed anywhere in the legal range can't reach a thief waiting at the start or the loot. The saw's reach stays clear of them, and the cannon's balls stop short of the start with room to spare.
>
> I'm checking the start and loot for promise 4: the thief waits exactly at the start point, or at the loot within reach, and a cannon ball stops at x=181 while the start sits at x=110, so a distance of 105 keeps them apart. I'm also noting that the finale's cannon shot moves from the runner's x minus 40.
>
> I'm checking the finale's cannon strike against a thief waiting at the door: its shot can sweep far to the left, so a runner who has just started could be caught near the start. The promise only covers traps placed in the legal range hitting a waiting thief, so I need to see whether a pulled strike is part of that.
>
> I'm checking whether a strike from a pulled cannon can reach a thief waiting at the start: at x=400 the shot sweeps left to about x=108, which lands right on the start point, so that needs a closer look.
>
> I'm checking whether a pulled cannon strike can catch a thief waiting at the start, and it can't: runners only become strikeable from their start tick onward, so anyone still standing at the door is safe. The cannon ball's sweep is long, but it covers a fixed distance, so it doesn't change that.
>
> I'm checking the last part of promise 4: a thief waiting at the loot can be anywhere within 45 of the goal, so the trap reach there stays at x ≤ 1284, which keeps clear. Around the start, the cannon ball's nearest center is x=215, so the hit radius of 34 reaches only to about x=181, short of the start zone. The saw at y up to 841 is far from the start at y=626, so it's clear there too, and promise 4 holds.
>
> I'm now checking promise 5 about the trap-meeting counter: a caught thief appends a mark to a trap's history string, which stays at eight characters. A trap counts as having met its eight only when that string is full of marks, and the kill check looks only at the newest entry, so a thief can't be counted twice.
>
> I'm checking the trap-meeting bookkeeping for promise 5: a trap only gets a new entry when a visitor is met, and the caught check reads just the newest entry, so a thief can't be counted twice. The crew visitors are set apart, so their traps are handled differently on the two paths, and the counters are restored afterwards.
>
> I'm checking whether a thief who was caught can be counted twice: the caught check reads only the newest entry in a trap's history, so a trap that hasn't met the current visitor won't trigger a kill. The crew visitors are excluded from meeting, so their own traps never count against them.
>
> I'm checking makeRoom's order: house traps go first, then visitor traps that have already met eight thieves, and only then the crew's own traps. A trap still short of eight is only sent away when every trap in the room is in that state.
>
> I'm checking how the makeRoom ordering and the eight-meeting count interact for a visitor who leaves through the trap they just met. The room they play against on the way out no longer includes that trap, so I'm working out whether the eighth thief still counts as having met it.
>
> I'm checking the makeRoom ordering against the eight-meeting count: the room is computed after the visitor has met each trap, so an eighth thief can still meet a trap that then drops out. I'm also confirming that the plan made at the start holds unless the leaving trap changes, and that the trap objects carry over into the final room.
>
> I'm checking whether the persistence order holds: the store opens and the plays counter goes up before the room is met, so each new visitor gets a fresh, unique number to match against the trap list on reload.
>
> I'm checking whether makeRoom's fallback for the crew's own traps can ever be reached while a visitor trap with eight meetings is still in the room, and it can't: the visitor traps that reached eight are chosen first, so the crew's oldest trap only goes when nothing else qualifies.
>
> I'm checking the makeRoom ordering against the "met its eight" rule, and it holds: house traps go first, then any visitor trap with eight meetings, and the crew's own oldest trap only when nothing else qualifies. The hall of fame path is the exception, since it can retire a trap that has met only one thief, which I still need to weigh against the design.
>
> I'm checking whether the crew's own traps can break the eight-visitor promise, since their traps skip the meeting step during crew plays. With up to twelve traps in the room and at most one added per visitor, at least five traps should already have met eight thieves whenever one has to leave, so the promise looks safe there too.
>
> I'm now checking the planner's passability with the pathing map built from the current room, and it matches the test results. The known-result path for `near` with `sure=true` uses only confirmed cells, so it stays consistent with what the planner computes.
>
> I'm checking whether the planner's path search holds up: the layer grid fits its Int16Array, and the path length stays within the 150-step limit. I'm also considering whether the toTrap comparison of the leaving trap's number keeps the planned spare room consistent when the leaving trap doesn't change.
>
> I'm going to test promise 2 directly: for sixty visitors in a row, I'll check each room with the full pathfinder from start to loot and back, then walk the path step by step.
>
> I'm estimating the cost of the 60-visitor walk: roughly 100 to 200 ms per room, so 6 to 12 seconds total, which fits the 25-second budget. I'll check the survey timing first, then run the core tests to confirm it. I also want to walk from a random start time, since the pathfinder may need to wait at the start before it can move.
>
> I'm working through how long the 60-visitor walk takes, and I want the pathfinder to succeed from any starting time: a search limit of 300 steps leaves room to wait for a gap and then cross the room. I'm also double-checking that the thief follows the right bounds and never enters a solid body, since the room's sleeping traps still count as obstacles.
>
> I'm checking the auto-pull case next, since the `last()` helper steps by two and the AUTO demo relies on it, so I want to measure how often it lets a thief slip through.
>
> I'm checking the rewind after an empty strike: `z.t` moves back to `at`, but runners already marked free stay free and aren't drawn, so they shouldn't be counted by a later strike. The ready check needs `z.t` to clear `at` plus the pull and reset time, so the original timing still holds.
>
> I'm checking the revived runners: any runner the strike reaches in the window from the aimed time up to its end gets brought back, even if the clock had already moved past it. Then, since an empty strike rewinds the clock to that aimed time, I'm confirming the rewind is harmless because the original timing still holds. Next I want the test to confirm that each click's strike matches the aimed result, and that clicking up to the grace window late never does better than the aim.
>
> I'm now turning to the follow function: it steps the thief toward its target by a fixed speed, clamped inside the room's horizontal and vertical bounds, and I'm checking how it handles the traps around it.
>
> I'm writing the follow helper's new side logic: a body that reaches past the top or bottom of the floor gets passed on its open side, so the thief gets pushed around it rather than through it.
>
> I'm now rewriting the follow helper so that a body near the top or bottom of the floor is passed only on its open side. I'm measuring the angles from the thief's previous position and the target direction, so the thief slides around the trap rather than through it.
>
> I'm working out how the follow helper should handle a body near the top or bottom of the floor: the angle math has to keep the thief on the open side so it never slips through the wall. The open side is down for a body near the top and up for one near the bottom, so I'm measuring the free arc from there and clamping the turn to it.
>
> I'm working out the wall case for the follow helper: a body near the top or bottom of the floor can only be passed on its open side, so I'm measuring the free arc from that side and clamping the turn to it, with half-width acos(-h/r).
>
> I'm checking whether a previous position could ever sit inside the blocked arc behind a body, and whether clamping the point back onto the edge of the room shifts the distance enough to matter. The half-margin of 0.01 in the radius should absorb any float error.
>
> I'm checking that a previous position always sits in the free arc behind the body, since any point in the room outside the body's circle has its angle inside the open side. I'm now examining what happens when the thief first makes contact from further away, before it penetrates the body.
>
> I'm checking whether a far-away previous position can cause a big jump: if the start point is well outside the body's circle, the thief lands on the circle's edge with a displacement of about the step size plus a small tangential slide. The minimum slip of 2 over the radius could push that to roughly 7, so I want to compare it against the original straight step's displacement of at most 5.
>
> I'm checking whether the follow helper's minimum slide could push the thief slightly past its usual step when it first hits a body from a distance, but the displacement stays around 5.3 at most, which I'm judging close enough to leave alone.
>
> I'm checking the straight-step case: once the clamp is applied, the thief's new position still has to be tested against the body, and I'm confirming that a wall-side body never lets the thief cut through, since the chord is wide enough at the angles these positions produce.
>
> I'm checking whether the straight step from a point on the lower arc could still cut through the wall toward a target above, since the direction is unclamped. I'm working through the heading relative to the circle's center to see if it ever points inward.
>
> I'm checking whether the thief's straight step can jitter at the wall: if it heads up toward a target above, it clamps to the top edge and moves sideways, then hits the body and slides back down the arc, and the cycle could repeat.
>
> I'm checking whether the thief's straight step can jitter at the wall: heading up-left from the upper arc points outward, so it gets clamped to the top edge and slides back down the arc, then repeats. The thief ends up oscillating between two spots near the body, though the target itself is reachable by going around underneath.
>
> I'm weighing a different fix: clamp the target to the room first, so the straight step and the slide both aim at the same reachable point and the thief stops bouncing between the wall and the body.
>
> I'm weighing whether clamping the target to the floor first would be cleaner: the straight step and the slide would then aim at the same reachable point, which should stop the thief bouncing between the wall and the body. The cost is that when the mouse is above the floor, the thief would move at full speed toward the wall point rather than crawling along it, and I'm asking whether that change in pace matters for balance.
>
> I'm weighing whether to clamp the target only when a walled body is actually close, so the thief keeps its usual angled approach in open space and only changes course near the wall.
>
> I'm testing whether clamping the target only when a walled body is nearby would avoid the jitter, since away from bodies the unclamped direction keeps its current behaviour. I'm checking that the movement toward the clamped point still shrinks the distance each step, so the mode switch at the edge of that nearby band can't send the thief back and forth.
>
> I'm checking whether clamping the target only when a walled body is nearby could still let the thief bounce out of that band. Inside the band it keeps steering toward the point on the floor under the light, so it slides along the body without leaving. The risk is at the band's edge, where the unclamped direction could push it back up into the wall corner.
>
> I'm checking whether clamping the target only when a body is nearby could still cause problems. Since the distance to the clamped point shrinks in both modes, the only non-monotone step is the slide around the body, so the thief shouldn't cycle. That makes me wonder whether the separate "near" mode is even needed.
>
> I'm settling on the fix: when the thief is close to a walled body, I'll steer toward the point on the floor under the light, clamped to the room. That keeps the slide moving along the body instead of bouncing back into the wall corner.
>
> I'm settling the head-on case: when the thief approaches straight at a body's center, I pick the turn direction from the body's vertical position, so he always slides toward the middle. When he's coming straight down on the body, either side works.
>
> Still working out the edge case where the thief sits right at a body's wall: I'm settling the slide direction and confirming the wrap-around math and the y clamp behave correctly after he slides.
>
> I'm checking the `where` helper: when a point lands inside a walled body, it pushes the point to the open side of that body, and the remaining fixes look fine.
>
> I'm checking the spacing between bodies: two cannons placed side by side at the minimum gap still leave the thief's slide path clear, since the distance to a neighbouring body stays near 51 even at the tightest point.
>
> I'm now checking whether the thief can ever get stuck in a full barrier: with the minimum gap between bodies, there's always a passable path, so the way around is always open. For rooms without walled bodies I've already shown the distance to the target shrinks every step, and I'm planning a randomized stress test over rooms of legal cannon and laser placements to check the walled cases for cycles.
>
> I'm now planning a stress test for the walled cases: rooms built with cannons and lasers placed legally, a random start and target, and a check that the thief either settles on the target or, when the target lies inside a body, ends up touching that body's edge.
>
> I'm setting up a stress test for the walled cases: thief starts and targets drawn at random, run for about 1500 ticks, and I check that he never ends up inside a body and either settles on the target or, when the target sits inside a body, stays within touching distance of it.
>
> I'm probing auto-pull theft with a script, and then turning to whether the pity mechanic lets everyone get in and out once traps are slowed.
>
> I'm checking that the pity rule still lets everyone in and out once the traps slow them, though the nav search only covers full speed. For the planner's proof I'm starting from the opening position, and I'm expecting the thief to wait at the goal for the way back. Now I'm running the core tests to see how long they take.

```sh
$ node --test tests/ 2>&1 | tail -40
```

```
  ...
# Subtest: too mean: whoever cannot get past the own trap sees it work once, then it goes
ok 62 - too mean: whoever cannot get past the own trap sees it work once, then it goes
  ---
  duration_ms: 2649.274092
  ...
# Subtest: nobody at the mouse: no trace is left, but looking at the floor plan without moving is allowed
ok 63 - nobody at the mouse: no trace is left, but looking at the floor plan without moving is allowed
  ---
  duration_ms: 4064.315925
  ...
# Subtest: the title screen keeps going, in an empty and in a full room, and shows every step
ok 64 - the title screen keeps going, in an empty and in a full room, and shows every step
  ---
  duration_ms: 10678.172641
  ...
# Subtest: every fall is filmed, a broken-off play takes its film along, and the player sees the best one after the result
ok 65 - every fall is filmed, a broken-off play takes its film along, and the player sees the best one after the result
  ---
  duration_ms: 4966.522093
  ...
# Subtest: the title shows a fall of today after its demonstration, the best one first, and none on an empty day
ok 66 - the title shows a fall of today after its demonstration, the best one first, and none on an empty day
  ---
  duration_ms: 2624.494516
  ...
# Subtest: the second screen: two pages of the list, then a clip, and a fall that happens now does not wait
ok 67 - the second screen: two pages of the list, then a clip, and a fall that happens now does not wait
  ---
  duration_ms: 518.835268
  ...
1..67
# tests 67
# suites 0
# pass 67
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 59415.156181
```

*Terminal:* All 67 tests were run and passed, with 0 failures, 0 cancelled, and 0 skipped.

## 08:07:06

**Notes**

> I'm sending a short progress update first, then writing the test file in small chunks of up to 80 lines each. I'll begin with probe tests for the helpers and promise checks, and run them against the unmodified core to see which ones fail.
>
> Still writing the test helpers, including the room-building function and the visitor simulation...
>
> I'm checking the timing next: the planner runs a full search per visitor, so I want to see how long the core's "60 thieves" test takes before deciding how many rooms to build.
>
> Still writing the test for the second promise: checking that a click landing a few ticks late still gets at least the number that was shown.
>
> I'm checking the fairness promise next: a click up to 15 ticks late should still get the number that was shown at the moment before, so I'll test that the number at t0+d is at least the peak strike at t0. I also want to count how often a trap's own body is what blocks a runner's path.
>
> I'm writing the test for the body check: placing cannons and lasers on grid points that the walks actually pass through, so that bodies sit in runners' paths. I'm also planning to mimic the app's rewind logic, with since set to at + PULL + RESET, and to check the displayed number as Math.ceil of the strike time.
>
> I'm now working out which promises the test should check for bodies blocking runners, and deciding to put that check in the promise 3 test rather than promise 1. Next I'm starting the promise 2 test, which will run 60-visitor rooms in two sequences, one mixed and one body-heavy, and check both ways in and out.
>
> I'm setting up the promise 2 test, timing full path searches per room to see whether 60 rooms in two sequences is feasible, or whether I should check every fourth room instead. Then I'll add the promise 3 cases, including two bodies placed side by side at exactly 100 units apart on the grid.
>
> I'm now setting up the fourth promise's test: a sweep over every trap kind, every grid position plus the edge positions, and every tick, checking the disc around the start and goal points against hits and solid bodies. I'm worried the number of hit calls would be around nine and a half million, so I'm planning to trim the sampling before running it.
>
> I'm moving on to the promise 4 sweep over every trap kind and grid position, and estimating it at around 9.5 million hit calls, which should take about a second. The finale check isn't needed, since the strike only counts from the moment a runner is in the way. Next up is promise 5: a run of 300 visitors with falls in any order, including the steal-again crews, checking the invariants and counting how often each trap is met, while the room-building logic decides what gets left behind.
>
> I'm planning the fifth promise's test: a run of 300 visitors, falls in any order, including the steal-again crews, with invariants checked against how often each trap gets met. Since that one is pure logic, the placements don't matter, so I'll just use the house layout with fresh traps on the grid. After that I'll write the file in chunks of up to 80 lines, starting with the helpers and promises 1 and 2, running them, and then moving on to 3, 4 and 5.

**Notes**

> The existing 67 tests pass, and I expect the thief to stick head-on and get clamped near the wall based on how `core.js` pushes him off solid bodies. I'm writing the promise tests against the unchanged core first to confirm that.

- wrote `tests/promises.test.js` (62 lines). *Terminal:* A new test file containing a "promise 1" test for the game's click and thief-catching behavior was created.
- changed `tests/promises.test.js` (failed)

```sh
$ node --test tests/promises.test.js 2>&1 | tail -40
```

```
TAP version 13
# promise 1: 8601 clicks at 120 places (39 with the body in a way), 9574 thieves caught
# Subtest: promise 1: the number is what the click gets
ok 1 - promise 1: the number is what the click gets
  ---
  duration_ms: 18913.463162
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 26100.237657
```

*Terminal:* The test file tests/promises.test.js was run, and its single test passed with no failures.

## 08:07:47

**On the screen**

> The promise-1 check passed on the current core: all 8,601 clicks matched the number shown, but the test took 19 seconds against a 25-second budget. I'm now speeding it up by sampling walk points instead of scanning the whole grid and trimming the visitor sets, then I'll re-measure and add the promise-2 test.

**Notes**

> The file edit came back as failed even though the create call showed the file was written, so I suspect the two calls ran concurrently and the search_replace hit the file before it existed. Next I'm appending promise 2. Promise 1 is taking about 19 seconds against a 25-second budget, and the setup at module load, which builds the MIXED and HARD visitor sets, seems to account for roughly 7 seconds of the 26-second total, so I need to look at where that setup time goes.
>
> I'm going to speed up promise 1, which takes 19 seconds against a 25-second budget. The cost is in `passers`, which runs over every grid point for every place, so I'll pick a random walk point and snap it to the nearest grid cell instead. I'll also trim the number of places and moments per case, and cut the HARD visitor set to 24 rooms while keeping 60 MIXED, then measure again before appending promise 2.

**Notes**

> Promise 1 works in core (8,601 clicks, every strike matched) but takes 19 s because of the slow grid scan, and promise 2's append failed from running in parallel with file creation. I'm speeding up promise 1, then adding promise 2.

- changed `tests/promises.test.js` in 3 places. *Terminal:* The multi-edit to the promises test file was applied successfully, adjusting the visitor count for the HARD set, the placement loop for tile selection, and the random tick step size.
- changed `tests/promises.test.js`. *Terminal:* The tests file was updated to add a step-by-step \`walk\` helper and a new "promise 2" test checking that every room can be entered and exited.

```sh
$ node --test tests/promises.test.js 2>&1 | grep -v '^ *---\|^ *\.\.\.' | tail -40
```

```
TAP version 13
# promise 1: 4270 clicks at 80 places (30 with the body in a way), 4621 thieves caught
# promise 2: 136 ways found and walked in 68 rooms, the fullest with 12 traps
# Subtest: promise 1: the number is what the click gets
ok 1 - promise 1: the number is what the click gets
  duration_ms: 633.13559
# Subtest: promise 2: everybody can get in and out
ok 2 - promise 2: everybody can get in and out
  duration_ms: 3994.172613
1..2
# tests 2
# suites 0
# pass 2
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 10143.434635
```

*Terminal:* The tests in tests/promises.test.js ran and both passed, with 2 passing and 0 failing.

## 08:08:23

**Notes**

> Promises 1 and 2 are passing at 10 seconds total, so I'm moving on to promise 3. I'm planning two kinds of tests: hand-built scenarios covering head-on lines with the thief, body, and light collinear, corner placements, bodies side by side, and a column reaching both walls, followed by random rooms populated with bodies.
>
> Next I'm running the random rooms with HARD and MIXED bodies, using random starts and targets (some past the floor), and following the thief for up to 1500 ticks. I'm also checking that the finale runners never end up inside the new trap's body. For the check, I'm writing a steer function that stops when the thief stands still or time runs out, then reports either an entry into a body or a departure from the room, or else measures how close the thief is to where the light ended up.
>
> Checking convergence: with the light at y=100 and the thief at 386, the pull toward the light decays with about a 57-tick e-folding, so 1500 ticks is plenty. I'll also break early once the thief is within half a unit of the light to speed things up. Next, the head-on cases: body positions at several heights, approach directions every 22.5°, the light placed 150 away on the opposite side, and starts clamped onto the floor, skipping any that land inside a body.
>
> I'm setting up the pair cases next, with the cannon and laser 100 apart horizontally, vertically at y=411 and 511, and diagonally. Then I'll line up columns of bodies at 100-unit steps from y=411 to 811. After that I'll run random rooms full of HARD and MIXED bodies, using 40 random pairs each, some with lights placed right behind a body.
>
> Next I'm writing the runner test: it will walk every body-free position on the grid across all ticks, using both the house walks and a crowd strolling along the top and bottom walls, and confirm that no runner ever ends up inside a body.

**Notes**

> Promises 1 and 2 pass on the unchanged core, and the file now runs in about 10 s. I'm moving on to promise 3 next, covering head-on, wall-corner, side-by-side and random steering cases along with the finale runners.

- changed `tests/promises.test.js`. *Terminal:* The test file was updated to add a new "promise 3" test that steers thief lights around bodies and checks that no runner gets stuck.

```sh
$ node --test tests/promises.test.js 2>&1 | grep -v '^ *---\|^ *\.\.\.' | tail -40
```

<a name="1750-broken"></a>☞ In this output: `1750 broken`

```
    1750 broken
    + actual - expected
    
    + [
    +   'from 550,411, light at 850,411: rests at 651,411, bodies cannon 700,411',
    +   'from 850,411, light at 550,411: rests at 749,411, bodies cannon 700,411',
    +   'from 839,468, light at 561,354: rests at 745,430, bodies cannon 700,411',
    +   'from 806,517, light at 594,305: rests at 735,446, bodies cannon 700,411',
    +   'from 757,550, light at 643,272: rests at 719,456, bodies cannon 700,411',
    +   'from 643,550, light at 757,272: rests at 681,456, bodies cannon 700,411'
    + ]
    - []
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'from 550,411, light at 850,411: rests at 651,411, bodies cannon 700,411'
    1: 'from 850,411, light at 550,411: rests at 749,411, bodies cannon 700,411'
    2: 'from 839,468, light at 561,354: rests at 745,430, bodies cannon 700,411'
    3: 'from 806,517, light at 594,305: rests at 735,446, bodies cannon 700,411'
    4: 'from 757,550, light at 643,272: rests at 719,456, bodies cannon 700,411'
    5: 'from 643,550, light at 757,272: rests at 681,456, bodies cannon 700,411'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (tests/promises.test.js:164:10)
    Test.runInAsyncScope (node:async_hooks:206:9)
    Test.run (node:internal/test_runner/test:796:25)
    Test.processPendingSubtests (node:internal/test_runner/test:526:18)
    Test.postRun (node:internal/test_runner/test:889:19)
    Test.run (node:internal/test_runner/test:835:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:526:7)
1..3
# tests 3
# suites 0
# pass 2
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 9544.212982
```

*Terminal:* Running the promises test file produced 2 passing tests and 1 failing test, with the failure showing mismatched expected and actual values for light and body positions.

## 08:08:58

**Notes**

> Confirmed the thieves are resting against the body, so next I'll implement the fix in the core. I'm also checking the other failure categories, inside the body and the runners.
>
> Still writing the thief movement code...
>
> Still writing the angle-rounding logic for bodies near the floor edges...
>
> Still working through the edge case: the angle math breaks when a body sits past the floor boundary, because the arccosine argument can fall outside its valid range. I need to guard against that so a damaged saved value can't crash the page.
>
> I'm checking the edge-case math for bodies near the floor edges and confirming that the arccosine argument stays in range, so a bad saved value can't break the page. Next I'm moving on to the follow logic, where the thief steers toward the floor spot under the light when he's close to a body.
>
> Still writing the movement code around the body, finishing the step that steers the thief toward the floor point.
>
> Still writing the edge-case handling for the body's placement, finishing the step that pushes the thief to the floor point.
>
> Still writing the edge-case placement for the body, this time the step that pushes the thief out to the floor point when he overlaps it.

**Notes**

> Promise 3 still fails in 1,750 cases, where the thief rests against a body or near a wall. I'm fixing that in core.js by guaranteeing a minimum slip around the body, always going round the open side, and applying the same open-side rule to `where`.

- changed `js/core.js` in 3 places. *Terminal:* The multi-edit tool successfully applied three replacements to the core rules file, which now totals 243 lines.

```sh
$ node --test tests/promises.test.js 2>&1 | grep -v '^ *---\|^ *\.\.\.' | head -50
```

<a name="0-broken"></a>☞ In this output: `5277 lights steered to, 742720 runner positions, 0 broken`

```
TAP version 13
# promise 1: 4270 clicks at 80 places (30 with the body in a way), 4621 thieves caught
# promise 2: 136 ways found and walked in 68 rooms, the fullest with 12 traps
# promise 3: 5277 lights steered to, 742720 runner positions, 0 broken
# Subtest: promise 1: the number is what the click gets
ok 1 - promise 1: the number is what the click gets
  duration_ms: 751.971775
# Subtest: promise 2: everybody can get in and out
ok 2 - promise 2: everybody can get in and out
  duration_ms: 5384.531006
# Subtest: promise 3: nobody gets stuck
ok 3 - promise 3: nobody gets stuck
  duration_ms: 1252.776575
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15559.661857
```

*Terminal:* All three tests in the promises test file passed with no failures.

## 08:09:29

**On the screen**

> With the fix in place, all three promises now pass with no broken cases, and the full run takes about 16 seconds. Next I'm writing a stress script in a temp directory that measures the maximum displacement per step across random rooms with up to 12 cannons or lasers, some placed near the walls.

**Notes**

> The run came back with zero broken and all 5277 cases reached, which is a good result. I want to know whether the original version also failed the "inside a body" and runner-inside categories, so I'm thinking about how to confirm the runner check really catches the old where() bug without editing the code directly, either with a small script that reproduces the original logic or by undoing the change. The earlier output had 1750 broken cases, starting with "rests at", and I'd like a count of each category, especially "inside a body".
>
> I'm planning to check the original version's failure categories by setting up a scratch copy of the core file in the temp directory, reverting the fix there, and running the test against it. That would let me count the "inside a body" and runner-inside failures without touching the project code. I also want to run a few more randomized layouts afterward to check robustness.
>
> I'm writing a stress script in the temp directory to measure the maximum displacement per step. It will generate random rooms with up to 12 cannons or lasers at legal positions, and also bias some rows toward the wall-hugging y values.

**Notes**

> With the fix, promises 1–3 now pass with no broken lights and the run takes about 16 s. I'm stress-testing `follow` with denser random body rooms, then checking the new tests against a scratch copy of the original core.

- wrote `$JUNIE_TMPDIR/stress.js` (33 lines). *Terminal:* A stress-test script named stress.js was created in the session directory to run randomized simulation cases in grid and anywhere modes.

```sh
$ cd $JUNIE_TMPDIR && timeout 250 node stress.js js/core.js
```

<a name="too-fast"></a>☞ In this output: `0 bad, fastest step 5.42`

```
grid 35307 cases 0 bad, fastest step 5.42 []
anywhere 35280 cases 0 bad, fastest step 5.42 []
```

*Terminal:* The stress test ran against the core.js file and completed with exit code 0, reporting 0 bad cases for both the grid (35307 cases) and anywhere (35280 cases) runs, with a fastest step of 5.42.

## 08:10:15

**Notes**

> Some 70k stress cases came back clean, but the fastest step hit 5.42, above the speed limit of 5. I need to check whether the original pushout could also overshoot slightly, since projecting onto a circle's exterior isn't non-expansive. <a name="is-it-mine"></a>☞ I'll measure against the original copy to see whether the 5.42 is mine.
>
> I'm checking whether the slip correction could push a step over the speed limit, since the radial move plus slip might exceed it. A cap would mean trimming the slip so total displacement stays within the limit, but that adds complexity for a small case. I'll compare against the original copy first to see whether the 5.42 is mine.

**Notes**

> The stress tests (70,587 dense-room cases) found no entry into a body and no resting short of the light, with a fastest tick of 5.42 px against SPEED 5. I'm now rebuilding the original core in the scratch directory so I can compare it and run the new tests against it.

```sh
$ cd $JUNIE_TMPDIR && mkdir -p orig/js orig/tests && cp js/core.js js/walks.js orig/js/ && cp tests/promises.test.js orig/tests/ && sed -i -e 's/^      var a = rim(o, r.*$/      var ex = p.x - o.x, ey = p.y - o.y, e = Math.hypot(ex, ey); if (e < 1) { ex = 0; ey = 1; e = 1; }/' -e 's/^      p\.x = o\.x + Math\.cos(a) \* r; p\.y = .*$/      p.x = o.x + ex \/ e * r; p.y = clampY(o.y [...]
```

<a name="old-rules"></a>☞ In this output: `4990 bad, fastest step 5.01`

```
  function follow(p, m, traps) {
    // Close to a body he steers for the floor under the light: a light up on the wall would push him into the corner.

    var x = p.x, y = p.y, dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy); if (d < 1e-6) return;
    var s = Math.min(SPEED, d); p.x = clampX(x + dx / d * s); p.y = clampY(y + dy / d * s);
    (traps || []).forEach(function (o) {
      if (!solid(o, p.x, p.y)) return; var r = SOLID[o.k] + BODY + .01;
      var ex = p.x - o.x, ey = p.y - o.y, e = Math.hypot(ex, ey); if (e < 1) { ex = 0; ey = 1; e = 1; }
      p.x = o.x + ex / e * r; p.y = clampY(o.y + ey / e * r);
    });
  }
  function reached(p, to) { return Math.hypot(p.x - to.x, p.y - to.y) < 45; }
grid 35307 cases 4990 bad, fastest step 5.01 [{"why":"inside","from":{"x":536.0133193433285,"y":836.3069235831499},"ligh
anywhere 35280 cases 3415 bad, fastest step 5.01 [{"why":"inside","from":{"x":366.2900177179836,"y":386},"light":{"x":56
# promise 1: 4270 clicks at 80 places (30 with the body in a way), 4621 thieves caught
# promise 2: 136 ways found and walked in 68 rooms, the fullest with 12 traps
# promise 3: 5277 lights steered to, 726784 runner positions, 1750 broken
# Subtest: promise 1: the number is what the click gets
ok 1 - promise 1: the number is what the click gets
# Subtest: promise 2: everybody can get in and out
ok 2 - promise 2: everybody can get in and out
# Subtest: promise 3: nobody gets stuck
not ok 3 - promise 3: nobody gets stuck
# tests 3
# suites 0
# pass 2
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 30595.673455
```

*Terminal:* The patched copy of the core script was created and tested: the stress run completed, and the test suite reported 2 passing tests and 1 failing test ("promise 3: nobody gets stuck").

## 08:11:34

**Notes**

> I'm comparing my current step size of 5.42 against the fastest run at 5.01, which had far fewer stress failures, so I'm looking for a way to cap the displacement per step without losing speed. I'm working through a scaling approach: solving for the slip so the total distance from the starting point stays within the speed limit, using the law of cosines to relate the new radius and angle to that bound.
>
> I'm now checking the angle limit from the law-of-cosines bound, taking the max angle as the arccos of the clamped expression so the step stays within the slip distance. I'm also weighing the edge cases where the target is close or the previous position sits near the body's radius, where the limit collapses to roughly s/r.
>
> I'm checking the edge case where the previous position is at the body's center, since the division would blow up there, and I'm clamping the cosine so the acos stays defined. In that case the limit goes to zero angle, but the radial move still puts the point out at the body's radius. I'm also going to fold the angle cap into the rim step and see whether the plain slide can exceed it.
>
> Still writing the angle-cap code...
>
> Still writing the rim signature change...

**Notes**

> The original core fails many stress and test cases while passing promises 1 and 2, and since mine hits 5.42 px on first contact with a body versus the original's 5.01, <a name="capped"></a>☞ I'm capping the slip so the thief is never faster than he runs.

- changed `js/core.js` in 3 places. *Terminal:* The multi-edit to the core.js file applied three replacements, adding a new "most" angle parameter to the rim function and computing it at the call site.

```sh
$ cd . && node $JUNIE_TMPDIR/stress.js $PWD/js/core.js | cut -c1-600 && node --test tests/promises.test.js 2>&1 | grep '^# \|^not ok\|^ok'
```

```
grid 35307 cases 0 bad, fastest step 5.00 []
anywhere 35280 cases 0 bad, fastest step 5.00 []
# promise 1: 4270 clicks at 80 places (30 with the body in a way), 4621 thieves caught
# promise 2: 136 ways found and walked in 68 rooms, the fullest with 12 traps
# promise 3: 5277 lights steered to, 742720 runner positions, 0 broken
# Subtest: promise 1: the number is what the click gets
ok 1 - promise 1: the number is what the click gets
# Subtest: promise 2: everybody can get in and out
ok 2 - promise 2: everybody can get in and out
# Subtest: promise 3: nobody gets stuck
ok 3 - promise 3: nobody gets stuck
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 14708.770782
```

*Terminal:* The stress script reported 0 bad cases for both the grid and anywhere runs, and all 3 promise tests passed with 0 failures.

## 08:13:07

**On the screen**

> The capped-slip check came back clean, with zero bad results and a fastest step of 5.00, so promises 1 through 3 now hold in my tests. I'm now finishing the promise 5 test, asserting each thief's fall and confirming that the room rebuild only sends away traps that have met all eight thieves.

**Notes**

> The check came back clean with zero bad results and the fastest run at 5.00. Next up are promises 4 and 5. For promise 4, I want to confirm every legal position is covered, so I'm combining the grid with the edges of the legal rectangle, including the exact limits at x = 400 and 1150 and the y range 411 to 841.
>
> I'm now checking that every legal position is covered, including the corners at the limits of the legal rectangle, and that the start and goal spots are tested with a disc of radius 45 and a ring of points around them. The test will run hit and solid checks across all 600 ticks, and I'm noting that the pulled cannon at the start only matters once a runner has begun moving.
>
> Now I'm writing the promise 5 test, which runs 300 visitors in random crew order and checks the trap bookkeeping.
>
> Still writing the promise 5 test loop...
>
> Now I'm writing the promise 5 check over 300 visitors, where the trap bookkeeping is verified as each thief falls and as the room is rebuilt, including the case where a visitor leaves with fewer than eight thieves met.
>
> Now I'm checking the promise 5 bookkeeping: counting each thief once per trap, confirming kills never exceed sightings, and making sure the room rebuild only sends away a trap that has met all eight thieves when every trap in the room is in that state. I'll also run long crew streaks so the young-leaving cases actually get exercised.
>
> Now I'm writing the last part of the promise 5 test: the falls are asserted as they happen, and I'm checking that a room rebuild never sends away a trap that has not met all eight thieves unless every trap in the room is in that state.

- changed `tests/promises.test.js`. *Terminal:* The promises test file was updated with new test cases for promise 4 (the start and loot tiles are quiet) and promise 5 (each trap counts each thief once and meets its eight), with the edit applied successfully.

```sh
$ node --test tests/promises.test.js 2>&1 | grep '^# \|^not ok\|^ok\|duration\|Error\|error' | head -40
```

```
# promise 1: 4270 clicks at 80 places (30 with the body in a way), 4621 thieves caught
# promise 2: 136 ways found and walked in 68 rooms, the fullest with 12 traps
# promise 3: 5277 lights steered to, 742720 runner positions, 0 broken
# promise 4: 9504000 moments of waiting, 5 kinds on 176 tiles
# promise 5: 300 visitors, 4288 falls, left the room: {"house":4,"grown":213,"young":75}
# Subtest: promise 1: the number is what the click gets
ok 1 - promise 1: the number is what the click gets
  duration_ms: 722.276315
# Subtest: promise 2: everybody can get in and out
ok 2 - promise 2: everybody can get in and out
  duration_ms: 5111.294638
# Subtest: promise 3: nobody gets stuck
ok 3 - promise 3: nobody gets stuck
  duration_ms: 1271.485187
# Subtest: promise 4: the start and the loot are quiet
ok 4 - promise 4: the start and the loot are quiet
  duration_ms: 667.059958
# Subtest: promise 5: a trap counts each thief once, and every trap meets its eight
ok 5 - promise 5: a trap counts each thief once, and every trap meets its eight
  duration_ms: 6.047288
# tests 5
# suites 0
# pass 5
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 19490.803495
```

*Terminal:* All five promise tests passed with 0 failures, with promises 4 and 5 now included in the run.

## 08:13:51

- wrote or changed `$JUNIE_TMPDIR/probe.js`

```sh
$ timeout 200 node $JUNIE_TMPDIR/probe.js; nproc
```

Here the run reached our cost limit, and a small script of ours stopped it. The record has no output of this last command, and there is no closing report.
