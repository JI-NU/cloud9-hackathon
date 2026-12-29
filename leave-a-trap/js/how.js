// How to play, without words. On top the way through the whole game: three treasures and an island. Below three small films that tell what a night is like: 1 the thief follows the light past the trap to the donut, 2 four others want it too: put a trap in their way, 3 they come: wait for the crowd, one click, stars.
(function () {
  'use strict';
  var A = window.ART, T = window.LT, INK = A.INK, YE = A.YE, TEAL = A.TEAL, W = 490, H = 560, LONG = [5.8, 5.6, 5.4], X = [50, 570, 1090], Y = 196, SIZE = .94, PLAN = { x: 800, y: 70, k: .62 }, YOU = { col: 0, hat: 1 }, c;
  var SAW = { k: 'saw', x: 245, y: 290 }, PRESS = { k: 'crusher', x: 235, y: 392 }, HOME = { x: 420, y: 349 }, off = null, gap = 0;
  function cl(u) { return Math.max(0, Math.min(1, u)); }
  function soft(u) { u = cl(u); return u * u * (3 - 2 * u); }
  function mix(a, b, u) { return a + (b - a) * u; }
  function thief(look, x, y, s, rot) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); A.thief(c, look, s); c.restore(); }
  function mouse(x, y, k, down) {   // the left button lights up while it is pressed
    c.save(); c.translate(x, y); c.scale(k, k); c.lineWidth = 6; c.strokeStyle = INK; A.rr(c, -24, -34, 48, 70, 24); c.fillStyle = '#fff'; c.fill(); if (down) { c.save(); c.clip(); c.fillStyle = '#ff7a2f'; c.fillRect(-24, -34, 24, 30); c.restore(); } A.rr(c, -24, -34, 48, 70, 24); c.stroke(); A.line(c, [-24, -4, 24, -4]); A.line(c, [0, -34, 0, -4]);
    if (down) { c.lineCap = 'round'; c.strokeStyle = YE; c.lineWidth = 7; [[-34, -40, -46, -52], [-40, -22, -56, -24], [-16, -48, -20, -64]].forEach(function (l) { A.line(c, l); }); } c.restore();
  }
  function arrow(x, y) { c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.beginPath(); [[0, 0], [0, 34], [8, 27], [14, 39], [20, 36], [14, 24], [25, 23]].forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore(); }
  function light(x, y) { var g = c.createRadialGradient(x, y, 6, x, y, 74); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(x - 74, y - 74, 148, 148); c.lineWidth = 6; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, 34, 0, 7); c.stroke(); }
  function door(x, y) { c.lineWidth = 6; c.strokeStyle = TEAL; c.setLineDash([16, 11]); A.rr(c, x - 48, y - 58, 96, 116, 14); c.stroke(); c.setLineDash([]); }
  function cup(x, y, k, t) { c.save(); c.translate(x, y + Math.sin(t * 3) * 4); c.scale(k, k); A.loot(c, 'donut', t); c.restore(); }
  function trap(p, tk, o) { A.trap(c, p, tk, o); }
  // The saw is in the middle when the first one runs into it, and at its far end when the second one passes.
  function tune() {
    var i, best = 1e9, d, far = -1; for (i = 0; i < 360; i++) { d = Math.abs(T.sawY(SAW, i + 66) - SAW.y); if (d < best - .01) { best = d; off = i; } } for (i = 210; i < 330; i++) { d = Math.abs(T.sawY(SAW, i + off) - SAW.y); if (d > far + .01) { far = d; gap = i / 60; } }
  }
  function steal(u, clock) {   // the light goes first, the button is never pressed
    if (off === null) tune(); var again = u > 2.3, hurt = u > 1.1 && !again, x, lead = 0, mv, go = gap - .32, ph = clock * 16;
    if (!again) { x = 62 + cl((u - .3) / .8) * 150; mv = u > .3 && !hurt; lead = mv ? 66 : hurt ? 66 : 0; } else { x = u < go ? mix(62, 142, cl((u - 2.5) / .5)) : mix(142, 418, cl((u - go) / .95)); mv = (u > 2.5 && u < 3) || (u > go && u < go + .95); lead = u < 2.5 ? 0 : u < go ? 26 : 66 * (1 - cl((u - go - .6) / .35)); }
    door(62, 290); if (u < go + .95) cup(424, 286, 1.25, clock); light(x + lead, 290); trap(SAW, u * 60 + off, { t: clock, k: { col: 6, hat: 3 }, lx: -1, ly: 0 });
    thief(YOU, x, 290, { t: clock, face: hurt ? 'dizzy' : u > go + .95 ? 'happy' : 'ok', ph: ph, mv: mv, lx: 1, hold: u > go + .95 ? 'donut' : null }, hurt ? -cl((u - 1.1) / .25) * 1.3 : 0); mouse(x + lead, 440, 1.25, false);
    if (!again) A.mark(c, false, 245, 100, 50, u - 1.2); A.mark(c, true, 245, 100, 50, u - go - 1.05);
  }
  // The same picture in film 2 and 3: the others at the door on the left, the thief with the cup on the right. Every row: look, place at the door, place under the trap, when he starts to run
  var GANG = [[{ col: 1, hat: 0 }, 92, 318, -34, -28, .5], [{ col: 4, hat: 2 }, 48, 352, 30, -4, .9], [{ col: 5, hat: 4 }, 94, 398, -14, 26, 1.3], [{ col: 3, hat: 5 }, 46, 440, 40, 42, 1.7]], PATHS = [330, 392, 452].map(function (y, i) { var w = []; for (var x = 120; x < 372; x += 9) w.push({ x: x, y: y + (392 - y) * Math.pow((x - 120) / 252, 2) - Math.sin((x - 120) / 80) * 9 * (i - 1) }); return A.steps(w); });
  function owner(face, clock, rope) { c.save(); c.translate(HOME.x - T.GOAL.x, HOME.y + 43 - T.GOAL.y); A.pedestal(c, 'donut', clock, true); c.restore(); c.save(); c.translate(HOME.x, HOME.y); A.thief(c, YOU, { t: clock, face: face, lx: -1, hold: 'donut', rope: rope }); c.restore(); }
  function leave(u, clock) {   // they want it too. Choose a card, put the trap between them and the cup
    var m = u < 1.7 ? [mix(330, 372, soft((u - .7) / .6)), mix(280, 104, soft((u - .7) / .6))] : [mix(372, 235, soft((u - 1.9) / .8)), mix(104, 392, soft((u - 1.9) / .8))], set = u > 3, on = u > 1.5, k = 1 + Math.max(0, .15 - (u - 3)) * 2;
    c.globalAlpha = .6; PATHS.forEach(function (w) { A.prints(c, w.slice(0, Math.max(0, Math.floor((u - .5) * 10))), '#fff'); }); c.globalAlpha = 1; owner('smug', clock);
    GANG.forEach(function (g, i) { thief(g[0], g[1] - (1 - soft((u - i * .1) / .3)) * 150, g[2] - Math.abs(Math.sin(clock * 6 + i * 1.3)) * 14, { t: clock + i, face: 'want', lx: 1 }); }); if (u > .6) A.bubble(c, 112, 212, 47 * soft((u - .6) / .2), 'donut', clock, { x: 74, y: 284 });
    ['saw', 'spinner', 'crusher'].forEach(function (k, i) { var b = 38 + i * 143, pick = on && i === 2; c.lineWidth = 6; c.strokeStyle = pick ? '#fff' : INK; A.rr(c, b, 30, 128, 122, 16); c.fillStyle = pick ? YE : '#6a55ad'; c.fill(); c.stroke(); c.save(); A.rr(c, b + 10, 40, 108, 102, 10); c.fillStyle = '#3c2c6c'; c.fill(); c.translate(b + 64, 92); c.scale(1.45, 1.45); A.icon(c, k, YOU, 0, 0, clock); c.restore(); });
    if (on && u > 1.9 && !set) trap({ k: 'crusher', x: m[0], y: Math.max(230, m[1]) }, 0, { t: clock, k: YOU, ghost: true, u: -1 }); if (set) { c.save(); c.translate(PRESS.x, PRESS.y); c.scale(k, k); c.translate(-PRESS.x, -PRESS.y); trap(PRESS, 0, { t: clock, k: YOU, u: -1 }); c.restore(); }
    if (u < 3.5) { arrow(m[0], m[1]); mouse(m[0] + 76, m[1] + 74, 1, (u > 1.45 && u < 1.75) || (u > 2.95 && u < 3.25)); } A.mark(c, true, PRESS.x, 500, 46, u - 3.8);
  }
  function strike(u, clock) {   // they come running, the number grows, one click, and then the stars: that was it
    var pull = 2.95, down = 3.26, tk = u < pull ? -1 : Math.floor((u - pull) * 60), n = 0, hit = u > down, tug = Math.max(0, Math.min(1, (u - pull) * 12, (pull + .45 - u) * 5)), list = GANG.map(function (g) { var f = cl((u - g[5]) / (down - g[5])); return { k: g[0], x: mix(g[1], PRESS.x + g[3], f), y: mix(g[2], PRESS.y + g[4], f), s: g[3], mv: f > 0 }; });
    list.forEach(function (o) { if (Math.abs(o.x - PRESS.x) < 66) n++; });
    A.rope(c, { x: HOME.x + A.HAND.x, y: HOME.y + A.HAND.y + tug * A.TUG }, { x: PRESS.x, y: PRESS.y - 40 }, tug, clock, 206); owner(hit ? 'laugh' : 'smug', clock, tug);
    function gang() { list.forEach(function (o, i) { var f = hit ? cl((u - down - .5) / .3) : 0; thief(o.k, o.x + f * o.s * 1.7, o.y + f * 22 - (o.mv ? 0 : Math.abs(Math.sin(clock * 6 + i * 1.3)) * 12), { t: clock, face: hit ? 'dizzy' : 'want', ph: clock * 16 + i, mv: o.mv && !hit, lx: 1, nohat: hit }, hit ? (i % 2 ? 1.2 : -1.2) : 0); }); }
    if (u < down + .5) gang(); trap(PRESS, 0, { t: clock, k: YOU, u: tk, near: !hit }); if (u >= down + .5) gang();
    if (n) A.text(c, String(n), 245, 104, 130 + (hit ? Math.max(0, 40 - (u - down) * 160) : 0), n > 3 ? YE : '#fff', { out: 24 }); if (u < down + 1) mouse(56, 514, 1.05, u > pull && u < pull + .4); A.mark(c, true, 392, 100, 50, u - down - .7);
    [0, 1, 2].forEach(function (i) { var s = u - down - 1.1 - i * .2, k = 1 + Math.max(0, .25 - s) * 2.4; if (s > 0) { A.star(c, 165 + i * 80, 520, 42 * k, INK); A.star(c, 165 + i * 80, 520, 33 * k, YE); } });
  }
  function from(i) { return LONG.slice(0, i).reduce(function (a, b) { return a + b; }, 0); }   // when film i begins
  // at: which picture is under this point, or -1. t: seconds since the page is there, run: where the three films are, in seconds from the beginning of the first one
  window.HOW = { PLAN: PLAN, from: from, at: function (p) { return p.y > Y && p.y < Y + H * SIZE ? X.map(function (x) { return p.x > x && p.x < x + W * SIZE; }).indexOf(true) : -1; }, draw: function (ctx, t, clock, run) {
    c = ctx; A.plan(c, PLAN.x, PLAN.y, PLAN.k, { t: clock, now: Math.floor(t / .8) % 5, names: true });   // one station after the other lights up
    var all = from(3) + .8, u = run % all, at = 0;   // a film that is not running shows how it ends: three pictures that tell the whole story to whoever clicks right away
    [steal, leave, strike].forEach(function (film, i) {
      var v = u - at, on = v >= 0 && v < LONG[i], now = on ? v : LONG[i], k; at += LONG[i]; c.save(); c.lineCap = c.lineJoin = 'round'; c.translate(X[i], Y); c.scale(SIZE, SIZE); c.fillStyle = INK; A.rr(c, -9, -9, W + 18, H + 18, 34); c.fill(); c.save(); A.rr(c, 0, 0, W, H, 26); c.clip(); for (k = 0; k < 30; k++) { c.fillStyle = (k % 5 + (k / 5 | 0)) % 2 ? '#4a3885' : '#54418f'; c.fillRect(k % 5 * 98, (k / 5 | 0) * 98, 98, 98); }
      film(now, clock); if (!on) { c.fillStyle = 'rgba(16,8,38,.34)'; c.fillRect(0, 0, W, H); } c.restore(); if (on) { c.lineWidth = 9; c.strokeStyle = YE; A.rr(c, -4, -4, W + 8, H + 8, 30); c.stroke(); }
      A.dot(c, 8, 4, 36, INK); A.dot(c, 8, 4, 29, on ? YE : '#d9cff5'); A.text(c, String(i + 1), 8, 6, 40, INK, {}); c.restore();
    });
  } };
})();
