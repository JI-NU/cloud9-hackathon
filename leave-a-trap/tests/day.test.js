'use strict';
const test = require('node:test'), assert = require('node:assert'), T = require('../js/core.js'), W = require('../js/names.js'), S = require('../js/store.js'), SAMPLE = require('../js/sample.js'), WALKS = require('../js/walks.js');
const v = (n, kills, k = 'saw') => ({ ...T.fresh(k, 400, 500, n), kills, seen: Math.max(9, kills) });

test('600 visitors get 600 different names, neighbours never look alike', () => {
  const s = new Set(); for (let n = 1; n <= W.COUNT; n++) { s.add(W.name(n, 752001)); const a = W.look(n, 752001), b = W.look(n + 1, 752001); assert.ok(a.col !== b.col && a.hat !== b.hat); } assert.strictEqual(s.size, W.COUNT);
});
test('the staff have names too, all eight of them, and the copycat is you with the ears of a cat', () => {
  assert.strictEqual(new Set(T.house(8).map(p => { assert.ok(W.name(p.n, 5).length > 3); assert.ok(W.look(p.n, 5).hat >= 10 || p.n < -4); return W.name(p.n, 5); })).size, 8);
  for (let n = 1; n < 30; n++) { const me = W.look(n, 5), cat = W.cat(n, 5); assert.strictEqual(cat.col, me.col); assert.notStrictEqual(cat.hat, me.hat); for (let k = 1; k <= W.COUNT; k += 7) assert.notStrictEqual(W.look(k, 5).hat, cat.hat, 'nobody else looks like a copycat'); }
});
test('the title he has earned, and the three treasures', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(W.title), ['CLUMSY THIEF', 'CLUMSY THIEF', 'CLUMSY THIEF', 'DECENT THIEF', 'DECENT THIEF', 'CLEVER THIEF', 'CLEVER THIEF', 'MASTER THIEF', 'MASTER THIEF', 'LEGEND']);
  assert.deepStrictEqual(T.NIGHTS.map(n => W.LOOT[n.loot]), ["THE CHAMPION'S DONUT", 'THE GOLDEN MOUSE', 'THE BIG TROPHY']);
});
const last = { n: 1, w: [true, false, true], t: 9, s: 5, falls: 2, cash: 17000, rank: [1, 1] };
test('damaged or old saved data starts a fresh day, what a real game wrote does not', () => {
  const put = x => { globalThis.localStorage = { getItem: () => x, setItem() {} }; return S.load(); }, ok = { ...S.blank(), plays: 3 }, j = o => JSON.stringify({ ...ok, ...o }), swap = o => ok.room.slice(0, 7).concat([{ ...v(1, 0), ...o }]);
  assert.strictEqual(put(j({})).plays, 3); assert.strictEqual(put(j({ last, room: swap({}) })).plays, 3);
  for (const bad of ['{', 'null', '[]', j({ day: '2020-1-1' }), j({ room: [] }), j({ room: ok.room.slice(0, 7) }), j({ room: ok.room.concat([v(1, 0)]) }), j({ room: swap({ k: 'nuke' }) }), j({ room: swap({ k: 'toString' }) }), j({ room: swap({ h: 7 }) }), j({ room: swap({ e: null }) }), j({ room: swap({ m: '9' }) }), j({ room: swap({ n: -9 }) }), j({ gone: null }), j({ feed: [{ v: 1 }] }), j({ falls: 'x' }), j({ walks: [] }), j({ walks: null }), j({ walks: [{ n: 1, a: 'zz' }] }), j({ walks: [{ n: 1, a: '01-+0202' }] }), j({ walks: Array(9).fill(ok.walks[0]) }), j({ last: { ...last, w: 2 } }), j({ last: { ...last, cash: null } }), j({ last: { n: 1, r: 'got' } }), j({ open: 5 }), j({ open: {} })]) assert.strictEqual(put(bad).plays, 0, bad.slice(0, 60) + ' ' + bad.slice(-90));
});
test('the wall: only who stole something in time is wanted, the highest reward first, then who caught more, then who was first', () => {
  const w = (n, m, t, e, won = 2) => ({ ...v(n, e), t, m, e, w: won }), day = { room: [v(-1, 99), w(1, 12000, 7, 0), w(2, 11000, 6, 2), w(3, 16000, 7, 0), w(6, 13000, 13, 8, 0)], gone: [w(4, 12000, 9, 1), w(5, 12000, 7, 0), w(7, 9000, 8, 0, 1), w(8, 9000, 0, 8, 3)] };
  assert.deepStrictEqual(day.room.concat(day.gone).filter(p => p.n > 0).map(T.reward), [12000, 13000, 16000, 21000, 13000, 12000, 9000, 17000]);
  assert.deepStrictEqual(S.wanted(day).map(p => p.n), [8, 3, 4, 2, 1, 5, 7]); assert.deepStrictEqual(S.wanted(day, 2).map(p => p.n), [8, 3]); assert.deepStrictEqual(S.all(day).map(p => p.n).sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepStrictEqual([S.rank(day, 3), S.rank(day, 4), S.rank(day, 6), S.rank(day, -1)], [[2, 7], [3, 7], [0, 7], [0, 7]]);
});
test('a visitor who comes late in the day can still reach the top', () => { const early = Array.from({ length: 40 }, (_, i) => ({ ...v(i + 1, 25), t: 15, e: 1, m: 29000, w: 3 })), late = { ...v(41, 0), t: 17, m: 31000, w: 3 }; assert.deepStrictEqual(S.rank({ room: [late], gone: early }, 41), [1, 41]); });
test('a trap that leaves keeps its score, a trap of the house just goes', () => { const s = { gone: [] }; S.retire(s, v(-2, 5)); S.retire(s, null); S.retire(s, v(9, 3)); assert.deepStrictEqual(s.gone.map(p => [p.n, p.kills, p.seen]), [[9, 3, 9]]); for (let i = 10; i < 400; i++) S.retire(s, v(i, 1)); assert.strictEqual(s.gone.length, 300); });
test('on a very busy day the best of the morning stays on the wall', () => {
  const s = { room: [], gone: [] }; S.retire(s, { ...v(1, 9), t: 18, e: 4, m: 33000, w: 3 }); S.retire(s, { ...v(2, 70), t: 18, e: 8, m: 18000, w: 0 }); for (let i = 3; i < 900; i++) S.retire(s, { ...v(i, i % 7), t: 2 + i % 5, e: i % 3, m: 9000 + i % 17 * 1000, w: i % 9 ? 3 : 0 });
  assert.strictEqual(s.gone.length, 300); assert.deepStrictEqual(S.rank(s, 1), [1, 300]); assert.ok(S.wanted(s).every(p => T.reward(p) >= 20000), 'the low ones went first ' + Math.min(...S.wanted(s).map(T.reward)));
});
test('the sample day is a legal, passable room, adds up, and is not used unless asked for', () => {
  assert.ok(T.fair(SAMPLE.room)); assert.strictEqual(SAMPLE.room.length, T.MAX); assert.ok(S.valid({ ...S.blank(), ...SAMPLE })); assert.strictEqual(S.demo, false); assert.deepStrictEqual(S.blank().room, T.house(8)); assert.ok(SAMPLE.feed.length > 0 && SAMPLE.falls > 0 && SAMPLE.last.n === SAMPLE.plays && SAMPLE.last.w.length === 3);
  S.all(SAMPLE).forEach(p => { assert.ok(p.kills <= p.seen && p.t <= 18 && p.s <= 9 && p.w <= 3 && p.m <= 33000 && p.e <= p.kills && p.e <= T.KEEP); assert.ok(p.m >= p.t * T.PRICE && p.m <= p.t * T.PRICE + p.w * T.WORTH); assert.ok(p.seen <= SAMPLE.plays - p.n); }); assert.strictEqual(SAMPLE.walks.length, T.KEEP); assert.ok(SAMPLE.walks.every(w => w.n > 0 && w.n <= SAMPLE.plays)); SAMPLE.feed.forEach(f => { assert.ok(f.v <= SAMPLE.plays && f.v > f.n); assert.ok(S.all(SAMPLE).concat(T.house(8)).some(p => p.n === f.n && p.k === f.k)); });
});
test('a game that is broken off leaves no trace, a finished one does', () => {
  const s = { ...S.blank(), plays: 7, falls: 3 }, before = JSON.stringify({ ...s, open: null }); S.open(s); s.plays++; s.room.forEach(T.meet); T.caught(s.room[1]); s.falls += 4; s.feed.push({ v: 8, n: -2, k: 'spinner' }); s.marks.push({ x: 500, y: 600 });
  assert.ok(S.valid(s)); S.settle(s); assert.strictEqual(JSON.stringify(s), before); S.settle(s); assert.strictEqual(JSON.stringify(s), before);
  S.open(s); s.plays++; s.room.forEach(T.meet); T.caught(s.room[1]); s.open = null; S.settle(s); assert.deepStrictEqual([s.plays, s.room[1].kills, s.room[0].seen], [8, 1, 1]);
});
test('the last eight ways in are kept, the staff leaves first', () => {
  const s = S.blank(), w = T.pack([{ x: 110, y: 626 }, { x: 130, y: 626 }]); assert.deepStrictEqual(s.walks.map(x => x.n), [-1, -2, -3, -4, -5, -6, -7, -8]); S.walked(s, 1, w); S.walked(s, 2, w); assert.deepStrictEqual(s.walks.map(x => x.n), [-3, -4, -5, -6, -7, -8, 1, 2]); assert.ok(S.valid(s));
  WALKS.concat(SAMPLE.walks).forEach(x => { const a = T.unpack(x.a), off = (p, q) => Math.hypot(p.x - q.x, p.y - q.y); assert.ok(off(a[0], T.START) < 40 && off(a[a.length - 1], T.GOAL) < 45 + 4 * T.SPEED, 'way of ' + x.n); assert.ok(a.length * T.STRIDE < 480, 'too long: ' + a.length); assert.ok(W.name(x.n, 1).length > 3 && W.look(x.n, 1)); });   // every fourth tick is written down
});
