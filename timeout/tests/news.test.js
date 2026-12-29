'use strict';
const test = require('node:test'), assert = require('node:assert'), N = require('../js/news.js'), S = require('../js/store.js');
const round = (n, home, ev, more) => ({ n, home, ev: ev || {}, slept: false, starCaught: false, dragged: false, strike: 0, ...more });
test('a perfect game always makes the front page', () => { const l = [round(3, 3, { 'return': 1 }), round(4, 4), round(5, 5)]; const seen = new Set(); for (let s = 0; s < 12; s++) { const p = N.pick(l, s, () => true, 'THEY ACTUALLY LISTENED!'); assert.match(p.id, /^perfect/); assert.notStrictEqual(p.id, 'perfect', 'not twice in a row'); seen.add(N.pick(l, s).id); } assert.strictEqual(seen.size, 4); });
test('rare moments beat common ones', () => { assert.strictEqual(N.pick([round(4, 1, { flee: 2, 'return': 1 })], 5).id, 'return'); assert.strictEqual(N.pick([round(4, 1, { flee: 1 }, { strike: 3 })], 5).id, 'strike'); });
test('the story of the coach before is not repeated when there is another', () => { const l = [round(4, 1, { flee: 1, eat: 1 })]; for (let s = 0; s < 6; s++) assert.strictEqual(N.pick(l, s, () => true, 'DONUT 1, GAME PLAN 0').id, 'flee'); const one = [round(4, 1, { 'return': 1 })]; assert.strictEqual(N.pick(one, 0, () => true, 'PLAYER KICKS BOWLING BALL BACK').id, 'return'); });
test('a grown player is news, and two rare stories take turns', () => {
  const l = [round(4, 1, { big: 1 }, { grown: true })], both = [round(4, 1, { big: 1, 'return': 1 }, { grown: true })]; assert.strictEqual(N.pick(l, 3).id, 'big'); assert.notStrictEqual(N.pick([round(4, 1, { big: 1 })], 3).id, 'big');
  assert.deepStrictEqual([0, 1].map(s => N.pick(both, s).id).sort(), ['big', 'return']); assert.strictEqual(N.pick(both, 0, () => true, 'PLAYER EATS DONUT, GROWS').id, 'return');
});
test('dog, headbutt and the sleeper who still got home have their own story', () => { assert.strictEqual(N.pick([round(5, 4, { cower: 1, bite: 1 })], 0).id, 'cower'); assert.strictEqual(N.pick([round(5, 2, { bite: 1 })], 0).id, 'dog'); assert.strictEqual(N.pick([round(5, 2, { trade: 1 })], 0).id, 'trade'); assert.strictEqual(N.pick([round(5, 2, {}, { dragged: true })], 0).id, 'drag'); });
test('there is always a headline, a quote and one to five stars', () => { for (let h = 0; h <= 12; h++) { assert.ok(N.pick([round(12, h)], h).head); assert.ok(N.quote(h, 12)); } assert.deepStrictEqual([0, 1499, 1500, 2300, 3000, 3599, 3600, 4200].map(N.stars), [1, 1, 2, 3, 4, 4, 5, 5]); });
test('the rank counts everybody of the day, and whoever was first wins a tie', () => {
  const s = S.blank(); [900, 1500, 1500, 300, 2000, 1200, 1100, 1000, 800, 700].forEach(x => S.add(s, x)); assert.strictEqual(s.top.length, S.TOP); assert.deepStrictEqual(s.top.slice(0, 3), [{ n: 5, s: 2000 }, { n: 2, s: 1500 }, { n: 3, s: 1500 }]);
  assert.deepStrictEqual(S.add(s, 850), { n: 11, rank: 8, of: 11, gap: 51 }); assert.deepStrictEqual(S.add(s, 1500), { n: 12, rank: 4, of: 12, gap: 1 }); assert.deepStrictEqual(S.add(s, 10), { n: 13, rank: 13, of: 13, gap: 291 }); assert.ok(S.valid(s));
});
test('damaged or old saved data starts a fresh day', () => {
  const put = v => { globalThis.localStorage = { getItem: () => v, setItem() {} }; return S.load(); }, ok = { ...S.blank(), plays: 3, top: [{ n: 1, s: 900 }], all: [900] };
  assert.strictEqual(put(JSON.stringify(ok)).plays, 3);
  for (const bad of ['{', 'null', '[]', JSON.stringify({ ...ok, day: '2020-1-1' }), JSON.stringify({ ...ok, all: [1, 'x', 2] }), JSON.stringify({ ...ok, all: null }), JSON.stringify({ ...ok, top: [{ n: 1 }] }), JSON.stringify({ ...ok, news: 5 })]) assert.strictEqual(put(bad).plays, 0, bad);
});
test('everybody of a day has a name of their own, short enough for the board', () => { const n = Array.from({ length: 240 }, (x, i) => S.name(i + 1)); assert.strictEqual(new Set(n).size, 240); assert.ok(S.NAMES.length >= 80 && new Set(S.NAMES).size === S.NAMES.length); assert.ok(n.every(x => x.length <= 11), n.filter(x => x.length > 11).join()); });
test('the field stays for an hour, then another one comes', () => {
  const L = Array.from({ length: 96 }, (x, i) => i), at = (h, m) => new Date(2027, 0, 20, h, m); assert.strictEqual(S.field(L, at(10, 0)), S.field(L, at(10, 59))); assert.notStrictEqual(S.field(L, at(10, 59)), S.field(L, at(11, 0))); assert.strictEqual(S.until(at(10, 5)), '11:00'); assert.strictEqual(S.until(at(23, 5)), '00:00');
  const day = new Set(Array.from({ length: 24 }, (x, h) => S.field(L, at(h, 30)))); assert.strictEqual(day.size, 24);
});
