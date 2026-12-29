// The venue behind the game: stage lights, a colour for every section and a crowd that warms up
// with the combo and plays along with the beach balls. Background only, it never touches the rules.
(function (root) {
  const CB = (root.CB = root.CB || {});
  const { render, play, beachball } = CB; // the second screen (board.html) has no beach ball
  const { WIDTH } = render;
  const TAU = Math.PI * 2;

  const THEMES = {
    ready: ['#c6ff3d', '#3de0ff'],
    warmup: ['#c6ff3d', '#3de0ff'],
    build: ['#ffd23f', '#c6ff3d'],
    rush: ['#ff4fa3', '#7a5cff'],
    ball: ['#3de0ff', '#7a5cff'],
    clutch: ['#ff7a2f', '#ff4fa3'],
    last: ['#ffffff', '#ffd23f']
  };
  const RANK_HYPE = { S: 1, A: 0.85, B: 0.65, C: 0.45, D: 0.25 };
  const FULL_COMBO = 24; // from here on everybody in the crowd is up
  const BEAMS = 7;
  const CONFETTI = 44;
  const ROWS = [
    { y: 0.912, r: 0.022, n: 46, tone: '#141927' },
    { y: 0.972, r: 0.03, n: 33, tone: '#1f2740' }
  ];
  // fixed pseudo-random numbers, so that the crowd does not flicker
  const noise = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const clamp = (value) => Math.max(0, Math.min(1, value));

  let hype = 0.2;
  let lastNow = 0;
  let washes = {};
  let washSize = 0;

  function moodOf(view) {
    if (view.state === 'play') {
      const { song, tally } = view.run;
      const beat = play.beatAt(song, view.time);
      const section = play.sectionAt(song, beat);
      return { beat, theme: THEMES[section.id] || THEMES.warmup, target: 0.16 + 0.84 * clamp(tally.combo / FULL_COMBO), fresh: clamp(1 - (beat - section.from) / 2) };
    }
    const beat = view.now / 1000 / view.run.song.beatPeriod;
    if (view.state === 'results') return { beat, theme: THEMES.last, target: RANK_HYPE[view.result.rank] || 0.4, fresh: 0 };
    return { beat: beat / 2, theme: THEMES.rush, target: 0.5, fresh: 0 };
  }

  function wash(p, color) {
    const { ctx, stage } = p;
    if (washSize !== stage.h) {
      washes = {};
      washSize = stage.h;
    }
    if (!washes[color]) {
      washes[color] = ctx.createRadialGradient(stage.w / 2, stage.h, 0, stage.w / 2, stage.h, stage.h * 1.15);
      washes[color].addColorStop(0, color);
      washes[color].addColorStop(1, `${color}00`);
    }
    return washes[color];
  }

  function drawLights(p, { beat, theme, fresh }, kick) {
    const { ctx, stage } = p;
    ctx.globalAlpha = 0.1 + 0.1 * hype + 0.1 * kick * hype + 0.25 * fresh;
    ctx.fillStyle = wash(p, theme[0]);
    ctx.fillRect(0, 0, stage.w, stage.h);
    for (let i = 0; i < BEAMS; i++) {
      const lit = (Math.floor(beat) + i) % 2 === 0 ? 1 : 0.45;
      const x = (WIDTH * (i + 0.5)) / BEAMS;
      const lean = Math.sin((beat * TAU) / 16 + i * 1.3) * 0.5;
      const far = x + lean * 0.95;
      p.fill(theme[i % 2], (0.03 + 0.055 * hype + 0.05 * kick * hype) * lit);
      ctx.beginPath();
      ctx.moveTo((x - 0.008) * stage.h, -0.03 * stage.h);
      ctx.lineTo((x + 0.008) * stage.h, -0.03 * stage.h);
      ctx.lineTo((far + 0.1) * stage.h, 0.96 * stage.h);
      ctx.lineTo((far - 0.1) * stage.h, 0.96 * stage.h);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Both hands up to the ball, `up` (0..1) of the way.
  function drawHands(p, x, y, row, up, sway, color, alpha) {
    for (const side of [-1, 1]) {
      const from = { x: x + side * row.r * 0.95, y: y + row.r * 1.5 };
      const to = { x: x + side * row.r * (1.35 - 0.55 * up) + sway * 0.014, y: y + row.r * 0.8 - (0.075 + row.r) * up };
      p.line(from.x, from.y, to.x, to.y, color, 0.016, 0.35 * alpha);
      p.line(from.x, from.y, to.x, to.y, row.tone, 0.011, alpha);
      p.disc(to.x, to.y, 0.0115, color, 0.95 * alpha);
    }
  }

  // `hands(x)`: how far the person at x reaches up, 0..1.
  function drawRow(p, k, { beat, theme }, jump, hands, alpha) {
    const { ctx, stage } = p;
    const row = ROWS[k];
    ctx.lineCap = 'round';
    for (let i = 0; i < row.n; i++) {
      const id = i + k * 100;
      const x = ((i + 0.5 + (noise(id) - 0.5) * 0.5) * WIDTH) / row.n;
      const up = hands(x);
      const bounce = Math.abs(Math.sin(Math.PI * (beat + noise(id + 7) * 0.16)));
      const y = row.y - bounce * (0.004 + 0.026 * hype + 0.03 * jump) + noise(id + 3) * 0.012 - 0.012 * up;
      const color = theme[id % 2];
      const sway = Math.sin(Math.PI * beat + noise(id + 5)) * 0.55;
      if (up > 0.05) {
        drawHands(p, x, y, row, up, sway, color, alpha);
      } else if (noise(id + 11) < hype) {
        const side = id % 2 ? 1 : -1;
        const hx = x + side * row.r * 1.25;
        const hy = y - row.r * 0.5;
        const tx = hx + Math.sin(sway) * 0.07;
        const ty = hy - Math.cos(sway) * 0.07;
        p.line(x + side * row.r, y + row.r * 1.4, hx, hy, row.tone, 0.011, alpha);
        p.line(hx, hy, tx, ty, color, 0.016, 0.2 * alpha);
        p.line(hx, hy, tx, ty, color, 0.0055, 0.95 * alpha);
      }
      p.disc(x, y + row.r * 2.2, row.r * 1.55, row.tone, alpha);
      p.rect(x - row.r * 1.55, y + row.r * 2.2, row.r * 3.1, 0.12, row.tone, alpha);
      p.disc(x, y, row.r, row.tone, alpha);
      p.stroke(color, 0.0028, (0.25 + 0.4 * hype) * alpha);
      ctx.beginPath();
      ctx.arc(x * stage.h, y * stage.h, row.r * stage.h, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  // The crowd jumps at every milestone and with every click on the big ball.
  function jumpOf(view, since) {
    const pumps = view.state === 'play' ? view.run.pumps : [];
    const pumped = pumps.length ? view.time - pumps[pumps.length - 1] : Infinity;
    return Math.max(clamp(1 - since / 1.2), 0.9 * clamp(1 - pumped / 0.25));
  }

  // Two cannons in the corners at every combo milestone.
  function drawConfetti(p, theme, age) {
    for (let i = 0; i < CONFETTI; i++) {
      const left = i % 2 === 0;
      const vx = (0.25 + noise(i) * 0.75) * (left ? 1 : -1);
      const vy = 0.75 + noise(i + 50) * 0.75;
      const x = (left ? 0.02 : WIDTH - 0.02) + vx * age * 0.9;
      const y = 0.92 - vy * age + 0.95 * age * age;
      const w = 0.012 * Math.abs(Math.cos(age * 9 + i)) + 0.003;
      p.rect(x, y, w, 0.009, i % 3 ? theme[i % 2] : '#ffffff', clamp(1.5 - age) * 0.9);
    }
  }

  // alpha dims the crowd behind text.
  function draw(p, view, alpha = 1) {
    const mood = moodOf(view);
    const dt = Math.max(0, Math.min(0.1, (view.now - lastNow) / 1000));
    lastNow = view.now;
    // a lost combo is felt at once, trust comes back slowly
    hype += (mood.target - hype) * Math.min(1, dt * (mood.target < hype ? 5 : 2));
    const kick = Math.pow(1 - (mood.beat - Math.floor(mood.beat)), 2);
    const since = (view.now - view.milestoneAt) / 1000;
    const { run, time } = view;
    const balls = view.state === 'play';
    const hands = balls ? beachball.handsUp(run, time) : () => 0;
    const jump = jumpOf(view, since);
    drawLights(p, mood, kick);
    drawRow(p, 0, mood, jump, hands, alpha);
    if (balls) beachball.drawBalls(p, view, true);
    drawRow(p, 1, mood, jump, hands, alpha);
    if (balls) beachball.drawLights(p, run, time);
    if (since >= 0 && since < 1.5) drawConfetti(p, mood.theme, since);
  }

  CB.venue = { draw };
})(window);
