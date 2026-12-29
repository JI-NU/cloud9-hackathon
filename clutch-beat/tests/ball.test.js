// The beach ball of KEEP IT UP: how it flies, what a click on it means, and what becomes of the big one.
const test = require('node:test');
const assert = require('node:assert');
const song = require('../assets/song.js');
const shape = require('../src/logic/shape.js');
const judge = require('../src/logic/judge.js');
const ball = require('../src/logic/ball.js');
const chart = require('../src/logic/chart.js');
const play = require('../src/logic/play.js');

const built = chart.buildChart(song);
const { notes, balls } = built;
const { PUMP, GIANT, RADIUS } = ball;
const time = (beat) => chart.beatTime(song, beat);
const at = (i, hitAt, seconds) => ball.ballAt(balls[i], hitAt, seconds);
const pop = notes.findIndex((n) => n.kind === 'pop');
const afterPop = notes[pop + 1];
const NOWHERE = { x: 0.02, y: 0.02 };

// How the places of the balls are hit: `off(note)` is the time beside the beat, null for a miss.
const hits = (off) => notes.map((n) => (n.kind !== 'ball' || off(n) === null ? null : n.time + off(n)));
const NOISE = [0.91, 0.13, 0.62, 0.35, 0.78, 0.05, 0.49, 0.84, 0.27, 0.7, 0.18, 0.56, 0.99];
const PLAYERS = {
  'on every beat': hits(() => 0),
  'always as early as it counts': hits(() => -judge.WINDOWS.EARLY),
  'always as late as it counts': hits(() => judge.WINDOWS.GOOD),
  'never': hits(() => null),
  'only every other time': hits((n) => (n.id % 2 ? 0.1 : null)),
  'as it happens': hits((n) => (NOISE[n.id % 13] < 0.3 ? null : NOISE[(n.id * 5) % 13] * 0.7 - 0.4)),
  'early, then late': hits((n) => (n.id % 2 ? -0.4 : 0.3))
};

test('a ball is on its place exactly on the beat, whatever has happened before', () => {
  for (const [player, hitAt] of Object.entries(PLAYERS)) {
    for (const [i, { places }] of balls.entries()) {
      for (const place of places) {
        const early = hitAt[place.id] < place.time && hitAt[place.id] !== null && place.id !== undefined;
        if (early) continue; // it has been hit before it got there
        const here = at(i, hitAt, place.time - 1e-9);
        assert.ok(shape.distance(here, place) < 1e-6, `${player}: ${shape.distance(here, place)} beside it at ${place.time} s`);
      }
    }
  }
});

test('it flies on from where it was hit, at the moment it was hit', () => {
  for (const off of [-0.4, -0.15, 0, 0.2, 0.3]) {
    const hitAt = hits(() => off);
    for (const [i, { places }] of balls.entries()) {
      for (const place of places.slice(0, -1)) {
        const hit = place.time + off;
        const [before, after] = [at(i, hitAt, hit - 1e-7), at(i, hitAt, hit + 1e-7)];
        assert.strictEqual(before.to, place);
        assert.strictEqual(after.to, places[places.indexOf(place) + 1]);
        assert.ok(shape.distance(before, after) < 1e-5);
        assert.ok(shape.distance(after.from, before) < 1e-5);
        assert.ok(Math.abs(after.turn - before.turn) < 1e-4, 'and it does not start to turn anew');
        assert.ok(at(i, hitAt, hit + 0.05).y < after.y, 'upwards');
      }
    }
  }
});

test('no ball ever jumps, nor leaves the picture, nor flies over the score', () => {
  const side = RADIUS / shape.FIELD.aspect;
  const height = 1 - shape.FIELD.top - shape.FIELD.bottom;
  const STEP = 1 / 240;
  for (const [player, hitAt] of Object.entries(PLAYERS)) {
    balls.forEach((one, i) => {
      let last = null;
      let highest = 1;
      for (let t = one.time; t < time(PUMP.from); t += STEP) {
        const here = at(i, hitAt, t);
        const told = `${player}, ball ${i + 1} at ${t.toFixed(2)} s: ${here && [here.x, here.y]}`;
        assert.ok(here, told);
        assert.ok(here.x >= side && here.x <= 1 - side, told);
        assert.ok(here.y <= ball.HIDDEN && here.y * height >= RADIUS, told);
        if (last) assert.ok(shape.distance(last, here) < 6.5 * STEP, `a jump: ${told}`);
        last = here;
        highest = Math.min(highest, here.y);
      }
      assert.ok(highest < 0.2, 'the long flights go up to just below the score');
      assert.strictEqual(at(i, hitAt, one.time - 0.01), null, 'the crowd still has it');
      assert.strictEqual(at(i, hitAt, time(PUMP.from)), null, 'it is part of the big one now');
    });
  }
});

test('a long flight goes high, a quick hop stays lower', () => {
  const hitAt = PLAYERS['on every beat'];
  const top = (from, to) => {
    let least = 1;
    for (let t = time(from); t < time(to); t += 0.01) least = Math.min(least, at(0, hitAt, t).y);
    return least;
  };
  for (const [from, to] of [[120, 124], [128, 132], [136, 140]]) assert.ok(top(from, to) < 0.2);
  for (const [from, to] of [[124, 126], [126, 128], [132, 134]]) assert.ok(top(from, to) > 0.28);
});

test('a ball that nobody hits falls into the crowd, which throws it back', () => {
  const hitAt = PLAYERS.never;
  balls.forEach(({ places }, i) => {
    places.slice(0, -1).forEach((place) => {
      const fallen = at(i, hitAt, place.time + ball.LOST - 0.01);
      assert.ok(fallen.to === place && fallen.y > 1.1, `still at ${fallen.y}`);
      const back = at(i, hitAt, place.time + ball.LOST + 0.01);
      assert.ok(back.to !== place && back.y > 1, 'it comes out of the crowd again');
      assert.ok(at(i, hitAt, place.time + ball.LOST + 0.2).y < fallen.y);
    });
  });
});

test('two balls in the air never hide each other', () => {
  const hitAt = PLAYERS['on every beat'];
  for (let t = balls[1].time; t < time(154); t += 0.01) {
    const apart = shape.distance(at(0, hitAt, t), at(1, hitAt, t));
    assert.ok(apart > 1.6 * RADIUS, `${apart} apart at beat ${play.beatAt(song, t).toFixed(2)}`);
  }
});

// A run in which all targets up to `beat` have been hit on the beat, the balls included.
function playTo(beat) {
  const run = play.createRun(song, built);
  for (const note of notes.filter((n) => n.beat <= beat)) {
    play.update(run, note.time);
    play.click(run, note, note.time);
  }
  return run;
}

test('a click on the ball in the air counts, wherever it is', () => {
  for (const place of notes.filter((n) => n.kind === 'ball')) {
    for (const early of [0.3, 0.2]) {
      const run = playTo(place.beat - 1);
      const when = place.time - early;
      play.update(run, when);
      const there = at(place.ball, run.hitAt, when);
      const event = play.click(run, there, when);
      assert.deepStrictEqual([event.type, event.note, event.result], ['hit', place, 'GOOD'], `beat ${place.beat}`);
      assert.ok(shape.distance(event.ball, there) < 1e-9);
      assert.ok(shape.distance(at(place.ball, run.hitAt, when + 1e-7), there) < 1e-5, 'and it flies on from there');
    }
  }
});

test('the ball in the air can be hit beside its place, and while it falls', () => {
  const place = notes.find((n) => n.beat === 132);
  for (const [off, outside] of [[-0.38, true], [0.25, true], [0, false]]) {
    const run = playTo(place.beat - 1);
    const when = place.time + off;
    play.update(run, when);
    const there = at(0, run.hitAt, when);
    assert.strictEqual(shape.distance(there, place) > play.radiusOf(place), outside);
    assert.strictEqual(play.click(run, there, when).type, 'hit');
  }
});

test('there is some room around the ball, and a hand may be a moment behind it', () => {
  const place = notes.find((n) => n.beat === 132);
  const when = place.time - 0.25;
  const click = (pointOf) => {
    const run = playTo(place.beat - 1);
    play.update(run, when);
    return play.click(run, pointOf((ago) => at(0, run.hitAt, when - ago)), when);
  };
  const above = (point, far) => ({ x: point.x, y: point.y - far / (1 - shape.FIELD.top - shape.FIELD.bottom) });
  assert.strictEqual(click((was) => above(was(0), 1.5 * RADIUS)).type, 'hit');
  assert.strictEqual(click((was) => above(was(0.07), 1.5 * RADIUS)).type, 'hit');
  assert.strictEqual(click((was) => above(was(0), 3 * RADIUS)), null);
});

test('too early on the ball is too early, and next to it is nothing', () => {
  const place = notes.find((n) => n.beat === 132);
  const run = playTo(place.beat - 1);
  const when = place.time - 0.6;
  const there = at(0, run.hitAt, when);
  const event = play.click(run, there, when);
  assert.deepStrictEqual([event.type, event.note, event.ball], ['early', place, there], 'it says where the ball was');
  assert.strictEqual(play.click(run, place, when).ball, null, 'nobody has clicked on the ball this time');
  assert.strictEqual(play.click(run, { x: there.x - (4 * RADIUS) / shape.FIELD.aspect, y: there.y }, when), null);
  assert.strictEqual(run.tally.counts.PERFECT, notes.filter((n) => n.beat < 132).length);
});

test('the second click of a double click means nothing, as on every other target', () => {
  for (const place of notes.filter((n) => n.kind === 'ball')) {
    for (const off of [-0.1, 0, 0.1]) {
      for (const gap of [0.06, 0.13, 0.2, 0.3]) {
        const told = `beat ${place.beat}, hit at ${off} s, again ${gap} s later`;
        const run = playTo(place.beat - 1);
        const when = place.time + off;
        play.update(run, when);
        assert.strictEqual(play.click(run, place, when).type, 'hit', told);
        play.update(run, when + gap);
        if (!play.isPumping(song, when + gap)) assert.strictEqual(play.click(run, place, when + gap), null, told);
      }
    }
  }
});

test('after a hit the ball can soon be caught again', () => {
  const [place, next] = notes.filter((n) => n.beat === 126 || n.beat === 128); // the shortest hop
  const run = playTo(place.beat);
  const when = next.time - 0.3;
  const event = play.click(run, at(0, run.hitAt, when), when);
  assert.deepStrictEqual([event.type, event.note], ['hit', next]);
});

test('a miss costs what every miss costs, and the next place counts again', () => {
  const [place, next] = notes.filter((n) => n.beat === 126 || n.beat === 128);
  const run = playTo(124);
  const { score } = run.tally;
  const events = [];
  play.update(run, next.time, (event) => events.push(event));
  assert.deepStrictEqual(events.filter((e) => e.type === 'miss').map((e) => e.note), [place]);
  assert.deepStrictEqual([run.tally.combo, run.tally.counts.MISS, run.tally.score], [0, 1, score]);
  assert.strictEqual(play.click(run, at(0, run.hitAt, next.time), next.time).result, 'PERFECT');
});

// ---------- the big ball

// A run that has hit nothing, right before the big ball, with so many clicks on that.
function pumped(clicks, from = time(PUMP.from) + 0.01, every = 0.1) {
  const run = play.createRun(song, built);
  const events = [];
  for (let i = 0; i < clicks; i++) {
    const when = from + i * every;
    play.update(run, when);
    events.push(play.click(run, i % 2 ? NOWHERE : { x: 0.99, y: 0.99 }, when));
  }
  return { run, events };
}

test('the first 20 clicks on the big ball are worth something, wherever they are', () => {
  const { run, events } = pumped(26);
  assert.ok(events.every((event) => event.type === 'pump'));
  assert.deepStrictEqual(events.map((event) => event.count), Array.from({ length: 26 }, (_, i) => i + 1));
  assert.deepStrictEqual(events.slice(0, 20).map((e) => e.points), Array.from({ length: 20 }, (_, i) => Math.round(100 * judge.multiplier(i + 1))));
  assert.ok(events.slice(20).every((event) => event.points === 0 && event.combo === 20));
  assert.strictEqual(run.tally.score, 900 + 10 * 110 + 120);
  assert.deepStrictEqual([run.tally.combo, run.tally.maxCombo], [20, 20]);
  assert.strictEqual(run.tally.counts.PERFECT + run.tally.counts.GOOD, 0, 'they are no shots');
});

test('it can be pumped up from beat 156 on, and until it bursts', () => {
  const clickAt = (beat) => {
    const run = play.createRun(song, built);
    play.update(run, time(beat));
    return play.click(run, NOWHERE, time(beat));
  };
  for (const beat of [155.9, 164, 164.1]) assert.strictEqual(clickAt(beat), null, `beat ${beat}`);
  for (const beat of [156, 160, 163.95]) assert.strictEqual(clickAt(beat).type, 'pump', `beat ${beat}`);
});

test('8 clicks burst it, 3 do so too, with fewer it whizzes away', () => {
  for (const [clicks, result] of [[0, 'MISS'], [2, 'MISS'], [3, 'GOOD'], [7, 'GOOD'], [8, 'PERFECT'], [40, 'PERFECT']]) {
    assert.strictEqual(ball.popResult(clicks), result);
    const { run } = pumped(clicks, time(156.2), 0.05);
    const { score, combo } = run.tally;
    const events = [];
    play.update(run, time(164) - 0.001, (event) => events.push(event));
    assert.ok(!events.some((event) => event.note === notes[pop]), 'not before the beat');
    play.update(run, time(164), (event) => events.push(event));
    const event = events.find((e) => e.note === notes[pop]);
    assert.deepStrictEqual([event.type, event.result], [result === 'MISS' ? 'miss' : 'hit', result], `${clicks} clicks`);
    const worth = { PERFECT: 600, GOOD: 300, MISS: 0 }[result];
    assert.strictEqual(run.tally.score, score + Math.round(worth * judge.multiplier(combo + 1)));
    assert.strictEqual(run.tally.combo, result === 'MISS' ? 0 : combo + 1);
  }
});

test('the burst is not judged by the last click', () => {
  for (const last of [159, 162, 163.99]) {
    const { run } = pumped(10, time(last) - 0.9);
    play.update(run, time(164));
    assert.strictEqual(run.results[pop], 'PERFECT', `the last click on beat ${last}`);
  }
});

test('a click too many hits nothing: the next target is a bar later, and clear of the middle', () => {
  assert.strictEqual(afterPop.beat, 168);
  const { run } = pumped(12);
  for (let t = time(164); t <= afterPop.time; t += 0.1) {
    play.update(run, t);
    // where the big ball has been, and at last only the middle of it
    const far = play.beatAt(song, t) < 167 ? GIANT.to : 0.2;
    for (const angle of [0, 1, 2, 3, 4, 5, 6]) {
      const point = { x: shape.MIDDLE.x + (Math.cos(angle) * far) / shape.FIELD.aspect, y: shape.MIDDLE.y + Math.sin(angle) * far };
      const event = play.click(run, point, t);
      assert.ok(event === null || event.type === 'early', `${event && event.result} at beat ${play.beatAt(song, t)}`);
    }
  }
  assert.strictEqual(play.click(run, afterPop, afterPop.time).result, 'PERFECT');
});

// Where the melody does not sound, in beats, as the bar on top shows it. Pieces that touch are one.
function silent(run, until = song.duration) {
  const joined = [];
  const pieces = play.gaps(run, play.phrases(song, built), until).map(({ from, to }) => [from, to].map((t) => play.beatAt(song, t)));
  for (const [from, to] of pieces.sort((a, b) => a[0] - b[0])) {
    const last = joined[joined.length - 1];
    if (last && from - last[1] < 1e-6) last[1] = to;
    else joined.push([from, to]);
  }
  return joined.map((piece) => piece.map((beat) => Math.round(beat * 1e4) / 1e4));
}

// Clicks on the big ball at these beats, up to the burst.
function clickedAt(run, beats) {
  for (const beat of beats) {
    play.update(run, time(beat));
    play.click(run, NOWHERE, time(beat));
  }
  play.update(run, time(164));
  return run;
}
const SINGS = play.PUMP_SINGS / song.beatPeriod; // beats

test('whoever misses nothing and keeps clicking has the whole song', () => {
  // the first click comes when the ball is seen, the others as fast as somebody clicks who never plays
  for (const [first, every] of [[0.35, 0.38], [0.6, 0.3], [0.2, 0.09]]) {
    const beats = Array.from({ length: 99 }, (_, i) => PUMP.from + (first + i * every) / song.beatPeriod).filter((beat) => beat < PUMP.to);
    assert.deepStrictEqual(silent(clickedAt(playTo(PUMP.from - 1), beats), time(164)), [], `${first} s, then every ${every} s`);
  }
  const bot = play.createRun(song, built, { botRate: 1 });
  play.update(bot, song.duration);
  assert.deepStrictEqual(silent(bot), []);
});

test('who stops clicking lets the melody pause: the bar on top shows where', () => {
  const played = () => playTo(PUMP.from - 1);
  assert.deepStrictEqual(silent(clickedAt(played(), []), time(164)), [[158, 164]], 'the last ball carries it for two beats');
  assert.deepStrictEqual(silent(clickedAt(played(), [157, 158, 161]), time(164)), [[158 + SINGS, 161], [161 + SINGS, 164]]);
  assert.deepStrictEqual(silent(played(), time(155)), []);
});

test('a ball that fell takes only its own notes along: the clicks bring the melody back', () => {
  const beats = [156.9, 157.7, 158.5, 159.3, 160.1, 160.9, 161.7, 162.5, 163.3];
  assert.deepStrictEqual(silent(clickedAt(playTo(152), beats), time(164)), [[154, 156.9]]);
});

test('a full ball sings until it bursts, clicked or not', () => {
  const beats = Array.from({ length: PUMP.paid }, (_, i) => 156.5 + i * 0.2);
  assert.deepStrictEqual(silent(clickedAt(playTo(PUMP.from - 1), beats), time(164)), []);
  const { events } = pumped(PUMP.paid + 1);
  events.forEach((event, i) => assert.strictEqual(event.sings, i + 1 < PUMP.paid ? time(PUMP.from) + 0.01 + i * 0.1 + play.PUMP_SINGS : time(PUMP.to)));
});
