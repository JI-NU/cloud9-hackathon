const test = require('node:test');
const assert = require('node:assert');
const LT = require('../js/core.js');
const CCTV = require('../js/cctv.js');

// ---------- 300 falls made with the real rules

function room(rnd) {
  const traps = [], want = 4 + Math.floor(rnd() * 9), kinds = Object.keys(LT.KINDS);
  while (traps.length < want) {
    const x = LT.FIRST + rnd() * (LT.LAST - LT.FIRST), y = LT.TOP + 45 + rnd() * (LT.BOT - LT.TOP - 90);
    if (LT.legal(traps, x, y)) traps.push({ k: kinds[Math.floor(rnd() * kinds.length)], x, y, n: traps.length - 3 });
  }
  return traps;
}

// What a player does at a laser or a crusher: stand right at its edge and dart through the moment it goes off.
function dart(rnd, traps) {
  const list = traps.filter(o => o.k === 'laser' || o.k === 'crusher');
  if (!list.length) return null;
  const o = list[Math.floor(rnd() * list.length)], side = rnd() < .5 ? -1 : 1, laser = o.k === 'laser';
  const edge = (laser ? 8 : LT.PLATE) + LT.BODY + 2, y = o.y + (laser ? 80 : 0), off = laser ? LT.BEAM_ON : LT.DOWN;
  return { trap: o, off, wait: { x: o.x + side * edge, y }, through: { x: o.x - side * 150, y } };
}
// A thief who runs for the loot with detours, stands still, turns round, lurks beside traps, darts and fidgets (the
// hand shakes around the thief, the worst case for a tape with one point every few steps). null: got away.
function attempt(rnd, id) {
  const traps = room(rnd), outward = rnd() < .4, from = outward ? LT.GOAL : LT.START, to = outward ? LT.START : LT.GOAL;
  const r = rnd() < .5 ? 1 : .6, mine = rnd() < .08 ? Math.floor(rnd() * traps.length) : -1;
  const p = { x: from.x, y: from.y }, rec = CCTV.recorder(), seen = [{ x: p.x, y: p.y }];
  let rt = rnd() * 100000, mt = rt, mark = null, pause = 0, left = 0, fidget = false, jitter = rnd() < .3 ? 60 : 4;
  let plan = null;
  const time = i => Math.floor(i === mine ? mt : rt);
  rec.start(from, to);
  for (let step = 1; step < 2500; step++) {
    if (left-- <= 0) {
      const u = rnd();
      pause = u < .12 ? Math.floor(20 + rnd() * 200) : 0;
      fidget = u >= .12 && u < .27;
      const lurk = traps[Math.floor(rnd() * traps.length)];
      if (u > .8) mark = Object.assign({}, seen[Math.max(0, seen.length - 60)]);
      else if (u > .6) mark = { x: p.x + (rnd() - .5) * 500, y: LT.TOP + rnd() * (LT.BOT - LT.TOP) };
      else if (u > .45) mark = { x: lurk.x + (rnd() - .5) * 180, y: lurk.y + (rnd() - .5) * 180 };
      else mark = { x: to.x, y: to.y };
      left = pause || Math.floor(10 + rnd() * 70);
      plan = rnd() < .25 ? dart(rnd, traps) : null;
      if (plan) { mark = plan.wait; pause = 0; fidget = false; left = 400; }
    }
    rt += r; mt += 1;
    if (plan && Math.hypot(p.x - plan.wait.x, p.y - plan.wait.y) < 6) {
      const c = LT.clock(plan.trap, time(traps.indexOf(plan.trap)));
      if (c >= plan.off && c < plan.off + 2) { mark = plan.through; left = 60; plan = null; }
    }
    if (!pause || left < 0) {
      const aim = fidget ? p : mark, shake = fidget ? 40 : plan ? 2 : jitter;
      LT.follow(p, { x: aim.x + (rnd() - .5) * shake, y: aim.y + (rnd() - .5) * shake }, traps);
    }
    rec.note(p.x, p.y); seen.push({ x: p.x, y: p.y });
    const by = traps.findIndex((o, i) => LT.hit(o, time(i), p.x, p.y));
    if (by >= 0) {
      const list = traps.map((o, i) => ({ k: o.k, x: o.x, y: o.y, n: o.n, t: time(i), r: i === mine ? 1 : r }));
      const times = rnd() < .15 ? 1 + Math.floor(rnd() * 3) : 0;
      return { input: { id, v: id % 40, own: by === mine, times, min: id % 1440, by, traps: list }, rec, seen };
    }
    if (LT.reached(p, to)) return null;
  }
  return null;
}
function falls(count, seed) {
  const rnd = LT.rng(seed), out = [];
  while (out.length < count) {
    const f = attempt(rnd, out.length + 1);
    if (!f) continue;
    const before = JSON.stringify(f.input);
    f.clip = f.rec.fall(f.input);
    assert.strictEqual(JSON.stringify(f.input), before, 'fall changed what it was given');
    out.push(f);
  }
  return out;
}
const MADE = falls(300, 7);

// Is the replay a lie? Either the trap that did it does not hit at the end, or one hits before.
function broken(clip) {
  const list = CCTV.traps(clip), S = CCTV.steps(clip), end = CCTV.at(clip, S);
  if (!LT.hit(list[0], Math.floor(end.ticks[0]), end.x, end.y, 3)) return true;
  for (let u = 0; u < S; u++) {
    const q = CCTV.at(clip, u);
    if (list.some((p, i) => p.r > 0 && LT.hit(p, Math.floor(q.ticks[i]), q.x, q.y, -5))) return true;
  }
  return false;
}
// The tape as it would be without any repair: the real places, one every STRIDE steps back from the fall.
function naive(f) {
  const end = f.seen.length - 1, S = Math.min(180, end), raw = [f.seen[end - S]];
  for (let back = LT.STRIDE * (Math.ceil(S / LT.STRIDE) - 1); back >= 0; back -= LT.STRIDE) raw.push(f.seen[end - back]);
  return Object.assign({}, f.clip, { s: S, path: LT.pack(raw) });
}

test('the queue can believe the camera', () => {
  const before = MADE.filter(f => broken(naive(f))).length, after = MADE.filter(f => broken(f.clip)).length;
  const cut = MADE.filter(f => f.clip.s < naive(f).s), moved = MADE.filter(f => f.clip.path !== naive(f).path);
  let far = 0;
  MADE.forEach(f => {
    const a = LT.unpack(naive(f).path), b = LT.unpack(f.clip.path), lost = a.length - b.length;
    b.forEach((q, i) => { far = Math.max(far, Math.hypot(q.x - a[i + lost].x, q.y - a[i + lost].y)); });
  });
  console.log('falls that broke the property: ' + before + ' of ' + MADE.length + ' with the plain tape, ' +
    after + ' after repair');
  console.log('tapes changed: ' + moved.length + ', tapes cut short: ' + cut.length +
    ' (steps lost: ' + cut.map(f => naive(f).s - f.clip.s).join(' ') + '), farthest moved point: ' + far.toFixed(1));
  assert.strictEqual(after, 0);
});

test('every clip is small, valid and survives storage', () => {
  const why = {};
  let longest = 0;
  MADE.forEach(f => {
    const json = JSON.stringify(f.clip), back = JSON.parse(json), end = f.seen[f.seen.length - 1];
    longest = Math.max(longest, json.length);
    why[f.clip.why] = (why[f.clip.why] || 0) + 1;
    assert.deepStrictEqual(back, f.clip);
    assert.ok(CCTV.valid(back), json);
    assert.ok(CCTV.caption(back).length <= 34);
    assert.strictEqual(CCTV.caption(back), CCTV.caption(f.clip));
    assert.strictEqual(f.clip.path.slice(-4), LT.pack([end]), 'the place of the fall');
    assert.ok(f.clip.s <= 180 && f.clip.traps.length <= 5);
    assert.strictEqual(CCTV.traps(f.clip)[0].k, f.input.traps[f.input.by].k);
  });
  console.log('why, in ' + MADE.length + ' falls: ' +
    ['own', 'close', 'dodge', 'waited', 'back', 'again', 'quick', 'plain'].map(k => k + ' ' + (why[k] || 0)).join(', '));
  console.log('longest clip: ' + longest + ' characters of JSON');
  assert.ok(longest <= 520);
});

// ---------- the rules one by one

const laser = (x, more) => Object.assign({ k: 'laser', x, y: 626, n: 4, t: 12, r: 1 }, more);
const FAR = { k: 'crusher', x: 900, y: 626, n: 2, t: 100, r: 1 };
// legs: a number stands still for that many steps, a place is walked to. The thief falls at the end.
function play(legs, more) {
  const e = Object.assign({ id: 2, v: 5, own: false, times: 0, min: 600, by: 0, traps: [FAR] }, more);
  const rec = CCTV.recorder(), p = { x: 110, y: 626 };
  rec.start(p, LT.GOAL);
  legs.forEach(leg => {
    if (typeof leg === 'number') { for (let i = 0; i < leg; i++) rec.note(p.x, p.y); return; }
    while (Math.hypot(leg.x - p.x, leg.y - p.y) > 1e-6) { LT.follow(p, leg, []); rec.note(p.x, p.y); }
  });
  return rec.fall(e);
}
const to = (x, y) => ({ x, y: y || 626 });
function says(clip, why, w, lines) {
  assert.strictEqual(clip.why, why);
  if (w) assert.strictEqual(clip.w, w);
  assert.ok(lines.includes(CCTV.caption(clip)), CCTV.caption(clip));
  assert.ok(CCTV.valid(clip), JSON.stringify(clip));
}

test('judging: the first true reason names it, every other one adds 3', () => {
  const slow = [to(700), to(690), to(800)];   // more than 100 steps, nothing else going on
  says(play(slow), 'plain', 20, ['IT LOOKED SAFE.', 'NOTHING TO SEE HERE.', 'THE PLAN HAD ONE FLAW.']);
  says(play([to(300)]), 'quick', 43, ['THAT WAS QUICK.']);
  says(play([60, to(300)], { id: 3 }), 'waited', 76, ['WAITED 1 SECOND. FOR THIS.']);
  says(play([to(420)], { times: 1, id: 3, v: 4 }), 'again', 56, ['SAME THIEF. SAME TRAP.', 'TRAP TWO, THIEF NIL.']);
  says(play(slow, { own: true }), 'own', 103, ['LEFT IT THERE. FORGOT ABOUT IT.', 'TESTED IT PERSONALLY.']);
  says(play([to(1365)]), 'close', 93, ['ONE STEP TO GO.', 'COULD ALREADY SMELL IT.']);
  assert.strictEqual(play([to(1360)]).why, 'plain', '130 away is not close');
  says(play([130, to(400)]), 'waited', 73, ['WAITED 2 SECONDS. FOR THIS.']);
  assert.strictEqual(play([130, to(520)]).why, 'plain', 'fell 82 steps after setting off');
  assert.strictEqual(play([50, to(800)]).why, 'plain', 'did not wait long enough');
  says(play([to(850), to(770), to(830)]), 'back', 63, ['WAS ALREADY PAST IT.', 'FORGOT SOMETHING. FOUND IT.']);
  assert.strictEqual(play([to(850), to(785), to(830)]).why, 'plain', 'never got 70 away');
});

test('dodge: two awake traps passed, the sleeping one does not count', () => {
  const two = play([to(800)], { traps: [FAR, laser(400), laser(560)] });
  says(two, 'dodge', 83, ['DODGED TWO. MET THE THIRD.']);
  assert.strictEqual(play([to(800)], { traps: [FAR, laser(400), laser(560, { r: 0 })] }).why, 'plain');
  const many = [FAR].concat(Array.from({ length: 12 }, (_, i) => laser(180 + i * 45)));
  assert.strictEqual(CCTV.caption(play([to(800)], { traps: many })), 'DODGED TWELVE. MET THE THIRTEENTH.');
});

test('a tape that no nudge can save starts later instead of lying', () => {
  const clip = play([to(560)], { traps: [FAR, laser(360)] });
  console.log('walking through a live beam (not possible in the game): 90 steps recorded, ' + clip.s + ' shown');
  assert.ok(clip.s < 90 && CCTV.valid(clip));
  const list = CCTV.traps(clip);
  for (let u = 0; u < clip.s; u++) {
    const q = CCTV.at(clip, u);
    assert.ok(!list.some((p, i) => LT.hit(p, Math.floor(q.ticks[i]), q.x, q.y, -5)), 'step ' + u);
  }
});

test('huge numbers in a full picture still fit', () => {
  const traps = Array.from({ length: 13 }, (_, i) => ({ k: 'spinner', x: 500.55 + i * 31, y: 626.55, n: 99999,
    t: 5183999 - i, r: i % 2 ? 0.6 : 0 }));
  const clip = play([to(1000), to(400), to(880)], { id: 999999999, v: 999999, times: 999, min: 1439, traps });
  assert.ok(JSON.stringify(clip).length <= 520 && CCTV.valid(clip), JSON.stringify(clip).length);
  assert.strictEqual(clip.traps[0].x, CCTV.traps(clip)[0].x);
});

// ---------- the programme, the picture, the storage

const c = (id, v, why, w) => ({ id, v, why, w });
const ids = list => list.map(x => x.id);

test('keep: newest first, two per thief, three per reason, twelve in all, the new one always', () => {
  let list = CCTV.keep([], c(1, 1, 'plain', 20));
  list = CCTV.keep(CCTV.keep(list, c(2, 1, 'own', 100)), c(3, 1, 'quick', 40));
  assert.deepStrictEqual(ids(list), [3, 2], 'the lowest w of this thief goes');
  list = [c(3, 3, 'back', 63), c(2, 2, 'back', 63), c(1, 1, 'back', 66)];
  const before = JSON.stringify(list);
  assert.deepStrictEqual(ids(CCTV.keep(list, c(4, 4, 'back', 60))), [4, 3, 1], 'equal w: the older goes');
  assert.strictEqual(JSON.stringify(list), before, 'a new list, the old one stays');
  const why = ['own', 'close', 'dodge', 'waited', 'back'];
  list = [];
  for (let i = 1; i <= 12; i++) list = CCTV.keep(list, c(i, i, why[i % 5], 50 + i));
  list = CCTV.keep(list, c(13, 13, 'plain', 20));
  assert.strictEqual(list.length, CCTV.KEEP);
  assert.deepStrictEqual(ids(list), [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  assert.deepStrictEqual(ids(CCTV.keep([null, 7, 'x', {}], c(1, 1, 'plain', 20))), [1], 'junk is left out');
});

test('next: fresh first, then never shown by w, then the longest not shown', () => {
  const list = [c(5, 1, 'plain', 20), c(4, 2, 'own', 100), c(3, 3, 'back', 60), c(2, 4, 'close', 90)];
  const show = shown => CCTV.next(list, shown).id;
  assert.strictEqual(CCTV.next([], []), null);
  assert.strictEqual(show([]), 4, 'nothing shown yet: the best');
  assert.strictEqual(show([3]), 5, 'newer than all shown: the newest');
  assert.strictEqual(show([5]), 4, 'never shown: highest w');
  assert.strictEqual(show([5, 4]), 2);
  assert.strictEqual(show([4, 2, 5, 3]), 4);
  assert.strictEqual(show([4, 2, 5, 3, 4]), 2, 'the latest showing counts');
});

test('at: from the first point to the fall and beyond', () => {
  const clip = play([to(300)], { traps: [laser(700, { t: 5000, r: 0.6 })] });
  const S = CCTV.steps(clip);
  assert.strictEqual(S, 38);
  assert.deepStrictEqual(CCTV.at(clip, -5), CCTV.at(clip, 0));
  const a = CCTV.at(clip, 0), mid = CCTV.at(clip, 10.5), end = CCTV.at(clip, S), after = CCTV.at(clip, S + 100);
  assert.deepStrictEqual([a.x, a.y, a.lx, a.ly, a.mv, a.down], [110, 626, 1, 0, true, false]);
  assert.ok(Math.abs(mid.x - 162.5) <= 2, mid.x);
  assert.deepStrictEqual([end.x, end.down, end.mv, end.lx, end.ly], [300, true, false, 0, 0]);
  assert.deepStrictEqual([after.x, after.y, after.down], [end.x, end.y, true]);
  assert.deepStrictEqual([a.ticks[0], end.ticks[0], after.ticks[0]], [5000 - S * 0.6, 5000, 5060]);
});

test('view: on the stage, room around the fall, as much of the way inside as possible', () => {
  let tried = 0;
  MADE.slice(0, 40).forEach(f => {
    const v = CCTV.view(f.clip), pts = LT.unpack(f.clip.path), end = pts[pts.length - 1];
    assert.deepStrictEqual([v.w, v.h], [640, 360]);
    assert.ok(v.x >= 0 && v.x <= 960 && v.y >= 330 && v.y <= 540);
    const fits = (x, y) => (end.x < 100 || end.x > 1500 || (end.x - x >= 100 && x + 640 - end.x >= 100)) &&
      (end.y < 430 || end.y > 800 || (end.y - y >= 100 && y + 360 - end.y >= 100));
    const inside = (x, y) => pts.filter(p => p.x >= x && p.x <= x + 640 && p.y >= y && p.y <= y + 360).length;
    assert.ok(fits(v.x, v.y), JSON.stringify([v, end]));
    const got = inside(v.x, v.y);
    for (let x = 0; x <= 960; x += 4) for (let y = 330; y <= 540; y += 4) {
      if (fits(x, y)) { tried++; assert.ok(inside(x, y) <= got, 'a better picture at ' + x + ' ' + y); }
    }
  });
  console.log('view: no better picture among ' + tried + ' others');
});

test('valid: true for what fall made, false and no crash for anything else', () => {
  const good = MADE[0].clip;
  const junk = [undefined, null, 0, 1, '', 'clip', true, [], {}, NaN, () => 1, { traps: null }];
  const loop = Object.assign({}, good);
  loop.traps = [loop];
  const trap = Object.assign({}, good.traps[0], { k: 'toString' });
  const damage = { id: 1.5, v: 'x', own: 1, times: -1, min: 9999, why: 'constructor', w: 21.5, num: -1, s: 181,
    path: 'zz', t: null, r: 2, traps: [] };
  junk.concat([loop, Object.assign({ extra: 1 }, good), Object.assign({}, good, { traps: [trap] }),
    Object.assign({}, good, { traps: [null] }), { get id() { throw new Error('no'); } }])
    .concat(Object.keys(damage).map(k => Object.assign({}, good, { [k]: damage[k] })))
    .forEach((x, i) => assert.strictEqual(CCTV.valid(x), false, 'junk ' + i));
  assert.ok(CCTV.valid(good));
});

test('the recorder does not grow and fall is quick enough for a game frame', () => {
  const rec = CCTV.recorder();
  rec.start(LT.START, LT.GOAL);
  for (let i = 0; i < 200000; i++) rec.note(200 + (i % 100) * 3, 500);
  const clip = rec.fall({ id: 1, v: 1, own: false, times: 0, min: 0, by: 0, traps: [FAR] });
  assert.ok(CCTV.valid(clip) && clip.s === 180);
  let worst = 0, sum = 0;
  MADE.forEach(f => {
    const a = process.hrtime.bigint();
    f.rec.fall(f.input);
    const ms = Number(process.hrtime.bigint() - a) / 1e6;
    sum += ms;
    worst = Math.max(worst, ms);
  });
  console.log('fall() takes ' + (sum / MADE.length).toFixed(1) + ' ms on average, ' + worst.toFixed(0) + ' ms at most');
});
