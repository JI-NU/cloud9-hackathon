Read `docs/DESIGN.md`, `.junie/guidelines.md` and the current `src/` first. The game was just verified in a real headless Chromium over file:// (full `auto=1` run reached max score and rank S, no console errors; idle abandon and results timeout work). Task 3 of 3 — fixes from that playtest, then the README.

Fixes (update DESIGN.md where the rule changes, keep tests green and add tests for 1, 2 and 5)
1. Rank is too harsh: a deterministic 60%-hit run got 33% of max score and rank D. Retune so that rank depends on something a casual booth visitor can reach: simulate bot runs at hit rates 0.5 / 0.65 / 0.8 / 0.9 / 0.97 (several seeds) and choose thresholds (or switch the rank input to a blend of accuracy and score ratio) so these land on roughly D-or-C / C / B / A / S. Put the simulation in a test.
2. `PLAY AGAIN` on RESULTS must start a new PLAY immediately (the queue's next player should not need two clicks). The 20 s timeout still goes to ATTRACT.
3. ATTRACT demo is almost invisible (very dim dots). Make the demo clearly readable behind the title at about 45% brightness: approach rings, ghost cursor moving target to target, hit bursts. Add one caption line under the start target: `HIT THE TARGETS ON THE BEAT  ·  90 SECONDS  ·  MOUSE ONLY`. Move `TODAY'S BEST` to the right side so it does not collide.
4. The combo milestone banner is an opaque band that covers live targets. Replace it with something that never hides targets: e.g. the combo number scales up and two thin lime bars sweep along the top and bottom edges.
5. The note right after an off-beat note is also only half a beat away: give it a short jump too.
6. Judgement words are drawn on top of the target ring and overlap each other. Draw them just above the target, smaller, and let them rise and fade within 0.45 s.
7. Add a small fullscreen toggle (corner icon, mouse click, ATTRACT only) using the Fullscreen API; ignore failures silently.
8. RESULTS: add a small caption under the letters: `EVERY HIT YOU LANDED DREW THIS` and show the missed count as `N SHOTS MISSING` when there are gaps.
9. ATTRACT must also return to a clean state after RESULTS (no leftover dots/particles), and the page must survive running unattended for hours: check for unbounded arrays, timers or audio nodes that are never released and fix any you find.

README.md (English, concise, for hackathon judges and booth staff)
- What it is (one paragraph), the 90-second flow, the three rule kinds, the GG ending.
- How to run: double-click `index.html`, or any static host. Booth setup notes: fullscreen, mouse only, self-resetting, `?offset=` for audio latency, daily leaderboard in localStorage.
- URL parameters table, project structure, how to run tests.
- Credits and licences: code MIT (see LICENSE). Music: "Re:START" by JP RECORDS, original song, © JP RECORDS, included for use with this game and not covered by the MIT licence. No third-party trademarks or assets are used.
- A short "Built with JetBrains Junie" section that points to `AI_SHOWCASE.md` and `.junie/` (do not write AI_SHOWCASE.md yourself).

Run `node --test tests/` at the end and summarise what changed per item.
