'use strict';

const test = require('node:test');
const assert = require('node:assert');

const Site = require('../js/core/site.js');
const Schedule = require('../js/core/schedule.js');
const Ghost = require('../js/core/ghost.js');
const Duel = require('../js/core/duel.js');
const Rng = require('../js/core/rng.js');

const SEED = 7;
const AWAY = { x: 800, y: 40, fire: false };   // nothing is ever here

const head = (s) => ({ x: Site.spots[s.spot].x, y: Site.spots[s.spot].y });
const body = (s) => ({ x: Site.spots[s.spot].x, y: Site.spots[s.spot].y + 80 });
const click = (at) => ({ x: at.x, y: at.y, fire: true });
const hover = (at) => ({ x: at.x, y: at.y, fire: false });

// Plays a whole duel. `script(slot, ta)` gives the input for a tick of a slot (ta = ticks since
// the target appeared, negative during the cue); nothing means the crosshair rests out of the way.
function play(script, opt) {
  const d = Duel.create(Object.assign({ seed: SEED }, opt));
  const log = [];
  while (!d.done) {
    const t = d.tick;
    const s = d.schedule.slots.find((x) => t >= x.start && t < x.end);
    d.step((s && script(s, t - s.appear)) || AWAY);
    for (const e of d.events) log.push(Object.assign({ tick: t }, e));
  }
  return { d, log };
}

// The script acts on one slot only.
const on = (index, script) => (s, ta) => s.index === index ? script(s, ta) : null;
const of = (log, type, index) => log.filter((e) => e.type === type && e.slot && e.slot.index === index);
const slotIndex = (kind, mult) => Schedule.build(SEED).slots.find((s) => s.kind === kind && s.mult === mult).index;

function shootOnce(index, ta, at) {
  const { d, log } = play(on(index, (s, t) => t === ta ? click(at(s)) : null));
  return { d, log, shot: of(log, 'shot', index)[0], points: d.you.points[index] };
}

test('head: 100 plus the speed bonus', () => {
  const { d, shot, points } = shootOnce(0, 6, head);
  assert.strictEqual(points, 200);
  assert.deepStrictEqual([shot.outcome, shot.held, shot.rt, shot.points], ['head', false, 6, 200]);
  assert.deepStrictEqual([d.you.heads, d.you.bodies, d.you.bestRt], [1, 0, 6]);
});

test('body: 50 plus the same speed bonus', () => {
  const { d, shot, points } = shootOnce(0, 6, body);
  assert.strictEqual(shot.outcome, 'body');
  assert.strictEqual(points, 150);
  assert.strictEqual(d.you.bodies, 1);
});

test('the speed bonus is full up to 0.2 s and runs out with the exposure', () => {
  assert.strictEqual(Schedule.build(SEED).slots[0].expose, 78);
  assert.strictEqual(shootOnce(0, 12, head).points, 200);
  assert.strictEqual(shootOnce(0, 45, head).points, 150);
  assert.strictEqual(shootOnce(0, 75, (s) => Site.headAt(s, 75)).points, 105);   // half slid back
  assert.strictEqual(Duel.speedBonus(78, 78), 0);
});

test('the whole drawn body can be hit, and nothing beside or below it', () => {
  const at = (dx, y) => (s) => ({ x: Site.spots[s.spot].x + dx, y });
  for (const [dx, y] of [[38, 600], [-38, 600], [0, Site.FLOOR], [30, 740]]) {
    assert.strictEqual(shootOnce(0, 20, at(dx, y)).shot.outcome, 'body', `${dx}, ${y}`);
  }
  for (const [dx, y] of [[39, 600], [-39, 600], [0, Site.FLOOR + 1]]) {
    assert.strictEqual(shootOnce(0, 20, at(dx, y)).shot.outcome, 'wild', `${dx}, ${y}`);
  }
});

test('HELD: waiting on the head and hitting it gives 50 more', () => {
  const { d, log } = play(on(0, (s, ta) => ta === 6 ? click(head(s)) : hover(head(s))));
  assert.strictEqual(d.you.points[0], 250);
  assert.strictEqual(of(log, 'shot', 0)[0].held, true);
  assert.strictEqual(d.you.held, 1);
});

test('HELD needs the crosshair there on the appear tick, and a head shot', () => {
  const late = play(on(0, (s, ta) => ta === 6 ? click(head(s)) : ta > 0 ? hover(head(s)) : null));
  assert.strictEqual(late.d.you.points[0], 200);
  const low = play(on(0, (s, ta) => ta === 6 ? click(body(s)) : hover(head(s))));
  assert.strictEqual(low.d.you.points[0], 150);
  assert.strictEqual(low.d.you.held, 0);
});

test('escaped: a target that is not hit gives nothing, and a late click is wild', () => {
  const { d, log } = play(() => null);
  assert.strictEqual(d.you.points[0], 0);
  assert.strictEqual(of(log, 'escaped', 0)[0].tick, d.schedule.slots[0].appear + 78);
  assert.strictEqual(d.you.escaped, d.schedule.slots.filter((s) => s.kind !== 'friendly').length);

  const late = shootOnce(0, 78, head);
  assert.strictEqual(late.shot.outcome, 'wild');
  assert.strictEqual(late.points, -10);
});

test('wild shot: -10 and the trigger is locked for a quarter of a second', () => {
  const run = (second) => play(on(0, (s, ta) => ta === 6 ? click(AWAY) : ta === second ? click(head(s)) : null));
  const locked = run(6 + Duel.LOCK - 1);
  assert.strictEqual(Duel.LOCK, 15);
  assert.strictEqual(locked.d.you.points[0], -10);
  assert.strictEqual(locked.log.filter((e) => e.type === 'locked').length, 1);
  assert.strictEqual(locked.log.filter((e) => e.type === 'shot').length, 1);
  const free = run(6 + Duel.LOCK);
  assert.strictEqual(free.d.you.points[0], -10 + Duel.shotPoints(free.d.schedule.slots[0], 'head', 21, false));
  assert.strictEqual(free.d.you.wild, 1);
});

test('a click between rounds costs nothing', () => {
  const d = Duel.create({ seed: SEED });
  d.step({ x: 800, y: 40, fire: true });
  assert.strictEqual(d.events.filter((e) => e.type === 'dryfire').length, 1);
  assert.deepStrictEqual([d.you.total, d.you.wild, d.lock], [0, 0, 0]);
});

test('friendly: holding fire gives 50, shooting costs 150', () => {
  const i = slotIndex('friendly', 1);
  const held = play(() => null);
  assert.strictEqual(held.d.you.points[i], 50);
  assert.strictEqual(of(held.log, 'discipline', i).length, 1);
  const shot = shootOnce(i, 20, head);
  assert.strictEqual(shot.shot.outcome, 'friendly');
  assert.strictEqual(shot.points, -150);
  assert.strictEqual(of(shot.log, 'discipline', i).length, 0);
  assert.strictEqual(of(shot.log, 'escaped', i).length, 0);
  assert.strictEqual(shot.d.you.friendlyHit, 1);
});

test('round 5 counts double', () => {
  const peek = slotIndex('peek', 2), friend = slotIndex('friendly', 2);
  assert.strictEqual(Schedule.build(SEED).slots[peek].round, 4);
  const { d } = play(on(peek, (s, ta) => ta === 6 ? click(head(s)) : hover(head(s))));
  assert.strictEqual(d.you.points[peek], 500);
  assert.strictEqual(d.you.points[friend], 100);
  assert.strictEqual(shootOnce(peek, 6, body).points, 300);
  assert.strictEqual(shootOnce(friend, 20, head).points, -300);
});

test('totals, pips, marks and the result add up', () => {
  const { d, log } = play(on(0, (s, ta) => ta === 6 ? click(head(s)) : null));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  assert.strictEqual(d.you.points.length, 26);
  assert.strictEqual(d.you.marks.length, 26);
  assert.strictEqual(d.you.total, sum(d.you.points));
  assert.strictEqual(d.you.pips + d.ghost.pips + d.draws, 26);
  assert.strictEqual(log.filter((e) => e.type === 'slotEnd').length, 26);
  assert.deepStrictEqual(d.result, {
    you: d.you.total, ghost: 0, max: Schedule.maxTotal(d.schedule), rank: 'D', win: true, draw: false, recording: null
  });
  const tick = d.tick;
  d.step({ x: 0, y: 0, fire: true });
  assert.deepStrictEqual([d.tick, d.events.length], [tick, 0]);
});

// Random, but the same every time: hovers on and around the targets and pulls the trigger often.
function noisyRun(seed, ghost) {
  const rng = Rng.create(99);
  const recorder = Ghost.createRecorder({ name: 'PLAYER 001', seed });
  const run = play((s) => ({
    x: Site.spots[s.spot].x + rng.int(-60, 60) + rng.next(),
    y: Site.spots[s.spot].y + rng.int(-60, 60) + rng.next(),
    fire: rng.next() < 0.08
  }), { seed, ghost, recorder });
  return { log: JSON.stringify(run.log), you: run.d.you, ghost: run.d.ghost, result: run.d.result };
}

test('determinism: the same seed and input give identical events and totals', () => {
  const g = noisyRun(3, null).result.recording;
  const a = noisyRun(8, Ghost.createPlayer(g)), b = noisyRun(8, Ghost.createPlayer(g));
  assert.strictEqual(a.log, b.log);
  assert.deepStrictEqual(a, b);
  assert.ok(a.log.includes('"shot"') && a.log.includes('"ghostShot"'));
});

// Records a script on one seed and collects the ghost's shots on the same slot of another.
function replay(recordSeed, replaySeed, script, index = 0) {
  const recorder = Ghost.createRecorder({ name: 'PLAYER 001', seed: recordSeed });
  const g = play(on(index, script), { seed: recordSeed, recorder }).d.result.recording;
  const run = play(() => null, { seed: replaySeed, ghost: Ghost.createPlayer(Ghost.decode(Ghost.encode(g))) });
  return { g, shots: of(run.log, 'ghostShot', index), slot: run.d.schedule.slots[index] };
}

test('a flick that lasts a single tick is replayed on the head', () => {
  const cue = Schedule.build(SEED).slots[0].cue;
  for (const ta of [20, 21]) {   // one of them falls between two stored samples
    for (const replaySeed of [SEED, 8]) {
      const { shots, slot } = replay(SEED, replaySeed, (s, t) => t === ta ? click(head(s)) : null);
      assert.strictEqual(shots.length, 1);
      assert.strictEqual(Site.hitZone(slot, Site.headAt(slot, ta), shots[0].x, shots[0].y), 'head', `tick ${cue + ta}`);
    }
  }
});

test('a hit on the very edge of the head survives the rounding to whole pixels', () => {
  const { g, shots, slot } = replay(SEED, 8, (s, ta) => ta === 20 ? click({ x: head(s).x + 16.4, y: head(s).y - 30.4 }) : null);
  assert.strictEqual(g.slots[0].shots[0][1], 'head');
  assert.strictEqual(Site.hitZone(slot, Site.headAt(slot, 20), shots[0].x, shots[0].y), 'head');
});

test('a low body hit on a standing target is shown on the body of a crouching one', () => {
  const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
  const height = (seed) => Site.spots[Schedule.build(seed).slots[4].spot].y;
  const standing = seeds.find((seed) => height(seed) === 520), crouching = seeds.find((seed) => height(seed) === 640);
  const { shots, slot } = replay(standing, crouching, (s, ta) => ta === 20 ? click({ x: head(s).x, y: 750 }) : null, 4);
  assert.strictEqual(shots[0].outcome, 'body');
  assert.strictEqual(Site.hitZone(slot, Site.headAt(slot, 20), shots[0].x, shots[0].y), 'body');
});

test('the ghost shows every shot when its cue or gap is shorter than the recorded one', () => {
  const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
  const length = (seed) => { const s = Schedule.build(seed).slots[0]; return s.cue + s.gap; };
  const long = seeds.reduce((a, b) => length(b) > length(a) ? b : a);
  const short = seeds.reduce((a, b) => length(b) < length(a) ? b : a);
  const recorded = Schedule.build(long).slots[0];
  for (const replaySeed of [short, long]) {
    const { shots } = replay(long, replaySeed, (s, ta) => {
      const ts = ta + recorded.cue;
      return ts === 2 || ts === recorded.end - recorded.start - 1 ? click(AWAY) : null;
    });
    assert.deepStrictEqual(shots.map((e) => e.outcome), ['wild', 'wild'], `replay seed ${replaySeed}`);
  }
});
