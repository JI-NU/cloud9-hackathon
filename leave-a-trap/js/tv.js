// The security camera on the second screen: shows a clip of js/cctv.js the way a museum would find it in the morning.
// First as it happened, then rewound and in slow motion, with one dry line. Drawing only.
(function () {
  'use strict';
  var A = window.ART, T = window.LT, C = window.CCTV, GAGS = window.GAGS, YE = A.YE, SHARP = 1.5;
  var WIDE = { x: 0, y: 0, w: 1600, h: 900 };                      // the other camera: the whole room
  var INTRO = .45, HOLD = .22, GAG = 1.7, REWIND = .4, SLOW = .3, LATE = 52, STILL = 1.9;   // seconds, SLOW: speed of the second look, LATE: steps it shows
  var DID = { saw: 'WAS SPUN OUT BY', spinner: 'WAS BATTED INTO THE SCREEN BY', cannon: 'WAS FIRED INTO THE SKY BY', crusher: 'WAS FLATTENED BY', laser: 'WAS TOASTED BY' };
  var stage = [], seen = { id: null, view: null };

  function museum(n) {   // every night has its own colours, painted once each
    if (!stage[n]) { var s = stage[n] = document.createElement('canvas'), g; s.width = 1600 * SHARP; s.height = 900 * SHARP; g = s.getContext('2d'); g.scale(SHARP, SHARP); A.museum(g, n); }
    return stage[n];
  }
  function late(clip) { return Math.min(LATE, C.steps(clip)); }
  function parts(clip) {
    var a = [INTRO, C.steps(clip) / 60, HOLD, GAG, REWIND, late(clip) / 60 / SLOW, STILL], sum = 0;
    return a.map(function (d) { sum += d; return sum; });
  }
  function length(clip) { return parts(clip)[6]; }
  function hitAt(clip) { return parts(clip)[1]; }
  function whose(clip, name) { return clip.own ? 'THEIR OWN TRAP' : name(clip.traps[0].n); }
  // The dry line, one sentence under the other.
  function lines(c, clip, x, y, size, k, max) {
    c.save(); c.globalAlpha = k; C.caption(clip).match(/[^.?!]+[.?!]+/g).forEach(function (s, i) { A.text(c, s.trim(), x, y + i * size * 1.08, size, YE, { max: max, out: 12 }); }); c.restore();
  }

  function traps(c, list, q, clock, who, crushers) {
    list.forEach(function (p, i) {
      if ((p.k === 'crusher') !== crushers) return; var l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      A.trap(c, p, q.ticks[i], { t: clock, k: who.look(p.n), lx: (q.x - p.x) / l, ly: (q.y - p.y) / l, pity: p.r < 1 && p.r > 0, sleep: p.r === 0, floor: true });
    });
  }
  function thief(c, clip, q, list, clock, who, scale) {
    var near = !q.down && list.some(function (p, i) { return p.r > 0 && T.hit(p, Math.floor(q.ticks[i]) + 8, q.x, q.y, 30); }), hop = q.mv ? Math.abs(Math.sin(clock * 17)) * 9 : 0;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(q.x, q.y + 40, 30, 9, 0, 0, 7); c.fill(); c.save(); c.translate(q.x, q.y - hop); if (q.mv) c.rotate(Math.sin(clock * 17) * .09);
    A.rimmed(c, scale, 170, 5, function (g) { A.thief(g, who.look(clip.v), { face: q.down ? 'dizzy' : near ? 'panic' : 'ok', mv: q.mv, ph: clock * 17, t: clock, lx: q.lx, ly: q.ly }); }); c.restore();
  }
  // The ball that got the thief flies behind the body: when time stands still it comes to the front.
  function hidden(c, p, q) { if (p.k === 'cannon') T.balls(p, Math.floor(q.ticks[0])).forEach(function (x) { if (Math.abs(x - q.x) < 80) A.ball(c, x, T.ballY(p, x), 18); }); }
  // Snow on an old screen. Cheap: a few hundred bars, new ones every frame.
  function snow(c, b, k) {
    c.save(); c.globalAlpha = k; c.fillStyle = '#0d1512'; c.fillRect(b.x, b.y, b.w, b.h);
    for (var i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(214,235,226,.55)' : 'rgba(120,150,140,.6)'; c.fillRect(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 6 + Math.random() * 40, 2 + Math.random() * 3); } c.restore();
  }
  function stamp(n) { return (n < 10 ? '0' : '') + n; }

  // s: seconds since the clip began, b: { x, y, w, h } on the board, who: { look, name }, K: pixels per unit, night: which one, if that is known
  function draw(c, clip, s, b, who, clock, K, night) {
    if (seen.id !== clip.id) { seen.id = clip.id; seen.view = C.view(clip); }
    var P = parts(clip), n = 0, u, list = C.traps(clip), by = list[0], steps = C.steps(clip), v = seen.view, g = null, back = false, q; while (n < 6 && s >= P[n]) n++; var at = s - (n ? P[n - 1] : 0);
    if (n < 2) u = n ? at * 60 : 0; else if (n === 2) u = steps; else if (n === 3) { u = steps + at * 60; g = { k: by.k, t: Math.min(at, 1.33) }; if (by.k === 'spinner' || by.k === 'cannon') v = WIDE; }
    else if (n === 4) { back = true; u = steps - late(clip) * Math.min(1, at / REWIND); } else if (n === 5) u = steps - late(clip) + at * 60 * SLOW; else u = steps;
    q = C.at(clip, u); if (g) { g.x = q.x; g.y = q.y; }

    var k = b.w / v.w; c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); c.save(); c.translate(b.x, b.y); c.scale(k, k); c.translate(-v.x, -v.y); c.drawImage(museum(night || 0), 0, 0, 1600, 900);
    traps(c, list, q, clock, who, false); if (!g) { thief(c, clip, q, list, clock, who, K * k); if (q.down) hidden(c, by, q); } else if (!GAGS.front(g)) GAGS.draw(c, g, who.look(clip.v), clock); traps(c, list, q, clock, who, true); if (g && GAGS.front(g)) GAGS.draw(c, g, who.look(clip.v), clock);
    if (n === 6) { var r = 74 + Math.max(0, .3 - at) * 500, m = at % .5 < .36 || at > 1.2; if (m) { c.lineWidth = 15; c.strokeStyle = A.INK; c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#ff4b5c'; c.stroke(); } }
    c.restore();

    // what makes it look like a camera
    c.fillStyle = 'rgba(16,60,52,.2)'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = 'rgba(0,0,0,.13)'; for (var y = b.y + (clock * 22 % 6); y < b.y + b.h; y += 6) c.fillRect(b.x, y, b.w, 2);
    if (back) { c.fillStyle = 'rgba(230,245,240,.5)'; for (var i = 0; i < 5; i++) c.fillRect(b.x, b.y + ((i * .21 + at * 2.3) % 1) * b.h, b.w, 5 + i * 2); }
    if (n === 0) snow(c, b, 1 - Math.pow(at / INTRO, 3) * .9);
    A.text(c, v === WIDE ? 'CAM 1' : 'CAM ' + (2 + Math.floor(v.x / 330)), b.x + 20, b.y + 28, 26, '#fff', { al: 'left', out: 7 }); A.text(c, stamp(Math.floor(clip.min / 60)) + ':' + stamp(clip.min % 60), b.x + b.w - 20, b.y + 28, 26, '#fff', { al: 'right', out: 7 });
    if (n > 3) A.text(c, back ? '◀◀' : 'SLOW', b.x + b.w - 20, b.y + b.h - 26, 26, YE, { al: 'right', out: 7 }); else if (clock % 1 < .6) { A.dot(c, b.x + 30, b.y + b.h - 27, 10, '#ff4b5c'); A.text(c, 'REC', b.x + 50, b.y + b.h - 26, 24, '#fff', { al: 'left', out: 7 }); }
    c.restore(); c.lineWidth = 8; c.strokeStyle = A.INK; A.rr(c, b.x, b.y, b.w, b.h, 6); c.stroke();
    return { line: n > 4 ? 1 : n === 4 ? at / REWIND : 0, fell: n > 1 };   // the line comes with the second look
  }
  window.TV = { draw: draw, length: length, hitAt: hitAt, lines: lines, whose: whose, DID: DID };
})();
