// Simulated booth visitors: bot runs at several hit rates, each with several miss patterns.
const test = require('node:test');
const assert = require('node:assert');
const song = require('../assets/song.js');
const judge = require('../src/logic/judge.js');
const chart = require('../src/logic/chart.js');
const play = require('../src/logic/play.js');

const built = chart.buildChart(song);
const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1);

function rankOf(botRate, botSeed) {
  const run = play.createRun(song, built, { botRate, botSeed });
  play.update(run, song.duration);
  return judge.rankFor(judge.accuracy(run.tally.counts));
}

test('hit rates land on the intended ranks', () => {
  const expected = [[0.25, ['D']], [0.55, ['C', 'B']], [0.7, ['B', 'A', 'C']], [0.86, ['A', 'S']], [0.99, ['S']]];
  for (const [rate, ranks] of expected) {
    const got = SEEDS.map((seed) => rankOf(rate, seed));
    for (const rank of got) assert.ok(ranks.includes(rank), `hit rate ${rate}: rank ${rank}`);
    assert.ok(got.filter((rank) => rank === ranks[0]).length > SEEDS.length * 0.7, `hit rate ${rate}: ${got.join('')}`);
  }
  assert.strictEqual(rankOf(1, 1), 'S');
});
