'use strict';
// Who gets stuck? core.js in this folder is the file with the rules as Junie found it on 25 December 2026 (from Junie CLI's own session
// data). The cases below are Junie's: the same rooms, starts and lights as in the first version of its test "promise 3: nobody gets
// stuck". This script sorts what goes wrong, and then asks what a player would do next: does it help to move the light?
//   node docs/before/count.js
const T = require('./core.js'), HOUSE = require('../../js/walks.js');
const KINDS = Object.keys(T.KINDS), BODIES = Object.keys(T.SOLID);   // a body is anything solid: a cannon or a laser
const HIGH = T.TOP + 20, LOW = T.BOT - 20;   // the thief's floor
const between = (r, a, b) => a + r() * (b - a);
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---- Junie's code: rooms that visitors could really build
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
const floor = m => ({ x: Math.max(T.L + 20, Math.min(T.R - 20, m.x)), y: Math.max(HIGH, Math.min(LOW, m.y)) });
const inside = (room, p, pad) => room.find(o => T.solid(o, p.x, p.y, pad));

// Has he arrived? A light on a body is not free: there the thief waits against that body.
function arrived(room, p, light) {
  const spot = floor(light), d = Math.hypot(p.x - spot.x, p.y - spot.y), on = inside(room, spot, .02);
  return on ? d <= 2 * (T.SOLID[on.k] + T.BODY) && inside(room, p, .5) === on : d < 1;
}
// Holds the light still until the thief has had all the time in the world. Answers what went wrong, or null. (Junie's, but it answers
// a word and a place instead of a sentence.)
function steer(room, from, light) {
  const p = { ...from }, spot = floor(light);
  for (let i = 0; i < 1500 && Math.hypot(p.x - spot.x, p.y - spot.y) > .5; i++) {
    T.follow(p, light, room);
    if (inside(room, p, -.001)) return { what: 'pushed', at: p };
    if (p.x !== floor(p).x || p.y !== floor(p).y) return { what: 'left the room', at: p };
  }
  return arrived(room, p, light) ? null : { what: 'leans', at: p };
}

const r = T.rng(3), broken = []; let lights = 0, runners = 0;
function attempt(room, from, light) {
  if (inside(room, from)) return;
  lights++; const wrong = steer(room, from, light); if (wrong) broken.push({ ...wrong, room, from, light });
}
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
const house = T.crowd(HOUSE), them = house.concat(T.crowd([HIGH, HIGH + 20, LOW - 20, LOW].map(y => ({ n: 1, a: along(y) }))));
let ownThieves = 0;
for (const k of BODIES) for (const g of T.GRID) {
  const p = { k, ...g };
  them.forEach((run, i) => {
    for (let t = run.from; t <= run.end; t += 2) {
      const q = T.where(run, t, p);
      if (T.solid(p, q.x, q.y, -.001)) { runners++; if (i < house.length) ownThieves++; break; }
    }
  });
}
// ---- the end of Junie's code

const kind = what => broken.filter(b => b.what === what), pushed = kind('pushed'), leans = kind('leans');
console.log(`${lights} lights steered to, ${broken.length + runners} broken`);
console.log(`  ${pushed.length} times the thief was pushed into a body, ${pushed.filter(b => b.at.y <= HIGH || b.at.y >= LOW).length} of them at the upper or lower edge of the floor`);
console.log(`  ${leans.length} times he leaned against a body and never arrived`);
console.log(`  ${runners} times a thief who runs in at the end stood inside a trap (${ownThieves} of them with a way of the game's own thieves)`);

// What a player does next: moves the light. The thief starts where he stands after 25 seconds with the first light.
function wait(room, from, light) { const p = { ...from }; for (let i = 0; i < 1500; i++) T.follow(p, light, room); return p; }
function moved(name, list, by) {
  let tries = 0, free = 0;
  for (const b of list) for (let a = 0; a < 8; a++) {
    const light = { x: b.light.x + by * Math.cos(a * Math.PI / 4 + .2), y: b.light.y + by * Math.sin(a * Math.PI / 4 + .2) };
    tries++; if (arrived(b.room, wait(b.room, b.end, light), light)) free++;
  }
  console.log(`${name}: ${list.length} cases. The light moved by ${by} pixel${by > 1 ? 's' : ''}, in 8 directions: that frees him in ${Math.round(100 * free / tries)} of 100 tries`);
}
for (const b of broken) b.end = wait(b.room, b.from, b.light);
const never = broken.filter(b => !arrived(b.room, b.end, b.light)), middle = b => b.end.y > HIGH + 60 && b.end.y < LOW - 60;
moved('pushed into a body, and he never comes out', never.filter(b => b.what === 'pushed'), 100);
moved('leaning, in the middle of the floor', never.filter(b => b.what === 'leans' && middle(b)), 1);
