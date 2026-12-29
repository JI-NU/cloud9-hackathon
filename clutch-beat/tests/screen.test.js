// What is on the screen during a play: the big words where and when they belong, an answer to every click.
const test = require('node:test');
const assert = require('node:assert');
const song = require('../assets/song.js');
const built = require('../src/logic/chart.js').buildChart(song);
const { appearTime, radiusOf } = require('../src/logic/play.js');
const { PUMP } = require('../src/logic/ball.js');
const { boot } = require('./fake_browser.js');

const timeOf = (beat) => song.firstBeat + beat * song.beatPeriod;

// Hits the last `count` targets before the big ball and clicks on that `clicks` times: what is there right
// before and right after each click.
function pumpUp(count, clicks) {
  const game = boot();
  game.enter();
  const before = built.notes.filter((n) => n.beat < PUMP.from);
  const waitFor = (seconds) => {
    while (game.status.time < seconds) {
      if (game.status.time < timeOf(PUMP.from)) game.pointer('pointermove', 0.02 + (Math.floor(game.now / 500) % 2) * 0.01, 0.98);
      game.frame();
    }
  };
  before.forEach((note, i) => {
    waitFor(note.time);
    if (i >= before.length - count) game.pressNote(note);
  });
  const [context] = game.heard.contexts;
  const createOscillator = context.createOscillator.bind(context);
  let voices = 0;
  context.createOscillator = () => {
    voices++;
    return createOscillator();
  };
  const out = [];
  for (let i = 0; i < clicks; i++) {
    waitFor(timeOf(PUMP.from) + 0.1 + i * 0.1);
    const old = game.words;
    voices = 0;
    game.pointer('pointerdown', 0.9, 0.4);
    const heard = voices;
    game.frame();
    out.push({ old, words: game.words, combo: game.status.combo, voices: heard });
  }
  assert.deepStrictEqual(game.errors, []);
  return out;
}

test('a full ball says so, and still answers every click', () => {
  const sizeOf = (words, text) => Math.max(0, ...words.filter((word) => word.text === text).map(({ size }) => size));
  pumpUp(3, 28).forEach(({ old, words, combo, voices }, i) => {
    const told = `click ${i + 1}`;
    const full = i + 1 >= PUMP.paid;
    assert.deepStrictEqual([sizeOf(words, 'CLICK!') > 0, sizeOf(words, 'MAX!') > 0], [!full, full], told);
    assert.strictEqual(combo, 3 + Math.min(PUMP.paid, i + 1), told);
    assert.ok(voices > 0, `${told} is heard`);
    if (full) assert.ok(sizeOf(words, 'MAX!') > sizeOf(old, 'MAX!') * 1.01, `${told} is seen`);
  });
});

test('a combo of 50 is cheered once, however long the full ball is clicked', () => {
  const seen = pumpUp(50 - PUMP.paid, 28);
  assert.deepStrictEqual([seen[18].combo, seen[19].combo, seen[27].combo], [49, 50, 50]);
  assert.ok(seen[19].voices > seen[18].voices, 'it is cheered');
  seen.slice(20).forEach(({ voices }, i) => assert.strictEqual(voices, seen[18].voices, `click ${i + 21}`));
});

// One play by the bot, for the words that come and go with the song.
test('TWO! lies on no target, FINISH! stands alone, and the results keep nobody waiting', () => {
  const game = boot({ search: '?auto=1&start=play&mute=1' });
  const { status, window } = game;
  const { fieldX, fieldY } = window.CB.render;
  const others = song.captions.map(({ text }) => text).concat('LAST SHOT');
  const seen = { 'TWO!': 0, 'FINISH!': 0 };
  while (status.state === 'play') {
    game.frame();
    const two = game.words.find(({ text }) => text === 'TWO!');
    if (two) {
      seen['TWO!']++;
      const [left, right, top, bottom] = [two.x - 0.2, two.x + 0.2, two.y - 0.05, two.y + 0.085]; // with the line under it
      for (const note of built.notes.concat(built.golds)) {
        if (note.time < status.time || appearTime(song, note) > status.time) continue;
        const [x, y] = [fieldX(note.x), fieldY(note.y)];
        const apart = Math.hypot(x - Math.min(right, Math.max(left, x)), y - Math.min(bottom, Math.max(top, y)));
        assert.ok(apart >= radiusOf(note), `TWO! is ${apart} from the target of beat ${note.beat}`);
      }
    }
    if (status.state === 'play' && game.words.some(({ text }) => text === 'FINISH!')) {
      seen['FINISH!']++;
      // the name of the section stays in its corner
      const beside = game.words.filter(({ text, y }) => others.includes(text) && y > 0.1).map(({ text }) => text);
      assert.deepStrictEqual(beside, [], `beside FINISH! at ${status.time} s`);
      assert.ok(game.bar[0].to > status.time / song.resultsAt - 0.01, 'the bar on top reaches the other side with the results');
    }
  }
  assert.strictEqual(status.state, 'results');
  assert.ok(seen['TWO!'] > 50 && seen['FINISH!'] > 150 && seen['FINISH!'] < 3.5 * 60, JSON.stringify(seen));
  assert.ok(song.resultsAt - built.notes[built.notes.length - 1].time < 4, 'seconds after the last shot');
  assert.deepStrictEqual(game.errors, []);
});
