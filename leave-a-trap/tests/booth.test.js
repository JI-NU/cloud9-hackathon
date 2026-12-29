// What happens at a booth: people who walk away, a page that is loaded again, somebody who is always too late, and the longest game there is.
const test = require('node:test'), assert = require('node:assert'), { open, saved, until, enter, start, corner, put, SPOTS, reach, into } = require('./page.js');
test('whoever is too late three times is on no wall, and still gets his beach', () => {
  const g = start(5); for (let n = 0; n < 3; n++) { corner(g); put(g, ...SPOTS[n]); until(g, 'over', 30); } until(g, 'end'); g.run(9); const d = saved(g); assert.deepStrictEqual([d.last.w, d.last.rank], [[false, false, false], [0, 0]]); assert.deepStrictEqual(d.walks.map(w => w.n), [-1, -2, -3, -4, -5, -6, -7, -8]); assert.ok(g.said.has('NO TREASURE, NO PLACE') && g.said.has('THE END')); assert.strictEqual(d.room.find(p => p.n === 1).w, 0);
});
test('a game that is broken off leaves no trace, on whichever night: R is held, the page is loaded again, or nobody is there any more', () => {
  const old = { ...open('index.html', '').w.STORE.blank(), plays: 4, falls: 7 }, mem = () => ({ leaveatrap9: JSON.stringify(old) }), same = (g, why) => assert.deepStrictEqual(saved(g), JSON.parse(JSON.stringify(old)), why);
  for (const [night, scene] of [[0, 'test'], [1, 'in'], [2, 'trap']]) {
    const g = reach(4, night, scene, mem()); assert.strictEqual(g.now().plays, 5); if (scene === 'in') into(g, g.now().own[0]); assert.notDeepStrictEqual(saved(g).plays, 4);
    const h = open('index.html', '', { leaveatrap9: g.mem.leaveatrap9 }); h.run(.5); assert.strictEqual(h.now().plays, 4); same(h, 'loaded again on night ' + (night + 1));
    g.key('keydown', 'r'); let s = g.run(2.2); assert.strictEqual(s.scene, 'attract'); same(g, 'broken off on night ' + (night + 1)); g.key('keyup', 'r');
  }
  const g = reach(4, 1, 'in', mem()); let s = g.run(27, z => z.scene === 'in'); assert.strictEqual(s.scene, 'attract'); assert.ok(g.said.has('ARE YOU STILL THERE?  MOVE THE MOUSE  1')); same(g, 'nobody there');
  const k = reach(4, 1, 'trap', mem()); s = k.run(17); assert.strictEqual(s.scene, 'trap', 'looking at the floor plan without moving is allowed'); until(k, 'test', 5); assert.strictEqual(k.now().own.length, 2, 'the clock puts it down for him'); until(k, 'over', 30); until(k, 'in', 12); s = k.run(27, z => z.scene === 'in'); assert.strictEqual(s.scene, 'attract'); same(k, 'nobody there in front of the floor plan');
});
test('holding R on the title starts a new day, and one hold never does two things', () => {
  const h = open('index.html', '', { leaveatrap9: JSON.stringify({ ...open('index.html', '').w.STORE.blank(), plays: 9 }) }); h.run(.5); assert.strictEqual(h.now().plays, 9); enter(h); h.run(1); h.key('keydown', 'r'); const s = h.run(6); assert.deepStrictEqual([s.scene, s.plays], ['attract', 9]);   // still holding: not one step further
  h.key('keyup', 'r'); h.key('keydown', 'r'); h.run(1); h.key('keyup', 'r'); assert.strictEqual(h.run(2).plays, 9); h.key('keydown', 'r'); assert.strictEqual(h.run(2.3).plays, 0);
});
test('nobody plays longer than five minutes: falls all the time, chooses nothing, never clicks', () => {
  const g = start(6), t0 = g.w.now; g.run(330, z => { if (z.scene === 'in') g.at('pointermove', z.held ? z.traps[z.falls % 4].x : z.x, z.held ? z.traps[z.falls % 4].y + 60 : z.y); else g.at('pointermove', 300 + z.t, 500); return z.scene !== 'end'; }, 30); assert.strictEqual(g.now().scene, 'end'); const sec = (g.w.now - t0) / 1000; assert.ok(sec < 300, sec + ' seconds'); assert.strictEqual(g.now().own.length, 3, 'the first card is taken for him');
});
