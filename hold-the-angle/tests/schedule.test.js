'use strict';

const test = require('node:test');
const assert = require('node:assert');

const Site = require('../js/core/site.js');
const Schedule = require('../js/core/schedule.js');

const SEEDS = Array.from({ length: 500 }, (_, i) => i * 7919 + 1);
const ALL = SEEDS.map((seed) => Schedule.build(seed));
const upward = (slot) => Site.spots[slot.spot].dir === 0;

test('26 slots in 5 rounds, with the kinds of DESIGN section 4', () => {
  for (const sch of ALL) {
    assert.strictEqual(sch.slots.length, 26);
    assert.strictEqual(sch.rounds.length, 5);
    const count = sch.rounds.map((r) => {
      const slots = sch.slots.filter((s) => s.round === r.index);
      return ['peek', 'swing', 'friendly'].map((kind) => slots.filter((s) => s.kind === kind).length);
    });
    assert.deepStrictEqual(count, [[4, 0, 0], [5, 0, 0], [4, 0, 2], [2, 3, 0], [4, 1, 1]]);
    sch.slots.forEach((s, i) => assert.strictEqual(s.index, i));
  }
});

test('kind, round, exposure and multiplier of a slot index never change with the seed', () => {
  const fixed = (sch) => sch.slots.map((s) => [s.kind, s.round, s.expose, s.mult]);
  for (const sch of ALL) assert.deepStrictEqual(fixed(sch), fixed(ALL[0]));
});

test('whether a slot index emerges upward or sideways never changes with the seed', () => {
  for (const sch of ALL) assert.deepStrictEqual(sch.slots.map(upward), ALL[0].slots.map(upward));
  assert.ok(ALL[0].slots.some(upward), 'the crate and the window are still used');
});

test('every spot still turns up', () => {
  const seen = new Set(ALL.flatMap((sch) => sch.slots.map((s) => Site.spots[s.spot].id)));
  assert.strictEqual(seen.size, Site.spots.length);
});

test('slots never overlap', () => {
  for (const sch of ALL) {
    sch.slots.forEach((s, i) => {
      assert.strictEqual(s.appear, s.start + s.cue);
      assert.strictEqual(s.end, s.appear + s.expose + s.gap);
      assert.ok(s.cue > 0 && s.expose > 0 && s.gap > 0);
      if (i > 0) assert.ok(s.start >= sch.slots[i - 1].end, `seed ${sch.seed} slot ${i}`);
    });
    sch.rounds.forEach((r) => assert.strictEqual(sch.slots[r.first].start, r.start + Schedule.BANNER));
    assert.ok(sch.length > sch.slots[25].end);
  }
});

test('a play is shorter than 100 seconds', () => {
  for (const sch of ALL) assert.ok(sch.length < 100 * 60, `seed ${sch.seed}: ${sch.length} ticks`);
});

test('no spot twice in a row after round 1, which always has the same order', () => {
  for (const sch of ALL) {
    assert.deepStrictEqual(sch.slots.slice(0, 4).map((s) => Site.spots[s.spot].id), ['L-stand', 'PR-stand', 'R-stand', 'PL-stand']);
    for (let i = 4; i < 26; i++) assert.notStrictEqual(sch.slots[i].spot, sch.slots[i - 1].spot, `seed ${sch.seed} slot ${i}`);
  }
});

test('swings only start from spots that have somewhere to run to', () => {
  for (const sch of ALL) {
    for (const s of sch.slots) if (s.kind === 'swing') assert.ok(Site.spots[s.spot].swingTo, Site.spots[s.spot].id);
  }
});

test('a runner of a slot index can be hit on the same ticks on every seed, starting and ending out of sight', () => {
  const swings = ALL.flatMap((sch) => sch.slots.filter((s) => s.kind === 'swing'));
  const hidden = (x) => Site.cover.some((c) => x >= c.x && x <= c.x + c.w);
  const live = (slot) => Array.from({ length: slot.expose }, (_, t) => Site.headAt(slot, t).live);
  const byIndex = new Map();
  for (const s of swings) {
    if (!byIndex.has(s.index)) byIndex.set(s.index, live(s));
    assert.deepStrictEqual(live(s), byIndex.get(s.index), `slot ${s.index} from ${Site.spots[s.spot].id}`);
    assert.ok(hidden(Site.headAt(s, s.expose).x), `ends behind cover from ${Site.spots[s.spot].id}`);
    const from = Site.headAt(s, 0).x, edge = Site.spots[s.spot].edge, dir = Site.spots[s.spot].dir;
    assert.ok((edge - from) * dir > 0, `starts behind cover from ${Site.spots[s.spot].id}`);
  }
});

test('runners get faster one by one, 4.5 to 6 px per tick at most, on both lanes, from both ends', () => {
  const speeds = new Map(), from = new Map();
  for (const sch of ALL) for (const s of sch.slots) if (s.kind === 'swing') {
    const xs = Array.from({ length: s.expose + 1 }, (_, t) => Site.headAt(s, t).x), dir = Site.spots[s.spot].dir;
    for (let t = 1; t < xs.length; t++) assert.ok((xs[t] - xs[t - 1]) * dir >= 4 && (xs[t] - xs[t - 1]) * dir <= 6, 'even, never back');
    speeds.set(s.index, Math.abs(xs[s.expose] - xs[0]) / s.expose);
    from.set(s.index, (from.get(s.index) || new Set()).add(Site.spots[s.spot].id));
  }
  const list = [...speeds.values()];
  assert.strictEqual(list.length, 4);
  [4.5, 5, 5.5, 6].forEach((v, i) => assert.ok(list[i] <= v && list[i] > v - 0.1, `${list[i]} px per tick`));
  assert.deepStrictEqual([...from.values()].map((set) => [...set].sort().join()), ['L-stand,PL-stand', 'PR-stand,R-stand', 'L-stand,PL-stand', 'PR-stand,R-stand']);
});

test('a runner can be hit as soon as half of his head is out, like a peek', () => {
  for (const s of ALL[0].slots) if (s.kind !== 'friendly' && Site.spots[s.spot].dir !== 0) {
    const sp = Site.spots[s.spot];
    for (let t = 0; t < s.expose; t++) {
      const h = Site.headAt(s, t), out = [sp.edge, s.kind === 'swing' ? sp.swingTo + 45 * sp.dir : null].every((x, i) => x === null || (h.x - x) * sp.dir * (i ? -1 : 1) >= (s.kind === 'swing' ? 0 : -3));
      assert.strictEqual(h.live, out, `slot ${s.index} tick ${t}`);
    }
  }
});

test('the painter shows where to wait on the first two targets and on the first runner', () => {
  for (const sch of ALL) assert.deepStrictEqual(sch.slots.filter((s) => s.teach).map((s) => s.index), [0, 1, 16]);
});

test('whoever waits in the ring and clicks 0.2 to 0.38 s after CLICK! appears hits the head', () => {
  for (const sch of ALL) for (const s of sch.slots.filter((x) => x.teach)) {
    let word = 0;
    while (!Site.sayClick(s, word)) word++;
    for (let t = word + 12; t <= word + 23; t++) {
      const h = Site.headAt(s, t);
      assert.ok(h.live && Site.hitZone(s, h, Site.ringX(s), Site.spots[s.spot].y) === 'head', `seed ${sch.seed} slot ${s.index}: ${t - word} ticks after the word`);
    }
  }
});

test('the same seed gives the same schedule, another seed a different one', () => {
  assert.deepStrictEqual(Schedule.build(1234), Schedule.build(1234));
  assert.notDeepStrictEqual(Schedule.build(1234).slots, Schedule.build(1235).slots);
});
