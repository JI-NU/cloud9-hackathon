// How to play, without words: three small films in stage units.
// 1 click when the ring meets the target, 2 clear the numbers in order, 3 the same with the beach ball:
// click where it comes down, and it flies on.
(function (root) {
  const CB = (root.CB = root.CB || {});
  const { render, beachball, ball } = CB;
  const { WIDTH, COLORS } = render;

  const PANEL = { w: 0.545, h: 0.6, y: 0.13, xs: [0.035, 0.6164, 1.1978] };
  const LENGTHS = [6.2, 4.6, 5.7]; // seconds
  const PAUSE = 0.8;
  const START = { x: WIDTH / 2, y: 0.872, r: 0.085, reach: 0.25 };
  const RED = '#ff5a4f';

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const soft = (value) => {
    const u = clamp(value);
    return u * u * (3 - 2 * u);
  };
  const mix = (a, b, u) => a + (b - a) * u;

  // A tick or a cross that pops up.
  function drawMark(p, good, x, y, size, age) {
    if (age <= 0) return;
    const r = size * (age < 0.15 ? 1.6 - age * 4 : 1);
    p.disc(x, y, r * 1.15, COLORS.bg);
    p.disc(x, y, r, good ? COLORS.lime : RED);
    const color = good ? COLORS.bg : COLORS.white;
    const width = r * 0.3;
    if (good) {
      p.line(x - r * 0.48, y, x - r * 0.1, y + r * 0.4, color, width);
      p.line(x - r * 0.16, y + r * 0.4, x + r * 0.5, y - r * 0.38, color, width);
    } else {
      p.line(x - r * 0.4, y - r * 0.4, x + r * 0.4, y + r * 0.4, color, width);
      p.line(x + r * 0.4, y - r * 0.4, x - r * 0.4, y + r * 0.4, color, width);
    }
  }

  // A hit plays a note of the melody.
  function drawNote(p, x, y, age) {
    if (age <= 0 || age > 1) return;
    const up = y - 0.07 - age * 0.05;
    p.disc(x, up, 0.014, COLORS.white, 1 - age);
    p.line(x + 0.012, up, x + 0.012, up - 0.055, COLORS.white, 0.006, 1 - age);
    p.line(x + 0.012, up - 0.053, x + 0.034, up - 0.036, COLORS.white, 0.008, 1 - age);
  }

  function drawBurst(p, x, y, r, age) {
    if (age > 0 && age < 0.4) p.ring(x, y, r * (1 + age * 3), COLORS.lime, 0.012 * (1 - age * 2), 1 - age * 2.5);
  }

  // Three targets: two clicks in time, one that nobody clicks.
  const TAPS = [
    { x: 0.15, y: 0.21, at: 1.5 },
    { x: 0.39, y: 0.27, at: 3.1 },
    { x: 0.17, y: 0.4, at: 4.9, missed: true }
  ];
  function drawTaps(p, x0, y0, u) {
    const r = 0.055;
    let pressed = 0;
    for (const { x, y, at, missed } of TAPS) {
      const age = u - at;
      const px = x0 + x;
      const py = y0 + y;
      if (age > -1.3 && age <= 0) {
        p.disc(px, py, r, COLORS.lime, 0.28);
        p.ring(px, py, r, COLORS.lime, 0.01);
        p.disc(px, py, r * 0.22, COLORS.lime);
        p.ring(px, py, r * (1 + (2 * -age) / 1.3), COLORS.white, 0.007);
      } else if (age > 0) {
        if (missed) p.ring(px, py, r, COLORS.grey, 0.008, 0.6);
        else {
          drawBurst(p, px, py, r, age);
          drawNote(p, px, py, age);
          if (age < 0.3) pressed = 1 - age / 0.3;
        }
        drawMark(p, !missed, px, py, 0.036, age - 0.1);
      }
    }
    const [a, b] = TAPS;
    const go = soft((u - 0.1) / 0.7);
    const on = soft((u - 1.9) / 0.6);
    const x = x0 + mix(mix(0.45, a.x, go), b.x, on);
    const y = y0 + mix(mix(0.48, a.y, go), b.y, on);
    render.drawRingCursor(p, x, y, pressed, 1.6);
    render.drawMouse(p, x0 + 0.455, y0 + 0.5, pressed > 0);
  }

  const NUMBERS = [[0.13, 0.2], [0.4, 0.2], [0.13, 0.39], [0.4, 0.39]];
  function drawNumbers(p, x0, y0, u) {
    const first = 0.9;
    const step = 0.65;
    const r = 0.055;
    let pressed = 0;
    NUMBERS.forEach(([x, y], i) => {
      const age = u - first - i * step;
      const next = age > -step;
      p.disc(x0 + x, y0 + y, r, COLORS.lime, age > 0 ? 0.6 : next ? 0.3 : 0.08);
      p.ring(x0 + x, y0 + y, r, COLORS.lime, 0.01, next ? 1 : 0.5);
      p.text(String(i + 1), x0 + x, y0 + y, r * 1.2, age > 0 ? COLORS.bg : COLORS.white, next ? 1 : 0.65);
      drawBurst(p, x0 + x, y0 + y, r, age);
      drawNote(p, x0 + x, y0 + y, age);
      if (age > 0 && age < 0.25) pressed = 1 - age / 0.25;
    });
    const at = Math.max(0, Math.min(3, (u - first) / step));
    const from = NUMBERS[Math.floor(at)];
    const to = NUMBERS[Math.min(3, Math.floor(at) + 1)];
    const k = soft((at - Math.floor(at) - 0.35) / 0.6);
    const go = soft(u / 0.7);
    const x = mix(0.27, mix(from[0], to[0], k), go);
    const y = mix(0.5, mix(from[1], to[1], k), go);
    drawMark(p, true, x0 + 0.265, y0 + 0.295, 0.05, u - first - 3 * step - 0.3);
    render.drawRingCursor(p, x0 + x, y0 + y, pressed, 1.6);
    render.drawMouse(p, x0 + 0.455, y0 + 0.5, pressed > 0);
  }

  // The crowd has the ball and throws it, and it stays up: the real flight (logic/ball.js) in a small field.
  const PLACES = [[0.72, 0.55, 1.8], [0.28, 0.6, 3.2], [0.7, 0.62, 4.6], [0.3, 0.6, 6.2]].map(([x, y, time], id) => ({ id, x, y, time }));
  const THROWN = { time: 0.35, x: 0.2, places: PLACES };
  const HITS = PLACES.slice(0, 3).map(({ time }) => time);
  const HELD = 0.93; // on the hands of the crowd
  const HEADS = 9;
  const DARK = '#2a3350';
  const inPanel = (x0, y0, { x, y }) => ({ x: x0 + x * PANEL.w, y: y0 + 0.02 + y * 0.5 });

  // `under`: where the hands go up.
  function drawHeads(p, x0, y0, u, under) {
    for (let i = 0; i < HEADS; i++) {
      const x = x0 + ((i + 0.5) * PANEL.w) / HEADS;
      const y = y0 + 0.565 - 0.01 * Math.abs(Math.sin(u * 5 + i * 0.7));
      const up = clamp(1.5 - Math.abs(under - x) / 0.07);
      for (const side of up > 0 ? [-1, 1] : []) {
        p.line(x + side * 0.019, y + 0.02, x + side * 0.023, y - 0.045 * up, COLORS.cyan, 0.006, 0.8);
        p.disc(x + side * 0.023, y - 0.045 * up, 0.009, COLORS.cyan);
      }
      p.disc(x, y, 0.02, DARK);
      p.rect(x - 0.026, y + 0.013, 0.052, y0 + PANEL.h - y - 0.013, DARK);
    }
  }

  function drawKeepUp(p, x0, y0, u) {
    const r = 0.055;
    let pressed = 0;
    PLACES.slice(0, 3).forEach((place) => {
      const age = u - place.time;
      const { x, y } = inPanel(x0, y0, place);
      if (age > -1.3 && age <= 0) {
        p.disc(x, y, r, COLORS.lime, 0.28);
        p.ring(x, y, r, COLORS.lime, 0.01);
        p.ring(x, y, r * (1 + (2 * -age) / 1.3), COLORS.white, 0.007);
      } else if (age > 0) {
        drawBurst(p, x, y, r, age);
        drawNote(p, x, y, age);
        drawMark(p, true, x, y, 0.036, age < 1.3 ? age - 0.1 : 0);
        if (age < 0.3) pressed = 1 - age / 0.3;
      }
    });
    const at = ball.ballAt(THROWN, HITS, u) || { x: THROWN.x, y: HELD, turn: 0 };
    const { x, y } = inPanel(x0, y0, { x: at.x, y: Math.min(HELD, at.y) });
    beachball.drawBall(p, x, y, 0.044, at.turn);
    drawHeads(p, x0, y0, u, u < 0.9 ? x0 + THROWN.x * PANEL.w : -1);

    const next = Math.min(2, PLACES.findIndex(({ time }) => time > u));
    const from = inPanel(x0, y0, next > 0 ? PLACES[next - 1] : { x: 0.5, y: 0.7 });
    const to = inPanel(x0, y0, PLACES[next]);
    const go = soft((u - (next > 0 ? PLACES[next - 1].time : 0.2) - 0.3) / 0.7);
    render.drawRingCursor(p, mix(from.x, to.x, go), mix(from.y, to.y, go), pressed, 1.6);
    render.drawMouse(p, x0 + 0.455, y0 + 0.5, pressed > 0);
  }

  const FILMS = [drawTaps, drawNumbers, drawKeepUp];

  function draw(p, view) {
    const time = (view.now - view.stateStart) / 1000;
    const total = LENGTHS.reduce((sum, length) => sum + length, PAUSE);
    const first = time < total;
    const u = time % total;
    const { w, h, y, xs } = PANEL;
    render.drawGrid(p, 0);
    let from = 0;
    FILMS.forEach((film, i) => {
      const at = u - from;
      const length = LENGTHS[i];
      const on = at >= 0 && at < length;
      from += length;
      const x = xs[i];
      const edge = on ? 0.008 : 0.004;
      p.rect(x - edge, y - edge, w + 2 * edge, h + 2 * edge, on ? COLORS.lime : COLORS.grey);
      p.rect(x, y, w, h, '#171b26');
      film(p, x, y, at < 0 ? (first ? 0 : length) : Math.min(at, length));
      if (!on) p.rect(x, y, w, h, COLORS.bg, at < 0 && first ? 0.65 : 0.35);
      p.disc(x + 0.004, y + 0.004, 0.037, COLORS.bg);
      p.disc(x + 0.004, y + 0.004, 0.031, on ? COLORS.lime : COLORS.grey);
      p.text(String(i + 1), x + 0.004, y + 0.006, 0.042, COLORS.bg);
    });
    CB.screens.drawButton(p, START, 'START', 0.034, view);
    if (view.leaving) p.text(`STILL THERE?  MOVE THE MOUSE  ${view.leaving}`, WIDTH / 2, 0.065, 0.04, COLORS.white);
  }

  CB.how = { START, draw };
})(window);
