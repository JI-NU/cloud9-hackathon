// THE END. The morning after the third night: a beach, a deck chair, and what he stole is put to good use. What he did not get is replaced by something poor. Drawing only.
(function () {
  'use strict';
  var A = window.ART, INK = A.INK, YE = A.YE, PINK = A.PINK, TEAL = A.TEAL, RED = A.RED, line = A.line, dot = A.dot, ring = A.ring, rr = A.rr, SEA = 452, SAND = 640, SUN = 770, CHAIR = { x: 684, y: 748, k: 2.4 };
  function ease(u) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); }
  function mix(a, b, u) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * u); }) + ')'; }
  function fs(c, col) { c.fillStyle = col; c.fill(); c.stroke(); }

  // ---------- the place. u: how far the morning has come, 0..1
  function sky(c, u, t) {
    var g = c.createLinearGradient(0, 0, 0, SEA), i; g.addColorStop(0, mix([38, 24, 84], [58, 178, 236], u)); g.addColorStop(.62, mix([146, 60, 110], [150, 224, 244], u)); g.addColorStop(1, mix([255, 138, 92], [255, 236, 190], u)); c.fillStyle = g; c.fillRect(-20, -20, 1640, SEA + 30);
    var y = SEA + 150 - u * 262; c.save(); c.beginPath(); c.rect(-20, -20, 1640, SEA + 20); c.clip(); c.translate(SUN, y); c.fillStyle = 'rgba(255,244,190,' + (.1 + u * .2) + ')';
    for (i = 0; i < 14; i++) { c.save(); c.rotate(i / 14 * Math.PI * 2 + t * .06); c.beginPath(); c.moveTo(0, 0); c.lineTo(-120, -1200); c.lineTo(120, -1200); c.closePath(); c.fill(); c.restore(); }
    c.lineWidth = 13; c.strokeStyle = INK; ring(c, 0, 0, 158, mix([255, 176, 74], [255, 218, 92], u)); dot(c, 0, 0, 122, mix([255, 196, 90], [255, 234, 140], u)); c.restore();
    [[210, 118, 1, 5], [1250, 84, .8, -4], [1010, 236, .55, 3]].forEach(function (k, n) { cloud(c, k[0] + Math.sin(t * .13 + n) * 46 + t * k[3] * .4, k[1], k[2], .35 + u * .65); });
    c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 6; [[470, 236, 0], [530, 204, 1.6], [1130, 300, 3]].forEach(function (g) { var f = Math.sin(t * 5 + g[2]) * 7, x = g[0] + Math.sin(t * .4 + g[2]) * 26; c.beginPath(); c.moveTo(x - 22, g[1] - 7 - f); c.quadraticCurveTo(x - 9, g[1] - 13, x, g[1]); c.quadraticCurveTo(x + 9, g[1] - 13, x + 22, g[1] - 7 - f); c.stroke(); });
  }
  function cloud(c, x, y, k, a) { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(k, k); [[0, 0, 40], [44, 10, 32], [-46, 12, 30], [82, 22, 20], [-82, 22, 18]].forEach(function (p) { dot(c, p[0], p[1], p[2], '#fff'); }); c.fillStyle = '#fff'; rr(c, -98, 14, 198, 28, 14); c.fill(); c.restore(); }
  function sea(c, u, t) {
    var g = c.createLinearGradient(0, SEA, 0, SAND + 30), i, x, y; g.addColorStop(0, mix([72, 44, 110], [24, 134, 190], u)); g.addColorStop(1, mix([190, 92, 120], [74, 214, 214], u)); c.fillStyle = g; c.fillRect(-20, SEA, 1640, SAND - SEA + 60); c.fillStyle = INK; c.fillRect(-20, SEA - 4, 1640, 8);
    c.lineCap = 'round'; for (i = 0; i < 34; i++) { y = SEA + 18 + (i * 37 % 150); x = (i * 311 + t * (10 + (y - SEA) * .16)) % 1720 - 60; c.lineWidth = 3 + (y - SEA) * .03; c.strokeStyle = 'rgba(255,255,255,' + (.28 + Math.sin(t * 1.7 + i) * .16) + ')'; line(c, [x, y, x + 26 + (y - SEA) * .3, y]); }
    c.fillStyle = 'rgba(255,236,160,' + (.2 + u * .2) + ')'; for (i = 0; i < 9; i++) { x = SUN + Math.sin(t * 1.3 + i * 2) * 20; rr(c, x - 70 - i * 9, SEA + 14 + i * 19, 140 + i * 18, 7, 4); c.fill(); }
  }
  // Somebody is still looking for him: the owner of the trophies, under water, with his top hat on.
  function spy(c, t) {
    var s = (t + 1) % 13, up = ease(s / .7) - ease((s - 7.4) / .7), x = 1040 - s * 9, y = SEA + 66; if (up <= 0) return;
    c.save(); c.beginPath(); c.rect(x - 80, SEA - 120, 160, 194); c.clip(); c.translate(x, y + (1 - up) * 110 + Math.sin(t * 2.4) * 3); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 26; line(c, [0, 20, 0, -46, -24, -46]); c.lineWidth = 14; c.strokeStyle = '#9db0c9'; line(c, [0, 20, 0, -46, -24, -46]); c.strokeStyle = INK; c.lineWidth = 6; ring(c, -30, -46, 15, '#fff'); dot(c, -34 + Math.sin(t * 1.9) * 3, -46, 6, INK); c.translate(2, -58); c.scale(.72, .72); A.hat(c, 1, 27, 0, t); c.restore();
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 6; line(c, [x - 30, y, x - 14, y]); line(c, [x + 14, y + 2, x + 34, y + 2]);
  }
  function sand(c, t) {
    var tide = Math.sin(t * .9) * 13, x; function edge(d) { c.beginPath(); c.moveTo(-20, 920); for (x = -20; x <= 1640; x += 40) c.lineTo(x, SAND + d + Math.sin(x * .011 + t * .5) * 9 + Math.sin(x * .027 - t * .7) * 5 - Math.pow((x - 800) / 800, 2) * 16); c.lineTo(1640, 920); c.closePath(); }
    edge(tide - 20); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); edge(tide - 8); c.fillStyle = '#fff'; c.fill(); edge(tide + 6); c.fillStyle = '#d9b071'; c.fill(); edge(24); c.fillStyle = '#ffdf9b'; c.fill();
    c.fillStyle = 'rgba(190,130,60,.2)'; for (x = 0; x < 70; x++) { c.beginPath(); c.arc(x * 233 % 1600, 700 + x * 71 % 196, 3 + x % 3, 0, 7); c.fill(); }
    A.prints(c, STEPS, 'rgba(178,116,52,.5)', 1.5);
    c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = 'round'; [[1052, 868, 19, PINK, .3], [74, 866, 17, '#ff9d5c', 1]].forEach(function (s) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 + s[4], r = i % 2 ? s[2] * .5 : s[2]; c.lineTo(s[0] + Math.cos(a) * r, s[1] + Math.sin(a) * r); } c.closePath(); c.stroke(); c.fillStyle = s[3]; c.fill(); });
  }
  var STEPS = (function () { var w = [], i; for (i = 0; i <= 46; i++) w.push({ x: 20 + i * 9.4, y: 842 - Math.sin(i / 46 * 2.4) * 34 }); return A.steps(w); })();   // he came on foot, from the left

  // ---------- the good life. Every thing has a poor cousin.
  // A swim ring around the belly, first the half behind him, then the half in front.
  function swim(c, good, front) {
    c.save(); c.translate(0, 13); c.beginPath(); c.rect(-90, front ? 0 : -60, 180, 60); c.clip(); function band(w, col, y) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.ellipse(0, y || 0, 42, 13, 0, 0, 7); c.stroke(); } c.lineCap = 'round';
    if (good) { band(31, INK); band(21, '#e9a35b'); band(15, PINK, -3); for (var i = 0; i < 16; i++) { var a = i / 16 * 6.283 + .2, x = Math.cos(a) * 42, y = Math.sin(a) * 13 - 3; c.lineWidth = 4; c.strokeStyle = ['#fff', YE, TEAL][i % 3]; line(c, [x - 3, y - 2 + i % 3, x + 3, y + 2 - i % 2 * 3]); } }
    else { band(31, INK); band(21, '#54506b'); c.setLineDash([4, 9]); band(21, '#39344f'); c.setLineDash([]); band(7, '#8a86a3', -2); if (front) { c.save(); c.translate(20, 13); c.rotate(-.25); c.lineWidth = 3; c.strokeStyle = INK; rr(c, -11, -5, 22, 10, 4); fs(c, '#f2c9a0'); c.restore(); } }
    c.restore();
  }
  function straw(c, x, y, dx, dy, col) { [[9, INK], [5, '#fff']].forEach(function (p) { c.lineWidth = p[0]; c.strokeStyle = p[1]; line(c, [x, y, x + dx, y + dy]); }); c.lineCap = 'butt'; c.setLineDash([4, 4]); c.strokeStyle = col; c.lineWidth = 5; line(c, [x, y, x + dx, y + dy]); c.setLineDash([]); c.lineCap = 'round'; }
  function glass(c, good, t) {
    c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK;
    if (good) {
      straw(c, -8, -24, -16, -31, PINK); c.save(); c.translate(11, -36); c.rotate(.32 + Math.sin(t * 2) * .04); c.lineWidth = 5; c.strokeStyle = INK; line(c, [0, 14, 0, -22]); c.beginPath(); c.moveTo(-23, -12); c.quadraticCurveTo(0, -42, 23, -12); c.quadraticCurveTo(12, -18, 0, -12); c.quadraticCurveTo(-12, -18, -23, -12); c.closePath(); c.lineWidth = 7; c.stroke(); c.fillStyle = TEAL; c.fill(); c.lineWidth = 3; line(c, [0, -31, 0, -13]); c.restore();
      c.lineWidth = 6; c.strokeStyle = INK; ring(c, -24, -30, 11, '#ff9d3c'); dot(c, -24, -30, 6, '#ffd08a'); A.loot(c, 'cup', t); c.lineWidth = 5; c.beginPath(); c.ellipse(0, -32, 22, 6, 0, 0, 7); fs(c, PINK); dot(c, 7, -32, 3, '#fff'); dot(c, -5, -31, 2, '#fff');
    } else { straw(c, 3, -18, 10, -28, '#8f80c0'); c.lineWidth = 6; c.strokeStyle = INK; ring(c, 0, 0, 25, '#8a5a34'); c.lineWidth = 4; c.strokeStyle = 'rgba(26,16,48,.35)'; [[-14, 6, -8, 15], [4, 14, 12, 10], [14, -2, 17, 6], [-17, -6, -15, 1]].forEach(function (l) { line(c, l); }); c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -18, 17, 7, 0, 0, 7); fs(c, '#fff6e0'); }
    c.restore();
  }
  // The pet on the leash, 0, 0: between its feet. It looks to the right
  function pet(c, good, t) {
    var hop = Math.abs(Math.sin(t * 4.2)) * 5, i; c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.fillStyle = 'rgba(120,70,30,.3)'; c.beginPath(); c.ellipse(0, 3, 40, 7, 0, 0, 7); c.fill();
    if (good) {
      c.lineWidth = 8; [[-20, 1], [-8, -1], [12, 1], [23, -1]].forEach(function (l) { line(c, [l[0], -12, l[0] + Math.sin(t * 8.4) * 3 * l[1], 1]); }); c.translate(0, -hop); [[12, INK], [5, TEAL]].forEach(function (p) { c.lineWidth = p[0]; c.strokeStyle = p[1]; c.beginPath(); c.moveTo(-32, -22); c.bezierCurveTo(-58, -22, -40 + Math.sin(t * 7) * 6, -54, -60 + Math.sin(t * 7) * 9, -56); c.stroke(); });
      c.strokeStyle = INK; c.lineWidth = 6; rr(c, -36, -46, 74, 40, 19); fs(c, YE); c.lineWidth = 4; c.beginPath(); c.moveTo(12, -45); c.quadraticCurveTo(3, -26, 12, -7); c.stroke(); rr(c, 30, -31, 15, 10, 5); fs(c, TEAL); [[17, -33], [30, -36]].forEach(function (e) { ring(c, e[0], e[1], 6, '#fff'); dot(c, e[0] + 1.5, e[1], 2.8, INK); }); c.lineWidth = 3.5; c.beginPath(); c.arc(25, -20, 7, .4, 2.4); c.stroke(); A.star(c, -14, -25, 8, '#fff');
      c.translate(18, -46); c.rotate(.12); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 27, 7, 0, 0, 7); fs(c, '#ffe9b8'); c.beginPath(); c.moveTo(-15, -2); c.bezierCurveTo(-14, -23, 14, -23, 15, -2); c.closePath(); fs(c, '#ffe9b8'); c.fillStyle = RED; c.fillRect(-14, -8, 28, 5);
    } else {
      c.lineWidth = 6; for (i = 0; i < 6; i++) { var s = i < 3 ? -1 : 1, n = i % 3, w = Math.sin(t * 12 + i * 2) * 3; line(c, [s * (16 + n * 5), -16, s * (30 + n * 7), -12 + n * 3, s * (34 + n * 6) + w, 1]); } c.translate(0, -hop * .5);
      [-1, 1].forEach(function (s) { var o = Math.abs(Math.sin(t * 3 + s)) * .5; c.lineWidth = 7; line(c, [s * 24, -26, s * 38, -38]); c.save(); c.translate(s * 42, -46); c.scale(s, 1); c.rotate(-.5); c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 12, o, 6.28 - o); c.lineTo(0, 0); c.closePath(); fs(c, RED); c.restore(); c.lineWidth = 5; line(c, [s * 9, -36, s * 10, -47]); ring(c, s * 10, -51, 6.5, '#fff'); dot(c, s * 10 + 1, -51, 3, INK); }); c.lineWidth = 6; c.beginPath(); c.ellipse(0, -23, 29, 17, 0, 0, 7); fs(c, RED); c.lineWidth = 3.5; c.beginPath(); c.arc(0, -16, 7, 3.6, 5.8); c.stroke();
    }
    c.restore();
  }
  // He lies in the chair, leaning back. got: [donut, mouse, cup], true: he stole it
  function life(c, look, got, t) {
    var tilt = -.5, b = Math.sin(t * 1.5) * .014; c.save(); c.translate(CHAIR.x, CHAIR.y); c.scale(CHAIR.k, CHAIR.k); c.lineCap = c.lineJoin = 'round'; c.fillStyle = 'rgba(150,90,40,.32)'; c.beginPath(); c.ellipse(8, 32, 104, 12, 0, 0, 7); c.fill();
    function wood(p) { c.strokeStyle = INK; c.lineWidth = 15; line(c, p); c.strokeStyle = '#d18b3c'; c.lineWidth = 7; line(c, p); c.strokeStyle = INK; } wood([-20, -4, 58, 30]); wood([54, -2, -34, 30]);
    c.beginPath(); c.moveTo(-70, -82); c.quadraticCurveTo(-34, 6, 22, 10); c.lineTo(82, -2); c.lineTo(84, 10); c.quadraticCurveTo(20, 34, -26, 22); c.quadraticCurveTo(-66, 0, -88, -74); c.closePath(); c.lineWidth = 14; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); c.strokeStyle = RED; c.lineWidth = 9; c.lineCap = 'butt'; for (var i = 0; i < 11; i++) { var x = -92 + i * 19; line(c, [x, 40, x + (i < 4 ? 26 : 10), -90]); } c.restore(); c.lineCap = 'round'; wood([-86, -84, -62, -90]); wood([84, -8, 88, 12]);
    c.save(); c.translate(-14, -30); c.rotate(tilt + b); swim(c, got[0], false); A.thief(c, look, { face: 'cool', t: t, loll: true }); swim(c, got[0], true); c.restore();
    c.save(); c.translate(43, -50 + Math.sin(t * 1.5) * 1.5); if (!got[2]) c.scale(.92, .92); glass(c, got[2], t); c.restore(); c.strokeStyle = INK; c.lineWidth = 8; line(c, [21, -40, 34, -31, 41, -36]);   // the hand around the glass
    var px = 121 + Math.sin(t * .8) * 5; c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(80, -2); c.quadraticCurveTo(94, 26, px - 22, 12); c.stroke(); c.lineWidth = 2.6; c.strokeStyle = PINK; c.stroke(); c.save(); c.translate(px, 34); c.scale(.92, .92); pet(c, got[1], t); c.restore(); c.restore();
  }
  function draw(c, t, clock, look, got) {
    var u = ease((t - .2) / 2.4); c.save(); sky(c, u, clock); sea(c, u, clock); spy(c, t - 5); sand(c, clock); A.palm(c, 206, 812, 3.15, clock); life(c, look, got, clock); c.restore();
  }

  // The wooden sign with the numbers, 470 x 520, x, y: its middle. o: { stars: [3, 2, 3], lit: how many have popped up, since: seconds since the last one, got, of, title, place, late: no place }
  function sign(c, x, y, o, t) {
    c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 9; [-150, 150].forEach(function (p) { rr(c, p - 17, -240, 34, 560, 8); fs(c, '#a8713f'); });
    [[-262, 262, -3], [0, 264, 2]].forEach(function (b, i) { c.beginPath(); c.moveTo(-238 + b[2], b[0]); c.lineTo(238 - b[2], b[0] + 5); c.lineTo(234 + b[2] * 2, b[0] + b[1]); c.lineTo(-236 - b[2], b[0] + b[1] - 3); c.closePath(); c.lineWidth = 11; c.stroke(); c.fillStyle = i ? '#d9954c' : '#e5a65c'; c.fill(); c.save(); c.clip(); c.lineWidth = 4; c.strokeStyle = 'rgba(120,64,20,.35)'; [70, 142, 210].forEach(function (l, n) { c.beginPath(); c.moveTo(-250, b[0] + l); c.quadraticCurveTo(-60 + n * 90, b[0] + l - 14 + n * 9, 250, b[0] + l + 4); c.stroke(); }); c.restore(); c.strokeStyle = INK; });
    [[-216, -240], [216, -236], [-214, 240], [214, 244]].forEach(function (n) { dot(c, n[0], n[1], 7, INK); }); var at = 0;
    o.stars.forEach(function (n, i) { var yy = -206 + i * 80; c.save(); c.translate(-164, yy); c.scale(.98, .98); if (!o.got[i]) c.globalAlpha = .35; A.loot(c, ['donut', 'mouse', 'cup'][i], t); c.restore(); if (!o.got[i]) A.mark(c, false, -142, yy + 20, 15, 9); for (var k = 0; k < 3; k++) { var on = k < n && at < o.lit, s = on && at === o.lit - 1 ? 1 + Math.max(0, .3 - o.since) * 2 : 1; if (k < n) at++; c.save(); c.translate(-54 + k * 94, yy); c.scale(s, s); A.star(c, 0, 3, 43, INK); A.star(c, 0, 2, 32, on ? YE : '#b0713a'); if (on) A.star(c, 0, 2, 17, '#ffe88f'); c.restore(); } });
    A.text(c, o.caught + ' OF ' + o.of + ' CAUGHT', 0, 52, 46, '#fff', { out: 13, max: 430 }); A.text(c, o.title, 0, 124, 62, YE, { out: 16, max: 430 }); A.text(c, o.place, 0, 190, 30, '#fff', { out: 10, max: 430 }); c.restore();
  }
  window.BEACH = { draw: draw, sign: sign };
})();
