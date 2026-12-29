'use strict';

const test = require('node:test');
const assert = require('node:assert');

const Site = require('../js/core/site.js');
const Ghost = require('../js/core/ghost.js');
const Duel = require('../js/core/duel.js');
const Bot = require('../js/core/bot.js');
const Rng = require('../js/core/rng.js');
require('../assets/default_ghost.js');

const RANKS = ['D', 'C', 'B', 'A', 'S'];
const SEEDS = Array.from({ length: 20 }, (_, i) => 1000 + 37 * i);
const OTHER_SEEDS = Array.from({ length: 30 }, (_, i) => 5000 + 101 * i);

// A player who does everything a person could do and a bot does not: throws the crosshair
// around every tick, fires on the first or last ticks a target can be hit, clips the very edge of
// the head or body, and wastes shots while waiting.
function edgeInput(seed) {
  const rng = Rng.create(seed);
  let plan = null, planned = -1;

  function makePlan(s) {
    const live = [];
    for (let t = 0; t < s.expose; t++) if (Site.headAt(s, t).live) live.push(t);
    const pick = rng.next();
    const ta = pick < 0.3 ? live[rng.int(0, 2)] : pick < 0.6 ? live[live.length - 1 - rng.int(0, 2)] : rng.pick(live);
    const head = Site.headAt(s, ta), body = Site.spots[s.spot].body && rng.next() < 0.3;
    let x, y;
    do {
      if (body) {
        x = head.x + (rng.next() < 0.5 ? -1 : 1) * (35 + rng.next() * 3);
        y = head.y + 36 + rng.next() * (Site.FLOOR - head.y - 36);
      } else {
        const a = rng.next() * 2 * Math.PI, r = 31 + rng.next() * 3;
        x = head.x + Math.cos(a) * r;
        y = head.y + Math.sin(a) * r;
      }
    } while (!Site.hitZone(s, head, Math.round(x), Math.round(y)));
    return {
      fireAt: s.kind === 'friendly' ? (rng.next() < 0.5 ? ta : -1) : (rng.next() < 0.9 ? ta : -1),
      x, y,
      wild: rng.next() < 0.5 ? rng.int(0, s.cue - 16) : -1,
      late: rng.next() < 0.3 ? s.cue + s.expose + rng.int(0, s.gap - 1) : -1
    };
  }

  return function (d) {
    const c = d.cur;
    const nothing = { x: rng.int(0, Site.W), y: rng.int(0, Site.H), fire: false };
    // The slot that starts on this tick is not in d.cur yet: nothing to do until the next one.
    if (!c || d.tick >= c.slot.end) return nothing;
    const s = c.slot, ts = d.tick - s.start;
    if (planned !== s.index) { plan = makePlan(s); planned = s.index; }
    if (ts - s.cue === plan.fireAt) return { x: plan.x, y: plan.y, fire: true };
    if (ts === plan.wild || ts === plan.late) return { x: 800, y: 40, fire: true };
    return nothing;
  };
}

function record(seed, input) {
  const rec = Ghost.createRecorder({ name: 'PLAYER 001', seed });
  const d = Duel.create({ seed, recorder: rec });
  while (!d.done) d.step(input(d));
  const g = Ghost.decode(Ghost.encode(d.result.recording));
  assert.ok(g, 'the recording survives encode and decode');
  assert.strictEqual(g.total, d.you.total);
  assert.strictEqual(g.slots.length, 26);
  return g;
}

function recordBot(opt) {
  const bot = Bot.create(opt);
  return record(opt.seed, bot.input);
}

function replay(g, seed) {
  const d = Duel.create({ seed, ghost: Ghost.createPlayer(g) });
  const shots = [];
  while (!d.done) {
    d.step({ x: 800, y: 40, fire: false });
    for (const e of d.events) {
      if (e.type === 'ghostShot') shots.push(Object.assign({ ta: d.tick - 1 - e.slot.appear }, e));
    }
  }
  return { d, shots };
}

function checkReplay(g, seed) {
  const { d, shots } = replay(g, seed);
  assert.strictEqual(d.ghost.total, g.total, `seed ${seed}: total`);
  assert.strictEqual(d.result.ghost, g.total);
  assert.deepStrictEqual(d.ghost.points, g.slots.map((s) => s.points), `seed ${seed}: points per slot`);
  for (let i = 0; i < g.slots.length; i++) {
    assert.deepStrictEqual(
      shots.filter((e) => e.slot.index === i).map((e) => e.outcome),
      g.slots[i].shots.map((shot) => shot[1]),
      `seed ${seed} slot ${i}: every recorded shot is shown`);
  }
  for (const e of shots) {
    if (e.outcome === 'wild') continue;
    const s = e.slot, where = `seed ${seed} slot ${s.index} (${Site.spots[s.spot].id}, ${s.kind}), tick ${e.ta} after appear`;
    const head = Site.headAt(s, e.ta);
    assert.ok(e.ta >= 0 && e.ta < s.expose && head.live, `${where}: the target is exposed`);
    const zone = Site.hitZone(s, head, e.x, e.y);
    const claim = `${where}: claims ${e.outcome}, crosshair (${e.x}, ${e.y}), head (${head.x}, ${head.y})`;
    if (e.outcome === 'friendly') assert.ok(s.kind === 'friendly' && zone !== null, claim);
    else assert.strictEqual(zone, e.outcome, claim);
  }
  return shots.filter((e) => e.outcome !== 'wild').length;
}

const RECORDERS = [
  ['perfect bot', () => recordBot({ seed: 11, skill: 1 })],
  ['house bot', () => recordBot({ seed: 11, skill: 1, persona: 'house' })],
  ['skill 0.5 bot', () => recordBot({ seed: 21, skill: 0.5 })],
  ['skill 0.85 bot', () => recordBot({ seed: 31, skill: 0.85 })],
  ['edge player A', () => record(41, edgeInput(1))],
  ['edge player B', () => record(42, edgeInput(2))],
  ['edge player C', () => record(43, edgeInput(3))],
  ['edge player D', () => record(44, edgeInput(4))]
];

for (const [name, make] of RECORDERS) {
  test(`the ghost of a ${name} is truthful on 30 other layouts`, (t) => {
    const g = make();
    let scoring = 0;
    for (const seed of OTHER_SEEDS) scoring += checkReplay(g, seed);
    assert.strictEqual(scoring, OTHER_SEEDS.length * g.slots.reduce((n, s) => n + s.shots.filter((x) => x[1] !== 'wild').length, 0));
    t.diagnostic(`${g.total} points, ${scoring} scoring ghost shots checked`);
  });
}

test('the edge player really reaches the hard cases', () => {
  const g = record(41, edgeInput(1));
  const outcomes = g.slots.flatMap((s) => s.shots.map((x) => x[1]));
  for (const outcome of ['head', 'body', 'friendly', 'wild']) assert.ok(outcomes.includes(outcome), outcome);
  assert.ok(g.slots.some((s) => s.rt >= 0 && s.rt < Site.SLIDE), 'a hit while the target slides out');
  assert.ok(g.slots.some((s) => s.rt > 45 - Site.SLIDE), 'a late hit');
});

test('rank simulation: better players do not get worse ranks', (t) => {
  const skills = [0.5, 0.7, 0.85, 0.97, 1];
  const medians = [];
  t.diagnostic('skill     | score min / median / max | D  C  B  A  S | median rank');
  for (const skill of skills) {
    const results = SEEDS.map((seed) => Bot.run(Duel, { seed, skill }).result);
    const scores = results.map((r) => r.you).sort((a, b) => a - b);
    const ranks = results.map((r) => RANKS.indexOf(r.rank)).sort((a, b) => a - b);
    const median = ranks[Math.floor((ranks.length - 1) / 2)];
    medians.push(median);
    const counts = RANKS.map((_, i) => String(ranks.filter((r) => r === i).length).padStart(2)).join(' ');
    const score = [scores[0], (scores[9] + scores[10]) / 2, scores[19]].map((v) => String(v).padStart(5)).join(' / ');
    t.diagnostic(`${(skill === 1 ? 'perfect' : skill.toFixed(2)).padEnd(9)} | ${score.padEnd(24)} | ${counts} | ${RANKS[median]}`);
    if (skill === 1) for (const r of results) assert.strictEqual(r.rank, 'S');
  }
  for (let i = 1; i < medians.length; i++) assert.ok(medians[i] >= medians[i - 1], `skill ${skills[i]} is ranked below ${skills[i - 1]}`);
});

test('rank simulation: no input at all is D with a non-negative total', (t) => {
  for (const seed of SEEDS) {
    const d = Duel.create({ seed });
    while (!d.done) d.step({ x: 800, y: 450, fire: false });
    assert.strictEqual(d.result.rank, 'D');
    assert.ok(d.result.you >= 0);
    if (seed === SEEDS[0]) t.diagnostic(`no input: ${d.result.you} of ${d.result.max} points`);
  }
});

test('the house ghost decodes and has 26 slots', () => {
  const g = Ghost.decode(globalThis.HTA.DEFAULT_GHOST);
  assert.ok(g);
  assert.strictEqual(g.slots.length, 26);
  assert.strictEqual(g.name, 'THE HOUSE');
});

test('the house ghost is what tools/make_default_ghost.js 11 builds today', () => {
  const rec = Ghost.createRecorder({ name: 'THE HOUSE', seed: 11 });
  Bot.run(Duel, { seed: 11, persona: 'house', skill: 1, recorder: rec });
  assert.strictEqual(globalThis.HTA.DEFAULT_GHOST, Ghost.encode(rec.finish()), 'run: node tools/make_default_ghost.js 11');
});

test('the house ghost is truthful on 30 other layouts', () => {
  const g = Ghost.decode(globalThis.HTA.DEFAULT_GHOST);
  for (const seed of OTHER_SEEDS) checkReplay(g, seed);
});

test('the house ghost loses to a perfect bot and beats a skill 0.5 bot on most seeds', (t) => {
  const g = Ghost.decode(globalThis.HTA.DEFAULT_GHOST);
  let beatsHalf = 0;
  for (const seed of SEEDS) {
    const perfect = Bot.run(Duel, { seed, skill: 1, ghost: Ghost.createPlayer(g) }).result;
    assert.ok(perfect.win, `seed ${seed}: perfect ${perfect.you} vs house ${perfect.ghost}`);
    const half = Bot.run(Duel, { seed, skill: 0.5, ghost: Ghost.createPlayer(g) }).result;
    if (half.ghost > half.you) beatsHalf++;
  }
  t.diagnostic(`house ${g.total} points; beats the skill 0.5 bot on ${beatsHalf} of ${SEEDS.length} seeds`);
  assert.ok(beatsHalf > SEEDS.length / 2);
});
