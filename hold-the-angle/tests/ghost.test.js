'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Ghost = require('../js/core/ghost.js');

const OUTCOMES = ['head', 'body', 'friendly', 'wild'];

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function between(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function slot(overrides) {
  return Object.assign({
    points: 0, rt: -1, held: false, appear: 48, ax: 0, ay: 0, shots: [], path: []
  }, overrides);
}

function ghostOf(slots, overrides) {
  const total = slots.reduce((sum, s) => sum + s.points, 0);
  return Object.assign({ v: 1, name: 'PLAYER 012', seed: 123, total, slots }, overrides);
}

function handMade() {
  return ghostOf([
    slot({
      points: 150, rt: 21, held: true, appear: 48, ax: 3, ay: -5,
      shots: [[69, 'head']], path: [-400, 200, -200, 90, -1600, 1600, 1600, -1600, 3, -5]
    }),
    slot({ points: -160, shots: [[10, 'wild'], [30, 'friendly'], [50, 'body']], path: [0, 0] }),
    slot({})
  ]);
}

function randomGhost(random) {
  const coord = () => (random() < 0.1 ? (random() < 0.5 ? -1600 : 1600) : between(random, -1600, 1600));
  const slots = [];
  const count = between(random, 0, 30);
  for (let i = 0; i < count; i++) {
    const shots = [];
    let tick = 0;
    for (let n = between(random, 0, 3); n > 0; n--) {
      tick += between(random, 0, 60);
      shots.push([tick, OUTCOMES[between(random, 0, 3)]]);
    }
    const samples = [];
    for (let n = random() < 0.2 ? 0 : between(random, 1, 100); n > 0; n--) samples.push(coord(), coord());
    slots.push(slot({
      points: between(random, -150, 500), rt: between(random, -1, 90), held: random() < 0.5,
      appear: between(random, 0, 120), ax: coord(), ay: coord(), shots, path: samples
    }));
  }
  const alphabet = 'AZaz09 |;,:~%é€';
  let name = '';
  for (let n = between(random, 0, 24); n > 0; n--) name += alphabet[between(random, 0, alphabet.length - 1)];
  return ghostOf(slots, { name, seed: between(random, 0, 4294967295) });
}

// Records 26 slots of 90-200 ticks: eased flicks towards the target with a little hand jitter.
function recordRealisticRun(seed, ticksPerSlot) {
  const random = rng(seed);
  const rec = Ghost.createRecorder({ name: 'PLAYER 012', seed });
  for (let i = 0; i < 26; i++) {
    const ticks = ticksPerSlot || between(random, 90, 200);
    let x = between(random, -900, 900);
    let y = between(random, -350, 350);
    let goalX = between(random, -60, 60);
    let goalY = between(random, -40, 40);
    rec.beginSlot(i);
    for (let t = 0; t < ticks; t++) {
      if (t === Math.floor(ticks / 2)) {
        goalX = between(random, -10, 10);
        goalY = between(random, -10, 10);
      }
      x += (goalX - x) * 0.12 + (random() - 0.5) * 4;
      y += (goalY - y) * 0.12 + (random() - 0.5) * 4;
      rec.sample(x, y);
    }
    rec.shot(ticks - 30, 'wild');
    rec.shot(ticks - 10, 'head');
    rec.endSlot({ points: 160, rt: 21, held: false, appear: 48, ax: x, ay: y });
  }
  return rec.finish();
}

// The checksum of the documented format, so that tests can reach the parser behind it.
function sign(body) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < body.length; i++) hash = Math.imul(hash ^ body.charCodeAt(i), 0x01000193);
  return body + '~' + (hash >>> 0).toString(16).padStart(8, '0');
}

function assertValid(g) {
  const int = (value, min, max) => assert.ok(Number.isInteger(value) && value >= min && value <= max, `bad number ${value}`);
  assert.strictEqual(g.v, 1);
  assert.strictEqual(typeof g.name, 'string');
  assert.ok(g.name.length <= 24);
  assert.ok(Number.isSafeInteger(g.seed));
  assert.ok(g.slots.length <= 64);
  assert.strictEqual(g.total, g.slots.reduce((sum, s) => sum + s.points, 0));
  for (const s of g.slots) {
    int(s.points, -1000000, 1000000);
    int(s.rt, -1, 99999);
    assert.strictEqual(typeof s.held, 'boolean');
    int(s.appear, 0, 99999);
    int(s.ax, -1600, 1600);
    int(s.ay, -1600, 1600);
    assert.ok(s.shots.length <= 256);
    for (const [tick, outcome] of s.shots) {
      int(tick, 0, 99999);
      assert.ok(OUTCOMES.includes(outcome));
    }
    assert.ok(s.path.length % 2 === 0 && s.path.length <= 4000);
    for (const value of s.path) int(value, -1600, 1600);
  }
}

test('classic script defines only HTA', () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/core/ghost.js'), 'utf8');
  const context = vm.createContext({});
  vm.runInContext(source, context);
  assert.deepStrictEqual(Object.keys(context), ['HTA']);
  assert.strictEqual(typeof context.HTA.Ghost.decode, 'function');
});

test('round trip of a hand-made ghost', () => {
  const g = handMade();
  assert.deepStrictEqual(Ghost.decode(Ghost.encode(g)), g);
});

test('round trip of 200 pseudo-random ghosts', () => {
  const random = rng(7);
  for (let i = 0; i < 200; i++) {
    const g = randomGhost(random);
    assert.deepStrictEqual(Ghost.decode(Ghost.encode(g)), g, `ghost ${i}`);
  }
});

test('round trip at the limits', () => {
  const samples = [];
  for (let i = 0; i < 2000; i++) samples.push(i % 2 ? 1600 : -1600, i % 2 ? -1600 : 1600);
  const shots = Array.from({ length: 256 }, () => [99999, 'friendly']);
  const slots = Array.from({ length: 64 }, () => slot({
    points: -1000000, rt: 99999, appear: 99999, ax: -1600, ay: 1600, shots, path: samples
  }));
  const g = ghostOf(slots, { name: 'N'.repeat(24), seed: -Number.MAX_SAFE_INTEGER });
  assert.deepStrictEqual(Ghost.decode(Ghost.encode(g)), g);
});

test('a realistic 26-slot run is under 40,000 characters', (t) => {
  for (const ticks of [0, 200]) {
    const g = recordRealisticRun(42, ticks);
    const text = Ghost.encode(g);
    t.diagnostic(`${ticks || '90-200'} ticks per slot: ${text.length} characters`);
    assert.strictEqual(g.slots.length, 26);
    assert.ok(text.length < 40000, `${text.length}`);
    assert.deepStrictEqual(Ghost.decode(text), g);
  }
});

test('recorder keeps every 2nd sample, clamps and rounds', () => {
  const rec = Ghost.createRecorder({ name: 'PLAYER 012', seed: 123 });
  rec.beginSlot(0);
  rec.sample(1.4, -1.6);
  rec.sample(100, 100);
  rec.sample(5000, -5000);
  rec.sample(100, 100);
  rec.sample(-0.2, NaN);
  rec.shot(30, 'head');
  rec.shot(31, 'nonsense');
  rec.endSlot({ points: 150, rt: 21, held: true, appear: 48, ax: 2.6, ay: -9999 });
  const g = rec.finish();
  assert.deepStrictEqual(g, ghostOf([slot({
    points: 150, rt: 21, held: true, appear: 48, ax: 3, ay: -1600,
    shots: [[30, 'head']], path: [1, -2, 1600, -1600, 0, 0]
  })]));
});

test('recorder computes the total and drops an unfinished slot', () => {
  const rec = Ghost.createRecorder({ name: 'PLAYER 012', seed: 123 });
  [150, -10].forEach((points, i) => {
    rec.beginSlot(i);
    rec.sample(i, i);
    rec.endSlot({ points, rt: -1, held: false, appear: 48, ax: 0, ay: 0 });
  });
  rec.beginSlot(2);
  rec.sample(9, 9);
  rec.shot(3, 'wild');
  const g = rec.finish();
  assert.strictEqual(g.total, 140);
  assert.strictEqual(g.slots.length, 2);
  assert.deepStrictEqual(Ghost.decode(Ghost.encode(g)), g);
});

test('recorder output is bounded and always decodes', () => {
  const rec = Ghost.createRecorder({ name: 'X'.repeat(100), seed: 1.5 });
  for (let i = 0; i < 70; i++) {
    rec.beginSlot(i);
    if (i === 0) {
      for (let t = 0; t < 5000; t++) {
        rec.sample(t, -t);
        rec.shot(t, 'wild');
      }
    }
    rec.endSlot({ points: 1 });
  }
  const g = rec.finish();
  assert.strictEqual(g.name.length, 24);
  assert.strictEqual(g.slots.length, 64);
  assert.strictEqual(g.slots[0].path.length, 4000);
  assert.strictEqual(g.slots[0].shots.length, 256);
  assert.deepStrictEqual(Ghost.decode(Ghost.encode(g)), g);
});

test('recorder ignores an out-of-order slot and finish returns a copy', () => {
  const rec = Ghost.createRecorder({ name: 'A', seed: 1 });
  rec.beginSlot(1);
  rec.sample(1, 1);
  rec.endSlot({ points: 5 });
  assert.strictEqual(rec.finish().slots.length, 0);
  rec.beginSlot(0);
  rec.sample(1, 1);
  rec.endSlot({ points: 5 });
  rec.finish().slots[0].path[0] = 99;
  assert.strictEqual(rec.finish().slots[0].path[0], 1);
});

test('player reports slots and info', () => {
  const pl = Ghost.createPlayer(handMade());
  assert.strictEqual(pl.slotCount(), 3);
  assert.deepStrictEqual(pl.info(0), { points: 150, rt: 21, held: true, appear: 48, ax: 3, ay: -5 });
  assert.strictEqual(pl.info(3), null);
  assert.strictEqual(pl.info(-1), null);
});

test('player interpolates and clamps', () => {
  const pl = Ghost.createPlayer(ghostOf([slot({ path: [0, 10, 5, 20, -5, 40] }), slot({})]));
  assert.deepStrictEqual(pl.at(0, 0), { dx: 0, dy: 10 });
  assert.deepStrictEqual(pl.at(0, 1), { dx: 2.5, dy: 15 });
  assert.deepStrictEqual(pl.at(0, 2), { dx: 5, dy: 20 });
  assert.deepStrictEqual(pl.at(0, 3), { dx: 0, dy: 30 });
  assert.deepStrictEqual(pl.at(0, 4), { dx: -5, dy: 40 });
  assert.deepStrictEqual(pl.at(0, -20), { dx: 0, dy: 10 });
  assert.deepStrictEqual(pl.at(0, 500), { dx: -5, dy: 40 });
  assert.deepStrictEqual(pl.at(1, 4), { dx: 0, dy: 0 });
  assert.deepStrictEqual(pl.at(7, 4), { dx: 0, dy: 0 });
});

test('player returns shots in a half-open window', () => {
  const shots = [[10, 'wild'], [30, 'friendly'], [50, 'body']];
  const pl = Ghost.createPlayer(ghostOf([slot({ shots })]));
  assert.deepStrictEqual(pl.shots(0, 0, 100), shots);
  assert.deepStrictEqual(pl.shots(0, 10, 30), [[10, 'wild']]);
  assert.deepStrictEqual(pl.shots(0, 11, 31), [[30, 'friendly']]);
  assert.deepStrictEqual(pl.shots(0, 50, 51), [[50, 'body']]);
  assert.deepStrictEqual(pl.shots(0, 50, 50), []);
  assert.deepStrictEqual(pl.shots(4, 0, 100), []);
});

test('decode rejects non-strings and the empty string', () => {
  const valid = Ghost.encode(handMade());
  for (const input of [undefined, null, 0, NaN, true, {}, [valid], new String(valid), '']) {
    assert.strictEqual(Ghost.decode(input), null);
  }
});

test('decode rejects every truncation and trailing text', () => {
  const text = Ghost.encode(handMade());
  for (let n = 0; n < text.length; n++) assert.strictEqual(Ghost.decode(text.slice(0, n)), null, `length ${n}`);
  assert.strictEqual(Ghost.decode(text + 'A'), null);
});

test('decode rejects a wrong version or damaged structure', () => {
  const body = Ghost.encode(handMade()).slice(0, -9);
  assert.notStrictEqual(Ghost.decode(sign(body)), null);
  assert.strictEqual(Ghost.decode(sign(body.replace('HTAG|1|', 'HTAG|2|'))), null);
  assert.strictEqual(Ghost.decode(sign(body.replace('10:', '99:'))), null);
  assert.strictEqual(Ghost.decode(sign(body.slice(0, -1))), null);
  assert.strictEqual(Ghost.decode(sign(body.replace('69h', '69x'))), null);
  assert.strictEqual(Ghost.decode(sign(body + '0,-1,0,0,0,0,,A;')), null, 'odd path');
  assert.strictEqual(Ghost.decode(sign(body + '0,-1,0,0,0,0,,Ag;')), null, 'unfinished number');
  assert.strictEqual(Ghost.decode(sign(body + '0,-1,0,0,0,0,,gggBA;')), null, 'oversized number');
  assert.strictEqual(Ghost.decode(sign(body + '0,-1,2,0,0,0,,;')), null, 'bad held');
});

test('decode rejects invalid ghosts', () => {
  const rejected = (g) => assert.strictEqual(Ghost.decode(Ghost.encode(g)), null, JSON.stringify(g).slice(0, 200));
  rejected(ghostOf(Array.from({ length: 65 }, () => slot({}))));
  rejected(ghostOf([slot({ path: new Array(4002).fill(0) })]));
  rejected(ghostOf([], { name: 'N'.repeat(25) }));
  rejected(ghostOf([slot({ points: 10 })], { total: 11 }));
  rejected(ghostOf([], { total: 1 }));
  rejected(ghostOf([], { seed: Infinity }));
  rejected(ghostOf([], { seed: 1e20 }));
  rejected(ghostOf([], { total: NaN }));
  for (const bad of [
    { points: NaN }, { points: Infinity }, { points: 1.5 }, { points: 2000000 },
    { rt: -2 }, { rt: 100000 }, { appear: -1 }, { ax: 1601 }, { ay: -1601 },
    { path: [1601, 0] }, { path: [0, -1601] },
    { shots: [[-1, 'head']] }, { shots: [[100000, 'head']] }, { shots: [[1, 'miss']] },
    { shots: Array.from({ length: 257 }, () => [1, 'wild']) }
  ]) {
    rejected(ghostOf([slot(bad)]));
  }
});

test('decode survives 500 damaged strings', () => {
  const text = Ghost.encode(handMade());
  const long = Ghost.encode(recordRealisticRun(5));
  const chars = 'ABgz019-_|;,:~hbfwx. ';
  const random = rng(99);
  let parsed = 0;
  for (let i = 0; i < 500; i++) {
    const source = i % 2 ? text : long;
    // Damage the body, then try it both with the old checksum and with a matching one.
    const signed = i % 4 >= 2;
    const target = signed ? source.slice(0, -9) : source;
    const at = between(random, 0, target.length - 1);
    const ch = chars[between(random, 0, chars.length - 1)];
    const kind = between(random, 0, 2);
    const damaged = target.slice(0, at) + (kind === 1 ? '' : ch) + target.slice(kind === 2 ? at : at + 1);
    const input = signed ? sign(damaged) : damaged;
    let result;
    assert.doesNotThrow(() => { result = Ghost.decode(input); });
    if (result !== null) {
      assertValid(result);
      parsed++;
    }
  }
  // Some re-signed strings must still parse, or the parser was never exercised.
  assert.ok(parsed > 0);
});

test('recording the same input twice gives identical strings', () => {
  assert.strictEqual(Ghost.encode(recordRealisticRun(11)), Ghost.encode(recordRealisticRun(11)));
});
