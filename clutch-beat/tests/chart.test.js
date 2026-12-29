const test = require('node:test');
const assert = require('node:assert');
const song = require('../assets/song.js');
const shape = require('../src/logic/shape.js');
const judge = require('../src/logic/judge.js');
const ball = require('../src/logic/ball.js');
const chart = require('../src/logic/chart.js');

const built = chart.buildChart(song);
const { notes, golds, maxScore } = built;
const pop = notes.find((n) => n.kind === 'pop');
const inSection = (id) => notes.filter((n) => n.section === id);
const range = (from, to, step) => Array.from({ length: (to - from) / step }, (_, i) => from + i * step);
const radius = (n) => n.radiusScale * chart.BASE_RADIUS;
const appear = (n) => n.time - n.approachBeats * song.beatPeriod;
const byTime = (a, b) => a.time - b.time;
// The big ball is pumped up in the middle of the screen, wherever its point of the letters is.
const seen = (n) => (n === pop ? shape.MIDDLE : n);

test('chart is deterministic', () => {
  assert.deepStrictEqual(chart.buildChart(song), built);
});

test('another seed moves targets but keeps the rhythm', () => {
  const other = chart.buildChart(song, { seed: 875 });
  assert.deepStrictEqual(other.notes.map((n) => n.beat), notes.map((n) => n.beat));
  assert.notDeepStrictEqual(other.notes.map((n) => n.x), notes.map((n) => n.x));
});

test('ids count up and times follow the beats', () => {
  for (const list of [notes, golds]) {
    list.forEach((note, i) => {
      assert.strictEqual(note.id, i);
      assert.strictEqual(note.time, song.firstBeat + note.beat * song.beatPeriod);
      assert.ok(i === 0 || note.beat > list[i - 1].beat);
    });
  }
});

test('nobody is hurried: 0.8 s from target to target, and 1.6 s from the moment one appears', () => {
  notes.forEach((note, i) => {
    assert.ok(note.time - appear(note) >= 1.6 - 1e-9);
    assert.ok(i === 0 || note.time - notes[i - 1].time >= 0.8 - 1e-9, `beat ${note.beat}`);
  });
});

test('a slow hand gets from every target to the next in time', () => {
  // Fitts's law with the figures of somebody who hardly ever uses a mouse
  const slow = (distance, width) => 0.24 + 0.13 + 0.23 * Math.log2(distance / width + 1);
  notes.forEach((note, i) => {
    const before = notes[i - 1];
    if (!before || note === pop) return; // the big ball can be clicked anywhere
    const seconds = slow(shape.distance(seen(before), note), 2 * radius(note));
    assert.ok(seconds < note.time - before.time, `beat ${note.beat} needs ${seconds.toFixed(2)} s`);
  });
});

test('no way is longer than 0.44, only the long flights of the ball are', () => {
  notes.forEach((note, i) => {
    const before = notes[i - 1];
    if (!before || note === pop) return;
    const way = shape.distance(seen(before), note);
    const long = note.kind === 'ball' && before.kind === 'ball' && note.beat - before.beat === 4;
    const easy = note.section === 'warmup' || (note.beat > 168 && note.beat <= 172); // up to the first numbers after the burst
    const [least, most] = long ? [0.45, 0.85] : before === pop ? [0.32, 0.44] : easy ? [0.2, 0.34] : [0.2, 0.44];
    assert.ok(way >= least - 1e-9 && way <= most + 1e-9, `${way} to beat ${note.beat}`);
  });
});

test('every target is a point of the two letters, and every point is a target', () => {
  const { points } = shape.makeShape(notes.length);
  const names = (list) => list.map(({ x, y }) => `${x} ${y}`).sort();
  assert.strictEqual(notes.length, 91);
  assert.strictEqual(new Set(names(notes)).size, 91);
  assert.deepStrictEqual(names(notes), names(points));
  const nearest = points.reduce((a, b) => (shape.distance(b, shape.MIDDLE) < shape.distance(a, shape.MIDDLE) ? b : a));
  assert.deepStrictEqual([pop.x, pop.y], [nearest.x, nearest.y], 'the burst is the point next to the middle');
});

test('every target is inside the play field, radius included (16:9)', () => {
  for (const n of notes.concat(golds).filter((n) => n !== pop)) {
    const ry = radius(n) / (1 - shape.FIELD.top - shape.FIELD.bottom) - 1e-9;
    const rx = radius(n) / shape.FIELD.aspect - 1e-9;
    assert.ok(n.x >= rx && n.x <= 1 - rx, `x of ${n.kind} at beat ${n.beat}`);
    assert.ok(n.y >= ry && n.y <= 1 - ry, `y of ${n.kind} at beat ${n.beat}`);
  }
});

test('targets on screen together do not cover each other, gold and the big ball included', () => {
  const gone = (n) => n.time + (n === pop ? 0 : judge.WINDOWS.GOOD);
  const all = notes.concat(golds).sort(byTime);
  for (const a of all) {
    for (const b of all) {
      if (a === b || appear(b) >= gone(a) || appear(a) >= gone(b)) continue;
      assert.ok(shape.distance(seen(a), seen(b)) >= radius(a) + radius(b), `beats ${a.beat} and ${b.beat}`);
    }
  }
});

test('a target every second beat, after a slow start', () => {
  const beats = (id) => inSection(id).map((n) => n.beat);
  assert.deepStrictEqual(beats('ready'), [4, 8]);
  assert.deepStrictEqual(beats('warmup'), [12, 16].concat(range(20, 52, 2)));
  assert.deepStrictEqual(beats('build'), range(52, 68, 2));
  assert.deepStrictEqual(beats('rush'), range(68, 116, 2));
  assert.deepStrictEqual(beats('ball'), [120, 124, 126, 128, 132, 134, 136].concat(range(140, 156, 2)));
  assert.deepStrictEqual(beats('clutch'), [164].concat(range(168, 212, 2)), 'the first bar of the chorus belongs to the burst');
  assert.deepStrictEqual(beats('last'), [212]);
  assert.strictEqual(notes[notes.length - 1].kind, 'last');
});

test('the balls come down on notes of the melody, low on the stage; the burst is the first beat of the chorus', () => {
  const beats = (i) => inSection('ball').filter((n) => n.ball === i).map((n) => n.beat);
  assert.deepStrictEqual(beats(0), [120, 124, 126, 128, 132, 134, 136, 140, 144, 148, 152]);
  assert.deepStrictEqual(beats(1), [142, 146, 150, 154]);
  for (const n of inSection('ball')) {
    assert.strictEqual(n.kind, 'ball');
    assert.ok(song.pitches[n.beat * 2] > 0, `beat ${n.beat}`);
    assert.ok(n.y >= 0.5, `beat ${n.beat} is at ${n.y}`);
  }
  assert.strictEqual(pop.beat, 164);
  assert.strictEqual(pop.section, 'clutch');
  assert.strictEqual(appear(pop), chart.beatTime(song, 156));
});

test('all targets are equally big, but for the last one and the big ball; value follows the section', () => {
  for (const n of notes) {
    assert.ok(Math.abs(radius(n) - ({ last: 0.13, pop: 0.3 }[n.kind] || 0.095)) < 1e-9);
    assert.strictEqual(n.value, { clutch: 600, last: 1500 }[n.section] || 300);
  }
});

test('numbers come in fours, side by side and all at once', () => {
  const numbered = notes.filter((n) => n.kind === 'burst');
  assert.deepStrictEqual(numbered.filter((n) => n.order === 1).map((n) => n.beat), [60, 76, 92, 108, 172, 188, 204]);
  numbered.forEach((n, i) => {
    assert.strictEqual(n.order, (i % 4) + 1);
    const first = numbered[i - (i % 4)];
    assert.strictEqual(n.beat, first.beat + 2 * (n.order - 1));
    assert.ok(Math.abs(appear(n) - appear(first)) < 1e-9);
    if (n.order > 1) assert.ok(shape.distance(numbered[i - 1], n) <= 0.25);
  });
});

test('gold lies between two targets, small, on a note of the melody', () => {
  const bars = new Map();
  for (const gold of golds.filter((g) => g.section !== 'ball')) {
    assert.ok(notes.some((n) => n.beat < gold.beat && n.beat > gold.beat - 2) && notes.some((n) => n.beat > gold.beat && n.beat < gold.beat + 2));
    assert.ok(radius(gold) < 0.08);
    assert.ok(song.pitches[gold.beat * 2] > 0, `beat ${gold.beat}`);
    const bar = Math.floor(gold.beat / 4);
    bars.set(bar, (bars.get(bar) || []).concat(gold.level));
  }
  for (const levels of bars.values()) {
    assert.ok(levels.filter((level) => level === 1).length <= 1, 'one a bar to begin with');
    assert.ok(levels.length <= 4);
  }
  assert.deepStrictEqual([...new Set(golds.map((g) => g.level))].sort(), [1, 2, 3]);
});

test('level 3 is for the off-beats, 1 and 2 are for the beats', () => {
  for (const gold of golds) assert.strictEqual(gold.level === 3, gold.beat % 1 !== 0);
});

test('while the balls fly there is little gold, and it never lies in their way', () => {
  const inBall = golds.filter((g) => g.section === 'ball');
  assert.deepStrictEqual(inBall.map((g) => [g.beat, g.level]), [[123, 1], [139, 1], [143, 2], [147, 2], [151, 2]]);
  const during = (from, to) => golds.filter((g) => g.beat > from && g.beat < to).length;
  assert.deepStrictEqual([during(114, 120), during(154, 172)], [0, 0], 'none when the first one is thrown, and from the big one to the first numbers after it');
  const hitAt = notes.map((n) => n.time);
  for (const gold of inBall) {
    assert.ok(song.pitches[gold.beat * 2] > 0);
    for (let t = appear(gold); t < gold.time + judge.WINDOWS.GOOD; t += 0.02) {
      for (const one of built.balls) {
        const at = ball.ballAt(one, hitAt, t);
        if (at) assert.ok(shape.distance(at, gold) > ball.RADIUS + radius(gold) - 0.01, `beat ${gold.beat}, ${(gold.time - t).toFixed(2)} s before it`);
      }
    }
  }
});

test('maxScore equals an all-PERFECT run through the reducer, all the gold included', () => {
  let state = judge.initialState();
  const pumps = Array.from({ length: ball.PUMP.paid }, () => ({ kind: 'pump', value: 100, time: chart.beatTime(song, 160) }));
  for (const n of notes.concat(golds, pumps).sort(byTime)) {
    if (n.kind === 'gold') assert.ok(state.heat >= judge.HEAT.levels[n.level - 1], `hot enough at beat ${n.beat}`);
    state = judge.applyResult(state, n, judge.judgeTap(0));
  }
  assert.strictEqual(state.score, maxScore);
  assert.strictEqual(state.maxCombo, notes.length + golds.length + 20);
  assert.strictEqual(state.counts.PERFECT, notes.length);
});
