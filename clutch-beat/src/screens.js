// What ATTRACT, PLAY and RESULTS look like. Reads the game's view, never changes it.
(function (root) {
  const CB = (root.CB = root.CB || {});
  const { render, play, shape, ball, board, beachball } = CB;
  const { WIDTH, COLORS, fieldX, fieldY } = render;

  const START = { x: WIDTH / 2, y: 0.5, r: 0.14 };
  // `reach` is how far the pulsing ring travels; shorter than on ATTRACT, to stay below the caption.
  const AGAIN = { x: WIDTH / 2, y: 0.845, r: 0.1, reach: 0.35 };
  const AGAIN_DELAY = 3; // seconds before PLAY AGAIN reacts
  const FULLSCREEN = { x: WIDTH - 0.06, y: 0.94, r: 0.035 };
  const DEMO_BRIGHTNESS = 0.6;
  const DEMO_WEIGHT = 1.8; // thicker lines keep the dimmed demo readable
  const CAPTION = 'HIT THE TARGETS ON THE BEAT  \u00b7  90 SECONDS  \u00b7  MOUSE ONLY';
  const CAPTION_Y = 0.755;
  // `lead`: beats before the section starts. Usually below the targets; the first ball leaves the
  // middle free, CLUTCH waits for the big one to burst, and LAST SHOT is gone when FINISH! comes.
  const ANNOUNCE = {
    warmup: { text: 'WARM-UP', lead: 2 },
    rush: { text: 'RUSH', lead: 2 },
    ball: { text: 'KEEP IT UP!', lead: 0.5, y: 0.43 },
    clutch: { text: 'CLUTCH x2', lead: 0 },
    last: { text: 'LAST SHOT', lead: 3.5 }
  };
  const ANNOUNCE_BEATS = 4;
  const ANNOUNCE_Y = 0.77;
  const RING_BEATS = 2; // the ring closes in this time, one target after the other
  const RING_WAY = 0.13; // how far out it starts; less for small targets
  const TEACH_BEFORE = 20; // beats: the first targets say when to click
  const TEACH_LEAD = 0.25; // seconds from the word to the beat: as long as a hand needs to follow it
  const NAMED_GOLDS = 3; // the first golds say what they are
  const DOT_RADIUS = 0.0085;
  const DOT_FADE = 1.5; // seconds
  const TAU = Math.PI * 2;

  // RESULTS
  const RANK_AT = 2; // seconds: the rank lands when the score count-up ends
  const RANK_TRACE = 0.6; // seconds of outline drawing before that
  const RANK_POP = 1.6;
  const BADGE_RADIUS = 0.115;
  const BADGE_SHOCK = 0.133; // largest radius of the shockwave
  const CAP_SHIFT = 0.105; // of the size: how far capitals sit above the 'middle' baseline
  const HEAD_RADIUS = 0.022; // the pen of the stroke sweep, the largest thing on the letters
  const TRAIL = 12; // dots
  const ROW = { label: -7, score: 5.5, rank: 6.6, half: 7.4 }; // leaderboard columns, in text sizes
  const STATS = ['accuracy', 'maxCombo', 'gold', 'perfect', 'good', 'miss'];

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const format = (number) => String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // One path for all the dots of a kind; `want` picks the notes.
  function dots(p, run, radius, want) {
    const { ctx, stage } = p;
    const r = radius * stage.h;
    ctx.beginPath();
    for (let i = 0; i < run.notes.length; i++) {
      if (!want(run.results[i], i)) continue;
      const x = fieldX(run.notes[i].x) * stage.h;
      const y = fieldY(run.notes[i].y) * stage.h;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
  }

  const isHit = (result) => result === 'PERFECT' || result === 'GOOD';
  const isMiss = (result) => !isHit(result);

  // A hit leaves a short trace. It has to fade: what the shots draw is the surprise of RESULTS.
  function drawHitDots(p, run, time) {
    for (let i = 0; i < run.next; i++) {
      const age = time - run.notes[i].time;
      if (age < 0 || age >= DOT_FADE || !isHit(run.results[i])) continue;
      p.disc(fieldX(run.notes[i].x), fieldY(run.notes[i].y), DOT_RADIUS, COLORS.lime, 0.5 * (1 - age / DOT_FADE));
    }
  }

  // A thin line from the current target to the one after it.
  function drawGuide(p, run, time, weight) {
    const { notes, results, song } = run;
    const current = notes[run.next];
    if (!current || current.kind === 'pop' || play.appearTime(song, current) > time) return;
    let j = run.next + 1;
    while (j < notes.length && results[j] !== null) j++;
    const next = notes[j];
    if (!next || next.kind === 'pop' || next.time - current.time > 4 * song.beatPeriod + 1e-6) return;

    const x1 = fieldX(current.x);
    const y1 = fieldY(current.y);
    const x2 = fieldX(next.x);
    const y2 = fieldY(next.y);
    const length = Math.hypot(x2 - x1, y2 - y1);
    const from = play.radiusOf(current);
    const to = play.radiusOf(next);
    if (length > from + to) {
      const dx = (x2 - x1) / length;
      const dy = (y2 - y1) / length;
      p.line(x1 + dx * from, y1 + dy * from, x2 - dx * to, y2 - dy * to, COLORS.lime, 0.003 * weight, 0.4);
    }
    if (play.appearTime(song, next) > time) p.ring(x2, y2, to, COLORS.lime, 0.003 * weight, 0.25);
  }

  function star(p, x, y, r, color, alpha) {
    const { ctx, stage } = p;
    p.fill(color, alpha);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * TAU) / 10 - TAU / 4;
      const reach = (i % 2 ? 0.45 : 1) * r * stage.h;
      ctx.lineTo(x * stage.h + Math.cos(angle) * reach, y * stage.h + Math.sin(angle) * reach);
    }
    ctx.fill();
  }

  // What stands in the middle of a target.
  function drawFace(p, view, note, x, y, r, time, alpha) {
    if (note.kind === 'gold') {
      star(p, x, y, r * 0.55, COLORS.gold, alpha);
      const before = view.run.goldResults.slice(0, note.id).filter((result) => result !== 'SKIP').length;
      if (before < NAMED_GOLDS) p.text('BONUS', x, y - r - 0.026, 0.032, COLORS.gold, alpha);
    } else if (note.kind === 'burst') {
      p.text(String(note.order), x, y, r * 1.1, COLORS.white, alpha);
    } else if (note.kind === 'last') {
      p.ring(x, y, r * 0.78, COLORS.lime, 0.006, alpha);
      p.text('x5', x, y, r * 0.65, COLORS.white, alpha);
    } else if (note.beat < TEACH_BEFORE && view.state === 'play') {
      const k = (time - (note.time - TEACH_LEAD)) / TEACH_LEAD; // CLICK grows until the rings meet
      p.text(k >= 0 ? 'CLICK' : 'WAIT', x, y, r * (k >= 0 ? 0.42 + 0.14 * Math.min(1, k) : 0.4), COLORS.white, alpha * (k >= 0 ? 1 : 0.6));
    } else {
      p.disc(x, y, r * 0.2, COLORS.lime, alpha);
    }
  }

  // One target at a time is lit: the one to hit now. The next ones are only shades of it. The white
  // ring belongs to it alone; gold beside it has a golden one.
  function drawTarget(p, view, run, note, lit, time, weight) {
    const { song } = run;
    const gold = note.kind === 'gold';
    const color = gold ? COLORS.gold : COLORS.lime;
    const late = clamp((time - note.time) / CB.judge.WINDOWS.GOOD);
    const alpha = clamp((time - play.appearTime(song, note)) / 0.12) * (1 - 0.7 * late);
    const r = play.radiusOf(note);
    const x = fieldX(note.x) + render.shakeOf(view, note);
    const y = fieldY(note.y);

    const beat = play.beatAt(song, time);
    const pulse = 1 - (beat - Math.floor(beat));
    p.disc(x, y, r, COLORS.bg, 0.75 * alpha);
    p.disc(x, y, r, color, (lit ? 0.26 + 0.14 * pulse : 0.05) * alpha);
    p.ring(x, y, r, color, (lit ? 0.009 : 0.005) * weight, (lit ? 1 : 0.45) * alpha);
    drawFace(p, view, note, x, y, r, time, (lit ? 1 : 0.45) * alpha);

    // The ring meets the target exactly on the beat.
    const k = (note.time - time) / (RING_BEATS * song.beatPeriod);
    if (k <= 0 || k > 1) return;
    const way = RING_WAY * Math.min(1, note.radiusScale);
    p.ring(x, y, r + way * k, lit && !gold ? COLORS.white : color, (gold ? 0.004 : 0.006) * weight, (gold ? 0.7 : lit ? 0.95 : 0.3) * Math.min(1, (1 - k) * 8));
  }

  function drawTargets(p, view, run, time, weight) {
    const { notes, results, golds, goldResults, song } = run;
    let end = run.next;
    while (end < notes.length && notes[end].time - run.maxApproach <= time) end++;
    // Latest first, so the most urgent target is on top.
    for (let i = end - 1; i >= run.next; i--) {
      if (results[i] === null && notes[i].kind !== 'pop' && play.appearTime(song, notes[i]) <= time) drawTarget(p, view, run, notes[i], i === run.next, time, weight);
    }
    for (let i = run.goldUp - 1; i >= run.goldNext; i--) {
      if (goldResults[i] === null) drawTarget(p, view, run, golds[i], true, time, weight);
    }
  }

  function drawField(p, view, run, time, weight = 1) {
    drawGuide(p, run, time, weight);
    drawTargets(p, view, run, time, weight);
  }

  // Big words, `beats` long, from the beat `from` on.
  function announce(p, text, beat, from, beats, y = ANNOUNCE_Y, x = WIDTH / 2) {
    const u = (beat - from) / beats;
    if (u < 0 || u >= 1) return;
    const size = 0.12;
    const half = 0.027 * text.length;
    const alpha = Math.min(1, u * 8, (1 - u) * 5);
    p.text(text, x, y, size * (1 + 0.25 * Math.max(0, 1 - u * 6)), COLORS.white, 0.85 * alpha, 'center', 900);
    p.rect(x - half, y + size * 0.6, 2 * half, 0.008, COLORS.lime, alpha);
  }

  function drawAnnouncement(p, song, beat) {
    for (const { id, from } of song.sections) {
      const words = ANNOUNCE[id];
      if (words) announce(p, words.text, beat, from - words.lead, ANNOUNCE_BEATS, words.y);
    }
    announce(p, 'TWO!', beat, ball.BALLS[1].thrown + 0.4, 2.6, 0.36, 1.42); // above the targets, where the ball comes from
  }

  // What to do with the big ball: the words light up one after the other, the button flashes. Once it is
  // full there is nothing left to do, and one word says so.
  function drawPumping(p, run, time) {
    const beat = play.beatAt(run.song, time);
    const { from, to, paid } = ball.PUMP;
    const alpha = Math.min(1, (beat - from + 0.5) * 4, (to - 0.2 - beat) * 5);
    if (alpha <= 0) return;
    const y = 0.79;
    const { pumps } = run;
    if (pumps.length >= paid) {
      const [full, last] = [pumps[paid - 1], pumps[pumps.length - 1]].map((clicked) => time - clicked);
      p.edged('MAX!', WIDTH / 2, y + 0.01, 0.1 * (1 + 0.35 * clamp(1 - full * 5) + 0.12 * clamp(1 - last * 8)), COLORS.gold, alpha, 900);
      return;
    }
    const clicks = beat * 2; // five a second
    const lit = Math.floor(clicks) % 3;
    for (let i = 0; i < 3; i++) {
      p.edged('CLICK!', WIDTH / 2 + (i - 1) * 0.35, y, i === lit ? 0.086 : 0.074, i === lit ? COLORS.lime : COLORS.white, (i === lit ? 1 : 0.7) * alpha, 900);
    }
    for (const side of [-1, 1]) render.drawMouse(p, WIDTH / 2 + side * 0.63, y, clicks % 1 < 0.5);
  }

  // After the last shot the song still rings for some seconds. Nobody should wait for a target.
  function drawFinish(p, run, time) {
    const age = time - run.notes[run.notes.length - 1].time - 0.45;
    if (age < 0 || run.next < run.notes.length) return;
    const pop = 1 + 0.5 * Math.max(0, 1 - age * 6);
    p.text('FINISH!', WIDTH / 2, 0.42, 0.19 * pop, COLORS.white, clamp(age * 8), 'center', 900);
    p.rect(WIDTH / 2 - 0.34 * clamp(age * 3), 0.55, 0.68 * clamp(age * 3), 0.01, COLORS.lime);
  }

  // The bar on top is the recording of this run: the melody that was missed stays dark in it.
  function drawTake(p, run, time) {
    const { song } = run;
    const x = (seconds) => WIDTH * clamp(seconds / song.resultsAt);
    p.rect(0, 0, x(time), 0.012, COLORS.lime);
    if (!run.phrases) run.phrases = play.phrases(song, run);
    for (const { from, to } of play.gaps(run, run.phrases, time)) p.rect(x(from), 0, x(Math.min(to, time)) - x(from), 0.012, COLORS.coral);
  }

  function drawHud(p, view, run, time) {
    const { song } = run;
    const { score, combo } = run.tally;
    p.rect(0, 0, WIDTH, 0.012, COLORS.white, 0.12);
    drawTake(p, run, time);
    p.text(play.sectionAt(song, play.beatAt(song, time)).label, 0.04, 0.06, 0.038, COLORS.lime, 1, 'left');
    p.text(format(score), WIDTH - 0.04, 0.06, 0.062, COLORS.white, 1, 'right');
    const multiplier = CB.judge.multiplier(combo);
    if (multiplier > 1) p.text(`x${multiplier.toFixed(1)}`, WIDTH - 0.04, 0.108, 0.026, COLORS.lime, 1, 'right');
    if (combo > 0) {
      // A milestone swells the number, which stays above the play field.
      const swell = clamp(1 - (view.now - view.milestoneAt) / 700);
      p.text(String(combo), WIDTH / 2, 0.06, 0.07 * (1 + 0.6 * swell), swell > 0 ? COLORS.lime : run.tally.golden ? COLORS.gold : COLORS.white);
      p.text('COMBO', WIDTH / 2, 0.108, 0.02, COLORS.white, 0.6 * (1 - swell));
    }
    for (const line of song.captions) {
      if (time < line.t0 || time >= line.t1) continue;
      p.rect(0, 0.905, WIDTH, 0.06, COLORS.bg, 0.6); // the caption stays readable on top of the crowd
      p.text(line.text, WIDTH / 2, 0.935, 0.036, COLORS.white, 1, 'center', 600);
    }
  }

  const pulseOf = (view) => clamp(1 - (view.now - view.pulseAt) / 300);
  const pressOf = (view) => clamp(1 - (view.now - view.pressedAt) / 150);

  // Whoever is doing well enough for gold has it in the hand.
  const cursorColor = (view) => (view.run.tally.golden && view.state === 'play' ? COLORS.gold : COLORS.white);

  function drawBotCursor(p, view, pressed = 0, scale = 1) {
    render.drawRingCursor(p, fieldX(view.botCursor.x), fieldY(view.botCursor.y), pressed, scale, cursorColor(view));
  }

  function drawPlay(p, view, effects) {
    const { run, time } = view;
    const { ctx, stage } = p;
    const quake = beachball.quake(run, time);
    ctx.save();
    ctx.translate(quake.x * stage.h, quake.y * stage.h);
    render.drawGrid(p, pulseOf(view));
    drawAnnouncement(p, run.song, play.beatAt(run.song, time));
    if (CB.venue) CB.venue.draw(p, view);
    beachball.drawRest(p, run, time);
    drawHitDots(p, run, time);
    drawField(p, view, run, time);
    drawPumping(p, run, time);
    beachball.drawBig(p, run, time);
    effects.draw(p, view.now);
    beachball.drawBalls(p, view); // nothing lies over a ball that is in the air
    ctx.restore();
    drawFinish(p, run, time);
    if (view.leaving) {
      p.rect(0, 0.72, WIDTH, 0.1, COLORS.bg, 0.7);
      p.text(`STILL THERE?  MOVE THE MOUSE  ${view.leaving}`, WIDTH / 2, 0.77, 0.05, COLORS.white);
    }
    drawHud(p, view, run, time);
    if (view.bot) drawBotCursor(p, view);
    else if (view.hasCursor) render.drawRingCursor(p, view.cursor.x, view.cursor.y, pressOf(view), 1, cursorColor(view));
  }

  // The pulsing round button shared by CLICK TO PLAY and PLAY AGAIN.
  function drawButton(p, button, label, size, view) {
    const phase = (view.now % 800) / 800;
    const { x, y, r, reach = 0.55 } = button;
    p.ring(x, y, r * (1 + reach * phase), COLORS.lime, 0.008, 1 - phase);
    p.disc(x, y, r * (1 + 0.04 * Math.cos(phase * TAU)), COLORS.lime);
    p.ring(x, y, r * 0.86, COLORS.bg, 0.004, 0.5);
    p.text(label, x, y, size, COLORS.bg, 1, 'center', 900);
  }

  function drawRows(p, rows, x, y, step, size, highlight) {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const top = y + i * step;
      const own = row.player === highlight;
      if (own) p.rect(x - size * ROW.half, top - step / 2, size * ROW.half * 2, step, COLORS.lime);
      const color = own ? COLORS.bg : COLORS.white;
      p.text(board.playerLabel(row.player), x + size * ROW.label, top, size, color, 1, 'left');
      p.text(format(row.score), x + size * ROW.score, top, size, color, 1, 'right');
      p.text(row.rank || '', x + size * ROW.rank, top, size, own ? COLORS.bg : COLORS.lime);
    }
  }

  // Bars that jump with every hit of the demo.
  function drawEqualizer(p, cx, cy, now, pulse) {
    const count = 33;
    for (let i = 0; i < count; i++) {
      const level = Math.abs(Math.sin(i * 1.9 + now / 210)) * (0.25 + 0.75 * pulse);
      const h = 0.005 + 0.036 * level;
      p.rect(cx + (i - count / 2) * 0.019, cy - h / 2, 0.011, h, COLORS.lime, 0.55 + 0.45 * pulse);
    }
  }

  function drawAttract(p, view, effects) {
    const { run, time } = view;
    render.drawGrid(p, pulseOf(view));
    if (CB.venue) CB.venue.draw(p, view); // below the demo targets, dimmed with them
    drawField(p, view, run, time, DEMO_WEIGHT);
    effects.draw(p, view.now);
    // the ghost cursor "clicks" on every hit
    drawBotCursor(p, view, pulseOf(view), DEMO_WEIGHT);
    p.rect(0, 0, WIDTH, 1, COLORS.bg, 1 - DEMO_BRIGHTNESS);

    const pulse = pulseOf(view);
    render.drawLogo(p, WIDTH / 2, 0.165 - 0.004 * pulse, 0.17, pulse);
    drawEqualizer(p, WIDTH / 2, 0.29, view.now, pulse);
    drawButton(p, START, view.loading ? 'LOADING' : 'CLICK TO PLAY', 0.025, view);
    p.text(CAPTION, WIDTH / 2, CAPTION_Y, 0.03, COLORS.white);

    const side = WIDTH - 0.21;
    p.rect(side - 0.19, 0.32, 0.38, 0.31, COLORS.bg, 0.8);
    p.text("TODAY'S BEST", side, 0.36, 0.028, COLORS.lime);
    if (view.board.length === 0) p.text('BE THE FIRST', side, 0.43, 0.024, COLORS.white, 0.7);
    else drawRows(p, view.board, side, 0.41, 0.045, 0.022);
    drawFullscreenIcon(p);
  }

  // Four corner brackets.
  function drawFullscreenIcon(p) {
    const { x, y } = FULLSCREEN;
    const half = 0.018;
    const arm = 0.012;
    for (let dx = -1; dx <= 1; dx += 2) {
      for (let dy = -1; dy <= 1; dy += 2) {
        const cx = x + dx * half;
        const cy = y + dy * half;
        p.line(cx, cy, cx - dx * arm, cy, COLORS.white, 0.004, 0.7);
        p.line(cx, cy, cx, cy - dy * arm, COLORS.white, 0.004, 0.7);
      }
    }
  }

  // The RESULTS layout. Every box is {x, y, w, h} in stage units (the stage is 16/9 x 1) and
  // covers the largest extent its element reaches in any animation; `texts` are anchored inside.

  // Upper bound of the width of a bold sans-serif string (DejaVu Sans Bold, a wide fallback).
  function widthOf(value, size) {
    let em = 0;
    for (const c of value) em += /[MW%]/.test(c) ? 1.11 : /[A-Z]/.test(c) ? 0.86 : /\d/.test(c) ? 0.7 : 0.46;
    return em * size;
  }

  const textAt = (text, x, y, size, align = 'center') => ({ text, x, y, size, align });
  const boxOf = (left, top, right, bottom, parts) => ({ x: left, y: top, w: right - left, h: bottom - top, ...parts });
  const around = (x, y, halfW, halfH, parts) => boxOf(x - halfW, y - halfH, x + halfW, y + halfH, parts);

  // The smallest box that holds all the texts and reaches down to `floor`.
  function textBox(texts, parts, floor = 0) {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = floor;
    for (const t of texts) {
      const width = widthOf(t.text, t.size);
      const from = t.x - (t.align === 'left' ? 0 : t.align === 'right' ? width : width / 2);
      left = Math.min(left, from);
      right = Math.max(right, from + width);
      top = Math.min(top, t.y - t.size / 2);
      bottom = Math.max(bottom, t.y + t.size / 2);
    }
    return boxOf(left, top, right, bottom, { texts, ...parts });
  }

  function lettersBox() {
    const { points } = shape.makeShape(2000);
    const xs = points.map((point) => fieldX(point.x));
    const ys = points.map((point) => fieldY(point.y));
    const pad = HEAD_RADIUS + 0.0005; // the samples may just miss the extremes of the outline
    return boxOf(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad);
  }

  function statBox(label, value, x, color) {
    return textBox([textAt(label, x, 0.068, 0.019), textAt(value, x, 0.117, 0.042)], { color });
  }

  // One line under the letters, in two colours when shots are missing.
  function captionBoxes(layout, gaps) {
    const size = 0.021;
    const y = 0.682;
    const drew = 'EVERY HIT YOU LANDED DREW THIS';
    if (gaps === 0) {
      layout.caption = textBox([textAt(drew, WIDTH / 2, y, size)]);
      return;
    }
    const missing = `${gaps} ${gaps === 1 ? 'SHOT' : 'SHOTS'} MISSING`;
    const gap = 0.03;
    // real fonts are about 0.85 of the upper bound: that centres the pair on screen
    const split = WIDTH / 2 + (0.85 * (widthOf(drew, size) - widthOf(missing, size)) - gap) / 2;
    layout.caption = textBox([textAt(drew, split, y, size, 'right')]);
    layout.shotsMissing = textBox([textAt(missing, split + gap, y, size, 'left')]);
  }

  function rankBoxes(layout, rank, line) {
    const x = 0.14;
    const y = 0.49;
    const letter = textAt(rank, x, y + CAP_SHIFT * 0.17, 0.17);
    const popped = letter.size * RANK_POP;
    const halfW = Math.max(BADGE_SHOCK * Math.sin(TAU / 6), widthOf(rank, popped) / 2) + 0.004;
    layout.rankLabel = textBox([textAt('RANK', x, 0.32, 0.026)]);
    layout.rankBadge = boxOf(
      x - halfW, y - BADGE_SHOCK - 0.004, x + halfW, y + CAP_SHIFT * popped + popped / 2,
      { cx: x, cy: y, texts: [letter] }
    );
    layout.rankLine = textBox([textAt(line, 0.03, 0.72, 0.052, 'left')], { ruleY: 0.752 }, 0.76);
  }

  function boardBoxes(layout, rows, own) {
    const x = WIDTH - 0.14;
    const step = 0.048;
    const size = 0.017;
    layout.boardTitle = textBox([textAt("TODAY'S BEST", x, 0.32, 0.026)]);
    rows.forEach((row, i) => {
      const y = 0.375 + i * step;
      layout[`row${i}`] = around(x, y, size * ROW.half, step / 2, {
        own: row.player === own,
        texts: [
          textAt(board.playerLabel(row.player), x + size * ROW.label, y, size, 'left'),
          textAt(format(row.score), x + size * ROW.score, y, size, 'right'),
          textAt(row.rank || '', x + size * ROW.rank, y, size)
        ]
      });
    });
  }

  function resultsLayout(result) {
    const { counts } = result;
    const half = AGAIN.r * (1 + AGAIN.reach) + 0.004;
    const layout = {
      player: textBox([textAt(board.playerLabel(result.player), WIDTH / 2, 0.042, 0.032)]),
      score: textBox([textAt(format(result.score), WIDTH / 2, 0.128, 0.12)], { ruleY: 0.19 }, 0.196),
      accuracy: statBox('ACCURACY', `${(result.accuracy * 100).toFixed(1)}%`, 0.12, COLORS.white),
      maxCombo: statBox('MAX COMBO', String(result.maxCombo), 0.345, COLORS.white),
      gold: statBox('BONUS', String(result.gold), 0.51, COLORS.gold),
      perfect: statBox('PERFECT', String(counts.PERFECT), 1.39, COLORS.lime),
      good: statBox('GOOD', String(counts.GOOD), 1.53, COLORS.white),
      miss: statBox('MISS', String(counts.MISS), 1.67, COLORS.coral),
      letters: lettersBox(),
      again: around(AGAIN.x, AGAIN.y, half, half, { texts: [textAt('PLAY AGAIN', AGAIN.x, AGAIN.y, 0.024)] })
    };
    captionBoxes(layout, result.gaps);
    rankBoxes(layout, result.rank, result.line);
    boardBoxes(layout, result.rows, result.player);
    return layout;
  }

  // Built once per result and per run, so that a frame allocates nothing of its own.
  let shown = null;
  let pen = null;

  function shownFor(result) {
    if (!shown || shown.result !== result) {
      const layout = resultsLayout(result);
      shown = { result, layout, rows: result.rows.map((row, i) => layout[`row${i}`]) };
    }
    return shown;
  }

  // The notes in the order a pen draws the letters (the order of the shape, not of the song).
  function penFor(run) {
    if (!pen || pen.run !== run) {
      const { notes } = run;
      const { points, spacing } = shape.makeShape(notes.length);
      const nearest = (note) => points.reduce(
        (best, point, i) => (shape.distance(note, point) < shape.distance(note, points[best]) ? i : best), 0
      );
      const place = notes.map(nearest);
      const order = notes.map((note, i) => i).sort((a, b) => place[a] - place[b]);
      // no line from one letter to the next
      const joined = order.map((i, k) => k > 0 && shape.distance(notes[order[k - 1]], notes[i]) < 1.5 * spacing);
      pen = { run, order, joined };
    }
    return pen;
  }

  // Path of the hit dots between two positions of the pen.
  function penDots(p, run, order, radius, from, to) {
    const { ctx, stage } = p;
    const r = radius * stage.h;
    ctx.beginPath();
    for (let k = from; k < to; k++) {
      const i = order[k];
      if (!isHit(run.results[i])) continue;
      const x = fieldX(run.notes[i].x) * stage.h;
      const y = fieldY(run.notes[i].y) * stage.h;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
  }

  // Path of the strokes between neighbouring hits; a miss leaves the line broken.
  function penLines(p, run, { order, joined }, from, to) {
    const { ctx, stage } = p;
    ctx.beginPath();
    for (let k = Math.max(1, from); k < to; k++) {
      const a = order[k - 1];
      const b = order[k];
      if (!joined[k] || !isHit(run.results[a]) || !isHit(run.results[b])) continue;
      ctx.moveTo(fieldX(run.notes[a].x) * stage.h, fieldY(run.notes[a].y) * stage.h);
      ctx.lineTo(fieldX(run.notes[b].x) * stage.h, fieldY(run.notes[b].y) * stage.h);
    }
  }

  function drawReveal(p, view) {
    const { run, revealed } = view;
    const stroke = penFor(run);
    const { order } = stroke;
    dots(p, run, DOT_RADIUS, isMiss);
    p.stroke(COLORS.grey, 0.0022, 1);
    p.ctx.stroke();
    penDots(p, run, order, DOT_RADIUS, revealed, order.length);
    p.fill(COLORS.lime, 0.18);
    p.ctx.fill();
    penLines(p, run, stroke, 0, revealed);
    p.stroke(COLORS.lime, 0.007, 0.5);
    p.ctx.stroke();
    penDots(p, run, order, DOT_RADIUS * 2, 0, revealed);
    p.fill(COLORS.lime, 0.14);
    p.ctx.fill();
    penDots(p, run, order, DOT_RADIUS, 0, revealed);
    p.fill(COLORS.lime, 1);
    p.ctx.fill();
    if (revealed === 0 || revealed >= order.length) return;

    penLines(p, run, stroke, revealed - TRAIL, revealed);
    p.stroke(COLORS.white, 0.009, 0.9);
    p.ctx.stroke();
    const tip = run.notes[order[revealed - 1]];
    p.disc(fieldX(tip.x), fieldY(tip.y), HEAD_RADIUS, COLORS.white, 0.3);
    p.disc(fieldX(tip.x), fieldY(tip.y), DOT_RADIUS * 1.4, COLORS.white);
  }

  function write(p, t, color, alpha = 1, weight = 800, scale = 1) {
    p.text(t.text, t.x, t.y, t.size * scale, color, alpha, t.align, weight);
  }

  function drawStat(p, box) {
    write(p, box.texts[0], COLORS.white, 0.5);
    write(p, box.texts[1], box.color);
  }

  // Path of the first `part` (0..1) of a hexagon's outline, clockwise from the top.
  function hexagon(p, x, y, r, part = 1) {
    const { ctx, stage } = p;
    const h = stage.h;
    ctx.beginPath();
    ctx.moveTo(x * h, (y - r) * h);
    for (let side = 0; side < 6; side++) {
      const t = clamp(part * 6 - side);
      if (t === 0) break;
      const a = (side * TAU) / 6;
      const b = a + TAU / 6;
      const sin = Math.sin(a) + (Math.sin(b) - Math.sin(a)) * t;
      const cos = Math.cos(a) + (Math.cos(b) - Math.cos(a)) * t;
      ctx.lineTo((x + r * sin) * h, (y - r * cos) * h);
    }
    if (part >= 1) ctx.closePath();
  }

  // The rank is an event: the badge outline is traced, the letter slams in, a shockwave
  // leaves it and the verdict follows.
  function drawRank(p, layout, color, age) {
    const { rankLabel, rankBadge, rankLine } = layout;
    const { cx, cy } = rankBadge;
    const letter = rankBadge.texts[0];
    const since = age - RANK_AT;
    write(p, rankLabel.texts[0], COLORS.white, 0.6);

    if (since < 0) {
      p.stroke(COLORS.grey, 0.005, 0.6);
      hexagon(p, cx, cy, BADGE_RADIUS);
      p.ctx.stroke();
      const traced = clamp(1 + since / RANK_TRACE);
      if (traced > 0) {
        p.stroke(COLORS.white, 0.008, 1);
        hexagon(p, cx, cy, BADGE_RADIUS, traced);
        p.ctx.stroke();
      }
      return;
    }

    const slam = clamp(1 - since / 0.25);
    hexagon(p, cx, cy, BADGE_RADIUS);
    p.fill(color, 0.14 + 0.4 * slam);
    p.ctx.fill();
    p.stroke(color, 0.008, 1);
    p.ctx.stroke();
    const wave = since / 0.5;
    if (wave < 1) {
      p.stroke(color, 0.008, 1 - wave);
      hexagon(p, cx, cy, BADGE_RADIUS / 2 + (BADGE_SHOCK - BADGE_RADIUS / 2) * (1 - (1 - wave) * (1 - wave)));
      p.ctx.stroke();
    }
    const size = letter.size * (1 + (RANK_POP - 1) * slam);
    p.text(letter.text, cx, cy + CAP_SHIFT * size, size, slam > 0 ? COLORS.white : color, 1, 'center', 900);

    const shownLine = clamp((since - 0.2) / 0.25);
    if (shownLine > 0) {
      const verdict = rankLine.texts[0];
      write(p, verdict, color, shownLine, 900, 0.7 + 0.3 * shownLine);
      p.rect(verdict.x, rankLine.ruleY, 0.16 * shownLine, 0.008, color);
    }
  }

  // Greyed out, with a countdown around it, until it reacts.
  function drawAgain(p, box, view, age) {
    const label = box.texts[0];
    if (age >= AGAIN_DELAY) {
      drawButton(p, AGAIN, label.text, label.size, view);
      return;
    }
    const { x, y, r } = AGAIN;
    const { ctx, stage } = p;
    p.ring(x, y, r, COLORS.grey, 0.005, 0.6);
    p.stroke(COLORS.lime, 0.005, 0.7);
    ctx.beginPath();
    ctx.arc(x * stage.h, y * stage.h, r * stage.h, -TAU / 4, -TAU / 4 + TAU * clamp(age / AGAIN_DELAY));
    ctx.stroke();
    write(p, label, COLORS.grey);
  }

  function drawResults(p, view, effects) {
    const { result } = view;
    const { layout, rows } = shownFor(result);
    const age = (view.now - view.stateStart) / 1000;
    const color = result.rank === 'D' ? COLORS.coral : COLORS.lime;
    const flash = age >= RANK_AT ? clamp(1 - (age - RANK_AT) / 0.5) : 0;
    render.drawGrid(p, Math.max(pulseOf(view), flash));
    if (CB.venue) CB.venue.draw(p, view, 0.75);
    if (flash > 0) p.rect(0, 0, WIDTH, 1, color, 0.1 * flash);
    drawReveal(p, view);

    write(p, layout.player.texts[0], COLORS.lime);
    const counted = 1 - Math.pow(1 - clamp(age / RANK_AT), 3);
    const score = layout.score.texts[0];
    const value = counted < 1 ? format(Math.round(result.score * counted)) : score.text;
    p.text(value, score.x, score.y, score.size, COLORS.white, 1, 'center', 900);
    p.rect(score.x - 0.15 * counted, layout.score.ruleY, 0.3 * counted, 0.006, COLORS.lime);
    for (let i = 0; i < STATS.length; i++) drawStat(p, layout[STATS[i]]);

    write(p, layout.caption.texts[0], COLORS.white, 0.8);
    if (layout.shotsMissing) write(p, layout.shotsMissing.texts[0], COLORS.coral);

    write(p, layout.boardTitle.texts[0], COLORS.lime);
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.own) p.rect(row.x, row.y, row.w, row.h, COLORS.lime);
      const ink = row.own ? COLORS.bg : COLORS.white;
      write(p, row.texts[0], ink);
      write(p, row.texts[1], ink);
      write(p, row.texts[2], row.own ? COLORS.bg : COLORS.lime);
    }

    drawRank(p, layout, color, age);
    drawAgain(p, layout.again, view, age);
    effects.draw(p, view.now);
  }

  const SCREENS = { attract: drawAttract, how: (p, view) => CB.how.draw(p, view), play: drawPlay, results: drawResults };

  function draw(p, view, effects) {
    SCREENS[view.state](p, view, effects);
    const fade = (view.now - view.fadeStart) / 600;
    if (fade < 1) p.rect(0, 0, WIDTH, 1, COLORS.bg, 1 - fade);
  }

  CB.screens = { START, AGAIN, AGAIN_DELAY, FULLSCREEN, CAPTION_Y, draw, drawButton, resultsLayout };
})(window);
