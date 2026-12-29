'use strict';
const test = require('node:test'), assert = require('node:assert'), T = require('../js/core.js');
const board = (runners, rivals, more) => ({ runners: runners.map(r => ({ kind: r[0], x: r[1], y: r[2] })), rivals: rivals.map(v => ({ kind: v[0], x: v[1], y: v[2] })), donuts: [], dog: null, ...more });
const line = y => [[480, y], [1000, y]];
function events(s, plans) { const g = T.create(s, plans), out = []; while (!g.done) out.push(...T.step(g)); return { g, out, n: t => out.filter(e => e.t === t).length }; }
// lines for groups of runners: [[members], y] ...
const groups = (s, list) => { const p = s.runners.map(() => []); list.forEach(([m, y]) => m.forEach((i, k) => { p[i] = line(y + (m.length > 1 ? (k - (m.length - 1) / 2) * 44 : 0)); })); return p; };

test('same board and plan give the same run', () => { const s = T.setup(9, 2, [4, 1, 0]), p = T.botPlan(s, 1, 3).plans; assert.deepStrictEqual(T.run(s, p), T.run(s, p)); });
test('every round ends inside the limit and the count is right', () => { for (let i = 1; i <= 90; i++) { const s = T.setup(i, i % 3), g = T.run(s, i % 2 ? T.botPlan(s, 1, i).plans : null); assert.ok(g.done && g.tick <= T.LIMIT); assert.strictEqual(g.home, g.runners.filter(r => r.st === 'home').length); } });
test('the squad grows 3, 4, 5; the bowler comes in round 2, the dog in round 3', () => { [3, 4, 5].forEach((n, d) => { const s = T.setup(1, d); assert.strictEqual(s.runners.length, n); assert.strictEqual(s.rivals.filter(v => v.kind === 'bowler').length, d ? 1 : 0); assert.strictEqual(!!s.dog, d === 2); }); });
test('every lane has a guard or the ball, all rivals are there, and nobody stands in the dog\'s circle or on the ball\'s lane', () => {
  for (let i = 1; i <= 300; i++) {
    const s = T.setup(i, i % 3, [1, 2, 1]), n = [0, 0, 0], b = s.rivals.find(v => v.kind === 'bowler'), guards = s.rivals.filter(v => v.kind === 'guard'); guards.forEach(v => n[T.laneOf(v.y)]++); if (b) n[T.laneOf(b.y)]++;
    assert.strictEqual(guards.length, T.GUARDS[i % 3], 'board ' + i); if (i % 3 < 2) assert.ok(n.every(x => x > 0), i + ': ' + n);
    if (s.dog) s.rivals.forEach(v => assert.ok(Math.hypot(v.x - s.dog.x, v.y - s.dog.y) > T.DOG_R)); if (b) guards.forEach(v => assert.ok(Math.abs(v.y - b.y) > T.ALLEY));
  }
});
test('two pairs always have a way: clear of the ball and the dog, and far enough apart', () => {
  for (let i = 1; i <= 300; i++) { const r = 1 + i % 2, s = T.setup(i, r, [[3, 1, 0], [0, 3, 1], [0, 1, 3]][i % 3]), b = s.rivals.find(v => v.kind === 'bowler'), ok = []; for (let y = T.TOP + 30; y <= T.BOT - 30; y += 5) if (T.safeY(y, b, s.dog)) ok.push(y); assert.ok(ok[ok.length - 1] - ok[0] >= 200, 'board ' + i); }
});

test('alone = caught, a pair = bonk', () => {
  assert.strictEqual(events(board([['hungry', 170, 500]], [['guard', 900, 500]])).n('caught'), 1);
  const two = events(board([['hungry', 170, 500], ['hungry', 170, 540]], [['guard', 900, 520]])); assert.strictEqual(two.n('bonk'), 1); assert.strictEqual(two.g.home, 2);
});
test('three together get bowled, two do not', () => {
  const three = events(board([['hungry', 170, 480], ['hungry', 170, 510], ['hungry', 170, 540]], [['bowler', 1250, 500]])); assert.ok(three.n('bowl') >= 1 && three.n('bowled') >= 2, 'bowled ' + three.n('bowled'));
  const wide = events(board([['hungry', 170, 380], ['hungry', 170, 490], ['hungry', 170, 600]], [['bowler', 1250, 490]])); assert.strictEqual(wide.n('bowled'), 3, 'pins fall together: one ball takes his neighbours too');
  const two = events(board([['hungry', 170, 300], ['hungry', 170, 340]], [['bowler', 1250, 600]])); assert.strictEqual(two.n('aim'), 0); assert.strictEqual(two.n('bowled'), 0); assert.strictEqual(two.g.home, 2);
});
test('he bowls down his own lane again and again: a pair in it falls, unless the angry one is there', () => {
  const pair = events(board([['hungry', 170, 480], ['hungry', 170, 520]], [['bowler', 1250, 500]])); assert.strictEqual(pair.n('bowled'), 2); assert.strictEqual(pair.n('aim'), 0, 'he does not aim at two');
  [['angry', 'hungry'], ['hungry', 'angry']].forEach(k => { const r = events(board([[k[0], 170, 480], [k[1], 170, 520]], [['bowler', 1250, 500]])); assert.strictEqual(r.n('return'), 1); assert.strictEqual(r.n('payback'), 1); assert.strictEqual(r.g.home, 2); });
  const three = events(board([['angry', 170, 480], ['hungry', 170, 510], ['hungry', 170, 540]], [['bowler', 1250, 500]])); assert.strictEqual(three.n('return'), 0, 'no room to kick in a crowd'); assert.strictEqual(three.g.home, 0);
});
test('a chain of three is one bunch, even when its ends are far apart', () => { const s = board([['hungry', 170, 400], ['hungry', 170, 510], ['hungry', 170, 620]], []), g = T.create(s); T.step(g); assert.ok(g.runners.every(r => r.n === 3)); });
test('a buddy keeps every habit in check; alone every habit comes out', () => {
  const near = { showoff: [], sleepy: [], scared: [['guard', 900, 500]], angry: [['guard', 900, 500]] }, alone = { showoff: 'pose', sleepy: 'sleep', scared: 'flee', angry: 'charge', hungry: 'smell' };
  Object.keys(alone).forEach(k => {
    const more = k === 'hungry' ? { donuts: [{ x: 600, y: 620 }] } : {}, one = events(board([[k, 170, 500]], near[k] || [], more)), two = events(board([[k, 170, 500], ['hungry', 170, 545]], near[k] || [], more));
    assert.strictEqual(one.n(alone[k]), 1, k + ' alone'); assert.strictEqual(two.n(alone[k]), 0, k + ' with a buddy'); assert.ok(two.n('held') >= 1, k + ' is told no');
  });
});
test('a sleeping player is taken along by a buddy, and wakes up when one passes', () => {
  const two = events(board([['sleepy', 170, 480], ['showoff', 170, 520]], [])); assert.strictEqual(two.n('sleep'), 0); assert.strictEqual(two.g.home, 2);
  const late = events(board([['sleepy', 170, 400], ['hungry', 70, 420]], []), [line(400), [[120, 700], [120, 420], [1000, 420]]]); assert.strictEqual(late.n('sleep'), 1); assert.strictEqual(late.n('wake'), 1); assert.strictEqual(late.g.home, 2);
  assert.strictEqual(events(board([['sleepy', 170, 400], ['hungry', 170, 780]], [])).g.home, 1);
});
test('the angry one alone takes a guard with him', () => { const r = events(board([['angry', 170, 500]], [['guard', 900, 500]])); assert.strictEqual(r.n('trade'), 1); assert.strictEqual(r.n('bonk') + r.n('caught') + r.g.home, 0); });
test('hungry, sent to his donut, stays big: guards and balls cannot stop him, and the dog hides', () => {
  const food = { donuts: [{ x: 500, y: 500 }] }, big = events(board([['hungry', 170, 500]], [['guard', 850, 480], ['guard', 1050, 520]], food)), ball = events(board([['hungry', 170, 500]], [['bowler', 1250, 500]], food));
  assert.strictEqual(big.n('big'), 1); assert.strictEqual(big.n('bonk'), 2); assert.strictEqual(big.g.home, 1); assert.ok(ball.n('return') >= 1); assert.strictEqual(ball.g.home, 1);
  const dog = events(board([['hungry', 170, 500]], [], { ...food, dog: { x: 900, y: 500 } })); assert.strictEqual(dog.g.home, 1); assert.strictEqual(dog.n('cower'), 1); assert.strictEqual(dog.n('bite'), 0);
  const small = events(board([['hungry', 170, 500]], [], { donuts: [], dog: { x: 900, y: 500 } })); assert.strictEqual(small.n('bite'), 1, 'without a donut he is bitten like everybody');
  const crowd = events(board([['hungry', 170, 500], ['scared', 170, 545], ['showoff', 170, 455]], [['bowler', 1250, 700]], food), [[[500, 500], [1000, 500]], [[1000, 545]], [[1000, 455]]]); assert.strictEqual(crowd.n('big'), 1, 'his line leads over the donut: he goes there, whoever runs beside him');
  const near = events(board([['hungry', 170, 500], ['scared', 170, 560], ['sleepy', 170, 600]], [['bowler', 1250, 700]], food), [[[500, 500], [1000, 500]], [[430, 640], [1000, 640]].map(p => [p[0], 300]), [[430, 340], [1000, 340]]]); assert.ok(near.g.runners[0].n === 1, 'too big to hold hands');
});
test('the donut lies where one player can fetch it', () => { for (let i = 1; i <= 200; i++) { const s = T.setup(i, 2, [1, 2, 1]), d = s.donuts[0], b = s.rivals.find(v => v.kind === 'bowler'); assert.ok(Math.abs(d.y - b.y) > T.ALLEY, 'board ' + i); s.rivals.filter(v => v.kind === 'guard').forEach(v => assert.ok(Math.hypot(v.x - d.x, v.y - d.y) > 215, 'board ' + i)); } });
test('after a habit they go on beside their line, not back to it', () => { const g = T.create(board([['scared', 170, 500]], [['guard', 760, 470]]), [line(500)]); let y = 0; while (!g.done) { T.step(g); if (g.runners[0].st === 'run' && !g.runners[0].flee && g.runners[0].x > 1100) y = g.runners[0].y; } if (g.home) assert.ok(Math.abs(y - 500) > 20, 'at ' + y); });
test('with the goal in front of them nobody turns round', () => { ['angry', 'scared'].forEach(k => { const g = T.create(board([[k, 1300, 500]], [['guard', 1180, 500]])); let back = false; while (!g.done) { const x = g.runners[0].x; T.step(g); if (g.runners[0].x < x) back = true; } assert.ok(!back, k); }); });
test('danger names the reason for a red bead', () => {
  const s = board([], [['bowler', 1250, 300]], { dog: { x: 900, y: 600 } }); assert.strictEqual(T.danger(s, 900, 650, 2, true), 'dog'); assert.strictEqual(T.danger(s, 600, 700, 3, false), 'crowd'); assert.strictEqual(T.danger(s, 600, 310, 2, false), 'lane'); assert.strictEqual(T.danger(s, 600, 310, 2, true), ''); assert.strictEqual(T.danger(s, 600, 450, 2, false), '');
});
test('the scared one does not run for ever', () => { const g = T.create(board([['scared', 170, 500]], [['guard', 700, 480]]), null); let n = 0; while (!g.done) { T.step(g); if (g.runners[0].flee) n++; } assert.ok(n > 10 && n <= 95, n + ' steps'); assert.ok(!g.late); });
test('guards stop to watch a pose and catch nobody meanwhile', () => { const r = events(board([['showoff', 600, 500]], [['guard', 1000, 520]])); assert.ok(r.n('gawk') >= 1); });
test('the dog bites inside his circle only, one at a time', () => {
  const dog = { dog: { x: 900, y: 500 } }; assert.strictEqual(events(board([['hungry', 170, 500]], [], dog)).n('bite'), 1); assert.strictEqual(events(board([['hungry', 170, 500 + T.DOG_R + 12]], [], dog)).n('bite'), 0);
  const two = events(board([['hungry', 170, 480], ['hungry', 170, 520]], [], dog)); assert.strictEqual(two.n('bite'), 1, 'the other one gets away'); assert.strictEqual(two.g.home, 1);
});
test('the dog sits in the lane that was used most', () => { for (let i = 1; i <= 60; i++) [[4, 1, 0], [0, 3, 1], [1, 1, 2]].forEach((l, k) => assert.strictEqual(T.laneOf(T.setup(i, 2, l).dog.y), k)); });

test('green keeps its promise: next to a buddy nobody is caught by a guard', () => {
  let green = 0, caught = 0; for (let i = 1; i <= 240; i++) { const s = T.setup(i, i % 3, [1, 1, 1]), g = T.create(s, T.botPlan(s, 1, i).plans); while (!g.done) { const was = g.runners.map(r => r.n); T.step(g).forEach(e => { if (e.t === 'bonk' && e.how === 'buddy') green++; if (e.t === 'caught' && was[e.r] > 1) caught++; }); } }
  assert.ok(green > 150, 'bonks ' + green); assert.ok(caught <= 1, caught + ' caught next to a buddy');
});
test('the preview shows who will be together and who will stop', () => {
  const s = T.setup(3, 0), v = T.preview(s, groups(s, [[[0, 1], 400], [[2], 740]])), who = new Set(v.links.filter(l => l[0] > 500).map(l => l[5] + '-' + l[6])); assert.deepStrictEqual([...who], ['0-1']); assert.ok(v.walks.every(w => w.length > 5));
  const lone = T.preview(board([['showoff', 170, 300], ['sleepy', 170, 700]], []), [line(300), line(700)]); assert.deepStrictEqual(lone.stops.map(x => x.t).sort(), ['pose', 'sleep']);
});
// The answers the game teaches, on the fields that are really played.
const FIELDS = require('../js/fields.js'), clear = s => { const b = s.rivals.find(v => v.kind === 'bowler'), ok = []; for (let y = T.TOP + 30; y <= T.BOT - 30; y += 10) if (T.safeY(y, b, s.dog)) ok.push(y); return ok; };
test('the fields: no number twice, a new one every hour of the day', () => { assert.ok(FIELDS.length >= 48); assert.strictEqual(new Set(FIELDS).size, FIELDS.length); });
test('round 1 of every field: two neighbours together get home', () => { for (const f of FIELDS) { const s = T.setup(f, 0); let ok = false; for (let a = 0; a < 2 && !ok; a++) for (let y = T.TOP + 60; y < T.BOT - 40 && !ok; y += 20) { const g = T.run(s, groups(s, [[[a, a + 1], y]])); ok = g.runners[a].st === 'home' && g.runners[a + 1].st === 'home'; } assert.ok(ok, 'field ' + f); } });
test('round 2 of every field: two pairs beside the ball\'s lane bring everybody home', () => { for (const f of FIELDS) { const s = T.setup(f, 1), ys = clear(s); let ok = false; for (const y of ys) for (const z of ys) if (!ok && z - y >= 200) ok = T.run(s, groups(s, [[[0, 1], y], [[2, 3], z]])).home === 4; assert.ok(ok, 'field ' + f); } });
test('round 3: two pairs and HUNGRY with his donut bring everybody home', () => {
  for (const f of FIELDS.slice(0, 24)) {
    const s = T.setup(f, 2, [2, 0, 2]), ys = clear(s), h = s.runners.findIndex(r => r.kind === 'hungry'), o = [0, 1, 2, 3, 4].filter(i => i !== h), d = s.donuts[0], e = ys.slice().sort((a, b) => Math.abs(a - d.y) - Math.abs(b - d.y))[0]; let best = 0;
    for (const g of [[[o[0], o[1]], [o[2], o[3]]], [[o[0], o[2]], [o[1], o[3]]]]) for (const wait of [-1, 0, 1]) for (const y of ys) for (const z of ys) {
      if (best === 5 || z - y < 200) continue; const p = []; g.forEach((q, j) => q.forEach((i, k) => { const r = s.runners[i], v = (j ? z : y) + (k ? 22 : -22); p[i] = [...(wait === j ? [[260, r.y], [180, r.y], [260, r.y], [180, r.y]] : []), [430, v], [1000, v]]; }));
      p[h] = [[d.x - 60, d.y], [d.x, d.y], [d.x + 80, e], [1000, e]]; best = Math.max(best, T.run(s, p).home);
    }
    assert.strictEqual(best, 5, 'field ' + f);
  }
});
test('thinking pays: pairs that keep clear of ball and dog beat one big bunch', () => {
  let none = 0, bunch = 0, pairs = 0; for (let i = 1; i <= 60; i++) { let a = null, b = null, c = null; for (let r = 0; r < 3; r++) {
    const k = r === 2 ? 2 : 1, s1 = T.setup(i, r, a), s2 = T.setup(i, r, b), s3 = T.setup(i, r, c), all = s2.runners.map((x, n) => n); none += T.score(T.run(s1)) * k; a = T.run(s1).ran;
    const p2 = groups(s2, [[all, 500]]).map((p, n) => line(500 + (n - 2) * 14)); bunch += T.score(T.run(s2, p2)) * k; b = T.run(s2, p2).ran;
    const b3 = s3.rivals.find(v => v.kind === 'bowler'), ok = []; for (let y = T.TOP + 30; y <= T.BOT - 30; y += 5) if (T.safeY(y, b3, s3.dog)) ok.push(y); const ys = r ? [ok[0], ok[ok.length - 1]] : [330, 690], p3 = groups(s3, [[[0, 1], ys[0]], [all.slice(2), ys[1]]]); if (all.length === 5) p3[4] = [[260, s3.runners[4].y], [180, s3.runners[4].y], [260, s3.runners[4].y], [180, s3.runners[4].y], [430, ys[1]], [1000, ys[1]]]; pairs += T.score(T.run(s3, p3)) * k; c = T.run(s3, p3).ran;
  } } assert.ok(bunch * 2 < pairs && none * 2 < pairs, [none, bunch, pairs].join(' '));
});
test('timeout: a new line starts where he stands, the others keep theirs', () => {
  const s = board([['hungry', 170, 300], ['hungry', 170, 700]], []), go = cut => { const g = T.create(s, [line(300), line(700)]); while (!g.done) { if (cut && g.tick === 150) { const r = T.rest(g); assert.ok(r[0][0][0] >= g.runners[0].x - 10); T.redraw(g, 0, [[900, 500], [1300, 500]]); } T.step(g); } return g; };
  const a = go(false), b = go(true); assert.strictEqual(b.home, 2); assert.ok(Math.abs(a.runners[0].y - 300) < 3 && Math.abs(b.runners[0].y - 500) < 3); assert.strictEqual(b.runners[1].y, a.runners[1].y);
});
test('timeout: who waits without a line can be sent on, who is out cannot, and a sleeper goes his new way once he is awake', () => {
  let g = T.create(board([['hungry', 170, 300], ['scared', 170, 700]], []), [line(300), []]); while (g.tick < 60) T.step(g); assert.deepStrictEqual(T.rest(g)[1], []); T.redraw(g, 1, line(700)); while (!g.done) T.step(g); assert.strictEqual(g.home, 2);
  g = T.create(board([['scared', 170, 500], ['hungry', 170, 300]], [['guard', 600, 500], ['guard', 600, 560]]), [line(500), line(260)]); while (g.runners[0].st !== 'out') T.step(g); assert.strictEqual(T.rest(g)[0], null); T.redraw(g, 0, line(300)); assert.strictEqual(g.runners[0].st, 'out');
  g = T.create(board([['sleepy', 170, 500], ['hungry', 170, 760]], []), [line(500), line(760)]); while (g.runners[0].st !== 'sleep') T.step(g); T.redraw(g, 0, [[1300, 400]]); T.redraw(g, 1, [[g.runners[0].x + 40, 540], [1300, 440]]); while (!g.done) T.step(g); assert.strictEqual(g.home, 2);
});
test('timeout: the crosses tell the truth, on every field and with any lines', () => {
  let n = 0; FIELDS.forEach((f, k) => { const r = T.rng(f), s = T.setup(f, k % 3, k % 3 === 2 ? [2, 0, 2] : null), any = () => [[430, T.TOP + 20 + r() * 550], [1000, T.TOP + 20 + r() * 550]], g = T.create(s, s.runners.map(any)); while (!g.done && g.tick < 90 + r() * 90) T.step(g); if (g.done) return; T.listen(g); g.runners.forEach((o, i) => { if (T.onField(o) && r() < .5) T.redraw(g, i, any()); });
    const v = T.ahead(g), was = g.runners.filter(o => o.st === 'out').length, out = {}; while (!g.done) T.step(g).forEach(e => { if (['caught', 'bowled', 'bite', 'trade'].includes(e.t)) out[e.r] = g.tick; }); n += v.lost.length; assert.strictEqual(v.home, g.home); assert.strictEqual(v.lost.length + was, s.runners.length - g.home, f + ''); v.lost.forEach(o => { if (out[o.r] && o.why !== 'sleep') assert.strictEqual(out[o.r], o.tick); }); }); assert.ok(n > 60, String(n));
});
test('timeout: after the whistle they listen for a moment, sleepers wake up, and the guards only stare', () => {
  const g = T.create(board([['angry', 700, 300], ['sleepy', 700, 600], ['showoff', 770, 760]], [['guard', 940, 330], ['bowler', 1250, 480]]), [line(300), line(600), line(760)]); for (let i = 0; i < 20; i++) T.step(g); assert.ok(g.runners[0].charge); assert.strictEqual(g.runners[1].st, 'sleep'); assert.strictEqual(g.runners[2].st, 'pose'); T.listen(g); assert.deepStrictEqual(g.runners.map(o => o.st), ['run', 'run', 'run']);
  const x = g.rivals[0].x; for (let i = 0; i < 30; i++) { T.step(g); assert.ok(!g.runners[0].charge); } assert.strictEqual(g.rivals[0].x, x); for (let i = 0; i < 40; i++) T.step(g); assert.notStrictEqual(g.rivals[0].st, 'gawk');
});
test('the forecast while planning is what happens when nobody is in the way', () => {
  const s = board([['showoff', 170, 300], ['sleepy', 170, 344], ['hungry', 170, 700]], []), g = T.create(s, [line(400), line(444), line(700)]); while (g.tick < 100) T.step(g); const v = T.ahead(g), keep = JSON.stringify(g); assert.strictEqual(JSON.stringify(g), keep);
  while (!g.done) { T.step(g); if (g.tick % 20) continue; g.runners.forEach(r => { if (r.st === 'run') assert.ok(v.walks[r.id].some(p => Math.hypot(p[0] - r.x, p[1] - r.y) < 1), 'player ' + r.id + ' at ' + g.tick); }); }
});
test('the dog hears where they really ran, not where the lines were', () => { const s = board([['hungry', 170, 300], ['hungry', 170, 500]], []), g = T.create(s, [line(250), line(500)]); while (!g.done) { if (g.tick === 100) T.redraw(g, 0, [[700, 760], [1300, 760]]); T.step(g); } assert.deepStrictEqual(g.ran, [0, 1, 1]); });
test('the runs on the title: somebody calls for help, the timeout comes, no cross is left, and everybody gets home', () => {
  const D = require('../js/demos.js'); assert.ok(D.length >= 8); D.forEach(o => { const s = T.setup(o.s, o.d, null), a = T.run(s, o.p), g = T.create(s, o.p), l = T.ahead(g).lost.sort((x, y) => x.tick - y.tick)[0]; assert.strictEqual(l.r, o.ids[0], 'the one who is helped is the one who called'); assert.ok(o.at >= l.tick - T.LEAD + 30 && o.at < l.tick, String(o.s)); while (g.tick < o.at) T.step(g); T.listen(g); o.ids.forEach(i => T.redraw(g, i, o.r[i])); assert.strictEqual(T.ahead(g).lost.length, 0); while (!g.done) T.step(g);
    assert.strictEqual(g.home, s.runners.length, String(o.s)); assert.ok(a.home < g.home, o.s + ': ' + a.home); }); assert.strictEqual(new Set(D.map(o => o.d)).size, 3, 'all three rounds are shown');
});
test('a drawing learned by heart: often good enough in round 2, never in the last round', () => {
  const late = (r, y) => [[260, r.y], [180, r.y], [260, r.y], [180, r.y], [430, y], [1000, y]], two = (s, g, h, a, b, w) => { const p = s.runners.map(() => []); g.forEach((i, k) => { p[i] = w === 1 ? late(s.runners[i], a - 22 + k * 44) : line(a - 22 + k * 44); }); h.forEach((i, k) => { p[i] = w === 2 ? late(s.runners[i], b - 22 + k * 44) : line(b - 22 + k * 44); }); return p; };
  const share = (r, f) => FIELDS.filter(x => { const s = T.setup(x, r, [2, 0, 2]); return T.run(s, f(s)).home === s.runners.length; }).length / FIELDS.length, r2 = [], r3 = [];
  for (const [a, b] of [[292, 687], [687, 292], [502, 502], [292, 502], [502, 687], [410, 595]]) for (const w of [0, 1, 2]) { r2.push(share(1, s => two(s, [0, 1], [2, 3], a, b, w))); r3.push(share(2, s => { const p = two(s, [0, 1], [2, 3], a, b, w); p[4] = late(s.runners[4], b); return p; })); }
  assert.ok(Math.max(...r2) <= .86, 'round 2: ' + Math.max(...r2)); assert.ok(Math.max(...r3) <= .5, 'round 3: ' + Math.max(...r3));
});
test('the fields: about equally hard, and one timeout at the call brings many more home than none', () => {
  const near = (s, r) => { const n = s.runners.length, one = n === 5 ? s.runners.findIndex(o => o.kind === 'hungry') : -1, ids = s.runners.map((o, i) => i).filter(i => i !== one), g = n === 3 ? [ids.slice(0, 2), ids.slice(2)] : [ids.slice(0, 2), ids.slice(2)], p = s.runners.map(() => []); g.forEach(m => { const y = T.TOP + 60 + r() * (T.BOT - T.TOP - 120); m.forEach((i, k) => { p[i] = line(y - 22 + k * 44); }); }); if (one >= 0) { const d = s.donuts[0]; p[one] = [[d.x - 50, d.y], [d.x + 20, d.y], [1000, d.y]]; } return p; };
  let none = 0, one = 0, all = 0; FIELDS.forEach((f, k) => { const r = T.rng(f), s = T.setup(f, k % 3, k % 3 === 2 ? [2, 0, 2] : null), p = near(s, r); all++; none += T.run(s, p).home === s.runners.length; const g = T.create(s, p), l = T.ahead(g).lost.sort((x, y) => x.tick - y.tick)[0];
    if (l) { while (g.tick < Math.max(20, l.tick - T.LEAD) + 40) T.step(g); T.listen(g); for (let t = 0; t < 4; t++) { const w = T.ahead(g).lost[0]; if (!w) break; const a = g.runners[w.r], b = g.runners.filter(o => o !== a && T.awake(o) && !o.power).sort((x, y) => Math.abs(x.y - a.y) - Math.abs(y.y - a.y))[t % 2]; if (!b) break; const y = T.TOP + 60 + r() * (T.BOT - T.TOP - 120), x = Math.max(a.x, b.x) + Math.max(60, Math.abs(a.y - b.y) * .6); T.redraw(g, a.id, [[x, y - 22], [1440, y - 22]]); T.redraw(g, b.id, [[x, y + 22], [1440, y + 22]]); } }
    while (!g.done) T.step(g); one += g.home === s.runners.length; });
  assert.ok(one >= none + all * .15, none + ' without, ' + one + ' with a timeout, of ' + all);
});
test('score: a full squad beats any partial one, and speed breaks ties', () => { const g = h => ({ home: h, bonks: 0, tick: 500, runners: [1, 2, 3, 4, 5] }); assert.ok(T.score(g(5)) > T.score(g(4)) + 200); assert.ok(T.score({ ...g(5), tick: 400 }) > T.score(g(5))); });
