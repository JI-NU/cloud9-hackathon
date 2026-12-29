// The RESULTS layout: no two boxes intersect, and nothing is drawn outside its box.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const song = require('../assets/song.js');
const { buildChart } = require('../src/logic/chart.js');
const { RANK_LINES } = require('../src/logic/judge.js');
const { PUMP } = require('../src/logic/ball.js');

const root = path.join(__dirname, '..');
const window = {};
const context = vm.createContext({ window });
for (const src of ['logic/rng', 'logic/shape', 'logic/judge', 'logic/ball', 'logic/chart', 'logic/board', 'logic/play', 'render', 'screens']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'src', `${src}.js`), 'utf8'), context, { filename: `${src}.js` });
}
const { screens, render, chart: chartApi, play } = window.CB;
const { WIDTH, fieldX, fieldY } = render;
const chart = buildChart(song);

const MARGIN = 0.01;
const EPSILON = 1e-9;
const HIT_RADIUS = screens.AGAIN.r * 1.05; // as in game.js

// Conservative width of one character in em: M, W, % 1.11; other capitals 0.86; digits 0.7;
// space and punctuation 0.46. Each is at or above the widest glyph of its class in DejaVu Sans
// Bold (1.103, 0.850, 0.696, 0.415 for the punctuation used here), which is wider than Segoe UI,
// Arial, Liberation Sans and Roboto. So it is safe for any of the bold sans-serif fallbacks.
const emOf = (c) => (/[MW%]/.test(c) ? 1.11 : /[A-Z]/.test(c) ? 0.86 : /\d/.test(c) ? 0.7 : 0.46);
const widthOf = (text, size) => [...text].reduce((sum, c) => sum + emOf(c), 0) * size;

function textRect({ text, x, y, size, align }) {
  const w = widthOf(text, size);
  return { x: x - (align === 'left' ? 0 : align === 'right' ? w : w / 2), y: y - size / 2, w, h: size };
}

const holds = (box, r) =>
  r.x >= box.x - EPSILON && r.y >= box.y - EPSILON &&
  r.x + r.w <= box.x + box.w + EPSILON && r.y + r.h <= box.y + box.h + EPSILON;
const intersect = (a, b) =>
  a.x < b.x + b.w - EPSILON && b.x < a.x + a.w - EPSILON && a.y < b.y + b.h - EPSILON && b.y < a.y + a.h - EPSILON;
const describe = (b) => `x ${b.x.toFixed(3)}..${(b.x + b.w).toFixed(3)}, y ${b.y.toFixed(3)}..${(b.y + b.h).toFixed(3)}`;

// The widest strings a result can show.
function worstResult({ rank = 'D', gaps = 91, listed = true } = {}) {
  const best = { score: chart.maxScore, rank: 'D' };
  const rows = [1, 2, 3, 4, 5].map((n) => ({ player: 994 + n, ...best }));
  if (!listed) rows.push({ player: 888, ...best });
  return {
    player: listed ? 999 : 888,
    score: chart.maxScore,
    maxCombo: 187,
    gold: 76,
    counts: { PERFECT: 91, GOOD: 91, MISS: 91 },
    accuracy: 1,
    rank,
    line: RANK_LINES[rank],
    gaps,
    rows
  };
}

const CASES = [];
for (const rank of Object.keys(RANK_LINES)) {
  for (const gaps of [0, 1, 23, 91]) {
    for (const listed of [true, false]) CASES.push({ rank, gaps, listed });
  }
}

test('the worst case has the longest strings', () => {
  assert.deepStrictEqual([chart.notes.length, chart.golds.length, PUMP.paid], [91, 76, 20]);
  const layout = screens.resultsLayout(worstResult());
  assert.strictEqual(layout.rankLine.texts[0].text, 'GG, GO NEXT');
  assert.strictEqual(layout.shotsMissing.texts[0].text, '91 SHOTS MISSING');
  assert.ok(Object.values(RANK_LINES).concat('FLAWLESS').every((line) => widthOf(line, 1) <= widthOf('WARMING UP', 1)));
  assert.ok(['row0', 'row4'].every((name) => layout[name]));
});

test('no two boxes intersect and all are inside the 16:9 field with a margin', () => {
  for (const options of CASES) {
    const boxes = Object.entries(screens.resultsLayout(worstResult(options)));
    boxes.forEach(([name, box], i) => {
      const at = `${name} (${describe(box)}) ${JSON.stringify(options)}`;
      assert.ok(box.w > 0 && box.h > 0, `${at} is empty`);
      assert.ok(holds({ x: MARGIN, y: MARGIN, w: WIDTH - 2 * MARGIN, h: 1 - 2 * MARGIN }, box), `${at} leaves the field`);
      for (const [other, b] of boxes.slice(i + 1)) assert.ok(!intersect(box, b), `${at} meets ${other} (${describe(b)})`);
    });
  }
});

test('every text fits in its box', () => {
  for (const options of CASES) {
    for (const [name, box] of Object.entries(screens.resultsLayout(worstResult(options)))) {
      for (const t of box.texts || []) assert.ok(holds(box, textRect(t)), `"${t.text}" sticks out of ${name}`);
    }
  }
});

test('the columns of a leaderboard row stay apart', () => {
  const layout = screens.resultsLayout(worstResult({ listed: false }));
  for (let i = 0; i < 6; i++) {
    const [label, score, rank] = layout[`row${i}`].texts.map(textRect);
    assert.ok(!intersect(label, score) && !intersect(score, rank), `row${i}`);
  }
});

test('PLAY AGAIN is big, on the centre line and its hit circle is clear', () => {
  const { x, y, r } = screens.AGAIN;
  assert.ok(r >= 0.085, `radius ${r}`);
  assert.strictEqual(x, WIDTH / 2);
  assert.ok(y + HIT_RADIUS <= 1 - MARGIN);
  for (const options of CASES) {
    for (const [name, box] of Object.entries(screens.resultsLayout(worstResult(options)))) {
      if (name === 'again') continue;
      const dx = Math.max(box.x - x, 0, x - box.x - box.w);
      const dy = Math.max(box.y - y, 0, y - box.y - box.h);
      assert.ok(Math.hypot(dx, dy) > HIT_RADIUS, `${name} is in the hit circle`);
    }
  }
});

test('the GG keeps its size and lies inside its box', () => {
  const { letters } = screens.resultsLayout(worstResult());
  assert.ok(letters.w > 1.19 && letters.h > 0.41, describe(letters));
  for (const note of chart.notes) {
    const r = 0.017; // the glow of a lit dot
    assert.ok(holds(letters, { x: fieldX(note.x) - r, y: fieldY(note.y) - r, w: 2 * r, h: 2 * r }));
  }
});

// Draws RESULTS on a recording canvas of the given stage height.
function record(height) {
  const drawn = [];
  const ctx = {};
  const add = (x, y, w, h, what) => drawn.push({ x, y, w, h, what });
  let points = [];
  Object.assign(ctx, {
    beginPath: () => { points = []; },
    moveTo: (x, y) => points.push([x, y]),
    lineTo: (x, y) => points.push([x, y]),
    arc: (x, y, r) => points.push([x - r, y - r], [x + r, y + r]),
    closePath() {},
    fill: () => paint(0),
    stroke: () => paint(ctx.lineWidth / 2),
    fillRect(x, y, w, h) {
      if (w < WIDTH * height) add(x, y, w, h, 'rect'); // the full-screen flash is background
    },
    fillText(text, x, y) {
      const size = Number(/([\d.]+)px/.exec(ctx.font)[1]);
      const r = textRect({ text, x, y, size, align: ctx.textAlign });
      add(r.x, r.y, r.w, r.h, `"${text}"`);
    }
  });
  // A path may hold dots all over the letters: each point is checked by itself.
  function paint(edge) {
    for (const [x, y] of points) add(x - edge, y - edge, 2 * edge, 2 * edge, 'path');
  }
  return { ctx, drawn };
}

test('every frame of the animations stays inside the boxes', () => {
  render.drawGrid = () => {}; // background
  const run = play.createRun(song, chart, { botRate: 0.85 });
  play.update(run, song.duration);
  const beats = chartApi.beatTime(song, 1) - chartApi.beatTime(song, 0);

  for (const rank of ['S', 'D']) {
    const result = worstResult({ rank, listed: false });
    const boxes = Object.values(screens.resultsLayout(result));
    // the font size is set with one decimal, so a tall stage keeps it exact
    const height = 1000;
    const { ctx, drawn } = record(height);
    const p = render.createPainter({ ctx, h: height, w: WIDTH * height });
    const scaled = boxes.map((b) => ({ x: b.x * height, y: b.y * height, w: b.w * height, h: b.h * height }));
    for (let ms = 0; ms <= 6000; ms += 10) {
      drawn.length = 0;
      const revealed = Math.max(0, Math.min(chart.notes.length, Math.floor(((ms / 1000 - 0.8) / (10 * beats)) * chart.notes.length)));
      const view = { state: 'results', now: ms, stateStart: 0, fadeStart: -Infinity, pulseAt: -Infinity, run, result, revealed };
      screens.draw(p, view, { draw() {} });
      assert.ok(drawn.length > 50);
      for (const item of drawn) {
        assert.ok(scaled.some((box) => holds(box, item)), `${item.what} at ${ms} ms, ${describe(item)}`);
      }
    }
  }
});
