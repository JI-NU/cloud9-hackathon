// Canvas, drawing helpers and effects. Everything is drawn in "stage units": 1 is the
// height of the letterboxed 16:9 stage, so the stage is 16/9 wide and 1 high.
(function (root) {
  const CB = (root.CB = root.CB || {});

  const WIDTH = 16 / 9;
  const COLORS = {
    bg: '#0d0f14',
    bar: '#05060a',
    lime: '#c6ff3d',
    coral: '#ff5a4f',
    cyan: '#3de0ff',
    gold: '#ffd23f',
    white: '#ffffff',
    grey: '#6b7080'
  };
  // Named fonts, not system-ui: on a Japanese Windows system-ui is Yu Gothic UI, which has no heavy weight.
  const FONT = '"Segoe UI", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  const HEAVY = '"Segoe UI Black", "Arial Black", "Avenir Next", "Helvetica Neue", sans-serif';
  const TAU = Math.PI * 2;

  // What was clicked too early shakes for a moment: this far it is beside its place.
  function shakeOf(view, note) {
    const since = view.shakeAt.has(note) ? (view.now - view.shakeAt.get(note)) / 1000 : Infinity;
    return since < 0.25 ? Math.sin(since * 75) * 0.014 * (1 - since * 4) : 0;
  }

  function fieldX(x) {
    return x * WIDTH;
  }

  function fieldY(y) {
    const { top, bottom } = CB.shape.FIELD;
    return top + y * (1 - top - bottom);
  }

  function createStage(canvas) {
    const ctx = canvas.getContext('2d');
    const stage = { ctx, x: 0, y: 0, w: 0, h: 0, windowWidth: 0, windowHeight: 0, dpr: 0 };

    stage.resize = () => {
      stage.dpr = window.devicePixelRatio || 1;
      stage.windowWidth = window.innerWidth;
      stage.windowHeight = window.innerHeight;
      stage.h = Math.min(stage.windowHeight, stage.windowWidth / WIDTH);
      stage.w = stage.h * WIDTH;
      stage.x = (stage.windowWidth - stage.w) / 2;
      stage.y = (stage.windowHeight - stage.h) / 2;
      canvas.width = Math.round(stage.windowWidth * stage.dpr);
      canvas.height = Math.round(stage.windowHeight * stage.dpr);
    };

    stage.begin = () => {
      if ((window.devicePixelRatio || 1) !== stage.dpr) stage.resize();
      const { dpr } = stage;
      ctx.setTransform(dpr, 0, 0, dpr, stage.x * dpr, stage.y * dpr);
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, stage.w, stage.h);
    };

    // Letterbox bars go on last so that nothing spills out of the stage.
    stage.end = () => {
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLORS.bar;
      if (stage.x > 0.5) {
        ctx.fillRect(-stage.x, 0, stage.x, stage.h);
        ctx.fillRect(stage.w, 0, stage.x, stage.h);
      }
      if (stage.y > 0.5) {
        ctx.fillRect(0, -stage.y, stage.w, stage.y);
        ctx.fillRect(0, stage.h, stage.w, stage.y);
      }
    };

    stage.resize();
    return stage;
  }

  function createPainter(stage) {
    const { ctx } = stage;

    function fill(color, alpha) {
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
    }

    function stroke(color, width, alpha) {
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.strokeStyle = color;
      ctx.lineWidth = width * stage.h;
    }

    return {
      ctx,
      stage,
      disc(x, y, r, color, alpha = 1) {
        fill(color, alpha);
        ctx.beginPath();
        ctx.arc(x * stage.h, y * stage.h, r * stage.h, 0, TAU);
        ctx.fill();
      },
      ring(x, y, r, color, width, alpha = 1) {
        stroke(color, width, alpha);
        ctx.beginPath();
        ctx.arc(x * stage.h, y * stage.h, r * stage.h, 0, TAU);
        ctx.stroke();
      },
      line(x1, y1, x2, y2, color, width, alpha = 1) {
        stroke(color, width, alpha);
        ctx.beginPath();
        ctx.moveTo(x1 * stage.h, y1 * stage.h);
        ctx.lineTo(x2 * stage.h, y2 * stage.h);
        ctx.stroke();
      },
      rect(x, y, w, h, color, alpha = 1) {
        fill(color, alpha);
        ctx.fillRect(x * stage.h, y * stage.h, w * stage.h, h * stage.h);
      },
      text(value, x, y, size, color, alpha = 1, align = 'center', weight = 800) {
        fill(color, alpha);
        ctx.font = `${weight} ${Math.max(1, size * stage.h).toFixed(1)}px ${weight < 800 ? FONT : HEAVY}`;
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.fillText(value, x * stage.h, y * stage.h);
      },
      // with a dark edge, readable over rings, the crowd and the grid
      edged(value, x, y, size, color, alpha = 1, weight = 800) {
        stroke(COLORS.bg, Math.max(0.007, size * 0.12), alpha);
        ctx.lineJoin = 'round';
        ctx.font = `${weight} ${Math.max(1, size * stage.h).toFixed(1)}px ${HEAVY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText(value, x * stage.h, y * stage.h);
        this.text(value, x, y, size, color, alpha, 'center', weight);
      },
      fill,
      stroke
    };
  }

  // The background: a soft centre glow, a fine grid with heavier lines every fifth step, and a
  // vignette. `pulse` (0..1) brightens the grid and the glow on a hit. The two gradients are
  // rebuilt only when the stage size changes.
  const backdrop = { h: 0, w: 0, glow: null, vignette: null };
  function backdropFor(ctx, stage) {
    if (backdrop.h !== stage.h || backdrop.w !== stage.w) {
      backdrop.h = stage.h;
      backdrop.w = stage.w;
      const cx = stage.w / 2;
      const cy = stage.h / 2;
      backdrop.glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, stage.h * 0.75);
      backdrop.glow.addColorStop(0, 'rgba(198,255,61,1)');
      backdrop.glow.addColorStop(1, 'rgba(198,255,61,0)');
      backdrop.vignette = ctx.createRadialGradient(cx, cy, stage.h * 0.45, cx, cy, stage.w * 0.62);
      backdrop.vignette.addColorStop(0, 'rgba(5,6,10,0)');
      backdrop.vignette.addColorStop(1, 'rgba(5,6,10,0.85)');
    }
    return backdrop;
  }

  // The title: slanted, half white and half lime, with a neon edge that swells on the beat (0..1).
  function drawLogo(p, x, y, size, beat = 0, align = 'center') {
    const { ctx, stage } = p;
    const px = Math.max(1, size * stage.h);
    ctx.save();
    ctx.translate(x * stage.h, y * stage.h);
    ctx.transform(1, 0, -0.17, 1, 0, 0);
    ctx.font = `900 ${px.toFixed(1)}px ${HEAVY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const from = align === 'left' ? 0 : -ctx.measureText('CLUTCH BEAT').width / 2;
    p.stroke(COLORS.lime, size * 0.36, 0.05 + 0.09 * beat);
    ctx.strokeText('CLUTCH BEAT', from, 0);
    p.stroke(COLORS.lime, size * 0.2, 0.12 + 0.2 * beat);
    ctx.strokeText('CLUTCH BEAT', from, 0);
    p.stroke(COLORS.bg, size * 0.09, 1);
    ctx.strokeText('CLUTCH BEAT', from, 0);
    p.fill(COLORS.lime, 1);
    ctx.fillText('CLUTCH BEAT', from, 0);
    p.fill(COLORS.white, 1);
    ctx.fillText('CLUTCH', from, 0);
    ctx.restore();
  }

  function drawGrid(p, pulse) {
    const { ctx, stage } = p;
    const back = backdropFor(ctx, stage);
    ctx.globalAlpha = 0.035 + 0.075 * pulse;
    ctx.fillStyle = back.glow;
    ctx.fillRect(0, 0, stage.w, stage.h);

    const step = stage.h / 10;
    p.stroke(COLORS.lime, 0.0015, 0.04 + 0.14 * pulse);
    ctx.beginPath();
    for (let x = step / 2; x < stage.w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, stage.h);
    }
    for (let y = step / 2; y < stage.h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(stage.w, y);
    }
    ctx.stroke();
    // heavier lines every fifth step give the field a sense of scale
    p.stroke(COLORS.lime, 0.003, 0.05 + 0.2 * pulse);
    ctx.beginPath();
    for (let x = stage.w / 2 % (step * 5); x < stage.w; x += step * 5) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, stage.h);
    }
    ctx.moveTo(0, stage.h / 2);
    ctx.lineTo(stage.w, stage.h / 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.fillStyle = back.vignette;
    ctx.fillRect(0, 0, stage.w, stage.h);
  }

  function drawRingCursor(p, x, y, pressed, scale = 1, color = COLORS.white) {
    const r = (0.018 - 0.006 * pressed) * scale;
    p.ring(x, y, r, COLORS.bg, 0.009 * scale, 0.8);
    p.ring(x, y, r, color, 0.004 * scale);
    p.disc(x, y, 0.0035 * scale, color, 0.9);
    if (pressed > 0) p.ring(x, y, r * (1 + 1.2 * (1 - pressed)), COLORS.lime, 0.003 * scale, 0.8 * pressed);
  }

  // The left button lights up while it is pressed.
  function drawMouse(p, x, y, down) {
    const { ctx, stage } = p;
    const r = 0.034;
    const half = 0.018;
    const body = () => {
      ctx.beginPath();
      ctx.arc(x * stage.h, (y - half) * stage.h, r * stage.h, Math.PI, TAU);
      ctx.arc(x * stage.h, (y + half) * stage.h, r * stage.h, 0, Math.PI);
      ctx.closePath();
    };
    body();
    p.fill(COLORS.bg, 0.9);
    ctx.fill();
    if (down) {
      ctx.beginPath();
      ctx.moveTo(x * stage.h, (y - half) * stage.h);
      ctx.arc(x * stage.h, (y - half) * stage.h, r * stage.h, Math.PI, 1.5 * Math.PI);
      ctx.closePath();
      p.fill(COLORS.lime, 1);
      ctx.fill();
      p.line(x - 0.045, y - 0.05, x - 0.06, y - 0.065, COLORS.lime, 0.007);
      p.line(x - 0.052, y - 0.028, x - 0.072, y - 0.032, COLORS.lime, 0.007);
      p.line(x - 0.025, y - 0.065, x - 0.032, y - 0.085, COLORS.lime, 0.007);
    }
    body();
    p.stroke(COLORS.white, 0.006, 1);
    ctx.stroke();
    p.line(x - r, y - half, x + r, y - half, COLORS.white, 0.005);
    p.line(x, y - half - r, x, y - half, COLORS.white, 0.005);
  }

  const DURATION = { burst: 450, word: 450, crack: 800, shard: 800, number: 800, sweep: 700, ripple: 300 };
  const SWEEP_LENGTH = 0.6;

  // A fixed pool: the oldest effect is recycled when it is full.
  function createEffects(capacity = 160) {
    const pool = Array.from({ length: capacity }, () => ({
      type: null, start: 0, x: 0, y: 0, size: 0, color: '', text: '', vx: 0, vy: 0
    }));
    let cursor = 0;

    function add(type, start, x, y, size, color, text = '') {
      const e = pool[cursor];
      cursor = (cursor + 1) % pool.length;
      e.type = type;
      e.start = start;
      e.x = x;
      e.y = y;
      e.size = size;
      e.color = color;
      e.text = text;
      e.vx = (Math.random() - 0.5) * 0.7;
      e.vy = -Math.random() * 0.45;
    }

    function clear() {
      for (const e of pool) e.type = null;
    }

    function drawCrack(p, e, t) {
      const { ctx, stage } = p;
      const fall = 0.35 * t * t;
      const r = e.size * stage.h;
      p.stroke(COLORS.grey, 0.006, 1 - t);
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate((e.x + side * 0.03 * t) * stage.h, (e.y + fall) * stage.h);
        ctx.rotate(side * t * 0.8);
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI / 2, -Math.PI / 2, side > 0);
        // the jagged edge of the break
        ctx.lineTo(side * r * 0.25, -r * 0.4);
        ctx.lineTo(-side * r * 0.1, 0);
        ctx.lineTo(side * r * 0.2, r * 0.45);
        ctx.lineTo(0, r);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawOne(p, e, t, age) {
      switch (e.type) {
        case 'burst': {
          const out = 1 - (1 - t) * (1 - t);
          const { ctx, stage } = p;
          // a flash that fills the target for the first moments, then two rings and sparks
          if (t < 0.3) p.disc(e.x, e.y, e.size * (1 + 0.5 * t), e.color, 0.55 * (1 - t / 0.3));
          p.ring(e.x, e.y, e.size * (1 + 1.3 * out), e.color, 0.014 * (1 - t), 1 - t);
          p.ring(e.x, e.y, e.size * (1 + 2.3 * out), e.color, 0.004, 0.5 * (1 - t));
          p.stroke(e.color, 0.006, 1 - t);
          ctx.beginPath();
          for (let i = 0; i < 12; i++) {
            const angle = (i * TAU) / 12 + e.vx;
            const dx = Math.cos(angle);
            const dy = Math.sin(angle);
            const near = e.size * (1.1 + (i % 2 ? 1.9 : 1.4) * out);
            const far = near + e.size * (i % 2 ? 0.35 : 0.8) * (1 - t);
            ctx.moveTo((e.x + dx * near) * stage.h, (e.y + dy * near) * stage.h);
            ctx.lineTo((e.x + dx * far) * stage.h, (e.y + dy * far) * stage.h);
          }
          ctx.stroke();
          break;
        }
        case 'word':
          p.edged(e.text, e.x, e.y - 0.04 * t, e.size * (1 + 0.2 * Math.max(0, 1 - t * 5)), e.color, Math.min(1, 2 - 2 * t));
          break;
        case 'crack':
          drawCrack(p, e, t);
          break;
        case 'shard': {
          const x = e.x + e.vx * age;
          const y = e.y + e.vy * age + 0.9 * age * age;
          const s = e.size;
          const { ctx, stage } = p;
          const spin = e.vx * 20 * age;
          p.fill(e.color, 1 - t);
          ctx.beginPath();
          ctx.moveTo((x + s * Math.cos(spin)) * stage.h, (y + s * Math.sin(spin)) * stage.h);
          ctx.lineTo((x + s * Math.cos(spin + 2.3)) * stage.h, (y + s * Math.sin(spin + 2.3)) * stage.h);
          ctx.lineTo((x + s * Math.cos(spin + 4)) * stage.h, (y + s * Math.sin(spin + 4)) * stage.h);
          ctx.fill();
          break;
        }
        case 'number':
          p.text(e.text, e.x, e.y + 0.5 * age * age, e.size, e.color, 1 - t);
          break;
        // two thin bars cross the screen along its edges, clear of every target
        case 'sweep': {
          const head = t * (WIDTH + SWEEP_LENGTH);
          const from = Math.max(0, head - SWEEP_LENGTH);
          const length = Math.min(WIDTH, head) - from;
          const alpha = Math.min(1, 3 - 3 * t);
          p.rect(from, 0.016, length, e.size, e.color, alpha);
          p.rect(WIDTH - from - length, 1 - 0.016 - e.size, length, e.size, e.color, alpha);
          break;
        }
        case 'ripple':
          p.ring(e.x, e.y, e.size * (0.5 + t), e.color, 0.004, 1 - t);
          break;
      }
    }

    function draw(p, now) {
      for (const e of pool) {
        if (e.type === null) continue;
        const age = now - e.start;
        const t = Math.max(0, age / DURATION[e.type]);
        if (t >= 1) e.type = null;
        else drawOne(p, e, t, Math.max(0, age / 1000));
      }
    }

    return { add, clear, draw };
  }

  CB.render = { WIDTH, COLORS, fieldX, fieldY, createStage, createPainter, createEffects, shakeOf, drawGrid, drawLogo, drawRingCursor, drawMouse };
})(window);
