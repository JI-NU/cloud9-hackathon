const test = require('node:test');
const assert = require('node:assert');
const board = require('../src/logic/board.js');

const DAY = '2026-12-23';

test('date key uses the local date', () => {
  assert.strictEqual(board.dateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('players are numbered in order and labelled', () => {
  const storage = {};
  assert.strictEqual(board.nextPlayerNumber(storage, DAY), 1);
  assert.strictEqual(board.addResult(storage, DAY, { score: 10 }).player, 1);
  assert.strictEqual(board.addResult(storage, DAY, { score: 20 }).player, 2);
  assert.strictEqual(board.nextPlayerNumber(storage, DAY), 3);
  assert.strictEqual(board.playerLabel(17), 'PLAYER 017');
});

test('top 5 is ordered by score, earlier player first on a tie', () => {
  const storage = {};
  for (const score of [100, 500, 300, 500, 200, 400, 50]) board.addResult(storage, DAY, { score });
  const top = board.topResults(storage, DAY);
  assert.deepStrictEqual(top.map((e) => e.score), [500, 500, 400, 300, 200]);
  assert.deepStrictEqual(top.map((e) => e.player), [2, 4, 6, 3, 5]);
});

test('a long day stores only the top list and the newest player', () => {
  const storage = {};
  for (let score = 300; score > 0; score--) board.addResult(storage, DAY, { score });
  assert.strictEqual(JSON.parse(storage['clutchbeat.board3.' + DAY]).length, 6);
  assert.strictEqual(board.nextPlayerNumber(storage, DAY), 301);
  assert.deepStrictEqual(board.topResults(storage, DAY).map((e) => e.player), [1, 2, 3, 4, 5]);
});

test('a preview ranks a result without storing it', () => {
  const storage = {};
  board.addResult(storage, DAY, { score: 100 });
  const { entry, top } = board.previewResult(storage, DAY, { score: 200 });
  assert.strictEqual(entry.player, 2);
  assert.deepStrictEqual(top.map((e) => e.score), [200, 100]);
  assert.strictEqual(board.topResults(storage, DAY).length, 1);
});

test('each date has its own board', () => {
  const storage = {};
  board.addResult(storage, DAY, { score: 100 });
  assert.deepStrictEqual(board.topResults(storage, '2026-12-24'), []);
  assert.strictEqual(board.addResult(storage, '2026-12-24', { score: 5 }).player, 1);
  assert.strictEqual(board.topResults(storage, DAY).length, 1);
});

test('unreadable stored data is treated as empty', () => {
  const storage = { ['clutchbeat.board3.' + DAY]: 'not json' };
  assert.deepStrictEqual(board.topResults(storage, DAY), []);
  assert.strictEqual(board.addResult(storage, DAY, { score: 1 }).player, 1);
});
