'use strict';
// What the screen promises must hold for any hand on the mouse, not only for sensible coaches.
const test = require('node:test'), assert = require('node:assert'), T = require('../js/core.js'), FIELDS = require('../js/fields.js');
const LAST = [null, null, [1, 2, 1]];

// Lines nobody would draw on purpose, and some that somebody will.
const SILLY = {
  sensible: (r, u) => { const y = T.TOP + 20 + r() * 550; return [[430, y], [1000, y + (r() - .5) * 200]]; },
  point: (r) => [[r() * T.W, T.TOP + r() * 600]],
  dot: (r, u) => [[u.x, u.y], [u.x, u.y], [u.x, u.y]],
  outside: (r) => [[-400, -900], [3000, 2000], [r() * 4000 - 1000, r() * 3000 - 1000]],
  backwards: (r, u) => [[1200, u.y], [100, u.y], [1200, u.y], [100, T.TOP]],
  scribble: (r) => Array.from({ length: 120 }, () => [r() * T.W, T.TOP + r() * (T.BOT - T.TOP)]),
  crumbs: (r, u) => Array.from({ length: 300 }, (_, i) => [u.x + i * 3 + r(), u.y + r()]),
  circle: (r, u) => Array.from({ length: 60 }, (_, i) => [700 + 130 * Math.cos(i / 5), 500 + 130 * Math.sin(i / 5)]),
  none: () => []
};
const names = Object.keys(SILLY);
function coach(f, round, r) {   // one coach with a field: everybody draws something, sometimes two players the very same line
  const s = T.setup(f, round, LAST[round]), same = r() < .2 ? SILLY[names[Math.floor(r() * names.length)]](r, s.runners[0]) : null;
  return { s, plans: s.runners.map(u => same || SILLY[names[Math.floor(r() * names.length)]](r, u)) };
}
function check(g, gone, events) {   // after every step
  g.runners.concat(g.rivals, g.balls || [], g.dog ? [g.dog] : []).forEach(o => { assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y), 'a place that is no number'); assert.ok(o.x > -400 && o.x < T.W + 400 && o.y > -300 && o.y < T.H + 300, 'far off the field: ' + o.x + ', ' + o.y); });
  events.forEach(e => { if (e.t === 'home') { assert.ok(!gone[e.r], 'player ' + e.r + ' comes home after ' + gone[e.r]); gone[e.r] = 'home'; } if (['caught', 'bowled', 'bite', 'trade'].includes(e.t)) { assert.notStrictEqual(gone[e.r], 'home', 'lost after coming home'); gone[e.r] = e.t; } });
  const n = k => g.runners.filter(k).length, home = n(o => o.st === 'home'), out = n(o => o.st === 'out'), rest = n(o => T.onField(o)); assert.strictEqual(home + out + rest, g.runners.length, 'somebody is nowhere: ' + g.runners.map(o => o.st)); assert.strictEqual(home, g.home);
}

test('any lines at all: the run ends in time, everybody is somewhere, nobody counts twice', () => {
  let steps = 0; FIELDS.forEach((f, k) => { for (let round = 0; round < 3; round++) {
    const r = T.rng(f * 3 + round), { s, plans } = coach(f, round, r), g = T.create(s, plans), gone = {}, stop = r() < .7 ? 10 + Math.floor(r() * 300) : -1;
    while (!g.done) { if (g.tick === stop) { T.listen(g); g.runners.forEach((o, i) => { if (r() < .6) T.redraw(g, i, SILLY[names[Math.floor(r() * names.length)]](r, o)); }); } check(g, gone, T.step(g)); steps++; assert.ok(g.tick <= T.LIMIT, 'no end'); }
  } }); assert.ok(steps > 30000, String(steps));
});
test('looking changes nothing: forecasts, warnings and points can be asked for at any time', () => {
  FIELDS.forEach((f, k) => { const round = k % 3, a = T.rng(f), b = T.rng(f), r = T.rng(f + 1), one = coach(f, round, a), two = coach(f, round, b), g = T.create(one.s, one.plans), h = T.create(two.s, two.plans);
    while (!g.done) { if (r() < .04) { T.ahead(g); T.score(g); T.rest(g); T.field(g); T.preview(one.s, one.plans); T.danger(T.field(g), r() * T.W, T.TOP + r() * 600, 1 + Math.floor(r() * 4), r() < .5, r() < .5); } assert.deepStrictEqual(T.step(g), T.step(h)); }
    assert.strictEqual(JSON.stringify(g), JSON.stringify(h));
  });
});
test('a copy made in the middle goes on like the original', () => {
  FIELDS.forEach((f, k) => { const r = T.rng(f + 7), { s, plans } = coach(f, k % 3, r), g = T.create(s, plans), at = Math.floor(r() * 250); while (!g.done && g.tick < at) T.step(g); const h = JSON.parse(JSON.stringify(g)); while (!g.done) T.step(g); while (!h.done) T.step(h); assert.deepStrictEqual([h.tick, h.home, h.bonks, T.score(h)], [g.tick, g.home, g.bonks, T.score(g)], String(f)); });
});
test('the crosses tell the truth with any lines, early and late: who, when and how many', () => {
  let marks = 0, clear = 0; FIELDS.forEach((f, k) => { for (let round = 0; round < 3; round++) {
    const r = T.rng(f * 5 + round), { s, plans } = coach(f, round, r), g = T.create(s, plans), at = Math.floor(r() * r() * 420); while (!g.done && g.tick < at) T.step(g); if (g.done) continue;
    T.listen(g); g.runners.forEach((o, i) => { if (r() < .5) T.redraw(g, i, SILLY[names[Math.floor(r() * names.length)]](r, o)); });
    const v = T.ahead(g), before = g.runners.map(o => T.onField(o) && o.st !== 'stay'); while (!g.done) T.step(g);   // who has no line stays at the start and says so, that is no cross
    const lost = g.runners.filter((o, i) => before[i] && o.st !== 'home').map(o => o.id).sort(), told = v.lost.map(o => o.r).sort(); assert.deepStrictEqual(told, lost, 'field ' + f + ' round ' + (round + 1)); assert.strictEqual(v.home, g.home); marks += told.length; if (!told.length) clear++;
  } }); assert.ok(marks > 300 && clear >= 5, marks + ' crosses, ' + clear + ' runs without one');
});
