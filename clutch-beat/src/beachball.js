// What the beach balls of KEEP IT UP look like: in the air, in the crowd, and the big one that is
// pumped up until it bursts. Where they are and what they are worth: logic/ball.js. Everything here
// follows from the run and the time, nothing is remembered.
(function (root) {
  const CB = (root.CB = root.CB || {});
  const { render, play, shape, chart, ball } = CB;
  const { WIDTH, COLORS, fieldX, fieldY } = render;
  const { PUMP, GIANT, RADIUS } = ball;
  const TAU = Math.PI * 2;

  const PAPER = '#f6f8ff';
  const INK = '#0b1030';
  const GLOW = '#fff3a8'; // the light inside that shows when the skin gets thin
  const PANELS = [COLORS.lime, PAPER, COLORS.coral, PAPER, COLORS.cyan, PAPER];
  const TRAILS = [COLORS.cyan, COLORS.coral]; // one colour for each of the two balls
  const MIDDLE = { x: fieldX(shape.MIDDLE.x), y: fieldY(shape.MIDDLE.y) };
  const FRONT_ROW = 0.755; // a ball that is lower than this is behind the front row of the crowd
  const FLOOR = 0.95; // where its light falls
  const REACH = 0.17; // hands go up this far to both sides of it
  const PIECES = 240; // of confetti
  const RAIN = 3.4; // seconds until the last of them is gone
  const WHIZZ = 1.3; // seconds of a big ball that nobody has pumped up

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const mix = (a, b, u) => a + (b - a) * u;
  // fixed pseudo-random numbers 0..1
  const noise = (n) => {
    const v = Math.sin(n * 91.7 + 47.3) * 24634.6345;
    return v - Math.floor(v);
  };

  // ---------- one ball

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sum = (a, u, b, v) => a.map((c, i) => c * u + b[i] * v);
  const unit = (a) => a.map((c) => c / Math.sqrt(dot(a, a)));

  // x to the right, y down, z towards the viewer. The ball turns around an axis that points almost at
  // the viewer. The pole where its panels meet is a good bit beside that axis: so the ball tumbles, and
  // the star of panels always shows.
  const AXIS = unit([0.25, -0.2, 0.95]);
  const POLE = sum(AXIS, Math.cos(0.7), unit(cross(AXIS, [0, 1, 0])), Math.sin(0.7));
  const SIDE = unit(cross(POLE, AXIS));
  const FRAME = [POLE, SIDE, cross(POLE, SIDE)];

  function turned(vector, angle) {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return sum(sum(vector, cos, cross(AXIS, vector), sin), 1, AXIS, dot(AXIS, vector) * (1 - cos));
  }

  // The visible half of the line between two panels: points from the pole to the edge of the ball.
  function seam([pole, u, v], angle, steps) {
    const out = sum(u, Math.cos(angle), v, Math.sin(angle));
    const edge = Math.atan2(pole[2], -out[2]);
    return Array.from({ length: steps + 1 }, (_, i) => {
      const [cos, sin] = [Math.cos((edge * i) / steps), Math.sin((edge * i) / steps)];
      return [pole[0] * cos + out[0] * sin, pole[1] * cos + out[1] * sin];
    });
  }

  // Two gradients for a circle of radius 1: light and shadow on a ball, and a soft glow.
  let shade = null;
  let pool = null;
  function gradients(ctx) {
    if (shade) return;
    shade = ctx.createRadialGradient(-0.32, -0.42, 0.05, -0.12, -0.18, 1.2);
    shade.addColorStop(0, 'rgba(255,255,255,0.5)');
    shade.addColorStop(0.3, 'rgba(255,255,255,0.05)');
    shade.addColorStop(0.62, 'rgba(11,16,48,0.04)');
    shade.addColorStop(1, 'rgba(11,16,48,0.62)');
    pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    pool.addColorStop(0, 'rgba(255,255,255,1)');
    pool.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    pool.addColorStop(1, 'rgba(255,255,255,0)');
  }

  function drawGlow(p, x, y, rx, ry, alpha) {
    const { ctx, stage } = p;
    gradients(ctx);
    ctx.save();
    ctx.transform(rx * stage.h, 0, 0, ry * stage.h, x * stage.h, y * stage.h);
    p.fill(pool, alpha);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // `squash` flattens it (negative: stretches it), `strain` (0..1) lets the light out at the seams.
  // It is drawn as a ball of radius 1 on a paper that has been scaled.
  function drawBall(p, x, y, r, turn, { squash = 0, strain = 0, alpha = 1 } = {}) {
    const { ctx, stage } = p;
    gradients(ctx);
    const size = r * stage.h;
    const frame = FRAME.map((axis) => turned(axis, turn));
    const steps = r > 2 * RADIUS ? 16 : 9;
    const seams = PANELS.map((_, i) => seam(frame, (i * TAU) / PANELS.length, steps));
    const angles = seams.map((points) => Math.atan2(points[steps][1], points[steps][0]));
    const disc = (radius, dx = 0, dy = 0) => {
      ctx.beginPath();
      ctx.arc(dx, dy, radius, 0, TAU);
      ctx.fill();
    };

    const drawSeams = (color, width, strength) => {
      ctx.beginPath();
      seams.forEach((points) => points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))));
      p.fill(color, strength * alpha);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    ctx.save();
    ctx.transform(size * (1 + 0.6 * squash), 0, 0, size * (1 - 0.6 * squash), x * stage.h, y * stage.h);
    p.fill(PAPER, alpha);
    disc(1);
    PANELS.forEach((color, i) => {
      if (color === PAPER) return;
      const next = (i + 1) % PANELS.length;
      const span = Math.atan2(Math.sin(angles[next] - angles[i]), Math.cos(angles[next] - angles[i]));
      p.fill(color, alpha);
      ctx.beginPath();
      seams[i].forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.arc(0, 0, 1, angles[i], angles[i] + span, span < 0);
      seams[next].slice().reverse().forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.closePath();
      ctx.fill();
    });
    drawSeams(INK, 0.028, 0.35);
    // the round patch at the pole
    const [pole] = frame;
    p.fill(PAPER, alpha);
    disc(0.13, pole[0] * 0.98, pole[1] * 0.98);
    p.fill(shade, alpha * (1 - 0.55 * strain));
    disc(1);
    if (strain > 0) {
      p.fill(GLOW, 0.3 * strain * alpha);
      disc(1);
      ctx.save();
      ctx.clip(); // wide lines would stick out over the edge
      drawSeams(GLOW, 0.13 * strain, 0.35 * strain);
      drawSeams(GLOW, 0.045 * strain, 0.95 * strain);
      ctx.restore();
    }
    // light from the stage
    p.fill(COLORS.white, 0.85 * alpha);
    ctx.beginPath();
    ctx.arc(0, 0, 0.8, TAU * 0.585, TAU * 0.66);
    ctx.arc(0, 0, 0.68, TAU * 0.66, TAU * 0.585, true);
    ctx.fill();
    // a dark edge of the same width for every size
    const edge = Math.max(0.03, 0.0075 / r);
    p.fill(COLORS.bg, 0.85 * alpha);
    ctx.strokeStyle = COLORS.bg;
    ctx.lineWidth = edge;
    ctx.beginPath();
    ctx.arc(0, 0, 1 + edge / 2 - 0.01, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- in the air

  const flightOf = (run, i, time) => ball.ballAt(run.balls[i], run.hitAt, time);

  // Flat for a moment when it is hit, and it shakes that off.
  function squashOf(at, time) {
    const since = time - at.from.time;
    return at.from.hit ? 0.6 * Math.exp(-since * 13) * Math.cos(since * 34) : 0;
  }

  // The way behind it fades, the way ahead of it is dotted down to its place.
  function drawWay(p, run, i, at, time) {
    for (let k = 7; k > 0; k--) {
      const then = time - k * 0.026;
      const old = then > at.from.time ? ball.onTheWay(at.from, at.to, then) : flightOf(run, i, then);
      if (old && fieldY(old.y) < FRONT_ROW) p.disc(fieldX(old.x), fieldY(old.y), RADIUS * (1 - 0.1 * k), TRAILS[i], 0.15 * (1 - k / 8));
    }
    for (let t = at.to.time; t > time + 0.12; t -= 0.1) {
      const { x, y } = ball.onTheWay(at.from, at.to, t);
      p.disc(fieldX(x), fieldY(y), 0.0052, TRAILS[i], 0.55 * clamp((t - time - 0.12) * 6));
    }
  }

  // The balls that are above the crowd, or (`inCrowd`) those that come out of it or fall into it.
  function drawBalls(p, view, inCrowd = false) {
    const { run, time } = view;
    const seen = run.balls.map((_, i) => flightOf(run, i, time));
    const wanted = (at) => at && fieldY(at.y) > FRONT_ROW === inCrowd;
    seen.forEach((at, i) => wanted(at) && drawWay(p, run, i, at, time));
    seen.forEach((at) => wanted(at) && drawBall(p, fieldX(at.x) + render.shakeOf(view, at.to), fieldY(at.y), RADIUS, at.turn, { squash: squashOf(at, time) }));
  }

  // The light that a ball throws on the crowd below it: the lower, the smaller and the brighter.
  function drawLight(p, x, y, r) {
    const height = clamp((FLOOR - y) / FLOOR);
    drawGlow(p, x, FLOOR, r * (1.4 + 1.8 * height), r * (0.5 + 0.35 * height), 0.34 - 0.18 * height);
  }

  function drawLights(p, run, time) {
    run.balls.forEach((_, i) => {
      const at = flightOf(run, i, time);
      if (at) drawLight(p, fieldX(at.x), fieldY(at.y), RADIUS);
    });
    const { beat, r } = bigAt(run, time);
    if (beat >= PUMP.from && beat < PUMP.to) drawLight(p, MIDDLE.x, MIDDLE.y, r);
  }

  // How high somebody in the crowd holds the hands, 0..1, as a function of where he stands: under a
  // ball, and before one is thrown.
  function handsUp(run, time) {
    const over = run.balls
      .map((one, i) => flightOf(run, i, time) || (time < one.time && time > one.time - 0.6 ? { x: one.x, y: ball.HIDDEN } : null))
      .filter(Boolean)
      .map(({ x, y }) => ({ x: fieldX(x), up: 0.55 + 0.45 * clamp(y) }));
    return (x) => over.reduce((up, at) => Math.max(up, clamp(1.25 - Math.abs(at.x - x) / REACH) * at.up), 0);
  }

  // ---------- the big one

  const sizeAfter = (pumps) => mix(GIANT.from, GIANT.to, Math.sqrt(Math.min(1, pumps / PUMP.paid)));

  // Every pump blows it up with a jolt; just before the beat it holds its breath.
  function bigAt(run, time) {
    const { song, pumps } = run;
    const beat = play.beatAt(song, time);
    const born = Math.max(0, time - chart.beatTime(song, PUMP.from));
    const since = pumps.length ? Math.max(0, time - pumps[pumps.length - 1]) : born;
    const left = chart.beatTime(song, PUMP.to) - time;
    const strain = clamp(pumps.length / PUMP.paid) * (0.5 + 0.5 * clamp((beat - PUMP.from) / (PUMP.to - PUMP.from)));
    const grown = mix(sizeAfter(Math.max(0, pumps.length - 1)), sizeAfter(pumps.length), 1 - Math.exp(-since * 24));
    const jolt = pumps.length ? 0.07 * Math.exp(-since * 10) * Math.sin(since * 40) : 0;
    const breath = left > 0 && left < 0.14 ? 0.05 : 0;
    return { beat, born, since, strain, jolt, still: breath > 0, r: grown * (1 - 0.55 * Math.exp(-born * 15)) * (1 + jolt - breath) };
  }

  function drawPumped(p, run, time) {
    const { born, strain, jolt, still, r } = bigAt(run, time);
    const shake = still ? 0 : 0.011 * strain * strain;
    const x = MIDDLE.x + Math.sin(time * 173) * shake;
    const y = MIDDLE.y + Math.sin(time * 211) * shake;
    drawGlow(p, x, y, r * (1.7 + 0.25 * strain), r * (1.7 + 0.25 * strain), 0.3 + 0.45 * strain);
    drawBall(p, x, y, r, 0.5 + born * 0.9 + run.pumps.length * 0.05, { squash: jolt * 1.5, strain });
    const flash = clamp(1 - born / 0.3); // the two balls have just become one
    if (flash > 0) {
      drawGlow(p, x, y, GIANT.to * (2 - flash), GIANT.to * (2 - flash), flash);
      p.ring(x, y, GIANT.from * (1 + 2.2 * (1 - flash)), COLORS.white, 0.012 * flash, flash);
    }
  }

  // One panel of the burst ball, 1 long.
  function drawPanel(p, x, y, size, turn, color, alpha) {
    const { ctx, stage } = p;
    ctx.save();
    ctx.translate(x * stage.h, y * stage.h);
    ctx.rotate(turn);
    p.fill(color, alpha);
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const u = i <= 8 ? i / 8 : 2 - i / 8;
      const wide = Math.sin(Math.PI * u) * (i <= 8 ? 0.27 : 0.04);
      ctx.lineTo(wide * size * stage.h, (u - 0.5) * size * stage.h);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // `force` 0..1: how well it was pumped up.
  function drawBurst(p, age, force) {
    const out = 1 - Math.exp(-age * 5);
    if (age < 0.08) p.rect(0, 0, WIDTH, 1, COLORS.white, 0.8 * force * (1 - age / 0.08));
    const flash = clamp(1 - age / 0.42);
    if (flash > 0) drawGlow(p, MIDDLE.x, MIDDLE.y, 0.5 + 1.1 * out, 0.5 + 0.8 * out, force * flash);
    [[1, 0.034], [1.7, 0.018], [2.6, 0.009]].forEach(([far, width], i) => {
      const alpha = clamp(1 - age / (0.5 + 0.12 * i));
      if (alpha > 0) p.ring(MIDDLE.x, MIDDLE.y, GIANT.to * (0.8 + far * out), PANELS[i * 2], width * alpha, alpha);
    });
    const alpha = clamp(1.6 - age / 0.6);
    PANELS.forEach((color, i) => {
      const angle = (i + 0.3 * noise(i)) * (TAU / PANELS.length) + 0.4;
      const far = 0.14 + out * (0.55 + 0.3 * noise(i + 9)) * force;
      const x = MIDDLE.x + Math.cos(angle) * far * 1.25;
      const y = MIDDLE.y + Math.sin(angle) * far * 0.8 + 0.55 * age * age;
      if (alpha > 0) drawPanel(p, x, y, 0.38 - 0.1 * out, angle + age * (6 + 5 * noise(i + 4)) * (i % 2 ? 1 : -1), color, alpha);
    });
  }

  // Confetti in the colours of the ball: thrown out in all directions, then it sails down over everything.
  const CONFETTI = Array.from({ length: PIECES }, (_, i) => {
    const angle = noise(i) * TAU;
    const speed = 0.4 + 2.7 * noise(i + 300);
    return {
      dx: Math.cos(angle) * speed * 1.5,
      dy: Math.sin(angle) * speed - 0.12,
      sink: 0.14 + 0.16 * noise(i + 600),
      lean: noise(i + 900) * TAU,
      spin: (noise(i + 1200) - 0.5) * 9,
      long: 0.008 + 0.006 * noise(i + 1500),
      flutter: 5 + 6 * noise(i + 1800)
    };
  });

  function drawConfetti(p, age, force) {
    const { ctx, stage } = p;
    const count = Math.round(PIECES * force);
    const out = (1 - Math.exp(-age * 2.6)) / 2.6;
    PANELS.forEach((color, k) => {
      ctx.beginPath();
      for (let i = k; i < count; i += PANELS.length) {
        const { dx, dy, sink, lean, spin, long, flutter } = CONFETTI[i];
        const x = MIDDLE.x + dx * out + 0.03 * Math.sin(age * 3 + i);
        const y = MIDDLE.y + dy * out + sink * age * Math.min(1, age);
        // a slip of paper that turns: its long side and its short side, seen from an angle
        const [cos, sin] = [Math.cos(lean + spin * age), Math.sin(lean + spin * age)];
        const short = 0.0055 * Math.cos(age * flutter + i);
        const [ax, ay, bx, by] = [long * cos, long * sin, -short * sin, short * cos];
        ctx.moveTo((x + ax + bx) * stage.h, (y + ay + by) * stage.h);
        ctx.lineTo((x + ax - bx) * stage.h, (y + ay - by) * stage.h);
        ctx.lineTo((x - ax - bx) * stage.h, (y - ay - by) * stage.h);
        ctx.lineTo((x - ax + bx) * stage.h, (y - ay + by) * stage.h);
      }
      p.fill(color, clamp((RAIN - age) * 1.4));
      ctx.fill();
    });
  }

  // Not enough air: it lets go of what it has and is gone.
  function drawWhizz(p, run, age) {
    const at = (t) => ({
      x: MIDDLE.x + 0.62 * t * Math.sin(6.2 * t + 0.5),
      y: MIDDLE.y + 0.2 * Math.sin(9 * t) * Math.min(1, t * 2) - 0.36 * t * t,
      r: sizeAfter(run.pumps.length) * Math.pow(clamp(1 - t / WHIZZ), 0.8) + 0.02
    });
    for (let k = 9; k > 0; k--) {
      const t = age - k * 0.045;
      if (t > 0) p.disc(at(t).x, at(t).y, at(t).r * 0.5 + 0.012 * k * 0.6, COLORS.white, 0.16 * (1 - k / 10));
    }
    const { x, y, r } = at(age);
    drawBall(p, x, y, r, age * 17, { squash: 0.25 * Math.sin(age * 60), alpha: clamp((WHIZZ - age) * 5) });
  }

  // What the big ball has become: how it went, and how long ago. null before that.
  function ending(run, time) {
    const index = run.notes.findIndex((note) => note.kind === 'pop');
    const result = index < 0 ? null : run.results[index];
    if (result === null) return null;
    return { age: time - run.notes[index].time, missed: result === 'MISS', force: result === 'PERFECT' ? 1 : 0.6 };
  }

  // What is left of it flies about behind the targets, because the chorus goes on at once.
  function drawRest(p, run, time) {
    const end = ending(run, time);
    if (!end) return;
    if (end.missed && end.age < WHIZZ) drawWhizz(p, run, end.age);
    if (!end.missed && end.age < RAIN) drawConfetti(p, end.age, end.force);
  }

  function drawBig(p, run, time) {
    const { beat } = bigAt(run, time);
    const end = ending(run, time);
    if (beat >= PUMP.from && !end && run.balls.length) drawPumped(p, run, time);
    else if (end && !end.missed && end.age < 1) drawBurst(p, end.age, end.force);
  }

  // How far the whole picture is thrown about by the burst.
  function quake(run, time) {
    const end = ending(run, time);
    const left = end && !end.missed ? clamp(1 - end.age / 0.45) * end.force : 0;
    return { x: Math.sin(time * 131) * 0.014 * left * left, y: Math.sin(time * 167) * 0.02 * left * left };
  }

  CB.beachball = { MIDDLE, drawBall, drawBalls, drawLights, drawBig, drawRest, handsUp, quake };
})(window);
