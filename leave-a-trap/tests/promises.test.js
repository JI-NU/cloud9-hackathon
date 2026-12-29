'use strict';
// The screen makes promises to the player. Each test tries to break one, in rooms that visitors could really build.
const test = require('node:test'), assert = require('node:assert'), T = require('../js/core.js'), HOUSE = require('../js/walks.js');
const KINDS = Object.keys(T.KINDS), BODIES = Object.keys(T.SOLID);
const HIGH = T.TOP + 20, LOW = T.BOT - 20;   // the thief's floor
const between = (r, a, b) => a + r() * (b - a);
const pick = (r, a) => a[Math.floor(r() * a.length)];

// One visitor after the other, as the game treats them: they meet the room, somebody makes room, the click snaps
// to a free tile. Every third click hugs the top or the bottom wall. Answers the room after every visitor.
function visitors(seed, count, kinds) {
  const r = T.rng(seed), rooms = []; let room = T.house();
  for (let n = 1; n <= count; n++) {
    room.forEach(p => { T.meet(p); if (r() < .3) T.caught(p); });
    const left = T.makeRoom(room).room, k = pick(r, kinds), plan = T.survey(left, [k]);
    const y = r() < .33 ? pick(r, [T.TOP, T.BOT]) : between(r, T.TOP, T.BOT);
    const at = plan.near(k, between(r, T.FIRST, T.LAST), y);
    if (at) room = left.concat([T.fresh(k, at.x, at.y, n)]);
    rooms.push(room);
  }
  return rooms;
}
const MIXED = visitors(101, 60, KINDS), HARD = visitors(202, 24, BODIES);   // HARD: everybody takes a body

// A way in as the store would keep it: a thief who steers past a few points of the floor.
function stroll(r) {
  const p = { ...T.START }, w = [], stops = [];
  for (let i = 1; i <= 4; i++) stops.push({ x: T.START.x + i * 270, y: between(r, HIGH, LOW) });
  stops.push(T.GOAL);
  for (const m of stops) for (let k = 0; k < 600 && Math.hypot(p.x - m.x, p.y - m.y) > 8; k++) {
    T.follow(p, m); T.note(w, p.x, p.y);
  }
  return T.pack(T.direct(w));
}

test('promise 1: the number is what the click gets', () => {
  const r = T.rng(1), crowds = [HOUSE];
  for (let i = 0; i < 6; i++) crowds.push([1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ n, a: stroll(r) })));
  let cases = 0, caught = 0, shoved = 0, places = 0;
  for (const k of KINDS) for (let i = 0; i < 16; i++) {
    const them = T.crowd(crowds[i % crowds.length]), end = Math.max(...them.map(g => g.end)), seen = {};
    // mostly the free tile nearest to where somebody runs
    const q = pick(r, pick(r, them).a.filter(a => a.x > T.FIRST && a.x < T.LAST));
    const near = T.GRID.slice().sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y));
    const at = i % 4 ? near[0] : pick(r, T.GRID), p = T.fresh(k, at.x, at.y, 1);
    places++;
    if (them.some(g => g.a.some(q => T.solid(p, q.x, q.y)))) shoved++;
    let since = 1;
    for (let t = 1; t < end; t += 1 + Math.floor(r() * 8)) {
      const shown = T.aim(p, them, t, since, seen), got = T.strike(p, them, shown.t);
      const where = k + ' at ' + p.x + ',' + p.y + ', tick ' + t;
      assert.strictEqual(got, shown.n, where);
      assert.strictEqual(them.filter(g => g.hit >= 0).length, shown.n, where);
      them.forEach(g => assert.ok(g.hit < 0 || (g.hit >= shown.t && g.hit <= g.end), where));
      const peak = T.strike(p, them, t, true), late = t + Math.floor(r() * (T.GRACE + 1));
      assert.ok(T.aim(p, them, late, since, seen).n >= peak, where + ', clicked at ' + late);
      cases++; caught += got;
      if (!got && r() < .05) since = shown.t + T.PULL[k][0] + T.RESET;   // an empty strike: set again
      t = Math.max(t, since - 1);
    }
  }
  console.log('promise 1: ' + cases + ' clicks at ' + places + ' places (' + shoved + ' with the body in a way), '
    + caught + ' thieves caught');
});

// The game, step by step: four ticks for every point of the way. Answers what went wrong, or null.
function walk(room, t, way, from, to) {
  const p = { ...from };
  for (const m of way) for (let k = 0; k < 4; k++) {
    T.follow(p, m, room); t++;
    const i = T.killer(room, t, p.x, p.y);
    if (i >= 0) return 'hit by the ' + room[i].k + ' at tick ' + t;
    if (room.some(o => T.solid(o, p.x, p.y))) return 'inside a body at tick ' + t;
  }
  return T.reached(p, to) ? null : 'ended at ' + Math.round(p.x) + ',' + Math.round(p.y);
}

test('promise 2: everybody can get to the loot', () => {
  const r = T.rng(2), rooms = MIXED.concat(HARD.filter((room, i) => i % 3 === 2)); let cases = 0;
  rooms.forEach((room, i) => {
    const n = T.nav(room, 6);
    for (let j = 0; j < 2; j++) {
      const t = Math.floor(r() * T.CYCLE), way = n.find(t, T.START, T.GOAL);   // whenever the thief sets off
      assert.ok(way, 'room ' + i + ': no way at tick ' + t);
      assert.strictEqual(walk(room, t, way, T.START, T.GOAL), null, 'room ' + i);
      cases++;
    }
  });
  console.log('promise 2: ' + cases + ' ways found and walked in ' + rooms.length + ' rooms, the fullest with '
    + Math.max(...rooms.map(room => room.length)) + ' traps');
});

const floor = m => ({ x: Math.max(T.L + 20, Math.min(T.R - 20, m.x)), y: Math.max(HIGH, Math.min(LOW, m.y)) });
const inside = (room, p, pad) => room.find(o => T.solid(o, p.x, p.y, pad));
const at = p => Math.round(p.x) + ',' + Math.round(p.y);

// Holds the light still until the thief has had all the time in the world. Answers what went wrong, or null.
function steer(room, from, light) {
  const p = { ...from }, spot = floor(light), story = 'from ' + at(from) + ', light at ' + at(light);
  for (let i = 0; i < 1500 && Math.hypot(p.x - spot.x, p.y - spot.y) > .5; i++) {
    T.follow(p, light, room);
    if (inside(room, p, -.001)) return story + ': inside a body at ' + at(p);
    if (p.x !== floor(p).x || p.y !== floor(p).y) return story + ': left the room at ' + at(p);
  }
  const d = Math.hypot(p.x - spot.x, p.y - spot.y), on = inside(room, spot, .02);
  // a light on a body is not free: the thief waits against that body
  if (on ? d <= 2 * (T.SOLID[on.k] + T.BODY) && inside(room, p, .5) === on : d < 1) return null;
  return story + ': rests at ' + at(p) + ', bodies ' + room.filter(o => T.SOLID[o.k]).map(o => o.k + ' ' + at(o));
}

test('promise 3: nobody gets stuck', () => {
  const r = T.rng(3), failed = []; let cases = 0;
  const attempt = (room, from, light) => {
    if (inside(room, from)) return;
    cases++; const wrong = steer(room, from, light); if (wrong) failed.push(wrong);
  };
  // one body exactly between thief and light, in the open and against both walls
  for (const k of BODIES) for (const y of [T.TOP + 45, 440, T.MID, 812, T.BOT - 45]) {
    const room = [{ k, x: 700, y }];
    for (let a = 0; a < 16; a++) {
      const dx = Math.cos(a * Math.PI / 8) * 150, dy = Math.sin(a * Math.PI / 8) * 150;
      attempt(room, floor({ x: 700 - dx, y: y - dy }), { x: 700 + dx, y: y + dy });
    }
    for (const wall of [HIGH, LOW]) for (const side of [-1, 1]) for (const beyond of [0, 300]) {
      const light = { x: 700 + side * 150, y: wall + (wall === HIGH ? -beyond : beyond) };
      attempt(room, { x: 700 - side * 150, y: wall }, light);
      attempt(room, { x: 700 - side * 45, y: wall }, light);
      attempt(room, { x: 700 - side * 150, y: wall }, { x: 700 + side * 5, y: light.y });
    }
  }
  // bodies side by side, as close as visitors may put them, and a whole column of them
  const rooms = [];
  for (const k of BODIES) for (const j of BODIES) {
    for (const [dx, dy] of [[T.GAP, 0], [0, T.GAP], [60, 80], [-60, 80]]) for (const y of [411, 576, 741]) {
      rooms.push([{ k, x: 700, y }, { k: j, x: 700 + dx, y: y + dy }]);
    }
    rooms.push([0, 1, 2, 3, 4].map(i => ({ k: i % 2 ? j : k, x: 700, y: 411 + i * T.GAP })));
  }
  for (const room of rooms.concat(HARD, MIXED)) {
    const bodies = room.filter(o => T.SOLID[o.k]);
    if (!bodies.length) continue;
    for (let i = 0; i < 40; i++) {
      const o = pick(r, bodies), from = floor({ x: o.x + between(r, -250, 250), y: o.y + between(r, -250, 250) });
      // half of the lights right behind a body, the others anywhere, also up on the wall
      const u = pick(r, bodies), far = between(r, 1.05, 3);
      attempt(room, from, i % 2 ? { x: from.x + (u.x - from.x) * far, y: from.y + (u.y - from.y) * far }
        : { x: between(r, 0, 1600), y: between(r, 200, 900) });
    }
  }
  // the finale: the thieves who run in walk around the new trap's body, also along the walls
  const along = y => T.pack([T.START, { x: 300, y }, { x: 1300, y }, T.GOAL].flatMap((a, i, w) => !i ? [a]
    : Array.from({ length: 40 }, (_, j) => ({ x: w[i - 1].x + (a.x - w[i - 1].x) * (j + 1) / 40,
      y: w[i - 1].y + (a.y - w[i - 1].y) * (j + 1) / 40 }))));
  const them = T.crowd(HOUSE).concat(T.crowd([HIGH, HIGH + 20, LOW - 20, LOW].map(y => ({ n: 1, a: along(y) }))));
  let ticks = 0;
  for (const k of BODIES) for (const g of T.GRID) {
    const p = { k, ...g };
    for (const run of them) for (let t = run.from; t <= run.end; t += 2) {
      const q = T.where(run, t, p); ticks++;
      if (T.solid(p, q.x, q.y, -.001)) { failed.push('runner inside the ' + k + ' ' + at(p) + ' at ' + at(q)); break; }
    }
  }
  console.log('promise 3: ' + cases + ' lights steered to, ' + ticks + ' runner positions, ' + failed.length + ' broken');
  assert.deepStrictEqual(failed.slice(0, 6), [], failed.length + ' broken');
});

test('promise 4: the start and the loot are quiet', () => {
  // where a thief may wait: on the spot, and anywhere that still counts as having reached it
  const waits = [T.START, T.GOAL].flatMap(c => [c].concat([0, 1, 2, 3, 4, 5, 6, 7].map(a =>
    ({ x: c.x + Math.cos(a * Math.PI / 4) * 45, y: c.y + Math.sin(a * Math.PI / 4) * 45 }))));
  // the floor plan's tiles include the leftmost, rightmost, highest and lowest spot a trap may stand on
  const edge = (k, a) => Math[k](...T.GRID.map(g => g[a]));
  assert.deepStrictEqual([edge('min', 'x'), edge('max', 'x'), edge('min', 'y'), edge('max', 'y')],
    [T.FIRST, T.LAST, T.TOP + 45, T.BOT - 45]);
  let cases = 0;
  for (const k of KINDS) for (const g of T.GRID) {
    const p = { k, ...g };
    for (const q of waits) {
      assert.ok(!T.solid(p, q.x, q.y), k + ' ' + at(p) + ' is bumped into at ' + at(q));
      for (let t = 0; t < T.CYCLE; t++) if (T.hit(p, t, q.x, q.y)) assert.fail(k + ' ' + at(p) + ' hits ' + at(q));
      cases += T.CYCLE;
    }
  }
  console.log('promise 4: ' + cases + ' moments of waiting, ' + KINDS.length + ' kinds on ' + T.GRID.length + ' tiles');
});

test('promise 5: a trap counts each thief once, and every trap meets its eight', () => {
  const r = T.rng(5), met = new Map(), gone = { house: 0, grown: 0, young: 0 };
  let room = T.house(), crew = [], falls = 0, alone = 0;
  const leaving = () => {
    const m = T.makeRoom(room, crew), p = m.leaving;
    assert.strictEqual(m.room.length, room.length - (p ? 1 : 0));
    if (p && room.some(o => o.n < 0)) assert.ok(p.n < 0, 'a visitor trap left before the house');
    if (p && p.n > 0 && p.seen < T.KEEP) assert.ok(room.every(o => o.seen < T.KEEP), 'trap ' + p.n + ' met ' + p.seen);
    return m;
  };
  for (let n = 1; n <= 300; n++) {
    // mostly the next thief; now and then, and twice for a long time, the same person once more (PLAY AGAIN)
    if (!alone && (n === 60 || n === 200)) alone = 40;
    if (alone ? !alone-- : r() > .2) crew = [];
    crew.push(n);
    const yours = p => crew.includes(p.n), had = new Set();
    room.forEach(p => { if (!yours(p)) { T.meet(p); met.set(p, (met.get(p) || 0) + 1); } });
    leaving();
    for (let f = Math.floor(r() * 30); f > 0; f--) {   // falls in any order, often into the same trap again
      const p = r() < .5 ? room[0] : pick(r, room), before = p.kills; falls++;
      if (yours(p)) continue;
      T.caught(p); assert.strictEqual(p.kills, before + (had.has(p) ? 0 : 1)); had.add(p);
    }
    room.forEach(p => {
      assert.strictEqual(p.seen, met.get(p) || 0);
      assert.ok(p.kills <= p.seen && p.e <= T.KEEP && p.e <= p.kills && T.recent(p) <= T.KEEP && p.h.length <= T.KEEP);
    });
    const m = leaving(), p = m.leaving;
    if (p) gone[p.n < 0 ? 'house' : p.seen < T.KEEP ? 'young' : 'grown']++;
    room = m.room.concat([T.fresh(pick(r, KINDS), 0, 0, n)]);
    assert.ok(room.length <= T.MAX);
  }
  assert.strictEqual(gone.house, 4); assert.ok(gone.grown > 100 && gone.young > 0, JSON.stringify(gone));
  console.log('promise 5: 300 visitors, ' + falls + ' falls, left the room: ' + JSON.stringify(gone));
});
