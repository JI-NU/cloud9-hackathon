const test = require('node:test');
const assert = require('node:assert');
const song = require('../assets/song.js');
const shape = require('../src/logic/shape.js');
const judge = require('../src/logic/judge.js');
const chart = require('../src/logic/chart.js');
const play = require('../src/logic/play.js');

const built = chart.buildChart(song);
const { notes, golds } = built;
const EMPTY = { x: 0.01, y: 0.01 };

function collect(run, time) {
  const events = [];
  play.update(run, time, (e) => events.push(e));
  return events;
}

test('the bot reaches maxScore even in one giant step', () => {
  const run = play.createRun(song, built, { botRate: 1 });
  play.update(run, song.duration);
  assert.strictEqual(run.tally.score, built.maxScore);
  assert.strictEqual(run.tally.counts.MISS, 0);
  assert.strictEqual(run.tally.gold, golds.length);
  assert.strictEqual(run.tally.maxCombo, notes.length + golds.length + 20);
});

test('the bot result does not depend on the frame rate', () => {
  const smooth = play.createRun(song, built, { botRate: 0.7 });
  for (let t = 0; t <= song.duration; t += 1 / 60) play.update(smooth, t);
  const jumpy = play.createRun(song, built, { botRate: 0.7 });
  play.update(jumpy, song.duration);
  assert.deepStrictEqual(smooth.tally, jumpy.tally);
});

test('a partial bot hits exactly that share, the same notes every time', () => {
  const run = play.createRun(song, built, { botRate: 0.7 });
  play.update(run, song.duration);
  const right = Math.round(0.7 * notes.length);
  assert.strictEqual(run.plan.notes.filter(Boolean).length, right);
  assert.deepStrictEqual(run.tally.counts, { PERFECT: right, GOOD: 0, MISS: notes.length - right });
  assert.deepStrictEqual(run.results.map((result) => result === 'PERFECT'), run.plan.notes);
  assert.deepStrictEqual(play.botPlan(built, 0.7), run.plan);
});

test('a bot that is to burst the big ball pumps it up, any other leaves it alone', () => {
  const pop = notes.findIndex((n) => n.kind === 'pop');
  for (let botSeed = 1; botSeed <= 30; botSeed++) {
    const run = play.createRun(song, built, { botRate: 0.5, botSeed });
    play.update(run, song.duration);
    assert.deepStrictEqual([run.pumps.length, run.results[pop]], run.plan.notes[pop] ? [10, 'PERFECT'] : [0, 'MISS']);
  }
});

test('a click is judged against the note it lands on', () => {
  const run = play.createRun(song, built);
  const [first, second] = notes;
  assert.strictEqual(play.click(run, first, first.time - 0.5).type, 'early');
  assert.strictEqual(play.click(run, EMPTY, first.time), null);
  assert.strictEqual(play.click(run, first, first.time + 0.02).result, 'PERFECT');
  assert.strictEqual(play.click(run, first, first.time + 0.03), null, 'a note is hit once');
  assert.strictEqual(play.click(run, second, second.time - 0.3).result, 'GOOD');
  assert.strictEqual(run.tally.score, 450);
});

test('a click just outside the edge still counts', () => {
  const [first] = notes;
  const at = (reach) => ({ x: first.x + (reach * play.radiusOf(first)) / (16 / 9), y: first.y });
  assert.strictEqual(play.click(play.createRun(song, built), at(1.14), first.time).result, 'PERFECT');
  assert.strictEqual(play.click(play.createRun(song, built), at(1.17), first.time), null);
});

test('a note that has not appeared yet cannot be clicked', () => {
  const run = play.createRun(song, built);
  assert.strictEqual(play.click(run, notes[0], play.appearTime(song, notes[0]) - 0.01), null);
});

test('a note expires only after the GOOD window', () => {
  const run = play.createRun(song, built);
  const [first] = notes;
  assert.deepStrictEqual(collect(run, first.time + judge.WINDOWS.GOOD), []);
  const events = collect(run, first.time + judge.WINDOWS.GOOD + 0.001);
  assert.deepStrictEqual(events.map((e) => [e.type, e.note.id]), [['miss', 0]]);
  assert.strictEqual(run.results[0], 'MISS');
  assert.strictEqual(run.next, 1);
});

test('burst members only count in numbered order', () => {
  const run = play.createRun(song, built);
  const [one, two] = notes.filter((n) => n.kind === 'burst');
  play.update(run, one.time - 0.2);
  assert.deepStrictEqual(play.click(run, two, one.time), { type: 'early', note: two, wrongNumber: true, ball: null });
  assert.strictEqual(play.click(run, one, one.time).result, 'PERFECT');
  assert.strictEqual(play.click(run, two, two.time).result, 'PERFECT');
});

// Plays every target up to `until` on its beat, except those of `leave`. The big ball gets 20 clicks.
function playUntil(run, until, leave = []) {
  for (const target of notes.concat(golds).sort((a, b) => a.time - b.time)) {
    if (target.time >= until) break;
    if (target.kind === 'pop') {
      for (let beat = 156; beat < 164; beat += 0.4) play.click(run, EMPTY, chart.beatTime(song, beat));
    }
    play.update(run, target.time);
    if (!leave.includes(target)) play.click(run, target, target.time);
  }
  play.update(run, until);
}
const came = (run) => golds.filter((gold) => run.goldResults[gold.id] !== 'SKIP' && gold.id < run.goldUp);

test('gold is for those who hit: a miss on every sixth target keeps it away', () => {
  const run = play.createRun(song, built);
  playUntil(run, song.duration, notes.filter((n) => n.id % 6 === 5));
  assert.deepStrictEqual(came(run), []);
  assert.strictEqual(run.tally.gold, 0);
  assert.ok(judge.accuracy(run.tally.counts) > 0.8);
});

test('whoever hits everything gets it all, level after level', () => {
  const run = play.createRun(song, built);
  playUntil(run, song.duration);
  assert.strictEqual(run.tally.gold, golds.length);
  assert.ok(golds.findIndex((g) => g.level === 1) < golds.findIndex((g) => g.level === 2));
  assert.ok(golds.findIndex((g) => g.level === 2) < golds.findIndex((g) => g.level === 3));
});

test('gold that gets away costs nothing and does not come back at once', () => {
  const run = play.createRun(song, built);
  const [first, second] = golds;
  playUntil(run, first.time + judge.WINDOWS.GOOD, [first]);
  const { score, combo } = run.tally;
  const events = collect(run, first.time + judge.WINDOWS.GOOD + 0.001);
  assert.deepStrictEqual(events.map((e) => [e.type, e.note, e.lost]), [['miss', first, 0]]);
  assert.deepStrictEqual([run.tally.score, run.tally.combo], [score, combo]);
  play.update(run, second.time);
  assert.strictEqual(run.goldResults[second.id], 'SKIP');
});

test('a click on gold is no click at the target next to it', () => {
  const run = play.createRun(song, built);
  const [gold] = golds;
  playUntil(run, gold.time - 0.05);
  const event = play.click(run, gold, gold.time - 0.05);
  assert.deepStrictEqual([event.type, event.note, event.points], ['hit', gold, 300 * judge.multiplier(run.tally.combo)]);
  assert.strictEqual(run.results.filter(Boolean).length, notes.filter((n) => n.time < gold.time).length);
});

test('the bot cursor is on each target on its beat, and on the big ball while it pumps', () => {
  const run = play.createRun(song, built, { botRate: 1 });
  const out = { x: 0, y: 0 };
  for (const n of notes.concat(golds).sort((a, b) => a.time - b.time)) {
    play.update(run, n.time);
    assert.ok(play.contains(n, play.ghostCursor(run, n.time, out)), `${n.kind} at beat ${n.beat}`);
  }
  for (const time of run.pumps) assert.ok(shape.distance(play.ghostCursor(run, time, out), shape.MIDDLE) < 0.1);
});

test('section lookup by beat', () => {
  assert.strictEqual(play.sectionAt(song, -3).id, 'ready');
  assert.strictEqual(play.sectionAt(song, 116).id, 'ball');
  assert.strictEqual(play.sectionAt(song, 230).id, 'last');
});
