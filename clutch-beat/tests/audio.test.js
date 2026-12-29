// What is heard: the melody follows the shots, the song and the clock stay together.
const test = require('node:test');
const assert = require('node:assert');
const { boot, FRAME_MS, CLICKS } = require('./fake_browser.js');
const song = require('../assets/song.js');
const play = require('../src/logic/play.js');
const built = require('../src/logic/chart.js').buildChart(song);

const LATENCY = 0.03; // of the fake sound card
const time = (beat) => song.firstBeat + beat * song.beatPeriod;
const start = (options) => {
  const game = boot(options);
  game.enter();
  assert.strictEqual(game.status.state, 'play');
  return game;
};
// How far the melody is open, frame by frame: [[seconds into the song as they are played, 0..1]]
function record(game, until = song.resultsAt - 0.1) {
  const [context] = game.heard.contexts;
  const [{ at }] = game.heard.starts;
  const out = [];
  while (game.status.state === 'play' && game.status.time < until) {
    game.frame();
    out.push([context.currentTime - at, game.melody]);
  }
  return out;
}

test('both halves start on the same sample, each right after its own click', () => {
  const game = start({ search: '?auto=1' });
  assert.deepStrictEqual(game.heard.starts.map((s) => s.name), ['backing', 'melody']);
  assert.strictEqual(new Set(game.heard.starts.map((s) => s.at)).size, 1);
  for (const { name, offset } of game.heard.starts) assert.ok(Math.abs(offset - CLICKS[name] - song.afterClick) < 1e-9, name);
});

test('the clock follows what is heard: evenly, never backwards, about a frame off at most', () => {
  const game = start({ search: '?auto=1' });
  const [context] = game.heard.contexts;
  const [{ at }] = game.heard.starts;
  let last = 0;
  for (let i = 0; i < 60 * 20; i++) {
    const { now } = game;
    game.frame();
    assert.ok(game.status.time >= last);
    if (i > 60) {
      const step = game.status.time - last;
      assert.ok(Math.abs(step - (game.now - now) / 1000) < 0.004, `a step of ${step} s`);
      const heard = (game.now - context.runsSince) / 1000 - at - LATENCY;
      assert.ok(Math.abs(game.status.time - heard) < 0.017, `${game.status.time} instead of ${heard}`);
    }
    last = game.status.time;
  }
});

test('whoever hits everything hears the whole melody', () => {
  const heard = record(start({ search: '?auto=1' }));
  const first = built.notes[0].time;
  for (const [seconds, open] of heard) {
    if (seconds < first - 0.02) assert.ok(open < 0.01, `open too early, at ${seconds}`);
    if (seconds > first + 0.09) assert.ok(open > 0.98, `${open} at ${seconds}`);
  }
});

test('whoever hits nothing hears the band alone', () => {
  const heard = record(start({ search: '?auto=0' }), 60);
  assert.ok(heard.length > 3000 && heard.every(([, open]) => open < 0.01));
});

test('one miss: silence from there to the next hit', () => {
  const game = start();
  const shots = built.notes.slice(0, 7);
  const missed = shots[3];
  const heard = [];
  const [context] = game.heard.contexts;
  const [{ at }] = game.heard.starts;
  for (const note of shots) {
    while (game.status.time < note.time) {
      game.frame();
      heard.push([context.currentTime - at, game.melody]);
    }
    if (note !== missed) game.pressNote(note);
  }
  assert.strictEqual(game.status.counts.miss, 1);
  assert.strictEqual(game.status.counts.perfect, 6);
  const between = (from, to) => heard.filter(([seconds]) => seconds > from && seconds < to).map(([, open]) => open);
  assert.ok(between(shots[2].time + 0.09, missed.time).every((open) => open > 0.98), 'the shot before it still sings');
  const quiet = between(missed.time + 0.25, shots[4].time);
  assert.ok(quiet.length > 15 && quiet.every((open) => open < 0.05), 'the missed one is silent');
  assert.ok(between(shots[4].time + 0.09, shots[5].time).every((open) => open > 0.98), 'the next one brings it back');
});

test('a shot that comes early opens the melody on its note, a late one when it comes', () => {
  for (const off of [-0.12, 0.12]) {
    const game = start();
    const [note] = built.notes;
    game.runUntil(() => game.status.time >= note.time + off);
    game.pressNote(note);
    assert.strictEqual(game.status.counts.good, 1);
    const [context] = game.heard.contexts;
    const [{ at }] = game.heard.starts;
    let opened = null;
    game.run(0.4);
    const { events } = game.heard.starts[1].gate.gain;
    for (const event of events) if (event.type === 'target' && event.value === 1 && opened === null) opened = event.at - at;
    const wanted = off < 0 ? note.time : note.time + off + LATENCY;
    assert.ok(Math.abs(opened - wanted) < 0.03, `${opened} instead of ${wanted}`);
    assert.ok(context.currentTime > 0);
  }
});

test('KEEP IT UP: the last shot of RUSH carries the melody to the first ball, every hit on to the next one', () => {
  const game = start();
  const heard = [];
  const [context] = game.heard.contexts;
  const [{ at }] = game.heard.starts;
  const missed = built.notes.find((n) => n.beat === 132);
  for (const note of built.notes.filter((n) => n.beat >= 114 && n.beat <= 140)) {
    while (game.status.time < note.time) {
      if (note.beat === 114) game.pointer('pointermove', 0.2 + (Math.floor(game.now / 500) % 2) * 0.1, 0.5);
      game.frame();
      heard.push([context.currentTime - at, game.melody]);
    }
    if (note !== missed) game.pressNote(note);
  }
  const between = (from, to) => heard.filter(([seconds]) => seconds > time(from) + 0.12 && seconds < time(to)).map(([, open]) => open);
  assert.ok(between(114, 132).length > 300 && between(114, 132).every((open) => open > 0.98), 'nothing is missing');
  assert.ok(between(133, 134).every((open) => open < 0.05), 'the ball that fell takes its notes along');
  assert.ok(between(134, 140).every((open) => open > 0.98));
});

test('the big ball: the melody sounds while the clicks keep coming, and the burst opens the chorus', () => {
  const game = start();
  // nobody shoots before it; a hand on the mouse keeps the run alive
  while (game.status.time < time(156)) {
    game.pointer('pointermove', 0.2 + (Math.floor(game.now / 500) % 2) * 0.1, 0.5);
    game.frame();
  }
  assert.ok(game.melody < 0.01);
  // one click every 0.3 s, anywhere
  const clicks = (count) => {
    for (let i = 0; i < count; i++) {
      game.pointer('pointerdown', 0.3 + i / 10, 0.7);
      for (let left = 18; left > 0; left--) {
        game.frame();
        if (i > 0 || left < 12) assert.ok(game.melody > 0.98, `${game.melody} at beat ${play.beatAt(song, game.status.time)}`);
      }
    }
  };
  clicks(5);
  game.run(0.4);
  assert.ok(game.melody < 0.02, 'without clicks it stops');
  clicks(3);
  assert.strictEqual(game.status.combo, 8);
  while (game.status.time < time(164)) game.frame();
  assert.strictEqual(game.status.counts.perfect, 1);
  game.run(0.1);
  while (game.status.time < time(168)) {
    game.frame();
    assert.ok(game.melody > 0.98, 'the burst carries it to the next target');
  }
  game.run(0.4);
  assert.ok(game.melody < 0.05, 'and then the shots play again');
  assert.deepStrictEqual(game.errors, []);
});

test('from the last ball to the burst the melody does not stop for anybody who keeps clicking', () => {
  // the seconds after beat 156 at which somebody clicks: slowly, and fast until the ball is full
  const people = { slow: Array.from({ length: 8 }, (_, i) => 0.35 + i * 0.38), fast: Array.from({ length: 20 }, (_, i) => 0.2 + i * 0.09) };
  for (const [who, clicks] of Object.entries(people)) {
    const game = start();
    const { COLORS } = game.window.CB.render;
    const [first] = built.notes;
    const until = (seconds) => {
      while (game.status.time < seconds) {
        game.frame();
        if (game.status.time < first.time + 0.12) continue;
        assert.ok(game.melody > 0.98, `${who}: ${game.melody} at beat ${play.beatAt(song, game.status.time)}`);
        assert.deepStrictEqual(game.bar.map(({ color }) => color), [COLORS.lime], `${who}: a mark on the bar at beat ${play.beatAt(song, game.status.time)}`);
      }
    };
    for (const note of built.notes.filter((n) => n.beat < 156)) {
      until(note.time);
      game.pressNote(note);
    }
    for (const after of clicks) {
      until(time(156) + after);
      game.pointer('pointerdown', 0.9, 0.4);
    }
    until(time(168));
    assert.strictEqual(game.status.counts.perfect, built.notes.filter((n) => n.beat <= 164).length);
    assert.deepStrictEqual(game.errors, []);
  }
});

test('the last chord rings to the end', () => {
  const game = start({ search: '?auto=1' });
  game.runUntil(() => game.status.time > time(212) + 0.2);
  while (game.status.state === 'play') {
    assert.ok(game.melody > 0.98);
    game.frame();
  }
  assert.strictEqual(game.status.state, 'results');
});

test('the next run starts the song from the top, with the melody closed', () => {
  const game = start({ search: '?auto=1' });
  game.runUntil(() => game.status.state === 'results');
  game.run(4);
  game.press(game.window.CB.screens.AGAIN);
  assert.strictEqual(game.plays, 2);
  game.run(1);
  assert.ok(game.status.time > 0.8 && game.status.time < 1.1, `${game.status.time} s`);
  assert.ok(game.melody < 0.01);
  game.runUntil(() => game.status.time > built.notes[0].time + 0.1);
  assert.ok(game.melody > 0.98);
});

test('the button waits for the song, but not forever', () => {
  const slow = boot({ loads: ['backing'] });
  const { START } = slow.window.CB.screens;
  slow.run(1);
  slow.press(START);
  assert.strictEqual(slow.status.state, 'attract');
  assert.ok(slow.texts.has('LOADING') && !slow.texts.has('CLICK TO PLAY'));
  slow.deliver('melody');
  slow.frame();
  assert.ok(slow.texts.has('CLICK TO PLAY'));
  slow.enter();
  assert.deepStrictEqual([slow.status.state, slow.plays], ['play', 1]);

  // a file that is missing, or never comes: the game is played in silence
  for (const wait of [false, true]) {
    const game = boot({ loads: ['backing'] });
    if (!wait) game.deliver('melody', false);
    game.run(wait ? 21 : 0.1);
    game.enter();
    game.run(5);
    assert.deepStrictEqual([game.status.state, game.plays], ['play', 0]);
    assert.ok(Math.abs(game.status.time - 5) < 0.05);
    assert.deepStrictEqual(game.errors, []);
  }
});

test('mute loads nothing', () => {
  const game = boot({ search: '?mute=1&auto=1' });
  assert.deepStrictEqual(game.requested, []);
  game.enter();
  game.run(5);
  assert.strictEqual(game.heard.contexts.length, 0);
  assert.ok(Math.abs(game.status.time - 5) < 0.05);
});

test('leaving a run fades the song out and lets go of it', () => {
  const game = start();
  game.run(12.2);
  assert.strictEqual(game.status.state, 'attract');
  const [context] = game.heard.contexts;
  for (const { stopped } of game.heard.starts) assert.ok(stopped > context.currentTime - 1 && stopped < context.currentTime + 0.5);
  assert.ok(FRAME_MS > 0);
});

test('gold hit after the target that follows it takes nothing away from the melody', () => {
  const all = built.notes.concat(built.golds).sort((a, b) => a.time - b.time);
  for (const level of [1, 2, 3]) {
    const gold = built.golds.find((g) => g.level === level && g.beat > 70);
    const next = built.notes.find((n) => n.time > gold.time);
    const game = start();
    const press = (note, at) => {
      game.runUntil(() => game.status.time >= at);
      const { score } = game.status;
      game.pressNote(note);
      assert.ok(game.status.score > score, `beat ${note.beat} is hit`);
    };
    all.filter((n) => n.time < gold.time).forEach((n) => press(n, n.time));
    const late = Math.min(0.27, next.time - gold.time + 0.1);
    press(next, gold.time + late - 0.05);
    press(gold, gold.time + late);
    const following = built.notes[built.notes.indexOf(next) + 1];
    while (game.status.time < following.time) {
      game.frame();
      if (game.status.time > next.time + 0.12) assert.ok(game.melody > 0.98, `level ${level}: ${game.melody} at ${game.status.time - next.time} s after the target`);
    }
  }
});
