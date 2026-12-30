// The security camera and the second screen.
const test = require('node:test'), assert = require('node:assert'), { open, saved, until, start, steal, put, SPOTS, reach } = require('./page.js');
const sample = () => require('../js/sample.js');
let day = null; const done = () => { if (!day) { const g = reach(3, 2, 'over'); until(g, 'end'); day = saved(g); } return day; };   // what a whole game leaves behind
test('the second screen draws an empty day, a full day and the sample day, and both screens fit a phone that takes the canvas for its own width, as Android does', () => {
  for (const page of ['index.html', 'board.html']) { const g = open(page, ''), d = g.w.document.documentElement; Object.assign(d, { clientWidth: 412, clientHeight: 839 }); Object.assign(g.w, { innerWidth: 1601, innerHeight: 3261 }); g.w.on.resize(); assert.strictEqual(g.w.document.getElementById().style.width, '412px'); }
  const e = open('board.html', ''); e.run(3); assert.ok(e.said.has('NO TRAPS YET.')); const s = open('board.html', '?sample=1'); s.run(14); assert.ok(s.said.has('MOST WANTED TODAY') && [...s.said].some(x => /^STOLE \d OF 3, CAUGHT \d+, \d STARS?, \$[\d,]+, NO\. \d+ OF \d+$/.test(x))); const full = open('board.html', '', { leaveatrap9: JSON.stringify(done()) }); full.run(8); assert.ok(full.said.has('JUST NOW: ' + full.w.WHO.name(1, full.w.STORE.dayNumber(done()))));
});
test('the second screen never needs more than three pages, and every trap that still stands is on them', () => {
  const T = open('index.html', '').w.LT, S = open('index.html', '').w.STORE, day = { ...S.blank(), plays: 300 }; day.room = []; for (let n = 1; n <= 300; n++) { const p = { ...T.fresh('saw', 500, 600, n), kills: n % 7, seen: 9, t: n % 9, w: 1, m: n * 50 }; if (n > 292) day.room.push(p); else day.gone.push(p); }
  const g = open('board.html', '', { leaveatrap9: JSON.stringify(day) }); g.run(20); assert.ok(g.said.has('3 / 3')); assert.ok(![...g.said].some(x => /^\d+ \/ [4-9]/.test(x))); for (let n = 293; n <= 300; n++) assert.ok(g.said.has(g.w.WHO.name(n, S.dayNumber(day))), 'trap ' + n);
});
test('every fall is filmed, a game that is broken off takes its film along, and at the end the player sees the best one', () => {
  const g = start(4); until(g, 'in'); const p = g.now().traps[0]; g.run(60, z => { g.at('pointermove', z.held ? p.x : z.x, z.held ? p.y + 60 : z.y); return z.falls < 1; }); assert.ok(saved(g).clips.length); const film = saved(g).clips; assert.ok(film.every(c => g.w.CCTV.valid(c) && c.v === 1));
  const h = open('index.html', '', { leaveatrap9: g.mem.leaveatrap9 }); h.run(.5); assert.strictEqual(saved(h).clips.length, 0);
  for (let n = 0; n < 3; n++) { steal(g); put(g, ...SPOTS[n]); until(g, 'over', 30); } until(g, 'end'); g.run(8); assert.ok(!g.said.has('THE CAMERA SAW YOU')); g.run(9); assert.ok(g.said.has('THE CAMERA SAW YOU')); const best = saved(g).clips.slice().sort((a, b) => b.w - a.w || b.id - a.id)[0]; assert.ok(g.w.CCTV.caption(best).split('. ').every(x => [...g.said].some(y => x.startsWith(y.replace(/\.$/, '')))));
});
test('the title shows a fall of today after its demonstration, the best one first, and none on an empty day', () => {
  const day = { ...open('index.html', '').w.STORE.blank(), plays: 23, falls: 55, clips: sample().clips }, g = open('index.html', '', { leaveatrap9: JSON.stringify(day) }), best = day.clips.slice().sort((a, b) => b.w - a.w)[0];
  g.run(90, z => z.demo !== 3, 30); assert.strictEqual(g.now().demo, 3); assert.ok(g.said.has('CAUGHT ON CAMERA')); g.run(20, z => z.demo === 3); assert.strictEqual(g.now().demo, 0); assert.ok(g.w.CCTV.caption(best).split(/(?<=[.?!]) /).every(x => g.said.has(x)), 'the best of the day comes first');
  const e = open('index.html', ''); e.run(50, null, 20); assert.ok(!e.said.has('CAUGHT ON CAMERA'));
});
test('the second screen: two pages of the list, then a clip, and a fall that happens now does not wait', () => {
  const g = open('board.html', '?sample=1'); g.run(11); assert.ok(!g.said.has('CAUGHT ON CAMERA')); g.run(9); assert.ok(g.said.has('CAUGHT ON CAMERA') && g.said.has('SLOW'));
  const S = open('board.html', '').w.STORE, day = S.settle({ ...S.blank(), plays: 5, falls: 9 }), clips = sample().clips, mem = { leaveatrap9: JSON.stringify(day) }, h = open('board.html', '', mem); h.run(3); assert.ok(!h.said.has('CAUGHT ON CAMERA'));
  mem.leaveatrap9 = JSON.stringify({ ...day, falls: 55, clips: [clips[0]] }); h.w.on.storage(); h.run(.5); assert.ok(h.said.has('CAUGHT ON CAMERA')); h.run(12); h.said.clear(); h.run(3); assert.ok(!h.said.has('CAUGHT ON CAMERA'), 'then the list again');
});
