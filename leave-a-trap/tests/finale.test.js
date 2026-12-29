// What happens in the room: falls, own traps, the choice of a place, and the ropes.
const test = require('node:test'), assert = require('node:assert'), { open, watch, saved, until, enter, start, steal, corner, put, reach, finale, mine, crowd, into } = require('./page.js');
test('your own trap of the night before stands in your way: it hits, it costs money, and it is no catch for anybody', () => {
  const g = reach(4, 1, 'in'), p = mine(g); assert.ok(g.now().traps.includes(p)); const cash = g.now().log[0].money; let s = into(g, p); assert.ok(g.said.has('OWN GOAL!') && g.said.has('YOU LEFT IT HERE') && g.said.has('-$1,000')); assert.ok(s.falls >= 1); assert.deepStrictEqual([p.kills, p.seen, p.e], [0, 0, 0]);
  const falls = s.falls; assert.ok(saved(g).clips.some(c => c.own && c.why === 'own'), 'and the camera saw it'); steal(g); assert.ok(g.now().falls >= falls); assert.strictEqual(g.now().cash, cash + g.w.LT.prize(g.now().falls));
});
test('walking into a trap is a fall, after five falls the traps sleep, and the next night they are awake again', () => {
  const g = start(4); let s = until(g, 'in'); const p = s.traps[0]; s = g.run(60, z => { g.at('pointermove', z.held ? p.x : z.x, z.held ? p.y + 60 : z.y); return z.falls < 5; }); assert.strictEqual(s.falls, 5); g.run(1.6); assert.strictEqual(g.now().slow, 0);
  s = g.run(20, z => { g.at('pointermove', z.held ? 1490 : z.x, z.held ? 626 : z.y); return z.scene === 'in'; }); assert.deepStrictEqual([s.scene, s.falls, s.cash], ['got', 5, 0]); put(g, 800, 626); until(g, 'over', 30); s = until(g, 'in'); assert.deepStrictEqual([s.night, s.falls, s.slow], [1, 0, 1]);
});
test('a trap is chosen first and placed second, a click while arriving places nothing; whoever was too late has no treasure and sends no copycat, but plays on', () => {
  const g = start(4); corner(g); const thieves = watch(g, 'thief'), ropes = watch(g, 'rope'), sad = () => { thieves.length = 0; g.run(1 / 60); return thieves.filter(a => a[2].face === 'sad' && !a[2].hold).length; }; assert.strictEqual(sad(), 1, 'he has nothing and is sad');
  g.at('pointerdown', 700, 700); assert.strictEqual(g.now().pick, -1); g.run(1); g.at('pointerdown', 700, 700); g.run(.2); assert.strictEqual(g.now().scene, 'trap'); assert.strictEqual(g.now().pick, -1); g.at('pointerdown', 560, 190); g.run(.5); assert.strictEqual(g.now().pick, 0);
  g.at('pointermove', 800, 600); g.run(2); const n = g.now().pass; assert.ok(n >= 0); assert.ok(g.said.has(n === 4 ? 'ALL 4 RUN HERE' : n > 1 ? n + ' OF 4 RUN HERE' : n ? '1 OF 4 RUNS HERE' : 'NOBODY RUNS HERE')); g.at('pointerdown', 800, 600); let s = g.run(.1); assert.strictEqual(s.scene, 'test'); g.run(2.5); assert.ok(sad() >= 1, 'still sad when they come'); assert.ok(ropes.length > 0, 'and he holds the rope');
  s = until(g, 'over', 30); assert.deepStrictEqual([s.log[0].ok, s.log[0].money], [false, s.log[0].got * 1000]); assert.ok(g.said.has('TIME IS UP!') && g.said.has('BUT YOU MAY STILL SET A TRAP') && !g.said.has('GOT IT!')); steal(g); s = until(g, 'trap'); assert.deepStrictEqual([s.thieves.length, s.thieves.filter(q => q.cat).length], [6, 0]); assert.ok(!g.said.has('A COPYCAT!'));
});
test('they all want it: tonight\'s thieves wait at the door while the trap is chosen, and the thief has the loot', () => {
  const g = start(4), drawn = [], thief = g.w.ART.thief; g.w.ART.thief = (c, look, o) => { drawn.push({ look, ...o }); return thief(c, look, o); }; steal(g); drawn.length = 0; g.run(.3); assert.ok(drawn.some(o => o.hold === 'donut' && o.face === 'happy'), 'he shows it'); until(g, 'trap'); g.run(3); drawn.length = 0; g.run(1 / 60);
  assert.strictEqual(drawn.filter(o => o.face === 'want').length, 4); assert.strictEqual(drawn.filter(o => o.hold).length, 1); assert.ok(g.said.has('THEY WANT IT TOO!') && g.said.has('PUT A TRAP IN THEIR WAY'));
});
test('the finale: a click before they come does nothing, too early gets nobody and may be tried again, the first strike that gets somebody was it', () => {
  const g = finale(4, [800, 626]), T = g.w.LT, rope = () => g.now().ropes[0]; g.at('pointerdown', 800, 600); assert.strictEqual(rope().at, -1); let s = g.run(9, z => !z.ready); assert.strictEqual(s.banner, null, 'the words are gone when they start'); g.at('pointerdown', 800, 600); const early = rope(); assert.ok(early.at > 0 && early.due === 0, 'too early'); g.at('pointerdown', 800, 600); assert.strictEqual(rope().at, early.at);   // it has to be set again first
  const best = T.peak(mine(g), crowd(g)); s = g.run(9, z => z.run < best.t); assert.ok(s.ready); const told = s.reach; g.at('pointerdown', 800, 600); const hit = rope(); assert.ok(hit.due >= 2, 'the second one got ' + hit.due); assert.strictEqual(hit.due, told, 'the number on the screen is what the click gets'); assert.ok(g.said.has(told + ' IN REACH') && g.said.has('WAIT...') && !g.said.has('CLICK!')); g.run(.4); g.at('pointerdown', 800, 600); assert.deepStrictEqual(rope(), hit);
  s = until(g, 'over', 14); assert.deepStrictEqual([s.log[0].got, s.own[0].c], [hit.due, hit.due]);
});
test('the finale: whoever clicks too early once and then only watches still gets the last one', () => {
  for (const [x, wait] of [[800, 1], [560, 1], [800, 0]]) {   // wait 0: so late that the trap is not set again before the last one comes
    const g = finale(4, [x, 626]), T = g.w.LT, m = mine(g), them = crowd(g), last = T.last(m, them), over = T.PULL[m.k][0]; let at = 1; assert.ok(last > 0); if (!wait) for (let t = 1; t + over <= last; t++) if (!T.aim(m, them, t, 1).n) at = t;
    g.run(9, z => z.run < at); g.at('pointerdown', 800, 600); let s = g.now().ropes[0]; assert.deepStrictEqual([s.at > 0, s.due], [true, 0]); g.said.clear(); g.run(.3); assert.ok(g.said.has('MISSED!') && !g.said.has('WAIT...'));
    let before = 0; g.run(14, z => { if (!z.ropes.length || z.ropes[0].due) return false; before = z.run; return true; }); assert.ok(before <= last + 3, 'in time, not later with everybody jumping back: ' + before + ' ' + last); s = until(g, 'over', 14); assert.ok(s.log[0].got >= 1, m.k + ' at ' + x + ' got ' + s.log[0].got);
  }
});
test('the finale: nobody is told to wait when nobody is left to wait for', () => {
  const g = finale(4, [800, 626]), last = g.w.LT.last(mine(g), crowd(g)); g.run(9, z => z.run < last + 3); g.said.clear(); g.run(1); assert.ok(!g.said.has('WAIT...'));
});
test('the finale: a click a little too late still gets the number on the screen', () => {
  const g = finale(4, [800, 626]), T = g.w.LT; let s = g.run(9, z => !z.ready), late = 0; const m = mine(g), them = crowd(g);
  s = g.run(9, z => { const n = T.strike(m, them, Math.max(1, z.run), true); late = z.reach > n && z.reach > 1 ? late + 1 : 0; return late < 5; }); const told = s.reach, run = s.run; assert.ok(late >= 5, 'the best moment has just gone by'); g.at('pointerdown', 800, 600); const r = g.now().ropes[0]; assert.strictEqual(r.due, told); assert.ok(r.at < run && r.at >= run - T.GRACE - 1, 'back by ' + (run - r.at)); assert.strictEqual(until(g, 'over', 14).log[0].got, told);
});
const two = (seed, a, b) => { const g = start(seed); steal(g); put(g, ...a); until(g, 'over', 30); steal(g); put(g, ...b); g.said.clear(); return g; };   // the finale of the second night: two ropes
test('several ropes: a click in the very moment in which a trap goes off by itself was meant for that one, and pulls no other one, whether somebody is in reach there or not', () => {
  const g = two(4, [560, 626], [1100, 626]); let s = g.run(14, z => !z.ropes.some(r => r.at >= 0)); const at = s.ropes.map(r => r.at), first = at.findIndex(t => t >= 0); assert.ok(s.ropes[first].due >= 1); g.run(.1); assert.ok(g.now().numbers[0].n >= 1, 'somebody is at the other one'); assert.strictEqual(g.now().reach, 0, 'but no number is bright, so a click promises nothing');
  g.said.clear(); g.at('pointerdown', 800, 600); g.run(.1); assert.deepStrictEqual(g.now().ropes.map(r => r.at), at); assert.ok(!g.said.has('MISSED!')); g.run(.4); const told = g.now().numbers[0].n; g.at('pointerdown', 800, 600); s = g.now().ropes[1 - first]; assert.deepStrictEqual([s.at > 0, s.due], [true, told], 'later a click is a click again');
});
// What a visitor saw: he clicked once, and at almost the same moment a second trap went off. So he never learned what his click had done.
test('several ropes: one click is one trap. No other one goes off by itself in the next three quarters of a second, and the one that does says so', () => {
  for (const [seed, a, b] of [[1, [650, 712], [900, 540]], [11, [560, 626], [1100, 626]], [4, [700, 500], [1000, 700]]]) {
    const g = two(seed, a, b), self = watch(g, 'rope'); let s = g.run(14, z => { if (z.ropes.some(r => r.at >= 0)) return false; assert.ok(!g.said.has('BY ITSELF')); }); const t = s.run;
    const h = two(seed, a, b); s = h.run(14, z => z.run < t - 12); const ropes = watch(h, 'rope'); h.said.clear(); h.at('pointerdown', 800, 600); const mine = h.now().ropes.findIndex(r => r.at >= 0); assert.ok(h.now().ropes[mine].due >= 1, 'the click got somebody'); h.run(.74, z => { assert.ok(!z.ropes.length || z.ropes[1 - mine].at < 0, 'game ' + seed + ': the other trap went off as well'); });
    assert.ok(!h.said.has('BY ITSELF')); assert.ok(ropes.some(r => r[3] > 0) && !ropes.some(r => r[8]), 'this one was he');
    g.run(.2); assert.ok(g.said.has('BY ITSELF'), 'nobody clicked'); assert.ok(self.some(r => r[3] > 0 && r[8]), 'and its rope has another colour');
  }
});
test('several ropes: the bright number stays with its trap. It moves on when it falls, or when another trap has had more for a third of a second, never just before a click', () => {
  let moved = 0; for (const [seed, a, b] of [[2, [800, 626], [1150, 583]], [9, [700, 500], [1000, 700]], [1, [650, 712], [900, 540]], [2, [700, 500], [1000, 700]]]) {
    const g = two(seed, a, b), T = g.w.LT; let on = null, more = 0, at = 0; g.run(14, z => {
      if (z.scene !== 'test' || z.ropes.some(r => r.at >= 0)) return false; const top = z.numbers[0]; if (!z.ready || !top || z.run === at) return true; const old = on && z.numbers.find(n => n.rope === on.rope); if (on && top.rope !== on.rope && old.n >= on.n) { moved++; assert.ok(more >= T.HOLD - 1, 'game ' + seed + ': it jumped after ' + more + ' ticks'); }
      more = on && top.rope === on.rope && z.numbers.some(n => n.n > top.n) ? more + z.run - at : 0; on = top.n ? { rope: top.rope, n: top.n } : null; at = z.run; return true;
    });
  } assert.ok(moved > 0, 'it never moved: choose other games');
});
test('several ropes: a number stands closer to its own trap than to any other one of his, and no two of them touch', () => {
  const g = open('index.html', ''), T = g.w.LT, A = g.w.ART, r = T.rng(5), kinds = Object.keys(T.KINDS), mid = p => ({ x: p.x, y: p.y - (p.k === 'crusher' ? 58 : 0) }); let close = 0; for (let n = 0; n < 300; n++) {
    const own = []; for (let k = 0; own.length < 2 + n % 2 && k < 400; k++) { const c = T.GRID[Math.floor(r() * T.GRID.length)], x = own.length ? own[0].x + (r() - .5) * 500 : c.x, q = T.GRID.filter(o => Math.abs(o.x - x) < 26)[Math.floor(r() * 6)] || c; if (T.legal(own, q.x, q.y)) own.push({ k: kinds[Math.floor(r() * 5)], x: q.x, y: q.y }); }
    if (own.some((p, i) => own.some((o, j) => j > i && Math.hypot(o.x - p.x, o.y - p.y) < 200))) close++; const s = A.seats(own); s.forEach((q, i) => {
      const d = o => Math.hypot(mid(o).x - q.x, mid(o).y - q.y); own.forEach((o, j) => assert.ok(j === i || d(o) > d(own[i]), JSON.stringify([own, i, j]))); assert.ok(q.x > 40 && q.x < 1500 && q.y > 250 && q.y < 880, JSON.stringify(q)); s.forEach((o, j) => assert.ok(j <= i || Math.abs(o.x - q.x) > 90 || Math.abs(o.y - q.y) > 60, JSON.stringify([own, s])));
    });
  } assert.ok(close > 60, 'too few that stand close together: ' + close);
});
test('several ropes: WAIT... never stands on the floor, where it would hide somebody, and a rope that cannot get anybody any more says so', () => {
  const g = reach(4, 2, 'test'), at = []; g.wrote = (s, x, y) => { if (s === 'WAIT...') at.push(y); }; until(g, 'over', 30); assert.ok(at.length > 20); assert.ok(at.every(y => y < g.w.LT.TOP), 'on the floor: ' + Math.max(...at));
  for (const [seed, a, b, n] of [[2, [560, 626], [1100, 626], 3], [7, [560, 626], [1100, 626], 4], [9, [650, 712], [900, 540], 4]]) {   // whoever waits for a crowd sometimes gets everybody who would have come by the other trap
    const h = two(seed, a, b), T = h.w.LT; h.run(14, z => z.reach < n); h.run(.3); h.at('pointerdown', 800, 600); const s = h.now(), left = s.ropes.findIndex(r => !r.due), them = T.crowd(T.guests(1, saved(h).walks, s.ways.slice(0, 1))).filter((q, i) => s.thieves[i].hit < 0), can = t => T.strike(s.own[left], them, t, true, s.own) > 0; assert.ok(!h.said.has('NOBODY LEFT'));
    let from = null; h.run(9, z => { if (from === null && h.said.has('NOBODY LEFT')) from = z.run; return z.scene === 'test'; }); assert.ok(from !== null, 'game ' + seed); for (let t = from - T.GRACE; t < 900; t++) assert.ok(!can(t), 'game ' + seed + ': there is somebody left'); assert.ok(!h.said.has('BY ITSELF'));
  }
});
test('the first finale runs slower while a click would get somebody: there has to be time to understand it. Later nights are faster', () => {
  const speed = g => { let ticks = 0, frames = 0, last = null; g.run(14, z => { if (z.scene !== 'test' || z.ropes.some(r => r.at >= 0)) return false; if (last && last.reach && z.reach) { ticks += z.run - last.run; frames++; } last = z.ready ? z : null; return true; }); assert.ok(frames > 40, frames + ' frames'); return ticks / frames * 60; };
  const one = speed(finale(4, [800, 626])), more = speed(two(4, [700, 500], [1000, 700])); assert.ok(Math.abs(one - 30) < 3, 'night 1: ' + one); assert.ok(Math.abs(more - 45) < 4, 'night 2: ' + more);
});
test('several ropes on the screen: one click pulls the one with the highest number, two quick clicks pull two, and nobody is counted twice', () => {
  const g = reach(4, 1, 'test'); assert.ok(g.said.has('2 ROPES, 2 CLICKS!')); let s = g.run(12, z => !(z.ready && z.numbers.length === 2 && z.reach >= 1 && z.numbers[1].n >= 1) && z.scene === 'test'); if (s.scene !== 'test') assert.fail('this seed never has two numbers at once: choose another one');
  const told = s.numbers; g.at('pointerdown', 800, 600); s = g.now(); assert.deepStrictEqual([s.ropes[told[0].rope].due, s.ropes[told[1].rope].due], [told[0].n, 0]); const first = s.ropes[told[0].rope].at; g.run(.1); const next = g.now().numbers; assert.ok(next.every(a => a.rope !== told[0].rope), 'a spent rope has no number'); g.at('pointerdown', 800, 600); s = g.now(); const r = s.ropes[told[1].rope]; assert.ok(r.at >= first, 'never back before the first pull'); assert.strictEqual(r.due, next[0].n);
  assert.strictEqual(s.thieves.filter(q => q.hit >= 0).length, s.ropes[0].due + s.ropes[1].due); const sum = s.ropes[0].due + s.ropes[1].due; s = until(g, 'over', 14); assert.ok(s.log[1].got >= sum); assert.strictEqual(s.own[0].c + s.own[1].c, s.log[0].got + s.log[1].got);
});
test('several ropes: whoever does not click still sees every one of them go off', () => {
  const g = reach(4, 2, 'test'); let last = null, worst = 0; g.run(20, z => { if (z.scene !== 'test') return false; if (last && z.run < last.run) worst = Math.max(worst, last.run - z.run); last = z; return true; }); assert.strictEqual(last.ropes.length, 3); const can = last.own.filter(p => g.w.LT.passers(p, g.w.LT.crowd(g.w.LT.guests(2, saved(g).walks, last.ways.slice(0, 2)))).length).length; assert.strictEqual(last.ropes.filter(r => r.due > 0).length, can); assert.ok(can >= 2, 'too few to say anything'); assert.ok(worst <= g.w.LT.GRACE, 'nobody jumps back: ' + worst);
});
test('the thief who plays by himself, on the title too, pulls the trap with the bright number, and shows no other number', () => {
  let pulls = 0; for (const seed of [3, 8]) { const g = open('index.html', '?auto=0&start=play&seed=' + seed), shown = watch(g, 'count'); let was = null; g.run(200, z => {
    assert.ok(shown.every(a => a[3]), 'a pale number beside it, maybe a higher one'); shown.length = 0;
    if (z.scene === 'test' && was && was.ropes.length === z.ropes.length) z.ropes.forEach((r, i) => { if (r.at >= 0 && was.ropes[i].at < 0 && was.ropes.filter(o => o.at < 0).length > 1) { pulls++; assert.strictEqual(was.numbers[0].rope, i, 'game ' + seed + ' night ' + (z.night + 1)); } }); was = z.scene === 'test' && z.numbers.length ? z : null; return z.scene !== 'end'; }); }
  assert.ok(pulls > 4, 'too few to say anything: ' + pulls);
});
test('what the thieves bring is written side by side, never on top of each other and never behind ALL OF THEM!, however many are caught in one place', () => {
  let most = 0, everybody = 0; for (const seed of [2, 5, 9]) {
    const g = open('index.html', '?auto=0&start=play&seed=' + seed); let sums = [], all = 0; g.wrote = (s, x, y, a) => { if (s === '+$1,000' && a > .25) sums.push([x, y]); if (s === 'ALL OF THEM!') all++; };
    g.run(150, z => { if (z.scene === 'test') sums.forEach((a, i) => sums.slice(i + 1).forEach(b => assert.ok(Math.abs(a[0] - b[0]) >= (a[1] < 130 && b[1] < 130 ? 100 : 190) || Math.abs(a[1] - b[1]) >= 40, 'game ' + seed + ' night ' + (z.night + 1) + ': ' + a + ' and ' + b))); if (all > 5) { everybody++; sums.forEach(a => assert.ok(a[1] < 130 || a[1] > 530 || a[0] < 400 || a[0] > 1340, 'game ' + seed + ' night ' + (z.night + 1) + ': behind the words at ' + a)); } most = Math.max(most, sums.length); sums = []; if (z.scene !== 'test') all = 0; return z.scene !== 'end'; }, 30);
  }
  assert.ok(most >= 4 && everybody > 30, 'too few at once to say anything: ' + most + ', ' + everybody);
});
test('as long as a rope can still get somebody, nothing hides those who are running: the batted ones fly to their pictures, and the sums stand up there. Only with the last rope they are batted into the screen', () => {
  let kept = 0, up = 0, big = 0; for (const seed of [2, 5, 9]) {
    const g = open('index.html', '?auto=0&start=play&seed=' + seed), T = g.w.LT, of = T.offers, look = T.passers, draw = g.w.GAGS.draw; let gags = [], sums = [];
    T.offers = function () { const a = of.apply(T, arguments); if (!a.includes('spinner')) a[0] = 'spinner'; return a; }; T.passers = (p, them) => { const r = look(p, them); return p.k === 'spinner' && r.length ? r.concat(Array(9).fill(r[0])) : r; };   // a room full of these arms
    g.w.GAGS.draw = function (c, o) { gags.push(o.k); return draw.apply(null, arguments); }; g.wrote = (s, x, y) => { if (s === '+$1,000') sums.push(y); };
    g.run(150, z => { if (z.scene === 'test' && z.ropes.length > 1) { const more = z.reach > 0; if (more) { kept++; assert.ok(!gags.includes('spinner'), 'game ' + seed + ': a face in the way'); sums.forEach(y => assert.ok(y < 130, 'game ' + seed + ': a sum on the floor at ' + y)); up += sums.length; } else big += gags.filter(k => k === 'spinner').length; } gags = []; sums = []; return z.scene !== 'end'; }, 30);
  }
  assert.ok(kept > 100 && up > 30 && big > 30, 'too few to say anything: ' + [kept, up, big]);
});
test('the last night is over when everybody is caught: ALL OF THEM!', () => {
  const g = open('index.html', '?seed=4'), T = g.w.LT; enter(g); steal(g); put(g, 800, 626); const z = T.guests(0, saved(g).walks, []); let s = g.run(9, q => !q.ready); const best = T.dream(T.hand(s.own.slice(), T.crowd(z))); g.run(9, q => q.run < best.list[0].t); g.at('pointerdown', 800, 600); s = until(g, 'over', 14); assert.strictEqual(s.log[0].got, best.n); assert.strictEqual(g.said.has('ALL OF THEM!'), best.n === 4);
  const a = open('index.html', '?auto=0&start=play&seed=3'); let all = false; a.run(200, q => { if (q.scene === 'over' && q.log[q.night].got === q.log[q.night].of) all = true; return q.scene !== 'end'; }, 30); assert.strictEqual(a.said.has('ALL OF THEM!'), all);
});
test('the third night is dark on the way in, and only there: the light of the player, he himself and the eyes of all traps can be seen. Every fall makes it a little lighter, and with the loot the lights go on again', () => {
  const g = reach(4, 1, 'in'), dark = watch(g, 'dark'), eyes = watch(g, 'shine'), now = () => { dark.length = eyes.length = 0; g.run(1 / 60); return dark[0]; }; g.run(1); assert.strictEqual(now(), undefined, 'the second night is light'); steal(g); put(g, 700, 500); until(g, 'over', 30); until(g, 'in'); assert.ok(g.said.has('LIGHTS OUT!') || (g.run(.1), g.said.has('LIGHTS OUT!')));
  g.run(1); g.at('pointermove', 700, 500); let [, a, holes] = now(); assert.ok(a > .8, 'dark: ' + a); assert.ok(holes.some(h => h.x === 700 && h.y === 500 && h.r >= 280)); assert.ok(holes.some(h => Math.hypot(h.x - g.now().x, h.y - g.now().y) < 9)); assert.strictEqual(eyes.length, g.now().traps.length); assert.strictEqual(g.now().traps.length, 10);
  const p = g.now().traps[0]; let was = a; for (let n = 1; n <= 3; n++) { g.run(60, z => { g.at('pointermove', z.held ? p.x : z.x, z.held ? p.y + 60 : z.y); return z.falls < n; }); assert.strictEqual(g.now().falls, n); g.run(1.6); [, a] = now(); assert.ok(a < was, 'after fall ' + n + ' it is lighter: ' + a); was = a; assert.strictEqual(g.now().slow, n > 1 ? .6 : 1, 'and in the dark the traps are sorry after two falls'); }
  steal(g); g.run(.5); assert.strictEqual(now(), undefined, 'he has it: light'); until(g, 'trap'); assert.strictEqual(now(), undefined); put(g, 1000, 700); assert.strictEqual(now(), undefined);
});
test('people left these traps: on the way in the names of those that are new tonight lie under them for four seconds. The traps of the house have no name', () => {
  const g = open('index.html', '?sample=1&seed=4'), W = g.w.WHO, day = g.w.STORE.dayNumber(g.w.STORE.load()); enter(g); until(g, 'in'); g.said.clear(); g.run(.5); const them = g.now().traps.filter(p => p.n > 0); assert.ok(them.length >= 3); them.forEach(p => assert.ok(g.said.has(W.name(p.n, day)), W.name(p.n, day))); g.run(3.6); g.said.clear(); g.run(1); them.forEach(p => assert.ok(!g.said.has(W.name(p.n, day)) || g.now().falls, 'gone after four seconds'));
  const h = start(4), tags = watch(h, 'tag'); until(h, 'in'); h.run(1); assert.ok(h.now().traps.every(p => p.n < 0)); assert.strictEqual(tags.length, 0);
});
