# Junie at work: 02_promises

25 December 2026, 08:00:30 to 08:17:26 (Japan time). The prompt: [02_promises.md](../junie-prompts/02_promises.md)  
Model: claude-sonnet-5-6, with small side jobs for claude-haiku-5-5. 3.33 million tokens, 1.52 US dollars.

This is the record that Junie CLI kept of its run, put in order by a script. The words, the numbers and the times are untouched.

- A time in a heading is the moment at which Junie had decided on a step. The results came seconds or minutes later.
- **On the screen** is what Junie told us while it worked. **Notes** are what it writes down for itself while it thinks.
- *Terminal:* is the one-sentence summary that the terminal prints after a step. A small side model writes these, and they are not always right.
- A ☞ marks a passage that [AI_SHOWCASE.md](../../AI_SHOWCASE.md) links to. These marks are ours.
- Junie often writes the same thought down several times. We left that as it was.
- Left out are the contents of the files that it opened and wrote, what the terminal said about opened files, and remarks about the form of its own messages.
- `[...]` marks a cut in a long command or a long output. The paths and the user name of our computer are replaced.

## 08:00:33

- opened `docs/DESIGN.md`
- opened `js/core.js`
- opened `tests/core.test.js`

```sh
$ cat .junie/guidelines.md | head -50; ls js tests; wc -l js/*.js tests/*.js; git status --short; git log --oneline | head -20; node --version; nproc
```

```
# TIMEOUT! guidelines

`docs/DESIGN.md` explains the game and why it is the way it is.

- Vanilla JavaScript as classic `<script src>` scripts that run on `file://`. No ES modules, no `fetch`, no dependencies, no build step, no network.
- `js/core.js` holds the rules: 60 steps per second, same input = same result. No `Date`, no `Math.random`, no DOM in there.
fatal: not a git repository (or any of the parent directories): .git
fatal: not a git repository (or any of the parent directories): .git
- Every logic file attaches itself to the global (`root.NAME = ...`, see the last lines of `js/news.js`) and also sets `module.exports`, so that `node --test tests/` can load it.
- Tests: `node --test tests/` (`node:test`, `node:assert`). Keep them green and fast (the whole suite under a minute). When a number matters, the test prints what it measured.
- Mouse only. English UI, short imperative phrases.
- Original names, shapes and sounds only: no third-party names, logos, characters or audio. Sound is synthesised.
- Whatever comes from `localStorage` or from an address (`location.hash`) is checked when it is read. A damaged value must never break a page.
- Style: ES5 (`var`, `function`), comments say why. New files: readable lines, 120 characters at most.
- Work in small steps: never write more than about 80 lines in one edit, and run the tests after each step.
js:
app.js
art.js
board.js
core.js
demos.js
fields.js
news.js
press.js
qr.js
sfx.js
store.js
take.js
ticket.js

tests:
any_line.test.js
core.test.js
news.test.js
qr.test.js
smoke.test.js
ticket.test.js
   486 js/app.js
   182 js/art.js
    35 js/board.js
   250 js/core.js
    18 js/demos.js
    16 js/fields.js
    42 js/news.js
    80 js/press.js
   191 js/qr.js
    49 js/sfx.js
    34 js/store.js
    18 js/take.js
    84 js/ticket.js
    51 tests/any_line.test.js
   142 tests/core.test.js
    26 tests/news.test.js
   244 tests/qr.test.js
   125 tests/smoke.test.js
   166 tests/ticket.test.js
  2239 total
v20.19.1
24
```

*Terminal:* The bash command listed the guidelines, the JavaScript and test files with line counts, and environment details, but the repository status and history checks failed because the directory is not a git repository.

## 08:00:39

**On the screen**

> I'm going to read the remaining files (the test file, fields.js, app.js, and package.json) before editing anything, backing up core.js to the scratch directory first since it isn't under git, and running the tests after each small change.

**Notes**

> I'll read the remaining files next: the test file, fields.js, app.js, and package.json. Since core.js isn't under git, I'll back it up to the scratch directory before touching it. I also want to keep each edit under about 80 lines and run the tests after every step. Reading app.js comes first, so I can see what the screen promises about the shout, the timeout, listen, and ahead.

- opened `js/app.js`
- opened `tests/any_line.test.js`
- opened `js/fields.js`

```sh
$ cp js/core.js "$JUNIE_TMPDIR/core.orig.js" && cat package.json && time node --test tests/core.test.js 2>&1 | tail -15
```

```
{"name":"timeout","private":true,"license":"MIT","scripts":{"test":"node --test tests/"}}
  ...
# Subtest: score: a full squad beats any partial one, and speed breaks ties
ok 38 - score: a full squad beats any partial one, and speed breaks ties
  ---
  duration_ms: 0.163272
  ...
1..38
# tests 38
# suites 0
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 9222.76416

real	0m9.240s
user	0m10.508s
sys	0m0.149s
```

*Terminal:* All 38 tests in the core test suite passed with no failures.

## 08:01:53

**On the screen**

> I read the design notes, the game code, and both test files, and saved a backup of the original core.js. The core test suite passes 38 of 38 tests in about 9 seconds. Next I'll time the simulation against the 25-second limit and check how the whistle affects runner habits and the time bonus.

**Notes**

> I'm checking that the field count comes to 96: six rows of 14 plus a final row of 12, which matches the design.
>
> Now I'm checking the whistle's effect on timing: the guards freeze for a stun period while the runners move on, which shifts when each ball gets thrown.
>
> I'm now looking at how the whistle affects ball timing: after it, the bowlers who were aiming go back to reload and then re-aim, so their throws land at a different moment and could catch someone who would otherwise have passed. The crosses get recomputed after the whistle, so the player sees a new loss that the whistle caused, though they may not realize why.
>
> I'm now checking how the whistle changes the angry runner: with listening on, he stops charging for a while, so a guard he would have traded with survives and may go on to catch others. A scared runner also stops fleeing and keeps his line, which could carry him into a guard, the dog, or a ball.
>
> I'm now checking the hungry runner: with the whistle on, an unsent hungry one who smells the donut stops heading for it, so he never grows big and could be caught by the dog or a guard. A hungry runner already on his way to the donut would also turn back to his line unless he was sent, which means fewer big runners and possibly more losses. Next I'm looking at how the showoff rule interacts with the whistle.
>
> Now I'm checking how the whistle affects a posing runner: without a pose, guards don't stop to watch, so they keep chasing others and can catch more players. The sleepy runner is similar, since skipping the sleep changes the timing of the ball passes.
>
> I'm now weighing whether the whistle can be made never to lose more players: the listen function changes the timing and the runners' behavior in many ways, so it's hard to predict. One option is to change listen in core.js so it simulates the whistled and unwhistled futures and keeps the whistle only when it loses no more players.
>
> I'm weighing whether the whistle can be made to never lose more players: <a name="drop-it"></a>☞ one idea is to have `listen` compare the outcome with and without its effects and drop them if they would cost players. But that would also undo the sleeper wake-ups and the stare, which matter for the redrawn lines the whistle is meant to support.
>
> I'm weighing a narrower fix: rather than touching the whistle everywhere, the effects could apply only once something is redrawn, which would leave the no-redraw case unchanged. That would cut the balance impact, though the tests expect sleepers to wake on a whistle, so I'd need to check how core.test handles that case.
>
> I'm considering a narrower fix in `listen`: take a snapshot, apply the whistle, and revert if the loss count goes up. That would keep the whistle from ever costing players, but it would also cancel the sleeper wake-ups and the guards' stare in those cases, which the redrawn lines depend on.
>
> I'm weighing how to measure "fewer players lost" and whether the whistle effects can be kept without costing anyone. Before picking a fix, I want to see how often the whistle actually makes things worse and which effects cause it.
>
> I'm checking what the timeout does in the game: it calls listen, then rest and relook, and relook only redraws when a player is being dragged, so a timeout by itself draws nothing new.
>
> I'm now checking the third promise, that every call can be answered: for each call, I want to see whether a new line taken about ten ticks after the shout can still bring that player home or past the danger.
>
> I'm checking whether a new line about ten ticks after the shout can still bring a player home or past the danger, and how that answer changes across rounds. I also want to know which kind of loss is hardest to answer, and whether the whistle needs a fix in core.js to keep the promise that every call can be answered.
>
> I'm checking the sleeping runners next: a sleeper can still be caught by a ball even though no guard can reach him, and once caught his loss stays recorded under the sleep tick rather than being added again. Only a wake-up removes that entry.
>
> Now I'm thinking about the timeout itself: it calls listen and nothing more, so by default it draws no new lines. Next I want to see, for each shout, whether a new line taken about ten ticks later can still save the player, and whether the whistle itself blocks that in any case.
>
> I'm now going through how redraw treats the donut: for a hungry runner already in the eating state, the sent flag is cleared and then set again when the wait ends, so that case looks fine. A hungry runner who was still smelling the donut gets reset and may head back to it if it's still in range. The scared runner keeps his fear across a redraw, so nothing changes there. Next I'm checking the sleeping runner under redraw.
>
> I'm checking the scoring formula: home runners count 100 each, bonks add 10·n(n+1) cumulatively, and a full-squad finish adds 200 plus a time bonus of one point per four ticks left, which matches the design's one point per 1/15 s.
>
> Now I'm checking the timing of the time bonus, since the game only ends once no runner is awake and no ball is still in flight. That means a runner who gets home earlier could still receive less bonus if a ball is rolling on, which would break the "faster gets more" rule. Bowlers throw every 150 ticks and the balls take a while to cross the field, so this gap could be large.
>
> I'm noticing that the time bonus is tied to when the game ends, which waits for the last ball to leave the field, not when the last player gets home. Since balls usually stay in flight in rounds two and three, a faster squad could end up with fewer bonus points, so I'm weighing whether the bonus should key off the tick of the final homecoming instead.
>
> I'm checking the edge cases around the end of a round: if the time limit hits while everyone is already home but a ball is still in flight, the round is marked late, yet the squad still gets the all-home message. Sleeping runners and stayers are also out of play, so they can't keep the round alive.
>
> I'm checking whether a ball could knock out a guard who is already out, and whether a single step can knock the same guard down twice. I'm also noting that the bowler's own ball hitting guards counts as bonks, and that a payback hit on the bowler counts too.
>
> I'm confirming the bonk counting: each rival is hit at most once per step, and the bowler's own ball or a payback hit on the bowler still counts, with five rivals as the maximum. I'm also checking the bonus rule, since a full squad gets 200 plus time points, and more players home should never score lower.
>
> Checking the scoring rules against the design: a squad that gets everyone home gets the 200 bonus, and the time points can never push the total below that, since the tick is capped at the limit. I'm also confirming that a late finish still leaves the bonus at 200 or more.
>
> I'm now looking at the whistle's effect on the score: the HUD adds the 200-point squad bonus and time points while balls are still flying, so the displayed number drops every tick, and I'm considering whether the time bonus should key off the tick of the last homecoming instead.
>
> I'm now listing ways a squad could rack up extra points: circling back to reach more guards, waiting near the exit for guards to come over, or sweeping the field with a big runner in round three. Each guard can only be bonked once, so the bonk total is capped by how many guards are still alive.
>
> I'm working out the round-one maximum, and the taught plan's third runner who stays back would leave the score at about two homecomings plus bonks.
>
> I'm now weighing whether the third runner's likely loss counts against the taught round-one plan, since a full squad would roughly treble the score of just a pair. Bringing the third one home is the whole point of the timeout, so that gap alone isn't a free-points exploit I need to flag.
>
> I'm noting that in round one there's no bowler, so a bunch of three staying together is allowed, and the design's table suggests that keeps everyone home on most fields, well above the taught pair.
>
> Round one with everybody together looks like it beats the taught pair by well over a quarter, but the next round is designed to break that bunching, so it reads as intended rather than a defect. I'd report that instead of changing core.js, and hold it in the test with a comment. The open question is whether the taught round-one plan should be a pair with the third runner alone, since the timeout is meant to rescue him.
>
> I'm now planning to measure how fast the simulation runs, since the whole test file has to finish within 25 seconds and the promise checks need replays too.
>
> I'm going to time the simulation first, since the whole test file has to finish within 25 seconds and the promise checks need replays too.

**Notes**

> I read the design notes, core.js, app.js and both test files, and saved a backup of the original core.js. core.test.js passes (38/38 in 9 s). Next I'll measure speed and probe the whistle's effects on habits and the time bonus.

```sh
$ mkdir -p "$JUNIE_TMPDIR" && cat > "$JUNIE_TMPDIR/probe1.js" <<'EOF'
const T = require('js/core.js'), F = require('js/fields.js');
let n = 0, ticks = 0, t0 = Date.now();
const rnd = (r) => [[430, T.TOP + 20 + r() * 550], [1000, T.TOP + 20 + r() * 550]];
F.forEach(f => { for (let rd = 0; rd < 3; rd++) for (let k = 0; k < 4; k++) { const r = T.rng(f + k), s = T.setup(f, rd, [1,2,1]), g = T.run(s, s.runners.map(() => rnd(r))); n++; ticks += g.tick; } });
console.log('games', n, 'ms', Date.now() - t0, 'avg ticks', ticks / n);
// whistle
let games = 0, broke = 0, tot = 0; const by = {};
F.forEach(f => { for (let rd = 0; rd < 3; rd++) for (let k = 0; k < 6; k++) {
  const r = T.rng(f * 7 + rd * 3 + k), s = T.setup(f, rd, [1,2,1]), plans = s.runners.map(() => rnd(r));
  const g = T.create(s, plans), at = 1 + Math.floor(r() * 400); while (!g.done && g.tick < at) T.step(g); if (g.done) continue;
  const a = JSON.parse(JSON.stringify(g)), b = JSON.parse(JSON.stringify(g)); T.listen(b); while (!a.done) T.step(a); while (!b.done) T.step(b); games++;
  if (b.home < a.home) { broke++; by[rd] = (by[rd]||0)+1; } if (b.home > a.home) tot++;
} });
console.log('whistle games', games, 'worse', broke, 'better', tot, by);
// ball in flight at end
let full = 0, waited = 0, sum = 0, max = 0;
F.forEach(f => { for (let rd = 1; rd < 3; rd++) for (let k = 0; k < 20; k++) { const r = T.rng(f * 11 + k), s = T.setup(f, rd, [1,2,1]), a = rnd(r), b = rnd(r); const g = T.create(s, s.runners.map((u, i) => i < 2 ? a : b)); let last = 0; while (!g.done) T.step(g).forEach(e => { if (e.t === 'home') last = g.tick; }); if (g.home === s.runners.length) { full++; const w = g.tick -  [...]
console.log('full', full, 'waited', waited, 'avg', sum / full, 'max', max);
EOF
node "$JUNIE_TMPDIR/probe1.js"
```

<a name="counted"></a>☞ In this output: `whistle games 1597 worse 213 better 187`

```
games 1152 ms 1505 avg ticks 420.28993055555554
whistle games 1597 worse 213 better 187 { '0': 89, '1': 60, '2': 64 }
full 762 waited 216 avg 21.318897637795274 max 117
```

*Terminal:* The probe script ran successfully, simulating 1152 games and reporting whistle and ball-in-flight statistics.

## 08:02:17

**Notes**

> Roughly 770 games per second means about 10,000–12,000 games fit the 25-second budget with some margin. The whistle breaks in 13% of moments, and waiting on a ball in flight costs full squads up to 29 points. Next I want to isolate which part of the listen logic causes the harm, so I'll disable each effect in turn across the broken cases.
>
> I'm going to run ablations on the listen logic, turning off one effect at a time across the broken cases to find which one causes the harm. The candidates are the sleeper and poser resets, the ear habits, the guards' stun, and the bowler's reload delay, and I'll reimplement the listen variants to test each one.

```sh
$ cat > "$JUNIE_TMPDIR/probe2.js" <<'EOF'
const fs = require('fs'), dir = process.env.JUNIE_TMPDIR, src = fs.readFileSync(dir + '/core.orig.js', 'utf8');
const F = require('js/fields.js');
function variant(name, from, to) { let s = src; if (from) { if (!s.includes(from)) throw new Error(name); s = s.replace(from, to); } const m = { exports: {} }; new Function('module', 'globalThis', s)(m, {}); return m.exports; }
const T = variant('orig');
const V = {
  noWake: variant('a', "if (r.st === 'sleep' || r.st === 'pose') { r.st = 'run'; r.vx = r.vy = 0; }", ''),
  noEar: variant('b', 'g.listen = LISTEN;', ''),
  noGuardStun: variant('c', "if (v.kind !== 'bowler') { v.st = 'gawk'; v.wait = STUN; } else", "if (v.kind === 'bowler')"),
  noBowlerStun: variant('d', "else if (v.st !== 'reload') { v.st = 'reload'; v.wait = STUN + 20; }", ''),
};
const rnd = (r) => [[430, T.TOP + 20 + r() * 550], [1000, T.TOP + 20 + r() * 550]];
let games = 0, broke = 0, fix = {}, why = {}, sole = {}, seen = 0, hidden = 0;
F.forEach(f => { for (let rd = 0; rd < 3; rd++) for (let k = 0; k < 8; k++) {
  const r = T.rng(f * 7 + rd * 3 + k), s = T.setup(f, rd, [1,2,1]), plans = s.runners.map(() => rnd(r));
  const g = T.create(s, plans), at = 1 + Math.floor(r() * 400); while (!g.done && g.tick < at) T.step(g); if (g.done) continue;
  const go = (M) => { const c = JSON.parse(JSON.stringify(g)); if (M) M.listen(c); const E = M || T; const lost = {}; while (!c.done) E.step(c).forEach(e => { if (['caught','bowled','bite','trade'].includes(e.t)) lost[e.r] = e.t; }); return { c, lost }; };
  const a = go(null), b = go(T); games++;
  if (b.c.home >= a.c.home) continue; broke++;
  const hurt = Object.keys(b.lost).filter(i => a.c.runners[i].st === 'home'); hurt.forEach(i => why[b.lost[i]] = (why[b.lost[i]] || 0) + 1); if (!hurt.length) why.other = (why.other||0)+1;
  const ok = Object.keys(V).filter(n => go(V[n]).c.home >= a.c.home); ok.forEach(n => fix[n] = (fix[n]||0)+1); if (ok.length === 1) sole[ok[0]] = (sole[ok[0]]||0)+1; if (!ok.length) sole.none = (sole.none||0)+1;
} });
console.log('games', games, 'worse', broke, 'fixedBy', fix, 'onlyBy', sole, 'how lost', why);
EOF
node "$JUNIE_TMPDIR/probe2.js"
```

<a name="apart"></a>☞ In this output: `games 2123 worse 299 fixedBy { noEar: 212`

```
games 2123 worse 299 fixedBy { noEar: 212, noBowlerStun: 32, noGuardStun: 26 } onlyBy { noEar: 202, noBowlerStun: 27, none: 41, noGuardStun: 17 } how lost { caught: 320, bite: 10, bowled: 65, trade: 36 }
```

*Terminal:* A probe script compared 2,123 simulated games, finding 299 where the original configuration scored worse, and reported which tested variants recovered the lost score, with the "noEar" variant fixing the most cases (212).

## 08:02:28

**Notes**

> The whistle leaves 299 of 2,123 random moments (14%) with players lost, and switching off the listening ear removes the harm in 212 of them. Next I'll split the ear by habit and check whether the crosses show the new loss to the player.

```sh
$ cd "$JUNIE_TMPDIR" && python3 - <<'EOF'
s=open('probe2.js').read()
a=s.index('const V = {'); b=s.index('const rnd')
V='''const V = {
  showoff: variant('s', "if (held) gag(); else { r.st = 'pose';", "if (r.n > 1) gag(); else { r.st = 'pose';"),
  sleepy: variant('z', "if (held) { gag(); if (r.n > 1) r.drag = 170; }", "if (r.n > 1) { gag(); r.drag = 170; }"),
  hungry: variant('h', "else if (!ear || r.sent) {", "else {"),
  angry: variant('g', "if (held) gag(); else { r.charge", "if (r.n > 1) gag(); else { r.charge"),
  scared: variant('c', "if (held) gag(); else if (r.fear > 0)", "if (r.n > 1) gag(); else if (r.fear > 0)"),
};
'''
s=s[:a]+V+s[b:]
# which habits the squad member had
open('probe3.js','w').write(s)
EOF
node probe3.js
```

```
games 2123 worse 299 fixedBy { scared: 84, angry: 54, hungry: 31, sleepy: 8, showoff: 3 } onlyBy { scared: 76, angry: 46, none: 129, hungry: 30, sleepy: 6, showoff: 2 } how lost { caught: 320, bite: 10, bowled: 65, trade: 36 }
```

*Terminal:* A Python script was run to generate a modified probe file with five variant configurations, and running it with Node reported results for 2123 games, with 299 marked as worse.

## 08:04:03

**On the screen**

> I found that the whistle's harm comes mostly from suppressing the listening ear, so I'm holding its effects until the player's next redraw when they would cost someone, and I'm measuring the time bonus from when the last runner got home. Next I'll write tests for promises 2 and 4 so they fail before the fix.

**Notes**

> I need to switch my working directory back to where I started, since the scratch dir change was temporary. The player sees the crosses after the timeout, which include the new loss, but the whistle's cause isn't visible to them, and the game insists these aren't guesses.
>
> I'm weighing two ways to fix this in core.js: have listen() hold back its effects when they would cost a player, or defer the decision until the run resumes. Either way the whistle has to stop making things worse for someone who never drew a new line.
>
> I'm weighing whether the whistle should hold its effects until a line is actually redrawn, since applying them on the first redraw would leave a run with nothing drawn exactly as it was. That keeps the no-new-line case safe, but it conflicts with the existing test that expects the whistle to take effect right away.
>
> I'm now weighing a third option: let listen() apply its effects, then compare the resulting home count against a quiet copy and roll back if the whistle would cost someone. Checking the existing test case, the sleepy runner would never wake in the quiet copy, so the whistle helps there and stays applied.
>
> <a name="one-ear"></a>☞ I'm considering a variant of the third option: the whistle's full effects would still be applied, but per-player, so that only the runner who actually gets a new line keeps the ear. That would keep the no-new-line case safe without reverting the whistle for everyone, though it changes what the existing test about sleepers waking would be checking.
>
> <a name="fallback"></a>☞ I'm settling on a fallback: the whistle gets full effect, but if that would cost someone compared to staying silent, its effects are held back until the player first redraws a line, at which point they apply as usual.
>
> I'm settling on a redraw-time fallback: if the whistle would cost someone, I hold its effects and apply them the moment the player first draws a line, which keeps the draw-nothing case safe without breaking the existing tests.
>
> I'm thinking through a way to keep the whistle from hurting players who never draw a new line. If listen() would cost someone, I'd hold its effects back and apply them only once the player first redraws, so the draw-nothing case stays as it was while redraws behave exactly as before.
>
> I'm checking whether the whistle makes anyone's outcome worse, since a deferred version would still leave the sleepers asleep and the guards unstunned until someone draws a line. If nothing gets drawn, the run just stays as it was, which is the safe result I want.
>
> I'm checking whether the whistle ever leaves a player worse off, comparing the home count after listen() against a quiet copy of the same run. If it would cost someone, I'm planning to hold its effects back until the first redraw, so the no-line case stays as it was.
>
> I'm checking whether the whistle ever leaves someone worse off: the home count after listen() compared against a quiet copy of the run, with a rollback if it would cost a player. I'll compare only the number of players lost, not which players.
>
> I'm checking whether the deferred version needs a redraw-time hook as well, and whether the flag has to survive a resumed run or be cleared once time moves again.
>
> I'm checking whether the whistle ever makes things worse, and I'm settling on a plan for redraws: once the player draws a line, I'd apply the held-back effects, and I'd clear the hold flag whenever time moves on.
>
> I'm checking whether the full whistle could leave anyone worse off, and if it's only the player who draws a line that gets the ear, <a name="the-limit"></a>☞ a scared runner could get a new cross while I'm dragging someone else's line. That's visible and they can fix it by redrawing, so I'll accept it and keep the change minimal.
>
> I'm checking the edge cases: a redraw on a runner who isn't on the field should return early, so the hold should only be applied after that check. I also want the comparison to use `>=`, so the whistle only changes behavior when it actually costs someone.
>
> Once the fix is in core.js, I'll check the demo and app call sites still work the same, and then turn to the time bonus issue.
>
> I'm weighing whether the time bonus should be measured from the last time a runner reached home rather than from the end of the game, so the score reflects how quickly the run was actually finished. I'll use a fallback to the current tick when no last-home time is recorded, so the existing score tests keep working.
>
> I'm checking whether the time bonus should count from when the squad last got home, so faster runs score higher even when the result is the same. Everyone-home cases with balls still in flight would then still earn a positive bonus, and the HUD should settle once the last runner is in.
>
> I'm checking the bonk count: it should equal the number of rivals knocked out, and each bonk, trade, friendly or payback should register exactly once. A ball that hits an already-out rival gets skipped by the `v.st === 'out'` guard, and the trade case and the caught case both set the rival's state to out as expected.
>
> I'm planning to make the whistle's hold-back apply only to the player who draws a line, and to clear the hold whenever time moves on. I'll also switch the time bonus to count from when the last runner got home, falling back to the current tick when nothing is recorded.
>
> I'm adding a hold flag so the whistle's effects wait until the next redraw, but only when the whistle would actually cost someone, and I'm clearing that flag whenever time moves on.
>
> Now I'm writing the time-bonus change to core.js: the bonus will count from when the last runner reached home.
>
> Next I'm switching the time bonus to count from when the last runner got home, so the score reflects how quickly the run finished.
>
> I'm writing a test file that opens with a header comment and imports the game core and the field list. It sets up a counter for games played and helpers to run a game to completion and to copy state, and I'm about to add a seeded generator so the tests are repeatable.
>
> I'm moving on to the test file now, giving it a seeded generator and picking a few round-three lane settings to cycle through by field index. Next I'll write the loop for the second set of tests, running each field through every round at several moments and filling in random or plausible lines.
>
> I'm writing a deterministic test for the whistle: a hungry runner alone near a donut off the line and a guard ahead, where the whistle alone would pull him off course and cost him the run. I'll check that holding the whistle back until a redraw keeps the outcome the same as before.
>
> I'm writing a test for the donut case: a hungry runner alone, a guard ahead, where the whistle would pull him off course. I'll check that the whistle's effect waits until a redraw, and that a redraw applies it.
>
> I'm sketching the P1 search test now: for each round, a coach picks the best lane height by scanning a few options, puts a pair of neighbours on that lane, and leaves the third runner straight ahead. That's the taught plan I'll compare against.
>
> I'm working out how to make the search's "best" line fair: it needs to be compared against a taught plan over the same field, so I'm defining the taught plan as the best of a few simple heights and checking that the trick's edge is bigger than a quarter on most fields.
>
> I'm going to sketch out two tricks to test: circling back through guard positions, and waiting near the exit, and then compare each against the best taught plan over a similar number of tries per field.
>
> I'm drafting a test harness for the trick search: a few tour-style line shapes that pass the guards, a waiting loop near the exit, and a sweep for the hungry runner in round three. Each gets a budget of plans per field, to compare against the best taught shape over a similar number of tries.
>
> I'm sketching the fairness check for the trick search: each trick gets the same budget of plans per field as the taught shape, and I'll compare their best results across about 48 fields. A trick only counts as a defect if it beats the taught plan by more than a quarter on most fields, and the absolute score ceiling still applies.
>
> I'm sketching the response tests: for each field and round, a sensible plan gets a few candidate answers, with the caller either heading toward the nearest buddy or away to the emptier edge.
>
> I'm defining the "past the danger" condition for the response tests: a player counts as saved if they get home, or if they're still moving past the cross's position, beyond the loss point plus a margin, when the check ends.
>
> I'm defining the "past the danger" check for the call tests: a player counts as saved if they reach home, or if they're still on their feet and beyond the loss point when the check ends.
>
> I'm settling on how to judge the plan-finding and trick tests, and I'm going to check each answer style for a given call against a set of ordinary coach plans, counting a call as saved only if the player gets home or has clearly gotten past the point of loss.
>
> I'm planning to check the trick tests against a fairly budgeted taught plan, then prototype the call-rescue check to see how often a player can still be saved and why the failures happen.
>
> I'm drafting the pair-and-straight-ahead line generator for the second set of tests, keeping the lines simple so the checks stay readable.
>
> Now I'm writing the line generator for the second set of tests, with each runner either left on his own line, sent straight ahead, or paired up two and two.
>
> I'm writing the test loop that runs each game to the end and tallies home arrivals and knocked-out rivals. I'm checking that the score never drops while runners are still rolling, and that the count of knocked-out rivals matches the score events.
>
> I'm writing a monotonic check: with the same number of bonks, one more home should always score higher, and for a full squad, finishing four ticks sooner should score strictly more while one tick sooner should never score less.
>
> I'm checking that the score stays in step with the homes and knocked-out rivals, then I'll write the file.

**Notes**

> The whistle suppresses habits that were protecting people (fleeing when scared, charging when angry, the donut when hungry), so the harm often comes from several at once, and the time bonus only applies to rolling balls (216 of 762 full squads). Next I'll write tests for promises 2 and 4 so they fail before the fix.

- wrote `tests/promises.test.js` (90 lines). *Terminal:* A test file named promises.test.js was created containing 91 lines of tests for the game's promises, covering the whistle, points, and related scoring behavior.

```sh
$ cd . && node --test tests/promises.test.js 2>&1 | grep -v duration_ms
```

<a name="too-early"></a>☞ In this output: `ok 1 - tests/promises.test.js`

```
TAP version 13
# Subtest: tests/promises.test.js
ok 1 - tests/promises.test.js
  ---
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

*Terminal:* The promises test file ran and its single test passed with no failures.

## 08:04:11

**Notes**

> The test output lists only one entry, the file itself, with no subtests under it. I'd expected Node 20's `node --test` to report each test separately, so I'm wondering whether the file exited before its tests registered. To check, I'll run it directly and look at the raw output.
>
> I'll run `tests/promises.test.js` directly with node, since I'm not seeing any subtests listed in the output. I'm also wondering whether something at the top level, like `test.after`, or console output being captured is hiding what's happening.

**Notes**

> The test file's two promises only produced one anonymous pass, with no subtests or output under `node --test`, so I'm running the file directly to see what actually happens.

```sh
$ node tests/promises.test.js 2>&1 | grep -v duration_ms | head -60; echo ---; node --test tests/core.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; env | grep -E "^NODE" 
```

<a name="red-by-hand"></a>☞ In this output: `whistle: 1883 moments, 237 more lost, 161 fewer lost`

```
whistle: 1883 moments, 237 more lost, 161 fewer lost, 0 times kept back until a line is drawn
games played: 3774
TAP version 13
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
not ok 1 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  location: 'tests/promises.test.js:21:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly equal:
    
    237 !== 0
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0
  actual: 237
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (tests/promises.test.js:39:10)
    Test.runInAsyncScope (node:async_hooks:206:9)
    Test.run (node:internal/test_runner/test:796:25)
    Test.processPendingSubtests (node:internal/test_runner/test:526:18)
    node:internal/test_runner/harness:255:12
    node:internal/process/task_queues:140:7
    AsyncResource.runInAsyncScope (node:async_hooks:206:9)
    AsyncResource.runMicrotask (node:internal/process/task_queues:137:8)
  ...
# Subtest: the whistle never hurts: it waits for a new line when a habit was about to save him
not ok 2 - the whistle never hurts: it waits for a new line when a habit was about to save him
  ---
  location: 'tests/promises.test.js:41:1'
  failureType: 'testCodeFailure'
  error: |-
    once time runs on, the whistle is over
    
    149 !== 0
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0
  actual: 149
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (tests/promises.test.js:53:10)
    Test.runInAsyncScope (node:async_hooks:206:9)
    Test.run (node:internal/test_runner/test:796:25)
    Test.processPendingSubtests (node:internal/test_runner/test:526:18)
    Test.postRun (node:internal/test_runner/test:889:19)
    Test.run (node:internal/test_runner/test:835:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:526:7)
  ...
# Subtest: points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
not ok 3 - points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
  ---
  location: 'tests/promises.test.js:56:1'
  failureType: 'testCodeFailure'
  error: 'points drop, field 61595'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
---
# tests 38
# pass 38
# fail 0
```

Exit code 1.

*Terminal:* The promises test file reported failing assertions, while the core test suite passed all 38 tests with none failing.

## 08:04:35

**Notes**

> The test run shows only one pass, which doesn't match the expected failures, so I'm checking whether the `grep -v duration_ms` filter or the working directory is what's hiding the real results.
>
> The single "ok 1" result doesn't square with the failures I expected, and the earlier run showed the same thing with one test passing. I'm wondering whether the grep filter is swallowing something, or whether this Node version's test runner behaves oddly with this file. Rerunning the test command after the fix should show what it actually reports.

**Notes**

> Running the tests directly shows the whistle costing a player in 237 of 1883 moments, so the failure is real. I'm checking why `node --test` reported a pass on the same file before fixing anything.

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; grep -v duration_ms "$JUNIE_TMPDIR/nt.txt" | head -30; wc -l "$JUNIE_TMPDIR/nt.txt"
```

```
exit 1
TAP version 13
# whistle: 1883 moments, 237 more lost, 161 fewer lost, 0 times kept back until a line is drawn
# games played: 3774
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
not ok 1 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  location: 'tests/promises.test.js:21:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly equal:
    
    237 !== 0
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0
  actual: 237
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (tests/promises.test.js:39:10)
    Test.runInAsyncScope (node:async_hooks:206:9)
    Test.run (node:internal/test_runner/test:796:25)
    Test.processPendingSubtests (node:internal/test_runner/test:526:18)
    node:internal/test_runner/harness:255:12
    node:internal/process/task_queues:140:7
    AsyncResource.runInAsyncScope (node:async_hooks:206:9)
    AsyncResource.runMicrotask (node:internal/process/task_queues:137:8)
  ...
# Subtest: the whistle never hurts: it waits for a new line when a habit was about to save him
not ok 2 - the whistle never hurts: it waits for a new line when a habit was about to save him
91 $JUNIE_TMPDIR/nt.txt
```

*Terminal:* The promises test run finished with exit code 1, with at least two subtests ("the whistle never hurts" cases) reported as failing.

## 08:04:50

**On the screen**

> I found that the "pass" I saw earlier was a mistake from running the file and the command in parallel; `node --test` correctly reports failures, and running the file directly shows the whistle costing a player in 237 of 1883 moments. I'm now making the minimal fixes in core.js.

**Notes**

> The test run passed, but the earlier output looked off. I'm wondering whether the file hadn't been written yet when the command ran, since the create and bash calls may have executed in parallel.
>
> I'm checking the rest of the tests before I move on, and the core module still needs fixing.

**Notes**

> `node --test` is correctly reporting failures, so my earlier "pass" was a parallel-run mistake. I'm making the minimal fixes in core.js next.

- changed `js/core.js` in 7 places (failed)

```sh
$ node --test tests/promises.test.js 2>&1 | head -50; node --test tests/ 2>&1 | tail -60
```

```
TAP version 13
# whistle: 1883 moments, 237 more lost, 161 fewer lost, 0 times kept back until a line is drawn
# games played: 3774
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
not ok 1 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  duration_ms: 3852.381224
  location: 'tests/promises.test.js:21:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly equal:
    
    237 !== 0
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0
  actual: 237
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (tests/promises.test.js:39:10)
    Test.runInAsyncScope (node:async_hooks:206:9)
    Test.run (node:internal/test_runner/test:796:25)
    Test.processPendingSubtests (node:internal/test_runner/test:526:18)
    node:internal/test_runner/harness:255:12
    node:internal/process/task_queues:140:7
    AsyncResource.runInAsyncScope (node:async_hooks:206:9)
    AsyncResource.runMicrotask (node:internal/process/task_queues:137:8)
  ...
# Subtest: the whistle never hurts: it waits for a new line when a habit was about to save him
not ok 2 - the whistle never hurts: it waits for a new line when a habit was about to save him
  ---
  duration_ms: 0.872357
  location: 'tests/promises.test.js:41:1'
  failureType: 'testCodeFailure'
  error: |-
    once time runs on, the whistle is over
    
    149 !== 0
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0
  actual: 149
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (tests/promises.test.js:53:10)
    Test.runInAsyncScope (node:async_hooks:206:9)
    Test.run (node:internal/test_runner/test:796:25)
    Test.processPendingSubtests (node:internal/test_runner/test:526:18)
  duration_ms: 4718.454534
  ...
# Subtest: where the code leads: the address of the folder, the one in the page, never one from the outside
ok 88 - where the code leads: the address of the folder, the one in the page, never one from the outside
  ---
  duration_ms: 3.476551
  ...
# Subtest: the page on the phone: a front page for a good address, a friendly word for a broken one
ok 89 - the page on the phone: a front page for a good address, a friendly word for a broken one
  ---
  duration_ms: 1908.808483
  ...
# Subtest: the second screen offers the last front page to a phone
ok 90 - the second screen offers the last front page to a phone
  ---
  duration_ms: 87.038875
  ...
# worst errors: view.x 3.293, view.y 3.542, view.z 0.024, x 1.412, y 1.000, rot 0.098, size 0.043, ph 0.031, lane 3.543, leash 3.543
[... 20 lines]
  ---
  duration_ms: 134.183348
  ...
# Subtest: a wrong version or an impossible value is refused even with a correct checksum
ok 95 - a wrong version or an impossible value is refused even with a correct checksum
  ---
  duration_ms: 0.816657
  ...
# Subtest: 20,000 random strings and other junk are refused without an exception
ok 96 - 20,000 random strings and other junk are refused without an exception
  ---
  duration_ms: 148.600164
  ...
1..96
# tests 96
# suites 0
# pass 93
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 105750.854207
```

*Terminal:* The test suite ran with 96 tests, of which 93 passed and 3 failed, including the promises test file's "the whistle never hurts" test.

## 08:06:57

**Notes**

> The multi-edit came back with a not-found error, which is odd since the search strings looked right. The pattern has to match full lines, since it started mid-line, so I'll redo the edit with whole lines. I also notice the full test suite took 105 seconds, well above the one-minute target, and I want to check whether my change caused that. The duration is what I'm looking at now.
>
> The suite ran 105 seconds, well over the one-minute target, so I'm wondering whether the slowdown is from the promises test or from other tests, and whether the machine was busy with other work. I'll check how long it runs without my file and report back if it matters.

**Notes**

> The edit was rejected, so core.js is unchanged and the three tests still fail; the full suite also took 106 s, which I'll look into later. I'm applying the fixes as smaller whole-line edits next.

- changed `js/core.js`. *Terminal:* The \`listen\` function in core.js was replaced with a new \`blow\` function plus a revised \`listen\` function that only applies the whistle effect when it would not cost a runner their life.
- changed `js/core.js`. *Terminal:* The redraw function in core.js was edited to trigger a blow action when the game's unheard flag is set, clearing that flag before updating the runner's path.
- changed `js/core.js`. *Terminal:* The step function in the core.js file was updated to reset the unheard flag on each tick.
- changed `js/core.js`. *Terminal:* The search-and-replace edit in core.js added the \`unheard\` and \`last\` fields to the game state object in the \`create\` function.
- changed `js/core.js`. *Terminal:* The core.js file was edited so that when a runner reaches the goal, the game now records the current tick as the last home time.
- changed `js/core.js`. *Terminal:* The scoring function in core.js was edited to add a comment and use the last-ball timestamp (falling back to the current tick) when computing the full-squad bonus, and the file was updated successfully.

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; head -40 "$JUNIE_TMPDIR/nt.txt"; tail -12 "$JUNIE_TMPDIR/nt.txt"; node --test tests/core.test.js 2>&1 | tail -10
```

```
exit 1
TAP version 13
# whistle: 1883 moments, 0 more lost, 161 fewer lost, 237 times kept back until a line is drawn
# points: 1152 games, 185 full squads, 30 of them with a ball still rolling
# games played: 4920
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
ok 1 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  duration_ms: 8684.815679
  ...
# Subtest: the whistle never hurts: it waits for a new line when a habit was about to save him
not ok 2 - the whistle never hurts: it waits for a new line when a habit was about to save him
  ---
  duration_ms: 2.937709
  location: 'tests/promises.test.js:41:1'
  failureType: 'testCodeFailure'
  error: |-
    once time runs on, the whistle is over
    
    149 !== 0
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0
  actual: 149
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (tests/promises.test.js:53:10)
    Test.runInAsyncScope (node:async_hooks:206:9)
    Test.run (node:internal/test_runner/test:796:25)
    Test.processPendingSubtests (node:internal/test_runner/test:526:18)
    Test.postRun (node:internal/test_runner/test:889:19)
    Test.run (node:internal/test_runner/test:835:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:526:7)
  ...
# Subtest: points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
ok 3 - points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
  ---
  duration_ms: 2284.510561
  ...
# Subtest: points add up: one more at home is never less, and faster is more
  ---
  duration_ms: 2.963875
  ...
1..4
# tests 4
# suites 0
# pass 3
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 11024.855537
  ...
1..38
# tests 38
# suites 0
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15214.569789
```

*Terminal:* The promises test file ran with exit code 1 and its output was truncated, while the core test file ran separately and reported 38 tests passing with 0 failures.

## 08:07:36

**Notes**

> I'm checking why test 2's assertion expects `later.listen` to be 0 after the step and redraw, when it comes out as 149. My question is whether the whistle was kept back when `g` was listened to before the copy, since `finish(copy(g)).home` already passes.
>
> Since the whistle was ruled out by the step and redraw, I'd expect listen to end at 0, but the calculation gives 149, so the only explanation I can see is that the whistle was never kept back. Then the full blow leaves listen at 150 and the step brings it to 149, which would mean the home value stays 1 even though listening happened. I'm working through the donut distances to see whether the guard turns back toward it once the ear ends.
>
> I'm working through the donut placement numbers to find a position where, after the ear ends and he walks back toward the line, he's beyond the smelling range of the donut. Moving the donut further down to y=750 puts him out of range, so he goes to it first during the quiet run, eats, and only then rejoins the line where the guard can chase him.
>
> Now I'm going to update the board so the donut sits far enough down that the guard can't catch him, then add an assertion that the whistle is unheard.

**Notes**

> The fixes check out: the whistle costs nobody in 1883 moments, points add up, and core.test.js passes 38/38. My reproducer was flawed, so I'm moving the donut farther from the line and asserting the whistle is kept back there.

- changed `tests/promises.test.js`. *Terminal:* The test file promises.test.js was updated so the donut is moved to y=750 and an assertion that the whistle is heard (g.unheard) was added to the "whistle never hurts" test.

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; head -40 "$JUNIE_TMPDIR/nt.txt"; tail -10 "$JUNIE_TMPDIR/nt.txt"
```

```
exit 0
TAP version 13
# whistle: 1883 moments, 0 more lost, 161 fewer lost, 237 times kept back until a line is drawn
# points: 1152 games, 185 full squads, 30 of them with a ball still rolling
# games played: 4920
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
ok 1 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  duration_ms: 8562.524242
  ...
# Subtest: the whistle never hurts: it waits for a new line when a habit was about to save him
ok 2 - the whistle never hurts: it waits for a new line when a habit was about to save him
  ---
  duration_ms: 1.616842
  ...
# Subtest: points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
ok 3 - points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
  ---
  duration_ms: 1994.765169
  ...
# Subtest: points add up: one more at home is never less, and faster is more
ok 4 - points add up: one more at home is never less, and faster is more
  ---
  duration_ms: 3.060815
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 10603.773529
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 10603.773529
```

*Terminal:* The promises test file ran with Node's test runner and all 4 tests passed with 0 failures.

## 08:08:12

**On the screen**

> Over these notes, the multi-edit was rejected so the three tests still fail, the full suite ran about 105 seconds, and the fixes I've since made pass core.test.js 38/38 with the donut moved and a whistle assertion added. Next I'm going to prototype promise 3 in the scratch directory to check how often each caller answer works before committing to the full test.

**Notes**

> The 8.5 s runtime on the P2 test is too slow against the 25 s budget. Each listen step runs two ahead() calls, and each of those copies JSON and collects walks and links every 20 ticks, so those repeated calls are probably where the time goes.
>
> I'm cutting the sampling to about 1100 moments by lowering tries from 7 to 4 per field-round, which should bring the runtime to roughly 5 s. I'm also weighing whether P2 should sample at the call moment, and I'm settling on keeping the random moments there while P3 covers the moments right after listen.
>
> Next I'll prototype P3 in scratch to see the shares and reasons before committing to the full design.
>
> I'm planning the next check: for each field and round I'll place a plausible coach plan, find the earliest loss, and set a callout time just before it. Then I'll listen, try each possible answer on a copy of the game, and see whether the caller ends up safe and past the danger.
>
> I'm sketching the candidate answers for the caller: run toward the nearest buddy, have the buddy come to the caller, meet halfway, or peel off toward the emptier edge, with the fifth option being to keep straight but delay.
>
> I'm laying out the answers to try, with a detour back and forth for the caller and another for the buddy, each in a couple of variants, and stopping at the first one that works. Roughly 600 to 800 calls should still fit in about two seconds.
>
> I'm going to check how often each answer works, and I'll prototype the sampling before committing to the full test.

**Notes**

> All four tests for promises 2 and 4 pass, though the whistle test is slow at 8.6 s, so I'll sample fewer moments there. Next I'm prototyping promise 3 in the scratch directory.

- changed `tests/promises.test.js`. *Terminal:* The loop count in the promises test file was changed from 7 to 4 iterations.

```sh
$ cat > "$JUNIE_TMPDIR/p3.js" <<'EOF'
const R = '', T = require(R + 'js/core.js'), F = require(R + 'js/fields.js');
const LAST = [[2,0,2],[1,2,1],[3,1,0],[0,1,3]], copy = g => JSON.parse(JSON.stringify(g));
const height = r => T.TOP + 20 + r() * (T.BOT - T.TOP - 40), across = y => [[430, y], [1000, y]];
function draw(s, r) { const how = r(), y = [height(r), height(r), height(r)]; return s.runners.map((u, i) => across(how < .25 ? u.y : how < .6 ? height(r) : y[i >> 1] + (i % 2 ? 22 : -22))); }
const clampX = x => Math.max(90, Math.min(1440, x)), clampY = y => Math.max(T.TOP, Math.min(T.BOT, y));
const on = (x, y) => [clampX(x), clampY(y)];
function answers(g, id) {
  const rest = T.rest(g), me = g.runners[id], out = [];
  const pals = g.runners.filter(o => o !== me && T.onField(o) && !o.power).sort((a, b) => Math.hypot(a.x-me.x,a.y-me.y) - Math.hypot(b.x-me.x,b.y-me.y)).slice(0, 2);
  const later = (o, d) => { const x = o.x, p = []; for (let i = 0; i < d; i++) p.push(on(x - 90, o.y), on(x + 10, o.y)); return p.concat(rest[o.id].length ? rest[o.id] : [[1440, o.y]]); };
  pals.forEach(b => { const d = me.y < b.y ? -22 : 22;
    for (const lead of [60, 220]) {
      const x = Math.max(me.x, b.x) + lead, y = (me.y + b.y) / 2;
      out.push(['to buddy', [[id, [on(b.x + lead, b.y + d), on(1000, b.y + d), on(1440, b.y + d)]]]]);
      out.push(['buddy comes', [[b.id, [on(me.x + lead, me.y - d), on(1000, me.y - d), on(1440, me.y - d)]]]]);
      out.push(['meet halfway', [[id, [on(x, y + d), on(1440, y + d)]], [b.id, [on(x, y - d), on(1440, y - d)]]]]);
    } });
  const up = g.rivals.filter(v => v.st !== 'out'), busy = e => up.filter(v => Math.abs(v.y - e) < 200).length;
  const edges = [T.TOP + 15, T.BOT - 15].sort((a, b) => busy(a) - busy(b));
  edges.forEach(e => { out.push(['to the edge', [[id, [on(me.x + 60, e), on(1300, e)]]]]); });
  for (const d of [1, 3]) out.push(['later', [[id, later(me, d)]]]);
  if (pals[0]) for (const d of [1, 3]) out.push(['buddy later', [[pals[0].id, later(pals[0], d)]]]);
  return out;
}
let calls = {}, t0 = Date.now(), n = 0, per = {}, why = {}, nocall = 0, react = +process.env.REACT || 10;
F.forEach((f, k) => { for (let round = 0; round < 3; round++) { const r = T.rng(f*17+round), s = T.setup(f, round, LAST[k%4]);
  for (let t = 0; t < +(process.env.N||2); t++) {
    const g = T.create(s, draw(s, r)); n++; const fate = T.ahead(g).lost.sort((a,b)=>a.tick-b.tick)[0]; if (!fate) continue;
    const at = Math.max(60, fate.tick - T.LEAD) + react; while (!g.done && g.tick < at) T.step(g);
    if (g.done || g.tick >= fate.tick || !T.onField(g.runners[fate.r])) { nocall++; continue; }
    T.listen(g); let best = null, how = null;
    for (const [name, lines] of answers(g, fate.r)) { const c = copy(g); lines.forEach(([i, l]) => T.redraw(c, i, l)); n++; const l = T.ahead(c).lost.find(o => o.r === fate.r);
      if (!l) { best = 'home'; how = name; break; } if (!best && l.why !== 'late' && l.tick > fate.tick + 60 && l.x > fate.x + 60) { best = 'past'; how = name; } }
    const key = round + 1, w = fate.why; per[key] = per[key] || {calls:0, home:0, past:0, lead:0}; why[w] = why[w] || {calls:0, home:0, past:0}; per[key].calls++; why[w].calls++; if (best) { per[key][best]++; why[w][best]++; calls[how] = (calls[how]||0)+1; }
    if (fate.tick - T.LEAD < 60) per[key].lead++;
  } } });
console.log('runs', n, 'ms', Date.now()-t0, 'nocall', nocall); console.log(per); console.log(why); console.log(calls);
EOF
node "$JUNIE_TMPDIR/p3.js"; REACT=1 node "$JUNIE_TMPDIR/p3.js"; REACT=40 node "$JUNIE_TMPDIR/p3.js"
```

```
runs 3346 ms 5034 nocall 0
{
  '1': { calls: 135, home: 135, past: 0, lead: 62 },
  '2': { calls: 153, home: 140, past: 12, lead: 121 },
  '3': { calls: 188, home: 159, past: 24, lead: 156 }
}
{
  caught: { calls: 88, home: 88, past: 0 },
  crowd: { calls: 108, home: 88, past: 17 },
  lane: { calls: 85, home: 72, past: 13 },
  sleep: { calls: 79, home: 74, past: 5 },
  trade: { calls: 84, home: 84, past: 0 },
  bite: { calls: 32, home: 28, past: 1 }
}
{
  'to buddy': 269,
  'meet halfway': 38,
  later: 14,
  'to the edge': 71,
  'buddy comes': 72,
  'buddy later': 6
}
runs 3282 ms 5079 nocall 0
{
  '1': { calls: 135, home: 135, past: 0, lead: 62 },
  '2': { calls: 153, home: 141, past: 10, lead: 121 },
  '3': { calls: 188, home: 161, past: 24, lead: 156 }
}
{
  caught: { calls: 88, home: 87, past: 1 },
  crowd: { calls: 108, home: 88, past: 17 },
  lane: { calls: 85, home: 73, past: 12 },
  sleep: { calls: 79, home: 76, past: 3 },
  trade: { calls: 84, home: 84, past: 0 },
  bite: { calls: 32, home: 29, past: 1 }
}
{
  'to buddy': 273,
  'meet halfway': 44,
  later: 13,
  'to the edge': 73,
  'buddy comes': 64,
  'buddy later': 4
}
runs 3515 ms 4916 nocall 0
{
  '1': { calls: 135, home: 134, past: 1, lead: 62 },
  '2': { calls: 153, home: 137, past: 10, lead: 121 },
  '3': { calls: 188, home: 154, past: 26, lead: 156 }
}
{
  caught: { calls: 88, home: 86, past: 2 },
  crowd: { calls: 108, home: 80, past: 18 },
  lane: { calls: 85, home: 75, past: 8 },
  sleep: { calls: 79, home: 74, past: 3 },
  trade: { calls: 84, home: 84, past: 0 },
  bite: { calls: 32, home: 26, past: 6 }
}
{
  'to buddy': 258,
  later: 18,
  'buddy comes': 60,
  'to the edge': 84,
  'meet halfway': 34,
  'buddy later': 8
}
```

*Terminal:* The script ran successfully, completing 3346 runs with most fates resolved as "home."

## 08:08:44

**Notes**

> I'm working out how many calls fall under the lead threshold, which puts most of the losses before tick 210, within about 3.5 seconds of the start. The warning would then fire at tick 60, and the screen text is about two and a half seconds before
>
> I'm checking how short the warning gets, since most calls seem to come well under 150 ticks before a loss. I also need the share of calls under that threshold, and the minimum warning time, to see whether a loss can happen before the alarm has a chance to fire.
>
> Next I'm looking at the calls that can't be answered, to see whether they come from a real bug or whether no valid line exists. I'll print each one with its round, reason, and timing, then run a larger random search to check whether any line saves it.

**Notes**

> Coach-style answers stop the danger in 98–100% of 476 calls, with the home rate falling from 100% to 85% over three rounds. Next I'll measure warning length and brute-force the unanswered calls to find their cause.

```sh
$ cd "$JUNIE_TMPDIR" && python3 - <<'EOF'
s=open('p3.js').read()
s=s.replace("for (let t = 0; t < +(process.env.N||2); t++) {","for (let t = 0; t < +(process.env.N||6); t++) {")
s=s.replace("const key = round + 1,","warn.push(fate.tick - Math.max(60, fate.tick - T.LEAD));\n    if (!best) { const ids = g.runners.filter(T.onField).map(o=>o.id), rr = T.rng(n); let brute = null; for (let q = 0; q < 1500 && !brute; q++) { const c = copy(g), mine = [fate.r].concat(q%3 ? [ids[Math.floor(rr()*ids.length)]] : []).concat(q%3==2 ? ids : []); const y = height(rr); [...]
s=s.replace("let calls = {},","const warn = [], bad = []; let calls = {},")
s+="warn.sort((a,b)=>a-b); console.log('warning ticks: min', warn[0], 'p10', warn[warn.length/10|0], 'median', warn[warn.length/2|0], 'share full', warn.filter(w=>w>=150).length/warn.length); console.log(bad);\n"
open('p3b.js','w').write(s)
EOF
node p3b.js; cd .
```

```
runs 10015 ms 26464 nocall 0
{
  '1': { calls: 395, home: 395, past: 0, lead: 170 },
  '2': { calls: 456, home: 423, past: 29, lead: 360 },
  '3': { calls: 566, home: 479, past: 73, lead: 449 }
}
{
  caught: { calls: 283, home: 281, past: 2 },
  trade: { calls: 227, home: 226, past: 1 },
  crowd: { calls: 331, home: 270, past: 50 },
  lane: { calls: 244, home: 216, past: 28 },
  sleep: { calls: 229, home: 214, past: 15 },
  bite: { calls: 103, home: 90, past: 6 }
}
{
  'to buddy': 796,
  'meet halfway': 132,
  'buddy comes': 199,
  later: 40,
  'to the edge': 221,
  'buddy later': 11
}
warning ticks: min 51 p10 60 median 82 share full 0.30910374029640086
[
  [
    61595,      3,
    'crowd',    'showoff',
    'lost@241', 'call@91',
    'x404',     'home'
  ],
  [
    61628,      3,
    'crowd',    'scared',
    'lost@234', 'call@84',
    'x477',     'home'
  ],
  [
    62445,      3,
    'bite',     'sleepy',
    'lost@237', 'call@87',
    'x450',     'home'
  ],
  [
    62445,      3,
    'bite',     'sleepy',
    'lost@237', 'call@87',
    'x385',     'home'
  ],
  [
    62313,      2,
    'crowd',    'showoff',
    'lost@253', 'call@103',
    'x541',     'home'
  ],
  [
    62313,      3,
    'crowd',    'showoff',
    'lost@236', 'call@86',
    'x486',     'home'
  ],
  [
    60473,      3,
    'bite',     'sleepy',
    'lost@236', 'call@86',
    'x453',     'home'
  ],
  [
    60558,      3,
[... 43 lines]
    'lost@237', 'call@87',
    'x490',     'home'
  ],
  [
    60409,      3,
    'bite',     'showoff',
    'lost@229', 'call@79',
    'x429',     'home'
  ],
  [
    60461,      3,
    'crowd',    'showoff',
    'lost@247', 'call@97',
    'x415',     'home'
  ],
  [
    61596,      2,
    'crowd',    'scared',
    'lost@234', 'call@84',
    'x420',     'home'
  ]
]
```

*Terminal:* The script modified and ran a simulation (p3b.js) that completed successfully, reporting run counts, call outcomes per category, warning tick statistics, and a list of lost-runner cases.

## 08:09:50

**Notes**

> Now I'm sorting out why the warning is so short: the median is only 82 ticks, and just 31% get the full 150. The loss happens early, around x 400 to 550, because the guards only start running toward that area from x 660. The cause looks like the app's canCall check requiring more than one second, while the design promises two and a half seconds of warning, and the core LEAD value is 150, so the loss lands near tick 200 minus 150.
>
> I'm checking whether the 82-tick median fits the numbers: if the loss lands at tick 142, the warning is about 82 ticks, which matches. Most losses fall before 3.5 seconds, so the call often comes with less than the promised two and a half seconds. I'll report this and leave the one-second guard in app.js unchanged.
>
> I'm checking the 18 unanswered calls with a brute-force search, and every one of them has a line that brings the player home, so a new line does exist in each case. The coach-style answers missed those lines, though, and across all 1,417 calls they still found one 98.7% of the time, so the promise that a new line always exists holds up. I'll write a test that asserts every sampled call is answerable and that records which reasons made the hardest cases.
>
> I'm settling on the test's time budget: the brute-force fallback is fast enough for the handful of leftover calls, so the real cost is the full coach-answer pass. Keeping the plan count low (about one plan per field round) should put the whole suite near twenty seconds, which leaves room on a busy machine.
>
> I'm weighing how to report the answer success rates: per-answer rates alone would show what each line saves, which is more informative than a first-success tally that depends on the order of checks. I'll decide how to present that in the test output.
>
> I'm comparing the per-answer success rates: bite reaches 93% with coach-style answers and crowd reaches 97%, while lane and sleep are both at 100%. Because the loss in these cases happens at a different x than where the dog sits, the bite result depends on when the call is made rather than where the loss occurs.
>
> Now I'm writing a helper that maps a point onto the field's bounds, then a function that lists what a coach would try for the player who calls, with each option named and holding the lines to run.
>
> Writing the answer-generator code...
>
> Still writing answer generator...
>
> Still writing answer generator...
>
> Still writing the search function...
>
> Still writing the brute-force search for the test...
>
> Setting up the test loop: each round draws a game, finds the first loss, and places the call a second-and-a-half ahead of it.
>
> Now I'm setting up the test loop: each round draws a game, finds the first loss, and places the call a second-and-a-half ahead of that loss, then checks whether any coach-style answer brings the player home.
>
> I'm tallying how many calls end up home, past the danger, or beyond these answers, and I'll break those rates down by reason as well. I'm also printing how many calls were skipped and what share got the full two and a half seconds of warning.

**Notes**

> None of the sampled calls was unanswerable, so promise 3 needs no core change. The warning often runs under 2.5 s because app.js takes no click in the first second, which I'll report; next I'm adding the promise 3 test.

- changed `tests/promises.test.js`. *Terminal:* The test file promises.test.js was edited to replace the final logging line with new helper functions for generating player strategies and an after-test game counter, and the file now has 141 lines.
- changed `tests/promises.test.js`. *Terminal:* The test file promises.test.js was edited to replace the final logging line with a new test that checks whether a call can be answered with a line that gets the runner home or past danger.

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; head -40 "$JUNIE_TMPDIR/nt.txt"; tail -12 "$JUNIE_TMPDIR/nt.txt"
```

```
exit 0
TAP version 13
# whistle: 1084 moments, 0 more lost, 104 fewer lost, 141 times kept back until a line is drawn
# points: 1152 games, 185 full squads, 30 of them with a ball still rolling
# calls, round 1: 135, home 100%, past it 0%, 0 needed another line, 0 had none
# calls, round 2: 153, home 92%, past it 8%, 1 needed another line, 0 had none
# calls, round 3: 188, home 85%, past it 13%, 5 needed another line, 0 had none
#   caught: 87 calls, home 100%, home or past 100%
#   crowd: 109 calls, home 82%, home or past 97%
#   lane: 85 calls, home 85%, home or past 100%
#   sleep: 79 calls, home 94%, home or past 100%
#   trade: 84 calls, home 100%, home or past 100%
#   bite: 32 calls, home 88%, home or past 91%
#   first answer that got him home: {"to the buddy":234,"meet halfway":39,"later":15,"to the edge":69,"buddy comes":71,"buddy later":6}
#   full 2.5 s of warning in 29% of the calls, 0 lost too early for any
# games played: 6714
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
ok 1 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  duration_ms: 6412.61076
  ...
# Subtest: the whistle never hurts: it waits for a new line when a habit was about to save him
ok 2 - the whistle never hurts: it waits for a new line when a habit was about to save him
  ---
  duration_ms: 2.207226
  ...
# Subtest: points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
ok 3 - points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
  ---
  duration_ms: 2822.092781
  ...
# Subtest: points add up: one more at home is never less, and faster is more
ok 4 - points add up: one more at home is never less, and faster is more
  ---
  duration_ms: 2.787995
  ...
# Subtest: a call can be answered: there is a new line that gets him home, or past this danger
ok 5 - a call can be answered: there is a new line that gets him home, or past this danger
  ---
  duration_ms: 10136.576476
  ...
  ---
  duration_ms: 10136.576476
  ...
1..5
# tests 5
# suites 0
# pass 5
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 19431.754296
```

*Terminal:* The test file tests/promises.test.js was run and all 5 tests passed with 0 failures.

## 08:10:41

**On the screen**

> I confirmed that none of the 476 sampled calls was unanswerable, so the third promise holds without core changes, though the test suite takes 19.4 seconds and needs trimming. Next I'll prototype the point-farming tricks against the taught plan in a scratch directory, giving each the same number of tries.

**Notes**

> Timing is already at 19.4 s before the next phase, and the numbers look noisy. The whistle step is costlier per item than the earlier run, probably because of the extra walks and links, so I want to check the machine load before trusting these figures.
>
> I'm cutting the run counts to fit the time budget: fewer moments for the whistle check, one plan instead of two for the field rounds, and fewer games for the last phase. I'll confirm the machine load first before trusting any of these numbers.
>
> I'm laying out the round designs now: in round one, a pair plus a solo runner, with tricks like moving all three together, touring the guards, circling, or waiting near the exit. Round two adds the bowler and four guards, so I'm considering two pairs beside the ball's lane, touring the guards, waiting near the exit, circling, and sending the ball back with angry to hit the bowler and guards.
>
> Now I'm weighing the score ceiling for each round: with a full squad, the bonk bonuses cap out at 120 in round one and 300 in rounds two and three, and the time bonus tops out near 100. Taught play in round two with one or two bonks still comes to about 760, so the full-squad maximum is roughly 1.3 times that.
>
> The score ceiling check in rounds two and three only clears 25% if nearly every bonk lands with the whole squad home, which is a tight bar. Round one is different: a lone runner lost makes the taught plan score roughly 260, against about 600 for a trio run, so the gap there is well over 25%. Still, the question is what the game actually teaches in round one, since the taught plan leaves the third runner behind. I'm considering whether the fair comparison is the pair plus the third runner saved by the timeout, because that's the lesson the round is meant to carry.
>
> I'm settling on the trio's edge: without a timeout, it beats the bare pair by more than 25% on every field, while the timeout-rescued pair only ties it, so I'll report both. <a name="bare-pair"></a>☞ That gap is meant to be broken in round two, so I'm leaving the balance alone and documenting it. For the first test, I'll check that no round-two or round-three trick clears the taught plan by 25% on more than half the fields, and that the trio does beat the bare pair everywhere.
>
> I'm going to test a few more approaches per round, including a random-waypoint search, and give each the same number of tries as the taught plan so the comparison is fair.
>
> I'm sketching the plan generators now: a taught version for each round, with the pairs and the hungry donut play, plus a tour routine that sends each group through the guards in order before the exit.
>
> I'm sketching the remaining trick generators now: a circling routine that loops a group around the centre, a wait routine that paces near the exit, and a sweep that lets the hungry runner eat the donut before touring every rival, with a random-waypoint search for anything I might have missed. Each gets the same number of tries per field, and I'll run the prototype across all 96 fields with 30 tries apiece.

**Notes**

> Promise 3 passes with 0 unanswerable calls out of 476, and all five tests take 19.4 s, so I need to trim samples to bring promise 1 under 25 s. Next I'll prototype the point-farming tricks against the taught plan in the scratch directory, giving each the same generous number of tries.

```sh
$ cat > "$JUNIE_TMPDIR/p1.js" <<'EOF'
const R = '', T = require(R + 'js/core.js'), F = require(R + 'js/fields.js');
const LAST = [[2,0,2],[1,2,1],[3,1,0],[0,1,3]];
const height = r => T.TOP + 20 + r() * (T.BOT - T.TOP - 40), across = y => [[430, y], [1000, y]];
const cy = y => Math.max(T.TOP, Math.min(T.BOT, y));
function safe(s) { const b = s.rivals.find(v => v.kind === 'bowler'), ok = []; for (let y = T.TOP + 30; y <= T.BOT - 30; y += 10) if (T.safeY(y, b, s.dog)) ok.push(y); return ok; }
const pick = (l, r) => l[Math.floor(r() * l.length)];
function heights(s, r) { if (s.round === 0) return [height(r), height(r)]; const ok = safe(s); for (;;) { const a = pick(ok, r), b = pick(ok, r); if (b - a >= 200) return [a, b]; } }
function groups(s, r) { // taught groups: [members], hungry apart in round 3
  const h = s.runners.findIndex(u => u.kind === 'hungry'), o = s.runners.map((u, i) => i).filter(i => i !== h);
  if (s.round === 0) { const a = r() < .5 ? 0 : 1; return { h: -1, g: [[a, a+1], [a ? 0 : 2]] }; }
  const g = r() < .5 ? [[o[0], o[1]], [o[2], o[3]]] : [[o[0], o[2]], [o[1], o[3]]]; return { h: s.round === 2 ? h : -1, g: s.round === 2 ? g : [[0,1],[2,3]] };
}
function build(s, r, shape, opt) {
  let { h, g } = groups(s, r); if (opt && opt.one) { g = [s.runners.map((u,i)=>i).filter(i => i !== h)]; }
  const [y, z] = heights(s, r), p = [];
  g.forEach((m, j) => { const v = j ? z : y; m.forEach((i, k) => { const off = m.length > 1 ? (k - (m.length-1)/2) * 44 : 0; const u = s.runners[i]; p[i] = (m.length === 1 && !(opt && opt.one) ? across(u.y) : shape(j, v, r).map(q => [q[0], cy(q[1] + off)])); }); });
  if (h >= 0) { const d = s.donuts[0], ok = safe(s), e = ok.slice().sort((a,b)=>Math.abs(a-d.y)-Math.abs(b-d.y))[0]; p[h] = [[d.x - 60, d.y], [d.x, d.y], [d.x + 80, e]].concat(opt && opt.sweep ? tour(s.rivals.slice().sort(() => r() - .5), r) : [[1000, e]]); }
  return p;
}
const tour = (rv, r) => rv.map(v => [v.x, v.y]).concat([[1300, height(r)]]);
const taught = (s, r) => build(s, r, (j, v) => across(v));
const TRICKS = {
  together: (s, r) => build(s, r, (j, v) => across(v), { one: true }),
  through: (s, r) => { const rv = s.rivals.slice().sort((a,b)=>a.y-b.y), half = Math.ceil(rv.length/2), cut = r() < .5; return build(s, r, (j) => tour(rv.slice(j ? half : 0, j ? rv.length : half).sort((a,b)=> cut ? a.x-b.x : b.x-a.x), r)); },
  circles: (s, r) => { const x = 700 + r()*400, rad = 90 + r()*120, laps = 1 + Math.floor(r()*2); return build(s, r, (j, v) => { const p = [[x-rad, v]]; for (let a = 1; a <= laps*8; a++) p.push([x - rad*Math.cos(a*Math.PI/4), cy(v + rad*Math.sin(a*Math.PI/4))]); p.push([1300, v]); return p; }); },
  waiting: (s, r) => { const x = 1200 + r()*180, n = 1 + Math.floor(r()*4); return build(s, r, (j, v) => { const p = [[430, v], [x, v]]; for (let i = 0; i < n; i++) p.push([x - 120, v], [x, v]); return p; }); },
  sweep: (s, r) => s.round === 2 ? build(s, r, (j, v) => across(v), { sweep: true }) : null,
  wild: (s, r) => { const pt = () => [300 + r()*1100, height(r)], n = 1 + Math.floor(r()*3); return build(s, r, () => Array.from({length:n}, pt), { one: r() < .2, sweep: r() < .5 }); }
};
const K = +process.env.K || 30;
for (let round = 0; round < 3; round++) {
  const res = {}; let base = 0, n = 0;
  F.forEach((f, k) => { const s = T.setup(f, round, LAST[k%4]), r = T.rng(f*19+round);
    const best = gen => { let b = null; for (let t = 0; t < K; t++) { const p = gen(s, r); if (!p) return null; const g = T.run(s, p), v = T.score(g); if (!b || v > b.v) b = { v, home: g.home, bonks: g.bonks, tick: g.tick, f }; } return b; };
    const t = best(taught); base += t.v; n++;
    Object.keys(TRICKS).forEach(name => { const b = best(TRICKS[name]); if (!b) return; const q = res[name] || (res[name] = { sum: 0, far: 0, more: 0, top: null }); q.sum += b.v; if (b.v > t.v * 1.25) q.far++; if (b.v > t.v) q.more++; if (!q.top || b.v - t.v > q.top.gain) q.top = { gain: b.v - t.v, taught: t.v, ...b }; });
  });
  console.log('round', round+1, 'taught avg', Math.round(base/n)); Object.keys(res).forEach(k => { const q = res[k]; console.log('  ', k, 'avg', Math.round(q.sum/n), 'far', q.far, 'more', q.more, 'of', n, JSON.stringify(q.top)); });
}
EOF
time node "$JUNIE_TMPDIR/p1.js"; uptime
```

```
round 1 taught avg 684
   together avg 705 far 0 more 78 of 96 {"gain":67,"taught":664,"v":731,"home":3,"bonks":3,"tick":398,"f":62981}
   through avg 674 far 0 more 44 of 96 {"gain":55,"taught":668,"v":723,"home":3,"bonks":3,"tick":430,"f":62625}
   circles avg 657 far 0 more 23 of 96 {"gain":23,"taught":668,"v":691,"home":3,"bonks":3,"tick":557,"f":61631}
   waiting avg 686 far 0 more 37 of 96 {"gain":48,"taught":667,"v":715,"home":3,"bonks":3,"tick":462,"f":60669}
   wild avg 686 far 0 more 59 of 96 {"gain":65,"taught":666,"v":731,"home":3,"bonks":3,"tick":397,"f":61155}
round 2 taught avg 913
   together avg 200 far 0 more 0 of 96 {"gain":-593,"taught":913,"v":320,"home":2,"bonks":3,"tick":388,"f":60909}
   through avg 827 far 0 more 65 of 96 {"gain":95,"taught":913,"v":1008,"home":4,"bonks":5,"tick":409,"f":61852}
   circles avg 922 far 0 more 57 of 96 {"gain":62,"taught":912,"v":974,"home":4,"bonks":5,"tick":545,"f":61596}
   waiting avg 897 far 0 more 0 of 96 {"gain":-15,"taught":912,"v":897,"home":4,"bonks":4,"tick":551,"f":61595}
   wild avg 807 far 0 more 42 of 96 {"gain":100,"taught":913,"v":1013,"home":4,"bonks":5,"tick":390,"f":61414}
round 3 taught avg 988
   together avg 506 far 0 more 8 of 96 {"gain":96,"taught":1003,"v":1099,"home":5,"bonks":5,"tick":446,"f":61745}
   through avg 703 far 0 more 23 of 96 {"gain":175,"taught":909,"v":1084,"home":5,"bonks":5,"tick":503,"f":61259}
   circles avg 912 far 0 more 41 of 96 {"gain":176,"taught":852,"v":1028,"home":5,"bonks":5,"tick":730,"f":60841}
   waiting avg 984 far 0 more 6 of 96 {"gain":95,"taught":997,"v":1092,"home":5,"bonks":5,"tick":473,"f":60257}
   sweep avg 1002 far 0 more 85 of 96 {"gain":161,"taught":856,"v":1017,"home":5,"bonks":5,"tick":774,"f":63033}
   wild avg 714 far 0 more 13 of 96 {"gain":100,"taught":998,"v":1098,"home":5,"bonks":5,"tick":447,"f":62791}

real	3m31.655s
user	3m32.725s
sys	0m0.900s
 08:14:15 up 12 days,  4:43,  1 user,  load average: 21.29, 14.36, 6.80
```

*Terminal:* The script ran successfully over three rounds, with several alternative tricks scoring above the baseline on average in some rounds.

## 08:14:52

**Notes**

> I'm checking the results under an equal budget, and the taught approach already seems to get everyone home in round 1. That makes me wonder whether the heights matter at all for the lone agent, since it just goes straight ahead.
>
> I'm weighing whether "a pair" means the two drawn with the third left alone or the third sent straight ahead too. The demo only shows the pair, so the closest reading is a bare pair, which gets two home and lands around 200.
>
> Comparing the trick against a taught plan drawn as the coach would, I'm checking whether the trio still wins by more than 25%. Round 1 looks like a clear win against a bare pair but not against the pair plus a third sent straight ahead. Rounds 2 and 3 show no field beating the plan by that margin, and the comparison only holds up if the taught plan gets the same optimization effort.
>
> I'm comparing the best trick results against the taught plan by round, noting that the taught plan's averages already look high in round 1 and that the winning margins stay under 25% in every round.
>
> I'm thinking about whether the score can be gamed by the ball knocking out guards on its own, since bonks might pay out even when nobody plays.
>
> I'm now checking whether the score can be gamed without playing at all, but the bonks-and-home breakdown shows nothing that pays out on an empty run. Next I'll set up a smaller comparison, with fewer tries per field and a subset of fields, so it finishes within the time limit under the current machine load.
>
> I'm working out how many fields to test given the time limit, and I'm planning to use equal tries for the taught plan and the trick candidates. That means thinning to every third field and trimming the other checks so the run finishes in time.
>
> I'm moving on to the test-time budget: roughly 240 calls for the pricing checks, about 800 moments for the timing checks, and around 860 games for the last promise, with the whole run landing near 16 seconds under the current load.
>
> I'm writing the first promise's test, which compares the lines that farm points against the taught plan using the same number of tries for each.
>
> I'm setting up the group-makeup helper for the first test: in round one it pairs off the first two runners with the third sent on alone, while in later rounds it keeps the hungry runner apart and splits the rest into two pairs.
>
> Still writing the line-drawing helper...
>
> Still working out the lone runner's route: with no offset it just heads straight across at its own height.
>
> I'm sketching the trick routes now: taught plan as a straight run, a bunched-together option for round 1, a split-through route, circles, and a waiting route, with a sweep added in round 3.
>
> Still writing the test loop: for each round I'm scoring the taught plan and each trick on the thinned-down set of fields, with the same number of tries for both.
>
> Now I'm spelling out the bare-pair check for round one and how the trio should compare against it.
>
> I'm merging the separate tests into one per promise, folding the P2 reproducer and the P4 monotonic check into their promise tests, and moving P4 to the end so the order runs 1 through 4. I'll do that in small edits to keep each change manageable.
>
> I'm adding the game-count helper to the test, merging the two P2 tests into one, and pulling the P4 tests out so I can re-add them at the end.

**Notes**

> Testing showed no trick beats the taught plan by more than about a quarter on any field, so I'm shrinking samples due to the heavy machine load and adding promise 1.

```sh
$ cd . && python3 - <<'EOF'
p='tests/promises.test.js'; s=open(p).read()
def cut(a,b):
    global s
    i=s.index(a); j=s.index(b); block=s[i:j]; s=s[:i]+s[j:]; return block
# keep the points tests aside: they move behind the call, in the order of the promises
points=cut("test('points add up: 100 each", "const on = (x, y)")
open('$JUNIE_TMPDIR/points.js','w').write(points)
open(p,'w').write(s)
EOF
```

```
Command output: <empty>
```

*Terminal:* The point-related tests were removed from the promises test file and saved to a separate temporary file, and the command completed successfully.

```sh
$ cd . && python3 - <<'EOF'
p='tests/promises.test.js'; s=open(p).read()
def sub(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
sub("test('the whistle never hurts: blown at any moment, with nothing new drawn', () => {\n  let tried = 0, kept = 0, worse = 0, better = 0;",
"test('the whistle never hurts: blown at any moment, with nothing new drawn', () => {\n  const played = since();\n  let tried = 0, kept = 0, worse = 0, better = 0;")
sub("n < 4; n++) {\n        const g = T.create(s, draw(s, r)), at","n < 3; n++) {\n        const g = T.create(s, draw(s, r)), at")
sub("  console.log('whistle: %d moments, %d more lost, %d fewer lost, %d times kept back until a line is drawn',\n    tried, worse, better, kept);\n  assert.strictEqual(worse, 0);\n});\ntest('the whistle never hurts: it waits for a new line when a habit was about to save him', () => {\n",
"  console.log('whistle: %d moments, %d games; %d times more lost, %d times fewer, %d times kept back until a line',\n    tried, played(), worse, better, kept);\n  assert.strictEqual(worse, 0);\n  savedByHabit();\n});\n// The case in small: it has to wait for a new line when a habit was about to save somebody.\nfunction savedByHabit() {\n")
sub("  assert.strictEqual(later.listen, 0, 'once time runs on, the whistle is over');\n});\n","  assert.strictEqual(later.listen, 0, 'once time runs on, the whistle is over');\n}\n")
sub("let games = 0;   // every run to the end, forecasts included\n","let games = 0;   // every run to the end, forecasts included\nconst since = () => { const was = games; return () => games - was; };\n")
open(p,'w').write(s)
EOF
```

```
Command output: <empty>
```

*Terminal:* The test file tests/promises.test.js was edited with a Python script that applied several text replacements, and the command completed successfully with no output.

## 08:15:04

**Notes**

> I'm adding P4 back as one merged test, placed before `test.after` and after P3, using search_replace to insert it. I'll also make the P3 changes, setting the check to n < 1 and printing the game count, and then insert P1 before the whistle test.

**Notes**

> I merged the two whistle tests and set the points tests aside; next I'll restore the points check as one test after the call test, trimmed to one plan per field and round.

- changed `tests/promises.test.js` in 4 places. *Terminal:* The promises test file was edited in four places, adding a new scoring test with a run counter and changing the call-answering test's game loop and log output.

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; head -25 "$JUNIE_TMPDIR/nt.txt"; tail -9 "$JUNIE_TMPDIR/nt.txt"; uptime
```

<a name="811-whistles"></a>☞ In this output: `811 moments, 1622 games; 0 times more lost`

```
exit 0
TAP version 13
# whistle: 811 moments, 1622 games; 0 times more lost, 80 times fewer, 103 times kept back until a line
# points: 1152 games, 185 full squads, 30 of them with a ball still rolling
# calls, round 1: 73, home 100%, past it 0%, 0 needed another line, 0 had none
# calls, round 2: 75, home 89%, past it 9%, 1 needed another line, 0 had none
# calls, round 3: 94, home 88%, past it 10%, 2 needed another line, 0 had none
#   caught: 48 calls, home 100%, home or past 100%
#   crowd: 59 calls, home 81%, home or past 97%
#   sleep: 41 calls, home 90%, home or past 100%
#   trade: 42 calls, home 100%, home or past 100%
#   lane: 40 calls, home 93%, home or past 100%
#   bite: 12 calls, home 92%, home or past 92%
#   first answer that got him home: {"to the buddy":126,"later":8,"to the edge":33,"buddy comes":34,"buddy later":3,"meet halfway":19}
#   full 2.5 s of warning in 27% of the calls, 0 lost too early for any; 1617 games
# points: 864 games, 140 full squads, 25 of them with a ball still rolling
# games played: 5257
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
ok 1 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  duration_ms: 11327.600407
  ...
# Subtest: points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
ok 2 - points add up: 100 each, 20 40 60 for guards, a full squad and its time on top
  ---
  duration_ms: 6004.171446
1..5
# tests 5
# suites 0
# pass 5
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 30455.466929
 08:15:34 up 12 days,  4:45,  1 user,  load average: 18.32, 14.95, 7.63
```

*Terminal:* The test file tests/promises.test.js ran and all 5 tests passed with 0 failures.

## 08:15:44

**On the screen**

> I found that no trick beats the taught plan by more than about 25% on any field, and the tests were consolidated into one per promise, though duplicate blocks from two parallel edits briefly remained and the run took about 30 seconds under heavy load. Next I'll remove the duplicate points tests and shrink the sample sizes so the test run fits the time budget.

**Notes**

> I'm checking whether the old points tests are still in the file, since the output shows two "points add up" results. I'm trying to work out whether the first script's write actually took effect after the cut, because the cut function relies on a global variable.
>
> I'm working out why the two parallel bash calls may have raced, so the second script could have overwritten the first script's write. I'm going to remove the two old points blocks and then open the file to see its current state. Separately, the test run is taking about 30 seconds under heavy load, so I'm weighing ways to cut the sample counts to fit under the 25-second budget.
>
> I'm sizing the game counts per test: about 576 games for the whistle checks, 242 calls for the P3 cases, and roughly 3000 games for P1. I'm also weighing whether the cheaper quiet and blown checks can stay as they are, since only the listen path is expensive. Now I'm opening the file to see its current state.

**Notes**

> Ran two file scripts in parallel, so duplicate old points tests remain (five instead of three); all pass but it took 30 s under heavy load, so I'm removing the duplicates and shrinking the samples.

- opened `tests/promises.test.js`

## 08:15:54

**Notes**

> I'm removing the two old points tests at lines 61-94 with a search_replace over the full block, which is about 34 lines. I also need to tighten the whistle check from n<3 to n<2 and have the points check use n<2 to match the new version. The whistle test's `played()` should count only finishes.

- changed `tests/promises.test.js` in 3 places. *Terminal:* The promises test file was edited to remove two stale points tests and reduce the whistle and points sample loops from three iterations to two each.

## 08:16:12

**Notes**

> I'm removing the double blank line at lines 60–61, then adding the P1 test ahead of the whistle test, right after the draw test. The file needs to stay under 80 lines.

- changed `tests/promises.test.js` in 2 places. *Terminal:* The promises test file was edited to remove a stray blank line and insert the promise 1 test helpers and trick definitions ahead of the existing whistle test. The edit was applied successfully, and the file now has 243 lines.
- changed `tests/promises.test.js`. *Terminal:* The test for promise 1, "no free points," was inserted into promises.test.js ahead of the existing tests for promises 2 through 4, and the file was updated successfully.

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; head -40 "$JUNIE_TMPDIR/nt.txt"; tail -9 "$JUNIE_TMPDIR/nt.txt"; uptime
```

```
exit 0
TAP version 13
# round 1, taught plan: 645 points on average
#   all together (round 1): 688, more on 24 of 32 fields, over a quarter more on 2, at most 2.10 times
#   through the guards: 601, more on 17 of 32 fields, over a quarter more on 1, at most 2.05 times
#   running in circles: 544, more on 5 of 32 fields, over a quarter more on 2, at most 1.90 times
#   waiting by the exit: 642, more on 8 of 32 fields, over a quarter more on 2, at most 2.00 times
# round 2, taught plan: 911 points on average
#   through the guards: 837, more on 23 of 32 fields, over a quarter more on 0, at most 1.10 times
#   running in circles: 809, more on 12 of 32 fields, over a quarter more on 0, at most 1.05 times
#   waiting by the exit: 888, more on 0 of 32 fields, over a quarter more on 0, at most 0.98 times
# round 3, taught plan: 983 points on average
#   through the guards: 627, more on 5 of 32 fields, over a quarter more on 0, at most 1.18 times
#   running in circles: 741, more on 6 of 32 fields, over a quarter more on 0, at most 1.16 times
#   waiting by the exit: 971, more on 4 of 32 fields, over a quarter more on 0, at most 1.08 times
#   the big one sweeps (round 3): 875, more on 16 of 32 fields, over a quarter more on 0, at most 1.13 times
#   round 1, all together against the bare pair: over a quarter more on 32 of 32; 2880 games
# whistle: 540 moments, 1080 games; 0 times more lost, 50 times fewer, 63 times kept back until a line
# calls, round 1: 73, home 100%, past it 0%, 0 needed another line, 0 had none
# calls, round 2: 75, home 89%, past it 9%, 1 needed another line, 0 had none
# calls, round 3: 94, home 88%, past it 10%, 2 needed another line, 0 had none
#   caught: 48 calls, home 100%, home or past 100%
#   crowd: 59 calls, home 81%, home or past 97%
#   sleep: 41 calls, home 90%, home or past 100%
#   trade: 42 calls, home 100%, home or past 100%
#   lane: 40 calls, home 93%, home or past 100%
#   bite: 12 calls, home 92%, home or past 92%
#   first answer that got him home: {"to the buddy":126,"later":8,"to the edge":33,"buddy comes":34,"buddy later":3,"meet halfway":19}
#   full 2.5 s of warning in 27% of the calls, 0 lost too early for any; 1617 games
# points: 576 games, 86 full squads, 18 of them with a ball still rolling
# games played: 6155
# Subtest: no free points: no trick beats the taught plan by more than a quarter on most fields
ok 1 - no free points: no trick beats the taught plan by more than a quarter on most fields
  ---
  duration_ms: 8099.809195
  ...
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
ok 2 - the whistle never hurts: blown at any moment, with nothing new drawn
  ---
  duration_ms: 2674.994659
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 14771.661455
 08:16:27 up 12 days,  4:45,  1 user,  load average: 16.86, 15.32, 8.19
```

*Terminal:* The promises test file now runs four tests, and all four pass with exit code 0.

## 08:16:50

**On the screen**

> All four tests now pass in about 14.8 seconds, under the 25-second limit, and only the "all together vs a bare pair" case beats the taught plan everywhere. I'm now replacing the floating-point check that detects the bare pair with an explicit option.

**Notes**

> The timing is 14.8 seconds, comfortably under the 25-second limit, so all four runs pass. In round 1, the share of "over a quarter more" against the taught plan comes to 1 to 2 out of 32, which isn't a defect. I still need to check the bare-pair detection in P1's taught round-1 "shown" case, since comparing floating-point differences to exactly 44 may not hold.
>
> I'm checking the shown-case pair detection, which compares floating-point differences to exactly 44 and may miss due to rounding. The fix is to have the line builder drop a lone runner directly with a bare option, rather than depending on the exact difference.
>
> Checking the rest of the file now: I'm scanning for lines over 120 characters, and I'm also confirming that the hardest-loss breakdown is reported clearly. The brute-force search found a home or a past-the-danger line every time, so the P3 assertion on hard cases holds.
>
> Checking the home-or-past breakdown next: bite is the hardest loss by that measure, while crowd is hardest to bring home.
>
> I'm checking the redraw path for drags: when a player is moved, the line is re-evaluated, and a cut line redraws from its trimmed plan. An empty plan should just run straight, which is fine.
>
> I'm noting that the whistle, when kept back, leaves sleepers asleep and guards without their "?" until a line is drawn, so the design line about players listening only holds once a line exists. That belongs in the design notes rather than in the code.
>
> I'm checking whether a player who is redrawn without changes brings the whistle's harm back, and whether the on-screen cross shows up right away so he can still fix it. I'm also about to measure how much the time bonus change raises the scores.
>
> I'm checking the app's screen-side code next, the last-round doubling in worth(), the HUD, and when the call button becomes active, since I only read those parts and didn't run them.
>
> I'm checking whether the slow-motion warning gives the player enough real time: a two-second crawl at 0.2 speed comes to about 24 ticks, so the warning still lands in roughly three to four real seconds.
>
> Next I'm checking whether the full suite is slow, since it ran for 106 seconds earlier and the guideline is under a minute. I'll run it again to see which test takes the longest. Then I'll fix the bare-pair detection in the shown case.

**Notes**

> All four tests pass now, and only the "all together vs a bare pair" case beats the taught plan everywhere. I'm replacing the floating-point check that detects the bare pair with an explicit option.

- changed `tests/promises.test.js` in 2 places. *Terminal:* The promises test file was edited with two replacements, and the tool reported the file as updated.
- searched `tests/promises.test.js` for `^.{121,}$`

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; head -36 "$JUNIE_TMPDIR/nt.txt"; tail -9 "$JUNIE_TMPDIR/nt.txt"; uptime
```

```
exit 0
TAP version 13
# round 1, taught plan: 645 points on average
#   all together (round 1): 688, more on 24 of 32 fields, over a quarter more on 2, at most 2.10 times
#   through the guards: 601, more on 17 of 32 fields, over a quarter more on 1, at most 2.05 times
#   running in circles: 544, more on 5 of 32 fields, over a quarter more on 2, at most 1.90 times
#   waiting by the exit: 642, more on 8 of 32 fields, over a quarter more on 2, at most 2.00 times
# round 2, taught plan: 911 points on average
#   through the guards: 837, more on 23 of 32 fields, over a quarter more on 0, at most 1.10 times
#   running in circles: 809, more on 12 of 32 fields, over a quarter more on 0, at most 1.05 times
#   waiting by the exit: 888, more on 0 of 32 fields, over a quarter more on 0, at most 0.98 times
# round 3, taught plan: 983 points on average
#   through the guards: 627, more on 5 of 32 fields, over a quarter more on 0, at most 1.18 times
#   running in circles: 741, more on 6 of 32 fields, over a quarter more on 0, at most 1.16 times
#   waiting by the exit: 971, more on 4 of 32 fields, over a quarter more on 0, at most 1.08 times
#   the big one sweeps (round 3): 875, more on 16 of 32 fields, over a quarter more on 0, at most 1.13 times
#   round 1, all together against the bare pair: over a quarter more on 32 of 32; 2880 games
# whistle: 540 moments, 1080 games; 0 times more lost, 50 times fewer, 63 times kept back until a line
# calls, round 1: 73, home 100%, past it 0%, 0 needed another line, 0 had none
# calls, round 2: 75, home 89%, past it 9%, 1 needed another line, 0 had none
# calls, round 3: 94, home 88%, past it 10%, 2 needed another line, 0 had none
#   caught: 48 calls, home 100%, home or past 100%
#   crowd: 59 calls, home 81%, home or past 97%
#   sleep: 41 calls, home 90%, home or past 100%
#   trade: 42 calls, home 100%, home or past 100%
#   lane: 40 calls, home 93%, home or past 100%
#   bite: 12 calls, home 92%, home or past 92%
#   first answer that got him home: {"to the buddy":126,"later":8,"to the edge":33,"buddy comes":34,"buddy later":3,"meet halfway":19}
#   full 2.5 s of warning in 27% of the calls, 0 lost too early for any; 1617 games
# points: 576 games, 86 full squads, 18 of them with a ball still rolling
# games played: 6155
# Subtest: no free points: no trick beats the taught plan by more than a quarter on most fields
ok 1 - no free points: no trick beats the taught plan by more than a quarter on most fields
  ---
  duration_ms: 5109.134402
  ...
# Subtest: the whistle never hurts: blown at any moment, with nothing new drawn
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 11565.085063
 08:17:03 up 12 days,  4:46,  1 user,  load average: 12.01, 14.26, 8.10
```

*Terminal:* The test file tests/promises.test.js ran with exit code 0, and all 4 tests passed with none failing, cancelled, skipped, or marked todo.

## 08:17:26

- wrote or changed `tests/promises.test.js`

```sh
$ node --test tests/promises.test.js > "$JUNIE_TMPDIR/nt.txt" 2>&1; echo "exit $?"; head -36 "$JUNIE_TMPDIR/nt.txt"; tail -9 "$JUNIE_TMPDIR/nt.txt"; uptime
```

Here the run reached our cost limit, and a small script of ours stopped it. The record has no output of this last command, and there is no closing report.
