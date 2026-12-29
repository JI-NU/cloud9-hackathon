// Whole games in a browser made of nothing (fake_browser.js).
const test = require('node:test');
const assert = require('node:assert');
const song = require('../assets/song.js');
const built = require('../src/logic/chart.js').buildChart(song);
const { botPlan } = require('../src/logic/play.js');
const { PUMP } = require('../src/logic/ball.js');

const { boot } = require('./fake_browser.js');

const SHOTS = built.notes.length;
const EVERYTHING = SHOTS + PUMP.paid + built.golds.length;
const timeOf = (beat) => song.firstBeat + beat * song.beatPeriod;

const boardsIn = (storage) => Object.values(storage).map((text) => JSON.parse(text));
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('auto=1: ATTRACT -> PLAY -> RESULTS -> ATTRACT with a perfect score', () => {
  const storage = {};
  const game = boot({ search: '?auto=1', storage });
  const { status } = game;
  const { START } = game.window.CB.screens;

  assert.strictEqual(status.state, 'attract');
  game.run(20);
  assert.strictEqual(status.state, 'attract', 'the demo does not start a play by itself');
  assert.strictEqual(status.score, 0, 'demo hits are not the score');
  assert.strictEqual(game.plays, 0, 'no music before the first gesture');

  game.enter();
  assert.strictEqual(status.state, 'play');
  assert.strictEqual(game.plays, 1);

  // no pointer activity at all: the bot must not be abandoned
  const played = game.runUntil(() => status.state !== 'play');
  assert.strictEqual(status.state, 'results');
  assert.ok(played >= song.resultsAt - 0.1 && played <= song.resultsAt + 0.2, `play took ${played} s`);
  assert.strictEqual(status.score, built.maxScore);
  assert.strictEqual(status.rank, 'S');
  assert.strictEqual(status.maxCombo, EVERYTHING);
  assert.strictEqual(status.gold, built.golds.length);
  // the vm realm has its own Object prototype
  assert.strictEqual(JSON.stringify(status.counts), JSON.stringify({ perfect: SHOTS, good: 0, miss: 0 }));

  game.run(19.9);
  assert.strictEqual(status.state, 'results');
  game.run(0.2);
  assert.strictEqual(status.state, 'attract');
  assert.strictEqual(status.score, 0);
  assert.strictEqual(status.rank, null);
  assert.deepStrictEqual(boardsIn(storage), [], 'bot runs stay off the leaderboard');

  for (const text of ['CLUTCH BEAT', 'CLICK TO PLAY', "TODAY'S BEST", 'WARM-UP', 'RUSH', 'KEEP IT UP!', 'TWO!', 'CLICK!', '+200', '+1200',
    'CLUTCH x2', 'LAST SHOT', 'FINISH!', 'PERFECT', 'WAIT', 'CLICK', 'BONUS', '+330', '4', 'x5', '100', 'PLAYER 001', 'FLAWLESS', 'PLAY AGAIN', 'EVERY HIT YOU LANDED DREW THIS',
    'HIT THE TARGETS ON THE BEAT  \u00b7  90 SECONDS  \u00b7  MOUSE ONLY', ...song.captions.map((caption) => caption.text)]) {
    assert.ok(game.texts.has(text), `"${text}" was drawn`);
  }
  assert.ok(![...game.texts].some((text) => text.includes('MISSING')), 'a perfect run has no gaps');
  assert.ok(![...game.texts].some((text) => text.includes('STILL THERE')));
  assert.deepStrictEqual(game.errors, []);
});

test('a run with no input is abandoned after 12 s and not saved', () => {
  const storage = {};
  const game = boot({ storage });
  game.enter();
  game.run(6.9);
  const asked = () => [...game.texts].filter((text) => text.startsWith('STILL THERE?')).map((text) => Number(text.slice(-1)));
  assert.deepStrictEqual(asked(), []);
  game.run(5);
  assert.deepStrictEqual(asked(), [5, 4, 3, 2, 1]);
  assert.strictEqual(game.status.state, 'play');
  assert.ok(game.status.counts.miss > 0);
  assert.ok(game.texts.has('MISS'));
  game.run(0.2);
  assert.strictEqual(game.status.state, 'attract');
  assert.strictEqual(game.status.score, 0);
  assert.ok(game.heard.starts.every((start) => start.stopped !== null), 'music stopped');
  assert.deepStrictEqual(boardsIn(storage), []);
  assert.deepStrictEqual(game.errors, []);
});

test('KEEP IT UP by itself: with every hit, with some, and without one', () => {
  for (const [rate, drawn, not] of [[1, ['TWO!', 'CLICK!', '+1200'], ['PFFFFT', 'MISS']], [0.6, ['TWO!', 'CLICK!', 'MISS'], []], [0, ['TWO!', 'CLICK!', 'PFFFFT', 'MISS'], ['+1200', 'PERFECT']]]) {
    const game = boot({ search: `?auto=${rate}&start=play` });
    game.runUntil(() => game.status.time >= timeOf(115));
    game.texts.clear();
    game.runUntil(() => game.status.time >= timeOf(163.9));
    assert.ok(game.texts.has('KEEP IT UP!'));
    assert.ok(!game.texts.has('CLUTCH x2'), 'that comes with the burst, not before');
    game.runUntil(() => game.status.time >= timeOf(165.5));
    assert.ok(game.texts.has('CLUTCH x2'));
    for (const text of drawn) assert.ok(game.texts.has(text), `"${text}" at ${rate}`);
    for (const text of not) assert.ok(!game.texts.has(text), `"${text}" at ${rate}`);
    game.run(4);
    assert.deepStrictEqual(game.errors, []);
  }
});

test('a hand on the mouse plays KEEP IT UP: it catches a ball in the air and pumps up the big one', () => {
  const game = boot();
  const { status, window } = game;
  const { ball, render } = window.CB;
  game.enter();
  for (const note of built.notes.filter((n) => n.beat < 120)) {
    game.runUntil(() => status.time >= note.time);
    game.pressNote(note);
  }
  const place = built.notes.find((n) => n.beat === 120);
  game.runUntil(() => status.time >= place.time - 0.3);
  const { x, y } = ball.ballAt(built.balls[0], built.notes.map(() => null), status.time);
  game.pointer('pointerdown', render.fieldX(x), render.fieldY(y));
  assert.strictEqual(status.counts.good, 1);

  const { good, perfect, miss } = status.counts;
  while (status.time < timeOf(156)) {
    game.pointer('pointermove', 0.2 + (Math.floor(game.now / 500) % 2) * 0.1, 0.9);
    game.frame();
  }
  assert.deepStrictEqual([status.counts.good, status.counts.perfect, status.counts.miss], [good, perfect, miss + 14], 'the other places were left alone');
  const { score } = status;
  for (let i = 0; i < 25; i++) {
    game.pointer('pointerdown', 0.1 + i * 0.06, 0.3);
    game.run(0.1);
  }
  assert.strictEqual(status.combo, 20);
  assert.strictEqual(status.score, score + 900 + 10 * 110 + 120);
  game.runUntil(() => status.time >= timeOf(164));
  assert.strictEqual(status.counts.perfect, perfect + 1);
  assert.strictEqual(status.combo, 21);
  assert.deepStrictEqual(game.errors, []);
});

test('whoever walks away while the balls fly gives the machine back as everywhere', () => {
  const game = boot();
  game.enter();
  while (game.status.time < timeOf(120)) {
    game.pointer('pointermove', 0.2 + (Math.floor(game.now / 500) % 2) * 0.1, 0.5);
    game.frame();
  }
  const seconds = game.runUntil(() => game.status.state === 'attract');
  assert.ok(seconds > 11 && seconds < 12.1, `${seconds} s`);
  assert.ok(game.texts.has('STILL THERE?  MOVE THE MOUSE  5'));
  assert.deepStrictEqual(game.errors, []);
});

test('a player: click a note, finish, get saved', () => {
  const storage = {};
  const game = boot({ storage });
  const { status } = game;
  const { START } = game.window.CB.screens;
  const [first] = built.notes;

  game.enter();
  game.runUntil(() => status.time >= first.time - 0.02);
  game.pressNote(first);
  assert.strictEqual(status.counts.perfect, 1);
  assert.strictEqual(status.score, 300);

  // moving the pointer now and then keeps the run alive
  let x = 0.1;
  while (status.state === 'play') {
    game.pointer('pointermove', (x = x === 0.1 ? 0.2 : 0.1), 0.5);
    game.run(10);
  }
  assert.strictEqual(status.state, 'results');
  assert.strictEqual(status.rank, 'D');
  const [[saved]] = boardsIn(storage);
  assert.strictEqual(saved.player, 1);
  assert.strictEqual(saved.score, status.score);
  game.run(1);
  assert.ok(game.texts.has(`${built.notes.length - 1} SHOTS MISSING`));
  assert.deepStrictEqual(game.errors, []);
});

test('PLAY AGAIN starts the next play at once, but not in the first 3 s', () => {
  for (const pointerType of ['mouse', 'touch']) {
    const game = boot({ search: '?results=1' });
    const { AGAIN } = game.window.CB.screens;
    const click = () => {
      game.press(AGAIN, pointerType);
      game.pointer('pointerup', AGAIN.x, AGAIN.y, pointerType);
    };

    game.run(2.9);
    click();
    assert.strictEqual(game.status.state, 'results');
    game.run(0.2);
    click();
    assert.strictEqual(game.status.state, 'play', pointerType);
    assert.strictEqual(game.status.score, 0);
    assert.strictEqual(game.plays, 1);
    game.run(5);
    assert.ok(game.status.time > 4.9 && game.status.time < 5.1, `time ${game.status.time}`);
    assert.deepStrictEqual(game.errors, []);
  }
});

test('the fullscreen toggle is mouse only, ATTRACT only and ignores failures', async () => {
  let requests = 0;
  const documentElement = {
    requestFullscreen() {
      requests++;
      return Promise.reject(new TypeError('denied'));
    }
  };
  const game = boot({ documentElement });
  const { FULLSCREEN } = game.window.CB.screens;
  game.press(FULLSCREEN, 'touch');
  game.pointer('pointerup', FULLSCREEN.x, FULLSCREEN.y, 'touch');
  assert.strictEqual(requests, 0);
  game.press(FULLSCREEN);
  assert.strictEqual(requests, 1);
  assert.strictEqual(game.status.state, 'attract');

  game.enter();
  game.press(FULLSCREEN);
  assert.strictEqual(requests, 1);

  // no Fullscreen API at all
  const bare = boot();
  bare.press(FULLSCREEN);
  bare.run(0.1);
  await settle();
  assert.deepStrictEqual(game.errors.concat(bare.errors), []);
});

test('left unattended, ATTRACT keeps looping the demo and saves nothing', () => {
  const storage = {};
  const game = boot({ search: '?results=1', storage });
  game.run(20.1);
  assert.strictEqual(game.status.state, 'attract');
  game.texts.clear();
  // several rounds of the demo loop
  game.run(90);
  assert.strictEqual(game.status.state, 'attract');
  assert.strictEqual(game.status.score, 0);
  assert.ok(game.texts.has('PERFECT'), 'the ghost cursor keeps hitting targets');
  assert.ok(!game.texts.has('MISS'));
  assert.ok(!game.texts.has('EVERY HIT YOU LANDED DREW THIS'));
  assert.strictEqual(game.plays, 0);
  assert.deepStrictEqual(boardsIn(storage), []);
  assert.deepStrictEqual(game.errors, []);
});

test('clicking empty space or too early costs nothing, and too early is said', () => {
  const game = boot({ search: '?start=play&mute=1' });
  const [first] = built.notes;
  game.runUntil(() => game.status.time >= first.time - 0.5);
  game.pressNote(first);
  game.pointer('pointerdown', 0.05, 0.95);
  game.frame();
  assert.strictEqual(game.status.score, 0);
  assert.strictEqual(game.status.counts.miss, 0);
  assert.ok(game.texts.has('TOO EARLY'));
});

test('touch starts the game on release', () => {
  const game = boot();
  const { START } = game.window.CB.screens;
  game.press(START, 'touch');
  assert.strictEqual(game.status.state, 'attract');
  game.pointer('pointerup', START.x, START.y, 'touch');
  assert.strictEqual(game.status.state, 'how');
  game.run(0.6);
  game.press(START, 'touch');
  assert.strictEqual(game.status.state, 'how');
  game.pointer('pointerup', START.x, START.y, 'touch');
  assert.strictEqual(game.status.state, 'play');
});

// Without usable sound the clock runs on by itself: the bot still plays the whole song.
async function playsWithout(audio, search, delay) {
  const game = boot({ search: `?auto=1${search}`, audio });
  if (!search.includes('start')) game.enter();
  assert.strictEqual(game.status.state, 'play');
  await settle();
  const played = game.runUntil(() => game.status.state !== 'play');
  assert.ok(Math.abs(played - delay - song.resultsAt) < 0.2, `play took ${played} s`);
  assert.strictEqual(game.status.score, built.maxScore);
  assert.deepStrictEqual(game.errors, []);
}

test('silent on purpose', () => playsWithout('ok', '&mute=1', 0));
test('a browser without Web Audio', () => playsWithout('none', '', 0));
test('a sound device that never starts costs three seconds', () => playsWithout('locked', '', 3));
test('a sound device that stops in the middle costs nothing', () => playsWithout('stall', '', 0));
test('a play that nobody has clicked for', () => playsWithout('ok', '&start=play', 0));

test('offset shifts the game clock', () => {
  const game = boot({ search: '?start=play&mute=1&offset=200' });
  game.run(2);
  assert.ok(Math.abs(game.status.time - 1.8) < 0.02, `time ${game.status.time}`);
});

test('auto=0.7 hits 70% of the notes', () => {
  const game = boot({ search: '?auto=0.7&start=play' });
  game.runUntil(() => game.status.state === 'results');
  const right = botPlan(built, 0.7).notes.filter(Boolean).length;
  assert.strictEqual(game.status.counts.perfect, right);
  assert.strictEqual(game.status.counts.miss, SHOTS - right);
  game.run(6);
  assert.deepStrictEqual(game.errors, []);
});

test('results=1 shows a simulated run and saves nothing', () => {
  const storage = {};
  const game = boot({ search: '?results=1', storage });
  assert.strictEqual(game.status.state, 'results');
  assert.ok(game.status.score > 0);
  assert.ok(game.status.rank);
  game.run(6);
  assert.deepStrictEqual(boardsIn(storage), []);
  assert.deepStrictEqual(game.errors, []);
});

test('the canvas follows the window size and devicePixelRatio', () => {
  for (const [width, height, dpr] of [[1024, 576, 1], [3840, 2160, 1], [1280, 1024, 2], [2560, 1080, 1.5]]) {
    const game = boot({ width, height, dpr, search: '?auto=1&start=play&mute=1' });
    game.run(5);
    assert.strictEqual(game.canvas.width, Math.round(width * dpr));
    assert.strictEqual(game.canvas.height, Math.round(height * dpr));
    assert.strictEqual(game.canvas.style.cursor, 'none');
    assert.ok(game.status.score > 0);
  }
});

test('the pictures that show how to play wait for a click and give an abandoned machine back', () => {
  const storage = {};
  const game = boot({ storage });
  game.press(game.window.CB.screens.START);
  for (let i = 0; i < 60; i++) {
    game.run(1);
    game.pointer('pointermove', 0.5 + i / 1000, 0.5);
  }
  assert.strictEqual(game.status.state, 'how');
  assert.ok(game.texts.has('START'));
  assert.strictEqual(game.plays, 0);
  game.run(27);
  assert.strictEqual(game.status.state, 'how');
  game.run(1.1);
  assert.strictEqual(game.status.state, 'attract');
  assert.deepStrictEqual(boardsIn(storage), []);
  assert.deepStrictEqual(game.errors, []);
});
