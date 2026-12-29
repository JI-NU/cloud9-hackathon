'use strict';
const test = require('node:test'), assert = require('node:assert'), T = require('../js/core.js'), KINDS = Object.keys(T.KINDS);
// Walk a solver path the way the game does: 4 ticks per point.
function walk(traps, t0, path, from, to) {
  const p = { ...from }; let t = t0;
  for (const m of path) for (let k = 0; k < 4; k++) { T.follow(p, m, traps); t++; if (T.killer(traps, t, p.x, p.y) >= 0) return 'dead'; }
  return T.reached(p, to) ? 'there' : 'short';
}
const somewhere = r => ({ x: Math.round(T.FIRST + r() * (T.LAST - T.FIRST)), y: Math.round(T.TOP + 45 + r() * (T.BOT - T.TOP - 90)) });

test('every trap repeats after 600 ticks', () => {
  KINDS.forEach((k, i) => {
    const p = { k, x: 700 + i * 13, y: 600 + i * 9 }; assert.strictEqual(T.CYCLE % T.KINDS[k].period, 0);
    for (let t = 0; t < 600; t += 7) for (let x = 230; x < 1000; x += 45) for (const dy of [-90, 20]) assert.strictEqual(T.hit(p, t, x, p.y + dy), T.hit(p, t + T.CYCLE, x, p.y + dy));
  });
});
test('every trap can hit, and every trap lets you through sometimes', () => {
  const at = { cannon: [500, 626], saw: [800, 626], laser: [800, 700], spinner: [880, 626], crusher: [800, 626] };
  KINDS.forEach(k => { let hit = 0; for (let t = 0; t < 600; t++) if (T.hit({ k, x: 800, y: 626 }, t, ...at[k])) hit++; assert.ok(hit > 40 && hit < 540, k + ' ' + hit); });
});
test('start and goal are safe wherever a trap may stand', () => {
  const r = T.rng(3);
  for (let i = 0; i < 200; i++) { const p = { k: KINDS[i % 5], ...somewhere(r) }; for (let t = 0; t < 600; t += 3) for (const q of [T.START, T.GOAL]) assert.ok(!T.hit(p, t, q.x, q.y) && !T.solid(p, q.x, q.y)); }
});
test('cannon and laser bodies are bumped into, they never catch anybody', () => {
  for (const k of ['cannon', 'laser']) for (let a = 0; a < 6.28; a += .1) {
    const o = { k, x: 800, y: 600 }, p = { x: 800 + Math.cos(a) * 90, y: 600 + Math.sin(a) * 90 };
    for (let t = 0; t < 60; t++) { T.follow(p, { x: 800 - Math.cos(a) * 200, y: 600 - Math.sin(a) * 200 }, [o]); assert.ok(!T.solid(o, p.x, p.y, -.5), k + ' walked into the body'); assert.ok(isFinite(p.x + p.y)); }
    const quiet = [...Array(600).keys()].find(t => T.clock(o, t) >= T.BEAM_ON); if (k === 'laser') assert.ok(!T.hit(o, quiet, 800, 600 + 42), 'a laser that is off is harmless');
  }
});
test('three nights: four, six, eight traps and as many thieves, and three stars are always everybody', () => {
  assert.deepStrictEqual(T.NIGHTS.map(n => [n.loot, n.traps, n.thieves]), [['donut', 4, 4], ['mouse', 6, 6], ['cup', 8, 8]]); assert.strictEqual(T.MAX, 8);
  T.NIGHTS.forEach((n, i) => { const all = Array.from({ length: n.thieves + 1 }, (_, k) => T.stars(i, k)); assert.strictEqual(all[0], 0); assert.strictEqual(all[n.thieves], 3); assert.ok(all[n.thieves - 1] === 2, 'one got away: no third star'); all.slice(1).forEach((v, k) => assert.ok(v - all[k] >= 0 && v - all[k] <= 1)); });
});
test('there is a way to the loot through the room of every night, whenever he sets off, and it really works', () => {
  for (const night of T.NIGHTS) { const h = T.house(night.traps), n = T.nav(h, 6); assert.strictEqual(h.length, night.traps); for (const t0 of [0, 123, 246, 377, 480, 599]) assert.strictEqual(walk(h, t0, n.find(t0, T.START, T.GOAL), T.START, T.GOAL), 'there', night.traps + ' traps from ' + t0); }
});
// Somebody who does not look at anything runs along a wall or straight down the carpet. How often does he get through, of 60 starting moments?
const up_ = T.TOP + 20, dn_ = T.BOT - 20, LANES = { straight: [T.GOAL], top: [{ x: 230, y: up_ }, { x: 1370, y: up_ }, T.GOAL], bottom: [{ x: 230, y: dn_ }, { x: 1370, y: dn_ }, T.GOAL] };
function blind(room, name) {
  let ok = 0; for (let t0 = 0; t0 < 600; t0 += 10) { const p = { ...T.START }; let t = t0, alive = true; for (const m of LANES[name]) for (let k = 0; k < 400 && alive && Math.hypot(p.x - m.x, p.y - m.y) > 6; k++) { T.follow(p, m, room); alive = T.killer(room, ++t, p.x, p.y) < 0; } if (alive) ok++; } return ok;
}
const widest = room => Math.max(...Object.keys(LANES).map(name => blind(room, name)));
test('no straight line and no wall is a free way: not past the first four traps of the house, not past six, not past all eight', () => {
  for (const size of [4, 6, 8]) for (const name in LANES) { const ok = blind(T.house(size), name); assert.ok(ok <= 30, size + ' traps: ' + name + ' works ' + ok + '/60'); }
});
test('a trap that stands in a free wall comes earlier, whatever was up last night stays up, and nobody gets past the first four without looking', () => {
  const two = T.house(6).concat([T.fresh('saw', 700, 583, 1), T.fresh('spinner', 1000, 583, 2)]), newest = two.slice().sort((a, b) => b.n - a.n).slice(0, 4), names = a => a.map(p => p.n);
  assert.deepStrictEqual(names(newest), [2, 1, -1, -2]); assert.strictEqual(blind(newest, 'bottom'), 60, 'nobody guards the wall at the bottom'); const four = T.tonight(two, 4); assert.ok(names(four).includes(-3) && names(four).slice(0, 2).join() === '2,1', names(four).join()); assert.ok(widest(four) <= 33);
  const r = T.rng(41); let plain = 0, now = 0, worst = 0; for (let day = 0; day < 6; day++) {   // the first six games of six days: the room fills with traps that stand anywhere
    let room = T.house(8); for (let i = 1; i <= 6; i++) {
      const k = KINDS[Math.floor(r() * 5)], s = somewhere(r), at = T.survey(room, [k]).near(k, s.x, s.y); room = T.makeRoom(room).room.concat([T.fresh(k, at.x, at.y, i)]); const sets = T.NIGHTS.map(n => T.tonight(room, n.traps)); assert.ok(sets[0].every(p => sets[1].includes(p)) && sets[1].every(p => sets[2].includes(p))); assert.deepStrictEqual(sets.map(a => new Set(a).size), [4, 6, 8]);
      const w = widest(sets[0]); worst = Math.max(worst, w); if (w > 36) now++; if (widest(room.slice().sort((a, b) => b.n - a.n).slice(0, 4)) > 36) plain++;
    }
  }
  assert.ok(now <= 3 && plain >= 12, 'a lane that is mostly free: ' + now + ' of 36 rooms, with nothing but the newest four ' + plain + ', worst ' + worst + '/60');
});
test('the traps of tonight: visitors before the house, the newest first, and whatever was up yesterday is still up', () => {
  const v = n => T.fresh('saw', 0, 0, n), room = [v(-1), v(-2), v(-3), v(4), v(-4), v(9), v(-5), v(7)], names = n => T.tonight(room, n).map(p => p.n);
  assert.deepStrictEqual([names(4), names(6), names(8)], [[9, 7, 4, -1], [9, 7, 4, -1, -2, -3], [9, 7, 4, -1, -2, -3, -4, -5]]); assert.deepStrictEqual(T.tonight(T.house(8), 4), T.house(4)); assert.strictEqual(room[0].n, -1, 'the room itself keeps its order');
});
test('a wall of traps is refused', () => { const wall = []; for (let y = T.TOP + 40; y < T.BOT; y += 30) wall.push({ k: 'cannon', x: 700, y, n: 1 }); assert.strictEqual(T.fair(wall), false); });
test('the quick planner says exactly what the full search says', () => {
  const r = T.rng(5); let room = T.house(), yes = 0, no = 0;
  for (let i = 1; i <= 7; i++) { const ok = T.planner(room).ok; let mine = null; for (let j = 0; j < 9; j++) { const s = somewhere(r), p = T.fresh(KINDS[Math.floor(r() * 5)], s.x, s.y, i), a = ok(p); assert.strictEqual(a, T.legal(room, p.x, p.y) && T.fair(room.concat([p]))); if (a) { yes++; mine = p; } else no++; } if (mine) room = room.concat([mine]); }
  assert.ok(yes > 8 && no > 8, yes + ' yes, ' + no + ' no');
});
test('the floor plan can be worked out in small bites and never lights a tile that is not free', () => {
  const room = T.house().concat([T.fresh('crusher', 860, 520, 1), T.fresh('spinner', 1080, 480, 2)]), plan = T.survey(room, ['saw', 'laser']), full = T.planner(room); let bites = 0;
  for (let left = 3; !plan.work('saw', () => left-- > 0); left = 3) if (++bites > 900) assert.fail('never done');
  assert.ok(bites > 20); assert.ok(plan.known.saw.some(v => v === 2)); const lit = Array.from(plan.known.laser).map((v, i) => v === 1 ? i : -1).filter(i => i >= 0); assert.ok(lit.length > 25);
  for (let n = 0; n < lit.length; n += 9) assert.ok(T.fair(room.concat([{ k: 'laser', ...T.GRID[lit[n]] }])));
  plan.work('saw', () => true, true); assert.ok(!plan.known.saw.some(v => v === 0 || v === 2)); T.GRID.forEach((g, i) => { if (i % 23 === 0) assert.strictEqual(plan.known.saw[i] === 1, full.ok({ k: 'saw', ...g })); });
});
test('eight traps and any three of your own always leave a way: 24 games in a row, every night of each', () => {
  const r = T.rng(11); let room = T.house(8), least = 1, steps = 0;
  for (let i = 1; i <= 24; i++) {
    room.forEach(p => { T.meet(p); if (r() < .3) T.caught(p); }); const own = []; let offer = null;
    for (let night = 0; night < 3; night++) {
      offer = T.offers(r, offer); const k = offer[0], plan = T.survey(room.concat(own), [k]), s = somewhere(r), at = plan.near(k, s.x, s.y); assert.ok(at, 'no place in game ' + i + ', night ' + (night + 1)); own.push({ ...T.fresh(k, at.x, at.y, i), c: 0 });
      if (i % 8 === 0) { plan.work(k, () => true, true); least = Math.min(least, plan.known[k].filter(v => v === 1).length / T.GRID.length); }
    }
    const full = room.concat(own); full.forEach((a, m) => full.forEach((b, n) => { if (m < n) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= T.GAP, 'two traps touch'); })); assert.ok(T.fair(full), 'game ' + i);
    if (i % 6 === 0) for (let n = 0; n < 3; n++) { const tonight = T.tonight(room, T.NIGHTS[n].traps).concat(own.slice(0, n)), t0 = Math.floor(r() * 600), way = T.nav(tonight, 6).find(t0, T.START, T.GOAL); assert.ok(way, 'night ' + (n + 1)); assert.strictEqual(walk(tonight, t0, way, T.START, T.GOAL), 'there'); steps += way.length; }
    room = T.makeRoom(room).room.concat([T.fresh(own[1].k, own[1].x, own[1].y, i)]); assert.strictEqual(room.length, T.MAX);
  }
  assert.ok(room.every(p => p.n > 0)); assert.ok(least > .2, 'only ' + Math.round(least * 100) + '% of the floor free'); assert.ok(steps > 500);
});
test('promise: every trap that stays meets the next eight players, the house makes room first and in good order', () => {
  const r = T.rng(21); let room = T.house(8); const met = {}, left = [];
  for (let i = 1; i <= 80; i++) {
    room.forEach(p => { T.meet(p); if (r() < .4) T.caught(p); if (p.n > 0) met[p.n] = (met[p.n] || 0) + 1; });
    const m = T.makeRoom(room); left.push(m.leaving.n); room = m.room.concat([T.fresh('saw', 0, 0, i)]); assert.strictEqual(room.length, T.MAX);
  }
  assert.deepStrictEqual(left.slice(0, 8), [-8, -7, -6, -5, -4, -3, -2, -1], 'the ones that went up last go first: night 1 keeps its first four longest'); left.slice(8).forEach(n => assert.strictEqual(met[n], T.KEEP, 'trap ' + n + ' met ' + met[n]));
});
test('among the traps that have met their eight the one that caught the fewest of them leaves', () => {
  const v = (n, h) => ({ ...T.fresh('saw', 0, 0, n), h, seen: 13 - n }), room = [v(1, '11100000'), v(2, '10000000'), v(3, '11111111'), v(4, '10000000'), v(5, '00000000'), v(6, '0'), v(7, '0'), v(8, '0')];
  assert.strictEqual(T.makeRoom(room).leaving.n, 5); room[4].h = '11111111'; assert.strictEqual(T.makeRoom(room).leaving.n, 2); assert.strictEqual(T.makeRoom(room.slice(1)).leaving, null);
  room.forEach(p => { p.seen = p.n === 7 ? 5 : 2; }); assert.strictEqual(T.makeRoom(room).leaving.n, 7, 'nobody has met eight yet: whoever has met the most');
});
test('only the best of your traps stays: the one that caught most, and of two equal ones the later one', () => {
  const t = c => ({ ...T.fresh('saw', 0, 0, 1), c }), a = [t(3), t(5), t(4)], b = [t(3), t(2), t(3)]; assert.strictEqual(T.finest(a), a[1]); assert.strictEqual(T.finest(b), b[2]); assert.strictEqual(T.finest([]), null);
});
test('one thief counts once per trap, however often it gets them', () => {
  const p = T.fresh('saw', 0, 0, 1); assert.strictEqual(T.caught(p), false); T.meet(p); assert.strictEqual(T.caught(p), true); for (let i = 0; i < 30; i++) assert.strictEqual(T.caught(p), false);
  assert.strictEqual(p.kills, 1); T.meet(p); T.caught(p); assert.deepStrictEqual([p.kills, p.seen, p.h, T.recent(p)], [2, 2, '11', 2]); for (let i = 0; i < 9; i++) T.meet(p); assert.deepStrictEqual([p.h, p.kills], ['00000000', 2]);
});
test('three different traps are offered, and every night at least one that was not there the night before', () => {
  const r = T.rng(5), seen = new Set(), place = [0, 0, 0]; let before = null;
  for (let i = 0; i < 300; i++) { const o = T.offers(r, before); assert.strictEqual(new Set(o).size, 3); o.forEach((k, n) => { seen.add(k); if (before && !before.includes(k)) place[n]++; }); if (before) assert.ok(o.some(k => !before.includes(k))); before = o; }
  assert.strictEqual(seen.size, 5); assert.ok(place.every(n => n > 80), 'the new one is not always the same card: ' + place);
});
test('traps slow down after three falls, in the dark of the last night after two, and sleep after five', () => {
  const after = dark => [0, 1, 2, 3, 4, 5, 6, 30].map(n => T.pity(n, dark)); assert.deepStrictEqual(after(false), [1, 1, 1, .6, .6, 0, 0, 0]); assert.deepStrictEqual(after(true), [1, 1, .6, .6, .6, 0, 0, 0]); assert.deepStrictEqual(T.NIGHTS.map(n => !!n.dark), [false, false, true]);
});
const straight = (y, from = T.START.x, to = T.GOAL.x) => { const w = [], n = Math.abs(to - from) / T.SPEED; for (let i = 0; i <= n; i++) T.note(w, from + Math.sign(to - from) * i * T.SPEED, y); return w; };
test('a walk survives being written down', () => { const w = straight(500), u = T.unpack(T.pack(w)); assert.strictEqual(u.length, w.length); w.forEach((p, i) => assert.ok(Math.hypot(p.x - u[i].x, p.y - u[i].y) < 1.5)); });
test('a way is kept without its detours: no waiting, no circles, no jumps', () => {
  const w = []; for (let i = 0; i < 300; i++) T.note(w, 110, 626); for (let i = 0; i < 100; i++) T.note(w, 110 + i * 5, 626); for (let i = 0; i < 400; i++) T.note(w, 610 + Math.sin(i / 20) * 60, 626 + (1 - Math.cos(i / 20)) * 60); for (let i = 0; i < 176; i++) T.note(w, 610 + i * 5, 626);
  const d = T.direct(w), len = a => a.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - a[i].x, p.y - a[i].y), 0); assert.ok(w.length > 230 && d.length < 80, w.length + ' > ' + d.length); assert.ok(len(d) < 1500, 'length ' + len(d));
  assert.deepStrictEqual([d[0], d[d.length - 1]], [w[0], w[w.length - 1]]); d.slice(1).forEach((p, i) => assert.ok(Math.hypot(p.x - d[i].x, p.y - d[i].y) < 25)); assert.deepStrictEqual(T.direct([]), []); assert.strictEqual(T.direct([{ x: 1, y: 1 }]).length, 1);
});
const eight = [-1, -2, -3, -4, -5, -6, -7, -8].map((n, i) => ({ n, a: T.pack(straight(560 + i * 18)) })), inRoom = require('../js/walks.js');
test('a click that comes a moment too late still gets the crowd, and the highest number stays long enough to be read', () => {
  KINDS.forEach(k => {
    const p = T.fresh(k, k === 'cannon' ? 1000 : 800, 626, 1), them = T.crowd(eight), end = Math.max(...them.map(g => g.end)), now = Array.from({ length: end }, (_, t) => t ? T.strike(p, them, t, true) : 0), most = Math.max(...now); let run = 0, top = 0; const seen = {};
    for (let t = 1; t < end; t++) { const a = T.aim(p, them, t, 1, seen); assert.deepStrictEqual(a, T.aim(p, them, t)); assert.ok(a.t <= t && a.t >= t - T.GRACE && a.t >= 1, k + ' looks back at most a quarter of a second'); assert.strictEqual(a.n, now[a.t]); assert.strictEqual(a.n, Math.max(...now.slice(Math.max(1, t - T.GRACE), t + 1))); run = a.n === most ? run + 1 : 0; top = Math.max(top, run); }
    assert.ok(top > T.GRACE, k + ' stays ' + top); const t = now.lastIndexOf(most) + 5; assert.strictEqual(T.aim(p, them, t).n, most); assert.strictEqual(T.aim(p, them, t, t).t, t, 'but never to a time before the trap was ready');
  });
});
test('one pull is one strike: too early gets nobody, in time gets a crowd, and it always says the same', () => {
  KINDS.forEach(k => {
    const p = T.fresh(k, k === 'cannon' ? 1000 : 800, 626, 1), them = T.crowd(eight), best = T.peak(p, them), hits = t => { T.strike(p, them, t); return them.map(g => g.hit); };
    assert.strictEqual(T.strike(p, them, 1, true), 0, k + ' strikes before anybody is there'); assert.ok(best.n >= 4 && best.n <= 8, k + ' at best ' + best.n); assert.strictEqual(T.strike(p, them, best.t), best.n); assert.deepStrictEqual(hits(best.t), hits(best.t));
    them.forEach(g => { if (g.hit < 0) return; const q = T.where(g, g.hit, p); assert.ok(g.hit >= best.t && g.hit < best.t + T.PULL[k][0]); assert.ok(T.struck(p, g.hit - best.t, q.x, q.y) && T.zone(p, q.x, q.y), k + ' caught somebody outside the marked floor'); });
    const last = T.last(p, them); assert.ok(last > best.t && T.strike(p, them, last, true) > 0 && T.strike(p, them, last + 6, true) === 0, k + ' last chance ' + last);
  });
});
test('looking only changes nothing, and nobody is caught where nobody runs', () => {
  const p = T.fresh('crusher', 800, 420, 1), them = T.crowd(eight); assert.strictEqual(T.passers(p, them).length, 0); assert.strictEqual(T.last(p, them), -1); assert.strictEqual(T.peak(p, them).n, 0); const q = T.fresh('laser', 800, 626, 1); assert.strictEqual(T.passers(q, them).length, 8); T.strike(q, them, T.peak(q, them).t, true); assert.ok(them.every(g => g.hit === -1));
});
// The outline that art.js draws on the floor, as seen from the middle of the trap.
const DRAWN = { saw: (x, y) => Math.hypot(x, Math.max(0, Math.abs(y) - T.SAW)) < T.BLADE + 6, crusher: (x, y) => Math.abs(x) < T.PLATE + 4 && Math.abs(y) < T.PLATE + 4, laser: (x, y) => Math.abs(x) < 22 && Math.abs(y) < T.BEAM + 4, spinner: (x, y) => Math.hypot(x, y) < T.ARM + 15,
  cannon: (x, y) => { const p = { x: 0, y: 0 }; for (let u = 0; u < T.PULL.cannon[0]; u += .25) if (Math.hypot(x - T.shot(p, u), y - T.ballY(p, T.shot(p, u))) < T.BIG) return true; return false; } };
test('the marked floor is honest: who stands on it can be caught, who keeps away from it cannot', () => {
  const r = T.rng(8); KINDS.forEach(k => {
    const p = { k, x: 900, y: 626 }; let on = 0, got = 0; for (let i = 0; i < 9000; i++) {
      const x = r() * 700 - 400, y = r() * 480 - 240, z = T.zone(p, p.x + x, p.y + y); if (DRAWN[k](x, y)) { on++; if (z) got++; } else if (z) { const near = [...Array(24).keys()].some(a => [.5, 1].some(q => DRAWN[k](x + Math.cos(a / 24 * 6.283) * q * (T.BODY + 2), y + Math.sin(a / 24 * 6.283) * q * (T.BODY + 2)))); assert.ok(near, k + ' reaches further than it is drawn: ' + [x, y].map(Math.round)); }
    } assert.ok(on > 150 && got / on > .97, k + ' ' + got + ' of ' + on);
  });
});
test('skill decides: a place where many ran and the right moment beat any place at any time by far', () => {
  const r = T.rng(4), room = T.house(), them = T.crowd(inRoom), end = Math.max(...them.map(g => g.end)), any = [], good = [];
  for (let i = 0; i < 150; i++) {
    const free = T.GRID.filter(g => T.legal(room, g.x, g.y)), p = { k: KINDS[i % 5], ...free[Math.floor(r() * free.length)] }; any.push(T.strike(p, them, Math.floor(r() * end), true));
    const busy = free.map(g => ({ k: KINDS[i % 5], ...g })).filter(g => T.passers(g, them).length >= 7), q = busy[Math.floor(r() * busy.length)]; good.push(T.strike(q, them, T.peak(q, them).t + Math.round((r() - .5) * 16), true));
  }
  const m = a => a.reduce((x, y) => x + y, 0) / a.length; assert.ok(m(any) < 1.2, 'any ' + m(any)); assert.ok(m(good) > 4.5, 'good ' + m(good)); assert.ok(Math.max(...good) >= 7);
});
test('the money: every treasure is worth the same, a fall costs as much as a thief brings, and it can never go below nothing', () => {
  assert.deepStrictEqual([0, 1, 4, 5, 6, 30].map(T.prize), [5000, 4000, 1000, 0, 0, 0]); assert.strictEqual(T.FINE, T.PRICE); assert.strictEqual(T.NIGHTS.reduce((s, n) => s + T.prize(0) + n.thieves * T.PRICE, 0), 33000, 'the most there is in one game');
  const p = { ...T.fresh('saw', 0, 0, 1), m: 21000 }; assert.strictEqual(T.reward(p), 21000); for (let i = 0; i < 20; i++) { T.meet(p); T.caught(p); T.caught(p); } assert.deepStrictEqual([p.kills, p.e, T.reward(p)], [20, 8, 29000]);   // only the first eight real thieves are paid for: everybody gets the same chances
});
test('no trap can be placed right in front of the start or the loot', () => { assert.ok(T.FIRST - T.START.x >= 250 && T.GOAL.x - T.LAST >= 250); T.GRID.forEach(g => assert.ok(g.x >= T.FIRST && g.x <= T.LAST)); });

// Ways along the walls and in the middle, so that no body stands where nobody comes by.
const wall = y => { const w = [], p = { ...T.START }; for (const m of [{ x: 230, y }, { x: 1370, y }, T.GOAL]) for (let k = 0; k < 900 && Math.hypot(p.x - m.x, p.y - m.y) > 6; k++) { T.follow(p, m); T.note(w, p.x, p.y); } return { n: 1, a: T.pack(T.direct(w)) }; };
const many = () => T.crowd(eight).concat(T.crowd([20, 45, 475, 500].map(d => wall(T.TOP + d))), T.crowd(inRoom));
function runs(them, own) {   // everybody, two pictures a tick: how far is the longest step, and did anybody stand in a body or outside the room?
  const bodies = [].concat(own).filter(p => T.SOLID[p.k]); let tick = 0, half = 0, met = 0, late = 0;
  them.forEach(g => {
    let a = T.where(g, g.from, own), b = a; for (let t = g.from + .5; t <= g.end; t += .5) {
      const q = T.where(g, t, own), raw = T.where(g, t); half = Math.max(half, Math.hypot(q.x - a.x, q.y - a.y)); if (q.x !== raw.x || q.y !== raw.y) met++; assert.ok(q.y >= T.TOP + 19.99 && q.y <= T.BOT - 19.99);
      bodies.forEach(p => assert.ok(!T.solid(p, q.x, q.y, -.01), p.k + ' at ' + p.x + ' ' + p.y + ', tick ' + t)); a = q; if (t % 1 === 0) { tick = Math.max(tick, Math.hypot(q.x - b.x, q.y - b.y)); b = q; }
    } const e = T.where(g, g.end); late = Math.max(late, Math.hypot(a.x - e.x, a.y - e.y));
  }); return { tick, half, met, late };
}
test('in the finale everybody runs around the body of a new trap: nobody jumps, nobody runs through it', () => {
  const them = many(); let met = 0; for (const k of ['cannon', 'laser']) for (const at of T.GRID) { const z = runs(them, { k, ...at }); met += z.met; assert.ok(z.tick <= T.HURRY + .01, 'longest step ' + z.tick.toFixed(1)); assert.ok(z.half * 2 <= T.HURRY * 1.7, 'half a tick ' + z.half.toFixed(1)); assert.ok(z.late < 60, 'still ' + z.late.toFixed(0) + ' behind at the end'); }
  assert.ok(met > 1000, 'too few detours to say anything: ' + met);
});
test('three bodies in the way: still nobody jumps, stands inside one or gets left behind', () => {
  const r = T.rng(31), them = many(); let met = 0, sets = 0;
  while (sets < 60) { const own = []; for (let i = 0; i < 40 && own.length < 3; i++) { const g = T.GRID[Math.floor(r() * T.GRID.length)]; if (T.legal(own, g.x, g.y)) own.push({ k: r() < .5 ? 'cannon' : 'laser', ...g }); } if (own.length < 3) continue; sets++; if (sets % 3 === 0) { own[1].x = own[0].x; own[1].y = own[0].y > T.MID ? own[0].y - 129 : own[0].y + 129; if (!T.legal([own[0], own[2]], own[1].x, own[1].y)) continue; }
    const z = runs(them, own); met += z.met; assert.ok(z.tick <= T.HURRY + .01 && z.half * 2 <= T.HURRY * 1.7, 'longest step ' + z.tick.toFixed(1) + ', half ' + z.half.toFixed(1)); assert.ok(z.late < 60, 'still ' + z.late.toFixed(0) + ' behind'); }
  assert.ok(met > 3000, 'too few detours to say anything: ' + met);
});
test('the copycat runs exactly the way you ran, one for every night before, and whoever was too late sends somebody else', () => {
  const walks = inRoom.map(w => ({ n: w.n, a: w.a })), one = T.pack(straight(480)), two = T.pack(straight(760)), who = (night, ways) => T.guests(night, walks, ways).map(g => g.cat ? 'cat' : g.n);
  assert.deepStrictEqual(who(0, []), [-8, -7, -6, -5], 'the newest first'); assert.deepStrictEqual(who(1, [one]), [-8, -7, -6, -5, -4, 'cat']); assert.deepStrictEqual(who(2, [one, two]), [-8, -7, -6, -5, -4, -3, 'cat', 'cat']);
  assert.deepStrictEqual(who(1, [null]), [-8, -7, -6, -5, -4, -3]); assert.deepStrictEqual(who(2, [null, two]), [-8, -7, -6, -5, -4, -3, -2, 'cat']); assert.deepStrictEqual(who(2, [null, null]).length, 8);
  const nights = ways => T.crowd(T.guests(ways.length, walks, ways)).filter(g => g.cat).map(g => g.night); assert.deepStrictEqual([nights([one]), nights([one, two]), nights([null, two]), nights([one, null])], [[0], [0, 1], [1], [0]], 'and knows which night that was');
  T.crowd(T.guests(2, walks, [one, two])).slice(6).forEach((g, i) => { const mine = T.unpack([one, two][i]); assert.ok(g.cat); assert.strictEqual(g.a.length, mine.length); mine.forEach((q, j) => { if (j * T.STRIDE > 180) assert.deepStrictEqual([g.a[j].x, g.a[j].y], [q.x, q.y]); }); });   // the first three seconds they come through the door side by side
});
// Finales with one, two or three ropes in rooms of random traps, and somebody who clicks at random moments.
function games(seed, n, each) { const r = T.rng(seed); for (let i = 0; i < n; i++) { const own = [], size = i % 3; for (let k = 0; k < 99 && own.length <= size; k++) { const g = T.GRID[Math.floor(r() * T.GRID.length)]; if (T.legal(own, g.x, g.y)) own.push({ ...T.fresh(KINDS[Math.floor(r() * 5)], g.x, g.y, 1), c: 0 }); } const ways = [T.pack(straight(480)), T.pack(straight(760))].slice(0, size), them = T.crowd(T.guests(size, inRoom, ways)); each(T.hand(own, them), them, r, size, i); } }
test('several ropes: the number is what the click gets, the highest one is pulled, and nobody is counted twice', () => {
  let pulls = 0, full = 0, ties = 0; games(41, 60, (z, them, r, size) => {
    const far = r2 => Math.hypot(T.GOAL.x - r2.p.x, T.GOAL.y - r2.p.y); let floor = 0;
    for (let t = 1; t < z.end; t += 3 + Math.floor(r() * 40)) {
      const was = them.map(g => g.hit), told = T.look(z, t); if (!told.length) break; told.slice(1).forEach(o => { assert.ok(o.n <= told[0].n); if (o.n === told[0].n) { ties++; assert.ok(far(told[0].r) <= far(o.r), 'equal numbers: the one closer to the loot'); } });
      if (!told[0].n && r() < .6) continue; const a = T.pull(z, t); pulls++; const got = them.filter((g, i) => g.hit >= 0 && was[i] < 0); assert.strictEqual(a.n, told[0].n, 'the number on the screen'); assert.strictEqual(got.length, a.n, 'is what the click gets'); if (a.n) assert.strictEqual(a.r, told[0].r); assert.strictEqual(a.r.due, a.n);
      them.forEach((g, i) => { if (was[i] >= 0) assert.strictEqual(g.hit, was[i], 'whoever is caught stays caught'); }); got.forEach(g => { assert.strictEqual(g.by, a.r); const q = T.where(g, g.hit, z.own); assert.ok(g.hit >= a.t && g.hit < a.t + T.PULL[a.r.p.k][0] && T.struck(a.r.p, g.hit - a.t, q.x, q.y)); });
      assert.ok(a.t <= t && a.t >= t - T.GRACE, 'a moment late, not more'); assert.ok(a.t >= floor, 'never back before an earlier pull: ' + a.t + ' ' + floor); floor = Math.max(floor, a.t); if (a.n) { full++; assert.ok(!T.look(z, t).some(o => o.r === a.r), 'a rope that got somebody is spent'); }
    }
    assert.strictEqual(z.ropes.reduce((s, o) => s + o.due, 0), them.filter(g => g.hit >= 0).length); assert.ok(z.ropes.filter(o => o.due).length <= size + 1);
  }); assert.ok(pulls > 100 && full > 45 && ties > 60, [pulls, full, ties].join(' '));
});
test('several ropes: two quick clicks pull two ropes, and a strike that got nobody is set again', () => {
  let both = 0, again = 0; games(42, 90, (z, them, r, size) => {
    const t = 70 + Math.floor(r() * 130); if (!size || t >= z.end) return; const a = T.pull(z, t), b = T.pull(z, t + 2); assert.ok(a && b && a.r !== b.r, 'the second click is for another rope'); if (a.n && b.n) both++;
    for (const o of [a, b]) if (!o.n) { const ready = o.r.at + T.PULL[o.r.p.k][0] + T.RESET; assert.ok(!T.look(z, ready - 1).some(q => q.r === o.r)); assert.ok(T.look(z, ready).some(q => q.r === o.r)); again++; }
  }); assert.ok(both > 5 && again > 5, both + ' ' + again);
});
test('several ropes: the bright number stays with its trap until it falls or another trap has had more for a third of a second, and it is the one that a click pulls', () => {
  let moved = 0, fell = 0, stayed = 0, clicks = 0; games(45, 90, (z, them, r, size, i) => {
    if (!size) return; let on = null, more = 0; const stop = 60 + Math.floor(r() * 200); for (let t = 1; t < z.end; t++) {
      const true_ = T.look(z, t), told = T.show(z, t), top = told[0]; assert.deepStrictEqual(told.map(o => o.n).sort(), true_.map(o => o.n).sort(), 'all numbers are true, only their order is calm'); if (!top.n) assert.ok(true_.every(o => !o.n), 'somebody is in reach and no number is bright');
      const old = on && told.find(o => o.r === on.r); if (on && top.r !== on.r) { if (old.n < on.n) fell++; else { moved++; assert.ok(more >= T.HOLD, 'after ' + more); } } else if (on && told.some(o => o.n > top.n)) stayed++; more = on && top.r === on.r && true_[0].n > top.n ? more + 1 : 0; assert.ok(more <= T.HOLD + 1, 'it does not stay for ever'); on = top.n ? { r: top.r, n: top.n } : null;
      if (t >= stop && top.n) { const a = T.click(z, t); assert.deepStrictEqual([a.r === top.r, a.n], [true, top.n]); clicks++; return; }
    }
  }); assert.ok(moved > 5 && fell > 20 && stayed > 100 && clicks > 30, [moved, fell, stayed, clicks].join(' '));
});
test('one click, one trap: for three quarters of a second no other one goes off by itself, and a click just after one that did was meant for that one', () => {
  let quiet = 0, meant = 0, missed = 0, later = 0; games(46, 90, (z, them, r, size, i) => {
    if (!size) return; const go = T.plan(z, 1)[0]; if (!go) return;
    if (i % 2) { T.pull(z, go.t, go); for (let k = 0; k < T.MEANT; k++) { assert.strictEqual(T.click(z, go.t + k), null); meant++; } const n = T.show(z, go.t + T.MEANT)[0]; if (!n) return; if (!n.n) { assert.strictEqual(T.click(z, go.t + T.MEANT), null, 'nobody there: still the same click'); missed++; } const t = go.t + 2 * T.MEANT; if (T.show(z, t)[0]) { assert.ok(T.click(z, t), 'but later a click is a click again'); later++; } return; }
    let t = go.t - 3; while (t > 1 && !T.show(z, t)[0].n) t--; const a = T.click(z, t); if (!a || !a.n) return; const list = T.plan(z, t + 1); list.forEach(o => assert.ok(o.t >= t + T.QUIET, 'only ' + (o.t - t) + ' ticks later')); quiet += list.length; if (z.ropes.some(o => T.hope(z, o, t + T.QUIET))) assert.ok(list.length, 'after that they go off as before');
  }); assert.ok(quiet > 8 && meant > 200 && later > 8 && missed > 2, [quiet, meant, missed, later].join(' '));
});
test('hope: whether a rope can still get anybody is said exactly', () => {
  let yes = 0, no = 0; games(47, 45, (z, them, r, size) => { for (let n = 0; n < 3; n++) { const t = 1 + Math.floor(r() * z.end), left = them.filter(g => g.hit < 0); z.ropes.forEach(o => { let can = false; for (let k = t; k <= z.end && !can; k++) can = T.strike(o.p, left, k, true, z.own) > 0; assert.strictEqual(T.hope(z, o, t), can && !o.due); if (can) yes++; else no++; }); T.pull(z, t); } }); assert.ok(yes > 60 && no > 60, yes + ' ' + no);
});
test('with nobody in reach anywhere the click goes to the trap that somebody is closest to', () => {
  let seen = 0; games(43, 60, (z, them, r, size) => { for (let t = 5; t < z.end && size; t += 11) { const l = T.look(z, t); if (l[0].n) continue; const near = o => Math.min(...them.map(g => { const q = T.where(g, t, z.own); return Math.hypot(q.x - o.p.x, q.y - o.p.y); })), a = T.pull(z, t); assert.strictEqual(a.n, 0); assert.ok(them.every(g => g.hit < 0)); assert.strictEqual(near(a.r), Math.min(...z.ropes.map(near))); seen++; return; } }); assert.ok(seen > 20, 'seen ' + seen);
});
test('whoever does not click sees every rope go off by itself, late, and every one gets somebody if there is any way', () => {
  let all = 0, some = 0, early = 0; games(44, 45, (z, them, r, size) => {
    const list = T.plan(z, 1), can = z.ropes.filter(o => T.passers(o.p, them).length).length; list.forEach((o, i) => { if (i) assert.ok(o.t >= list[i - 1].t); T.pull(z, o.t, o); assert.ok(o.r.due >= 1, 'got nobody'); }); assert.ok(list.length <= can); if (can) assert.ok(list.length >= 1); some += can; all += list.length; if (list.length && list[0].t < 60) early++; if (!size && list.length) assert.ok(Math.abs(list[0].t - T.last(z.own[0], T.crowd(T.guests(0, inRoom, [])))) <= 2, 'one rope: the very last moment');
  }); assert.ok(all >= some * .9, all + ' of ' + some + ' ropes got somebody'); assert.ok(early <= 4, 'there is time to click first: ' + early);
});
test('the best that can be done: with the traps where most of them run, everybody can be caught on every night, and no rope is pulled for nothing', () => {
  const best = [0, 0, 0], r = T.rng(9), ways = [T.pack(straight(480)), T.pack(straight(760))]; for (let night = 0; night < 3; night++) { const them = T.crowd(T.guests(night, inRoom, ways.slice(0, night))), free = T.GRID.filter(g => T.legal(T.house(8), g.x, g.y)); for (let i = 0; i < 40 && best[night] < them.length; i++) { const own = []; while (own.length <= night) { const k = KINDS[Math.floor(r() * 5)], of = Array.from({ length: 12 }, () => free[Math.floor(r() * free.length)]).filter(g => T.legal(own, g.x, g.y)).map(g => ({ k, ...g })); if (of.length) own.push(of.reduce((a, b) => T.passers(b, them).length > T.passers(a, them).length ? b : a)); } const z = T.hand(own, them), d = T.dream(z); assert.strictEqual(d.list.reduce((n, o) => { T.pull(z, o.t, o); assert.ok(o.r.due, 'a rope pulled for nothing'); return n + o.r.due; }, 0), d.n); them.forEach(g => { g.hit = -1; }); best[night] = Math.max(best[night], d.n); } }
  assert.deepStrictEqual(best, T.NIGHTS.map(n => n.thieves));
});
