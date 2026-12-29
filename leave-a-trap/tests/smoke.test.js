// The whole game from the title to THE END and back: its three nights, its words, its cards and its one button.
const test = require('node:test'), assert = require('node:assert'), { open, watch, saved, until, enter, start, steal, corner, put, SPOTS, reach } = require('./page.js');
// One whole game by hand, written down once and looked at by several tests.
let book = null;
function game() {
  if (book) return book; const g = open('index.html', '?seed=4'), pages = [], T = g.w.LT; let words = null; enter(g);
  const page = () => { const s = g.now(); if (words) words.said = [...g.said]; g.said.clear(); words = { scene: s.scene, night: s.night, from: g.w.now, s }; pages.push(words); }, look = scene => { until(g, scene, 30); page(); };
  page(); const before = JSON.parse(JSON.stringify(g.w.STORE.blank())), day = [];
  for (let n = 0; n < 3; n++) { if (n) look('night'); look('in'); const traps = g.now().traps.slice(); steal(g); page(); look('trap'); g.run(.5); pages[pages.length - 1].s = g.now(); put(g, ...SPOTS[n]); page(); pages[pages.length - 1].traps = traps; day.push(saved(g)); look('over'); }
  look('end'); const own = g.now().own.slice(); g.run(12); page(); book = { g, T, pages, before, day, after: saved(g), own, at: (scene, n) => pages.find(p => p.scene === scene && (n === undefined || p.night === n)) }; return book;
}

test('it plays itself: three nights, then THE END, then the title, and nothing starts again', () => {
  const g = open('index.html', '?auto=1&start=play&seed=4'), seen = []; let falls = 0; g.run(260, s => { if (seen[seen.length - 1] !== s.scene) seen.push(s.scene); falls = Math.max(falls, s.falls); return s.scene !== 'attract'; }, 30);
  const night = ['night', 'in', 'got', 'trap', 'test', 'over']; assert.deepStrictEqual(seen, [...night, ...night, ...night, 'end', 'attract']); assert.ok(falls >= 1); assert.deepStrictEqual(Object.keys(g.mem), []);   // ?auto saves nothing
  g.run(60, s => { assert.strictEqual(s.scene, 'attract', 'no second game starts by itself'); }, 20); for (const x of ['STEAL IT', 'SET A TRAP', 'CATCH THEM', 'GOT IT!', 'NIGHT 1 OF 3', 'NIGHT 2 OF 3', 'NIGHT 3 OF 3', 'THE END', 'BACK TO THE TITLE']) assert.ok(g.said.has(x), x);
  assert.ok(![...g.said].some(x => /PLAY AGAIN|^NEXT PLAYER$|FINISH|SEE A BUSY DAY|HALL OF FAME/.test(x)), 'words of the old game');
});
test('the nights grow: four, six, eight traps, and your own ones on top; as many thieves, with a copycat for every night before; one, two, three ropes', () => {
  const { at, T } = game(); for (let n = 0; n < 3; n++) {
    const t = at('test', n), room = t.traps, house = room.filter(p => p.n < 0), own = room.filter(p => p.n === 1), k = T.NIGHTS[n]; assert.deepStrictEqual([house.length, own.length], [k.traps, n], 'night ' + (n + 1)); assert.deepStrictEqual(house.map(p => p.n), T.house(k.traps).map(p => p.n));
    assert.deepStrictEqual([t.s.thieves.length, t.s.thieves.filter(g => g.cat).length, t.s.ropes.length], [k.thieves, n, n + 1]); assert.strictEqual(new Set(t.s.thieves.filter(g => !g.cat).map(g => g.n)).size, k.thieves - n, 'all of them different people');
    if (n) assert.ok(at('trap', n).s.offer.some(o => !at('trap', n - 1).s.offer.includes(o)), 'something new to choose from');
  }
});
test('the words of every night: which one it is, what is new, that the own trap stays, and how many were caught', () => {
  const { at } = game(), has = (p, ...list) => list.forEach(x => assert.ok(p.said.includes(x), p.scene + ' ' + (p.night + 1) + ': ' + x)), not = (p, ...list) => list.forEach(x => assert.ok(!p.said.includes(x), p.scene + ' ' + (p.night + 1) + ' should not say ' + x));
  has(at('night', 0), 'NIGHT 1 OF 3', 'NIGHT 1', 'NIGHT 2', 'NIGHT 3', 'THE END'); not(at('night', 0), 'YOURS IS STILL THERE'); has(at('night', 1), 'NIGHT 2 OF 3', '+2 TRAPS', 'YOURS IS STILL THERE'); has(at('night', 2), 'NIGHT 3 OF 3', '+2 TRAPS', 'YOURS ARE STILL THERE');
  has(at('in', 0), "STEAL THE CHAMPION'S DONUT!", 'THE THIEF FOLLOWS YOUR LIGHT', 'STEAL IT'); has(at('in', 1), 'STEAL THE GOLDEN MOUSE!', 'YOUR OWN TRAP IS IN THE WAY!', 'YOURS'); has(at('in', 2), 'LIGHTS OUT!', 'STEAL THE BIG TROPHY!');
  has(at('trap', 0), 'THEY WANT IT TOO!', 'PUT A TRAP IN THEIR WAY'); has(at('trap', 1), 'A COPYCAT!', 'HE RUNS YOUR ROUTE FROM NIGHT 1'); has(at('trap', 2), '2 COPYCATS!', 'THEY RUN YOUR ROUTES FROM NIGHTS 1 AND 2');
  has(at('test', 0), 'WAIT FOR THE CROWD, THEN CLICK!'); has(at('test', 1), '2 ROPES, 2 CLICKS!'); has(at('test', 2), '3 ROPES, 3 CLICKS!'); has(at('over', 0), 'YOUR TRAP STAYS.', 'DO NOT RUN INTO IT!', 'NIGHT 2'); has(at('over', 1), 'YOUR TRAPS STAY.', 'DO NOT RUN INTO THEM!', 'NIGHT 3'); not(at('over', 2), 'YOUR TRAPS STAY.');
  for (let n = 0; n < 3; n++) { const r = game().g.now().log[n]; has(at('over', n), r.got === r.of ? 'ALL ' + r.of + ' CAUGHT!' : r.got + ' OF ' + r.of + ' CAUGHT'); }
});
test('a copycat runs the way that you ran on the night he is of, and his footprints are there while you choose', () => {
  const { at, T, day } = game(); for (let n = 1; n < 3; n++) { const s = at('test', n).s, cats = s.thieves.filter(g => g.cat); assert.strictEqual(s.ways.length, n + 1); const them = T.crowd(T.guests(n, day[n].walks, s.ways.slice(0, n))); cats.forEach((c, i) => { const way = T.unpack(s.ways[i]), g = them.filter(q => q.cat)[i]; assert.deepStrictEqual([g.a.length, g.a[60].x, g.a[60].y], [way.length, way[60].x, way[60].y]); }); }
  assert.deepStrictEqual(at('trap', 1).s.thieves.map(g => !!g.cat), [false, false, false, false, false, true]);
});
// The ways that a copycat runs are of the nights before, never of tonight: without a night beside him everybody looked for his own footprints of a minute ago and did not find them.
test('every copycat shows of which night he is: its number beside him at the door, its treasure on his card. Also when he is the only one because a night brought nothing', () => {
  const cats = (g, want) => {
    until(g, 'trap'); g.run(1); const at = [], cards = watch(g, 'suspect'); g.wrote = (s, x, y) => { if (/^NIGHT \d$/.test(s) && y > g.w.LT.TOP) at.push([s, x, y]); }; g.run(1 / 60); g.wrote = null; const doors = g.now().thieves.filter(q => q.cat); assert.deepStrictEqual(at.map(a => a[0]), want.map(n => 'NIGHT ' + (n + 1))); assert.strictEqual(doors.length, want.length);
    put(g, 800, 540); g.run(.1); assert.deepStrictEqual(cards.filter(a => a[2] === 'COPYCAT').slice(-want.length).map(a => a[6]), want.map(n => g.w.LT.NIGHTS[n].loot)); assert.ok(cards.some(a => a[2] !== 'COPYCAT') && cards.every(a => a[2] === 'COPYCAT' || !a[6]), 'nobody else has one');
  };
  const g = reach(4, 2, 'in'); steal(g); cats(g, [0, 1]); assert.ok(g.said.has('THEY RUN YOUR ROUTES FROM NIGHTS 1 AND 2'));
  const h = start(4); corner(h); put(h, 800, 626); until(h, 'over', 30); steal(h); put(h, 700, 500); until(h, 'over', 30); steal(h); cats(h, [1]); assert.ok(h.said.has('HE RUNS YOUR ROUTE FROM NIGHT 2'));
});
test('the money only goes up from night to night, and all of it is on the screen', () => {
  const { g, T, at, after } = game(), log = g.now().log; let sum = 0; log.forEach((r, n) => { assert.strictEqual(r.money, (r.ok ? T.prize(r.falls) : 0) + r.got * T.PRICE); sum += r.money; assert.strictEqual(at('over', n).s.cash, sum); assert.strictEqual(r.stars, T.stars(n, r.got)); });
  assert.strictEqual(after.last.cash, sum); assert.ok(sum > 0 && sum <= 33000);
});
test('nothing is written down before THE END, and then only the best of the three traps stays', () => {
  const { day, before, after, own, g, T } = game(); day.forEach((d, n) => { assert.deepStrictEqual(d.room.map(p => p.n), before.room.map(p => p.n), 'night ' + (n + 1)); assert.deepStrictEqual([d.walks, d.last], [before.walks, null]); assert.ok(d.open); });
  const log = g.now().log, sum = k => log.reduce((s, r) => s + r[k], 0), stay = after.room.filter(p => p.n === 1), best = T.finest(own); assert.strictEqual(own.length, 3); assert.ok(own.every(p => p.c <= best.c)); assert.strictEqual(own.reduce((s, p) => s + p.c, 0), sum('got'), 'every catch belongs to one rope');
  assert.strictEqual(stay.length, 1); assert.deepStrictEqual([stay[0].k, stay[0].x, stay[0].y], [best.k, best.x, best.y]); assert.deepStrictEqual([stay[0].t, stay[0].w, stay[0].f, stay[0].m, stay[0].s, stay[0].kills], [sum('got'), 3, sum('falls'), sum('money'), sum('stars'), 0]);
  assert.deepStrictEqual(after.room.map(p => p.n), [-1, -2, -3, -4, -5, -6, -7, 1], 'one of the house has made room'); assert.deepStrictEqual([after.plays, after.open, after.walks.length, after.walks[7].n], [1, null, 8, 1]); assert.strictEqual(after.walks[7].a, g.now().ways[2]); assert.ok(g.w.STORE.valid(after), 'and the next one can read it');
  const h = open('index.html', '', { leaveatrap9: JSON.stringify(after) }); h.run(1); assert.deepStrictEqual([h.now().plays, h.now().room], [1, 8]);
});
test('THE END: a beach, no word about another game, and the numbers only after a while', () => {
  const g = reach(4, 2, 'over'); until(g, 'end'); g.said.clear(); g.run(4.2); assert.ok(g.said.has('THE END')); assert.ok(![...g.said].some(x => /CAUGHT|WANTED|TITLE|NIGHT/.test(x)), [...g.said].join()); g.run(5.5); const s = g.now(), sum = k => s.log.reduce((a, r) => a + r[k], 0);
  for (const x of ['WANTED', sum('got') + ' OF 18 CAUGHT', g.w.WHO.title(sum('stars')), 'THE FIRST THIEF OF THE DAY!', 'YOUR BEST TRAP STAYS', 'FOR THE NEXT PLAYERS', 'BACK TO THE TITLE']) assert.ok(g.said.has(x), x); assert.ok(s.buttons && s.lit === sum('stars'));
  assert.ok(![...g.said].some(x => /AGAIN|^NEXT PLAYER$|START|STEAL/.test(x)), [...g.said].join());
  // It is over: no click anywhere but on the one button does anything, and nobody has to click at all.
  g.said.clear(); for (let i = 0; i < 14; i++) { for (const [x, y] of [[400, 400], [800, 300], [800, 820], [560, 830], [1590, 880], [20, 20]]) g.at('pointerdown', x, y); g.run(1); assert.strictEqual(g.now().scene, 'end', 'after ' + i); } assert.ok(g.said.has('9') && g.said.has('2'), 'counts down');
  assert.strictEqual(g.run(3).scene, 'attract'); g.run(40, z => { assert.strictEqual(z.scene, 'attract', 'and there it stays'); }, 20); assert.strictEqual(saved(g).plays, 1);
});
test('THE END: the one button leads to the title, but not for somebody who is still clicking away', () => {
  const g = reach(3, 2, 'over'); until(g, 'end'); let n = 0; for (; n < 40; n++) { g.run(.3); g.at('pointerdown', 1330, 834); assert.deepStrictEqual([g.now().scene, g.now().buttons], ['end', false]); } assert.ok(!g.said.has('BACK TO THE TITLE')); g.run(1.6); assert.ok(g.now().buttons && g.said.has('BACK TO THE TITLE'));
  g.at('pointerdown', 700, 500); assert.strictEqual(g.now().scene, 'end'); g.at('pointerdown', 1330, 834); assert.strictEqual(g.now().scene, 'attract'); assert.strictEqual(g.run(20).scene, 'attract');
});
// Somebody who clicks and clicks was asleep on the title and in the second night before he knew that there had been an end.
test('THE END holds: neither the second click of a double click on its button nor clicking on without a pause starts another game', () => {
  const g = reach(3, 2, 'over'); until(g, 'end'); g.run(9); g.at('pointerdown', 1330, 834); assert.strictEqual(g.now().scene, 'attract'); for (const s of [.12, .25, .4, .8, .8]) { g.run(s); g.at('pointerdown', 1330, 834); assert.strictEqual(g.now().scene, 'attract', 'another click ' + s + ' s later'); }
  g.run(1); g.at('pointerdown', 1330, 834); assert.strictEqual(g.now().scene, 'how', 'a click after a pause is meant');
  for (const hz of [8, 1.25]) {   // from the last card on, for a minute
    const h = open('index.html', '?auto=0&start=play&seed=3'); h.run(200, z => !(z.scene === 'over' && z.night === 2), 30); let end = 0; h.run(60, z => { if (Math.floor(h.w.now / 1000 * hz) !== Math.floor((h.w.now - 1000 / 30) / 1000 * hz)) h.at('pointerdown', 800, 820); if (z.scene === 'end') end += 1 / 30; assert.ok(['over', 'end', 'attract'].includes(z.scene), hz + ' clicks a second: ' + z.scene); }, 30); assert.ok(end > 20, 'and it is there for its whole time: ' + end);
  }
});
test('THE END: its button is not there before the last star shines, and it does not go away again', () => {
  const g = open('index.html', '?auto=0&start=play&seed=3'), seen = []; let sum = 0; until(g, 'end', 200); g.run(20, z => { if (z.scene !== 'end') return false; sum = z.log.reduce((s, r) => s + r.stars, 0); if (!seen.length || seen[seen.length - 1][0] !== z.buttons) seen.push([z.buttons, z.lit]); }); assert.ok(sum >= 6, 'too few stars to say anything: ' + sum); assert.deepStrictEqual(seen, [[false, 0], [true, sum]]);
});
test('a click on the beach brings the numbers at once', () => { const g = reach(3, 2, 'over'); until(g, 'end'); g.run(1.5); g.at('pointerdown', 700, 500); g.said.clear(); g.run(.3); assert.ok(!g.said.has('WANTED'), 'first of all THE END'); g.run(.6); g.at('pointerdown', 700, 500); g.run(.3); assert.ok(g.said.has('WANTED')); assert.strictEqual(g.now().scene, 'end'); });
test('the card after a night goes on by itself, a click after a second goes on at once, and somebody who is still clicking at the trap misses nothing', () => {
  const g = reach(4, 0, 'over'); g.run(3.6); assert.strictEqual(g.now().scene, 'over'); g.run(.4); assert.deepStrictEqual([g.now().scene, g.now().night], ['night', 1]);
  const h = reach(4, 0, 'over'); h.run(.8); h.at('pointerdown', 800, 500); assert.strictEqual(h.now().scene, 'over'); h.run(.6); h.at('pointerdown', 800, 500); assert.deepStrictEqual([h.now().scene, h.now().night], ['night', 1]); h.run(.3); h.at('pointerdown', 800, 500); assert.strictEqual(h.run(1.2).scene, 'night', 'the card of a night wants to be read'); h.at('pointerdown', 800, 500); assert.strictEqual(h.run(.9).scene, 'in');
  const k = reach(4, 0, 'over'); for (let i = 0; i < 14; i++) { k.at('pointerdown', 800, 500); k.run(.25); assert.strictEqual(k.now().scene, 'over'); }
});
test('the card after a night: the ticks of the nights before stay where they are, only the one of tonight is new', () => {
  const g = open('index.html', '?auto=0&start=play&seed=3'), plans = watch(g, 'plan'); let early = 0, late = 0; g.run(200, z => { if (z.scene === 'over') plans.filter(a => a[3] > .5).forEach(a => { const o = a[4], fresh = o.u !== undefined && o.u < 1; assert.ok(o.got.every(Boolean)); if (o.got.length && o.got.length <= z.night) { early++; assert.ok(!fresh, 'night ' + (z.night + 1) + ', after ' + z.t.toFixed(2) + ' s: a tick is gone'); } else late++; }); plans.length = 0; return z.scene !== 'end'; }, 30);
  assert.ok(early > 60 && late > 100);
});
test('the title: what it is, one button, and it keeps going, in an empty and in a full room, night after night', () => {
  for (const q of ['', '?sample=1']) { const g = open('index.html', q), steps = {}, nights = new Set(); let still = 0, last = -1, worst = 0; g.wrote = (s, x, y) => { if (s === 'WAIT...') assert.ok(y > g.w.LT.TOP, 'it would stand on the words of the title'); }; g.run(+process.env.TITLE || 150, z => { nights.add(z.night); if (z.demo !== last) { steps[z.demo] = (steps[z.demo] || 0) + 1; last = z.demo; still = 0; } else worst = Math.max(worst, ++still / 20); assert.strictEqual(z.scene, 'attract'); }, 20); assert.deepStrictEqual(Object.keys(steps), q ? ['0', '1', '2', '3'] : ['0', '1', '2']); Object.values(steps).forEach(n => assert.ok(n > 2, JSON.stringify(steps))); assert.deepStrictEqual([...nights].sort(), [0, 1, 2]); assert.ok(worst < 26, 'stood still for ' + worst); for (const x of ['LEAVE A TRAP', 'CLICK TO STEAL', '1 PLAYER  \u00b7  3 NIGHTS  \u00b7  2 MINUTES']) assert.ok(g.said.has(x), x); assert.strictEqual([...g.said].some(x => /SIMULATED/.test(x)), !!q); }
});
test('the pictures that show how to play wait for a click, save nothing, and an abandoned machine goes back to the title', () => {
  const g = open('index.html', '?seed=4'); g.run(1.1); g.at('pointerdown', 800, 500); const stars = watch(g, 'star'), plans = watch(g, 'plan'); g.run(.3); assert.ok(stars.filter(a => a[4] === g.w.ART.YE).length >= 3, 'the first look already shows how all three end'); assert.ok(plans.length > 5, 'and the plan of the whole game'); g.run(40, () => { g.at('pointermove', 600 + Math.random() * 9, 500); }, 20); assert.strictEqual(g.now().scene, 'how'); assert.ok(g.said.has('START')); g.run(29); assert.strictEqual(g.now().scene, 'attract'); assert.strictEqual(JSON.parse(g.mem.leaveatrap9 || '{"plays":0}').plays, 0);
});
test('a click on one of the pictures that show how to play plays that one from its beginning, a click anywhere else starts the game', () => {
  const g = open('index.html', '?seed=4'), H = g.w.HOW, shown = [], draw = H.draw; H.draw = (c, t, clock, run) => { shown.push(run); return draw(c, t, clock, run); }; g.run(1.1); g.at('pointerdown', 800, 500); g.run(.3); g.at('pointerdown', 800, 820); assert.strictEqual(g.now().scene, 'how', 'nobody has seen anything yet'); g.run(.8);
  for (const [i, x] of [[1, 800], [2, 1330], [0, 280], [2, 1330]]) { g.at('pointerdown', x, 480); g.run(.1); assert.strictEqual(g.now().scene, 'how'); assert.ok(Math.abs(shown[shown.length - 1] - H.from(i) - .1) < .05, 'picture ' + (i + 1)); g.run(1); }
  g.at('pointerdown', 800, 820); assert.strictEqual(g.now().scene, 'night'); const h = open('index.html', '?seed=4'); h.run(1.1); h.at('pointerdown', 800, 500); h.run(1.1); h.at('pointerdown', 1500, 850); assert.strictEqual(h.now().scene, 'night', 'beside the button');
});
