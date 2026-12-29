const test = require('node:test');
const assert = require('node:assert');
const judge = require('../src/logic/judge.js');

const note = { value: 300, kind: 'tap' };
const gold = { value: 300, kind: 'gold', level: 1 };
const pump = { value: 100, kind: 'pump' };
const after = (state, what, result, times = 1) => {
  let next = state;
  for (let i = 0; i < times; i++) next = judge.applyResult(next, what, result);
  return next;
};

test('judgement window edges: early counts longer than late', () => {
  const cases = [
    [0, 'PERFECT'], [0.1, 'PERFECT'], [-0.1, 'PERFECT'],
    [0.1001, 'GOOD'], [-0.1001, 'GOOD'], [0.3, 'GOOD'], [-0.4, 'GOOD'],
    [0.3001, 'MISS'], [-0.4001, 'EARLY']
  ];
  for (const [dt, expected] of cases) assert.strictEqual(judge.judgeTap(dt), expected, `dt ${dt}`);
  assert.strictEqual(judge.judgeTap(10.1 - 10), 'PERFECT');
});

test('multiplier steps every 10 combo and caps at 2.0', () => {
  assert.strictEqual(judge.multiplier(9), 1);
  assert.strictEqual(judge.multiplier(10), 1.1);
  assert.strictEqual(judge.multiplier(99), 1.9);
  assert.strictEqual(judge.multiplier(100), 2);
  assert.strictEqual(judge.multiplier(500), 2);
});

test('reducer scores, counts and resets combo', () => {
  let state = after(judge.initialState(), note, 'PERFECT', 9);
  assert.strictEqual(state.score, 2700);
  state = after(state, note, 'GOOD');
  assert.strictEqual(state.score, 2865, 'half the value, with the multiplier of the tenth hit');
  const before = state;
  state = after(state, note, 'MISS');
  assert.strictEqual(state.score, 2865);
  assert.strictEqual(state.combo, 0);
  assert.strictEqual(state.maxCombo, 10);
  assert.deepStrictEqual(state.counts, { PERFECT: 9, GOOD: 1, MISS: 1 });
  assert.strictEqual(before.combo, 10);
  assert.strictEqual(judge.applyResult(state, note, 'EARLY'), state);
});

test('LAST SHOT is worth 1500 or 750', () => {
  const last = { value: 1500, kind: 'last' };
  assert.strictEqual(judge.applyResult(judge.initialState(), last, 'PERFECT').score, 1500);
  assert.strictEqual(judge.applyResult(judge.initialState(), last, 'GOOD').score, 750);
});

test('gold only adds: missing it costs neither points nor combo nor accuracy', () => {
  const hot = after(judge.initialState(), note, 'PERFECT', 8);
  const taken = after(hot, gold, 'PERFECT');
  assert.strictEqual(taken.score, hot.score + 300);
  assert.strictEqual(taken.combo, 9);
  assert.strictEqual(taken.gold, 1);
  assert.deepStrictEqual(taken.counts, hot.counts);
  const lost = after(hot, gold, 'MISS');
  assert.deepStrictEqual({ ...lost, heat: hot.heat, ignored: 0 }, hot);
});

test('gold that gets away stays away for some targets, a miss cools down completely', () => {
  const [first] = judge.HEAT.levels;
  const hot = after(judge.initialState(), note, 'PERFECT', 30);
  assert.ok(hot.heat >= judge.HEAT.levels[2]);
  assert.ok(after(hot, { ...gold, level: 3 }, 'MISS').heat < judge.HEAT.levels[2]);
  assert.ok(after(hot, { ...gold, level: 3 }, 'MISS').heat >= judge.HEAT.levels[1], 'only one level lower');
  const lost = after(hot, gold, 'MISS');
  assert.ok(lost.heat < first && after(lost, note, 'PERFECT', 3).heat >= first);
  const cold = after(hot, note, 'MISS');
  assert.ok(after(cold, note, 'PERFECT', 5).heat < first && after(cold, note, 'PERFECT', 6).heat >= first);
  assert.strictEqual(after(hot, pump, 'PERFECT').heat, hot.heat, 'the clicks on the big ball have nothing to do with it');
});

test('the balls and the burst do not heat up, but a ball that is missed cools down like every miss', () => {
  const warm = after(judge.initialState(), note, 'PERFECT', 12);
  for (const kind of ['ball', 'pop']) {
    const easy = { ...note, kind };
    for (const result of ['PERFECT', 'GOOD']) assert.strictEqual(after(warm, easy, result, 15).heat, warm.heat);
    assert.strictEqual(after(warm, easy, 'MISS').heat, after(warm, note, 'MISS').heat);
  }
});

test('whoever leaves the gold alone sees less and less of it, until one is hit', () => {
  const [first] = judge.HEAT.levels;
  // perfect hits until gold comes again
  const pause = (state) => {
    let hits = 0;
    for (let s = state; s.heat < first; s = after(s, note, 'PERFECT')) hits++;
    return hits;
  };
  let state = after(judge.initialState(), note, 'PERFECT', 20);
  const pauses = [];
  for (let i = 0; i < 4; i++) {
    state = after(state, gold, 'MISS');
    pauses.push(pause(state));
    state = after(state, note, 'PERFECT', pause(state));
  }
  assert.deepStrictEqual(pauses, [3, 6, 8, 8]);
  assert.strictEqual(pause(after(after(state, gold, 'GOOD'), gold, 'MISS')), 3);
});

test('what the player sees of the heat ends with a real miss only', () => {
  const warm = after(judge.initialState(), note, 'PERFECT', 7);
  assert.strictEqual(warm.golden, false);
  const golden = after(warm, note, 'PERFECT');
  assert.strictEqual(golden.golden, true);
  assert.strictEqual(after(golden, gold, 'MISS', 3).golden, true, 'gold left alone');
  const cold = after(golden, note, 'MISS');
  assert.strictEqual(cold.golden, false);
  assert.deepStrictEqual([5, 6].map((hits) => after(cold, note, 'PERFECT', hits).golden), [false, true]);
});

test('a click on the big ball makes score and combo, but it is no shot', () => {
  const state = after(judge.initialState(), pump, 'PERFECT', 12);
  assert.strictEqual(state.score, 900 + 3 * 110);
  assert.deepStrictEqual([state.combo, state.maxCombo, state.heat], [12, 12, 0]);
  assert.deepStrictEqual(state.counts, { PERFECT: 0, GOOD: 0, MISS: 0 });
});

test('accuracy counts a GOOD as half', () => {
  assert.strictEqual(judge.accuracy({ PERFECT: 1, GOOD: 4, MISS: 1 }), 3 / 6);
  assert.strictEqual(judge.accuracy({ PERFECT: 0, GOOD: 0, MISS: 0 }), 0);
});

test('rank thresholds and lines', () => {
  const cases = [[1, 'S'], [0.93, 'S'], [0.929, 'A'], [0.78, 'A'], [0.779, 'B'], [0.62, 'B'], [0.619, 'C'], [0.42, 'C'], [0.419, 'D'], [0, 'D']];
  for (const [accuracy, rank] of cases) assert.strictEqual(judge.rankFor(accuracy), rank, `accuracy ${accuracy}`);
  assert.strictEqual(judge.rankFor(judge.accuracy({ PERFECT: 0, GOOD: 91, MISS: 0 })), 'C', 'hitting everything too early is not enough');
  assert.deepStrictEqual(judge.RANK_LINES, {
    S: 'ON FIRE', A: 'CLUTCH', B: 'SOLID', C: 'WARMING UP', D: 'GG, GO NEXT'
  });
  assert.strictEqual(judge.rankLine('S', { PERFECT: 90, GOOD: 1, MISS: 0 }), 'FLAWLESS');
  assert.strictEqual(judge.rankLine('S', { PERFECT: 90, GOOD: 0, MISS: 1 }), 'ON FIRE');
  assert.strictEqual(judge.rankLine('A', { PERFECT: 60, GOOD: 32, MISS: 0 }), 'CLUTCH');
});
