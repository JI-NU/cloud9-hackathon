// How to play, without words: three small films, one after the other. 1 draw a line for each player, 2 one / two / three, 3 the timeout.
(function () {
  'use strict';
  var A = window.ART, INK = A.INK, YE = A.YELLOW, OR = A.ORANGE, GREEN = A.GREEN, RED = A.RED, W = 490, H = 560, LONG = [4.4, 5.4, 5.8], X = [35, 555, 1075], Y = 128, c;
  function cl(u) { return Math.max(0, Math.min(1, u)); }
  function soft(u) { u = cl(u); return u * u * (3 - 2 * u); }
  // The way along p up to the share f of its length.
  function part(p, f) {
    var all = 0, i, d, out = [p[0]], left; for (i = 1; i < p.length; i++) all += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); left = all * cl(f);
    for (i = 1; i < p.length; i++) { d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d >= left) { out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * left / d, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * left / d]); return out; } out.push(p[i]); left -= d; } return out;
  }
  function end(p, f) { p = part(p, f); return p[p.length - 1]; }
  function way(p, f, col) { if (f <= 0) return; var q = [].concat.apply([], part(p, f)); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 17; A.line(c, q); c.strokeStyle = col; c.lineWidth = 9; A.line(c, q); }
  function guy(kind, x, y, k, s, rot) { c.save(); c.translate(x, y); c.scale(k, k); if (rot) c.rotate(rot); A.guy(c, kind, s); c.restore(); }
  function mark(good, x, y, r, u) {   // a tick or a cross that pops up
    if (u <= 0) return; var k = u < .15 ? 1.6 - u * 4 : 1; c.save(); c.translate(x, y); c.scale(k, k); c.lineWidth = 7; c.strokeStyle = INK; A.dot(c, 0, 0, r + 6, INK); A.dot(c, 0, 0, r, good ? GREEN : RED); c.strokeStyle = '#fff'; c.lineWidth = r * .32; c.lineCap = c.lineJoin = 'round';
    if (good) A.line(c, [-r * .48, r * .02, -r * .12, r * .4, r * .52, -r * .38]); else { A.line(c, [-r * .4, -r * .4, r * .4, r * .4]); A.line(c, [r * .4, -r * .4, -r * .4, r * .4]); } c.restore();
  }
  function mouse(x, y, k, down) {   // the left button lights up while it is pressed
    c.save(); c.translate(x, y); c.scale(k, k); c.lineWidth = 6; c.strokeStyle = INK; A.rr(c, -24, -34, 48, 70, 24); c.fillStyle = '#fff'; c.fill(); if (down) { c.save(); c.clip(); c.fillStyle = OR; c.fillRect(-24, -34, 24, 30); c.restore(); } A.rr(c, -24, -34, 48, 70, 24); c.stroke(); A.line(c, [-24, -4, 24, -4]); A.line(c, [0, -34, 0, -4]);
    if (down) { c.lineCap = 'round'; c.strokeStyle = YE; c.lineWidth = 7; [[-34, -40, -46, -52], [-40, -22, -56, -24], [-16, -48, -20, -64]].forEach(function (l) { A.line(c, l); }); } c.restore();
  }
  function arrow(x, y) { c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.beginPath(); [[0, 0], [0, 34], [8, 27], [14, 39], [20, 36], [14, 24], [25, 23]].forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore(); }
  function home() { var i; c.fillStyle = OR; c.fillRect(414, 0, W, H); for (i = 0; i < H / 20; i++) { c.fillStyle = i % 2 ? '#fff' : INK; c.fillRect(394, i * 20, 10, 20); c.fillStyle = i % 2 ? INK : '#fff'; c.fillRect(404, i * 20, 10, 20); } c.save(); c.translate(453, H / 2); c.rotate(-Math.PI / 2); A.text(c, 'HOME', 0, 0, 56, '#fff', {}); c.restore(); }
  function draw(u, clock) {   // press, pull a line, let go: they run home
    var a = [[72, 150], [150, 232], [440, 232]], b = [[72, 420], [150, 300], [440, 300]], f = cl((u - .3) / .9), h = cl((u - 1.4) / .9), r = cl((u - 2.5) / 1.1), p = end(a, r), q = end(b, r), m = u < 1.35 ? end(a, f) : end(b, h), ph = clock * 16; home();
    c.globalAlpha *= r ? .5 : 1; way(a, f, YE); way(b, h, RED); c.globalAlpha /= r ? .5 : 1;
    if (r > .3 && r < 1) A.bond(c, p[0], p[1] + 26, q[0], q[1] + 26, GREEN, 9);
    guy('showoff', p[0], p[1], 1.25, { t: clock, face: r >= 1 ? 'joy' : 'ok', ph: ph, mv: r > 0 && r < 1 }); guy('angry', q[0], q[1], 1.25, { t: clock, face: r >= 1 ? 'joy' : 'ok', ph: ph + 1, mv: r > 0 && r < 1 });
    if (u < 2.4) { arrow(m[0], m[1]); mouse(m[0] + 76, m[1] + 74, 1, (f > 0 && f < 1) || (h > 0 && h < 1)); } mark(true, 236, 266, 62, u - 3.6);
  }
  function numbers(u, clock) {   // one is caught, two win, three are pins
    [['scared'], ['angry', 'showoff'], ['scared', 'angry', 'showoff']].forEach(function (who, n) {
      var y = 94 + n * 187, v = u - .2 - n * 1.6, f = cl(v / .75), g = cl((v - .75) / .6), x = 70 + f * (n === 2 ? 60 : 150), ph = clock * 16, lost = n !== 1 && g > 0; c.fillStyle = n === 1 ? 'rgba(141,255,184,.22)' : 'rgba(255,90,80,.2)'; c.fillRect(0, n * 187, W, 184);
      if (n === 2 && f < 1) A.bond(c, x, y - 40, x, y + 62, RED, 9); if (n === 1) A.bond(c, x + g * 90, y - 8, x + g * 90, y + 48, GREEN, 9);
      who.forEach(function (k, i) { var dy = (i - (who.length - 1) / 2) * 44 + (n === 2 ? 4 : 0), dx = who.length < 2 ? 0 : n === 2 ? (i % 2 ? 34 : -20) : i * 44 - 22, s = lost && n === 2 ? g : 0; guy(k, x + dx + (n === 1 ? g * 90 : -s * 26 + s * (i - 1) * 34), y + dy - Math.sin(s * 3.14) * 40, n === 2 ? .82 : 1, { t: clock, face: lost ? 'dizzy' : n === 1 && g ? 'happy' : 'ok', ph: ph + i, mv: v > 0 && !lost && g < 1 }, n === 2 ? s * (i - 1) * 1.3 : lost ? -g * 1.3 : 0); });
      if (n < 2) guy('guard', 292 + (n ? g * 60 : 0), y - (n ? Math.sin(g * 2.2) * 70 : 0), 1.1, { t: clock, face: n && g ? 'dizzy' : 'ok', look: -4 }, n ? g * 2.4 : 0);
      else { guy('bowler', 330, y, 1.1, { t: clock, face: 'ok', empty: v > 0 }); if (v > 0) A.ball(c, 300 - (f * .55 + g * .9) * 280, y + 18, 28, -clock * 13); }
      mark(n === 1, 434, y, 38, v - 1);
    });
  }
  function timeout(u, clock) {   // he calls, one click, time stands still, a new line around the guard
    var a = [[66, 330], [440, 330]], d, still = u > 1.7 && u < 3.7, f = cl((u - .2) / .9) * .32, p = end(a, f), b = [p, [p[0] + 62, 170], [440, 170]], r = cl((u - 3.8) / 1.1), n = cl((u - 2.6) / .9), q = r ? end(b, r) : p, w; home(); way(a, 1, 'rgba(255,255,255,.55)');
    if (still) { c.fillStyle = 'rgba(9,32,26,.5)'; c.fillRect(0, 0, W, H); } if (u > 2.6) way(b, n, '#b58cff');
    guy('guard', 318, 330, 1.25, { t: still ? 0 : clock, face: 'ok', look: -4 }); if (still && n < 1) mark(false, 246, 336, 30, u - 1.8);
    guy('scared', q[0], q[1], 1.25, { t: clock, face: r >= 1 ? 'joy' : u > 1 && !still && !r ? 'flee' : 'ok', ph: clock * 16, mv: (f < .32 && u > .2) || (r > 0 && r < 1) });
    if (u > 1.1 && u < 2.5) { w = 58 + 8 * Math.sin(clock * 12); c.lineWidth = 15; c.strokeStyle = INK; c.beginPath(); c.arc(p[0], p[1], w, 0, 7); c.stroke(); c.lineWidth = 8; c.strokeStyle = RED; c.stroke(); d = A.width(c, 'COACH!!', 40) + 40; c.lineWidth = 6; c.strokeStyle = INK; A.rr(c, 30, 176, d, 66, 22); c.fillStyle = '#fff'; c.fill(); c.stroke(); A.text(c, 'COACH!!', 30 + d / 2, 210, 40, INK, {}); }
    if (u > 1.35 && u < 2.5) mouse(240, 456, 1.7, u > 1.65 && u < 2.1);
    if (still) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 7; [168, 206].forEach(function (x) { A.rr(c, x, 34, 24, 76, 7); c.stroke(); c.fill(); }); } if (u > 2.6 && n < 1) { d = end(b, n); arrow(d[0], d[1]); mouse(d[0] + 76, d[1] + 74, 1, true); }
    mark(true, 236, 300, 62, u - 5);
  }
  window.HOW = { draw: function (ctx, t, clock) {
    c = ctx; var all = LONG[0] + LONG[1] + LONG[2] + .8, u = t % all, first = t < all, at = 0;
    [draw, numbers, timeout].forEach(function (film, i) {
      var v = u - at, on = v >= 0 && v < LONG[i], now = v < 0 ? (first ? 0 : LONG[i]) : Math.min(v, LONG[i]), k; at += LONG[i]; c.save(); c.translate(X[i], Y); c.fillStyle = INK; A.rr(c, -9, -9, W + 18, H + 18, 34); c.fill(); c.save(); A.rr(c, 0, 0, W, H, 26); c.clip(); for (k = 0; k < 7; k++) { c.fillStyle = k % 2 ? '#41b066' : '#4dc074'; c.fillRect(k * 70, 0, 70, H); }
      film(now, clock); if (!on) { c.fillStyle = 'rgba(10,26,20,' + (v < 0 && first ? .62 : .3) + ')'; c.fillRect(0, 0, W, H); } c.restore(); if (on) { c.lineWidth = 9; c.strokeStyle = YE; A.rr(c, -4, -4, W + 8, H + 8, 30); c.stroke(); }
      A.dot(c, 8, 4, 36, INK); A.dot(c, 8, 4, 29, on ? YE : '#cfe3da'); A.text(c, String(i + 1), 8, 6, 40, INK, {}); c.restore();
    });
  } };
})();
