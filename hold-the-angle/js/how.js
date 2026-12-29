// How to play, without words: three small films. 1 aim first, wait, click when the head shows,
// 2 shoot these, never those, 3 whoever is faster gets more points. `kit` is lent by paint.js.
(function (root) {
  var HTA = root.HTA = root.HTA || {}, Art = HTA.GhostArt, TAU = Math.PI * 2;
  var INK = '#1d2745', YOU = '#ff7a00', GHOST = '#2a7de1', RED = '#e8503a', GREEN = '#12a184', W = 490, H = 560, GROUND = 490;
  var LONG = [5, 5.4, 7.4], X = [35, 555, 1075], Y = 110, LOOK = Art.look('7'), g, kit;
  function cl(u) { return Math.max(0, Math.min(1, u)); }
  function soft(u) { u = cl(u); return u * u * (3 - 2 * u); }
  function mix(a, b, u) { return a + (b - a) * u; }
  function box(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function line(p) { g.beginPath(); for (var i = 0; i < p.length; i += 2) { if (i) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[i], p[i + 1]); } g.stroke(); }
  function dot(x, y, r, col) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); }
  function mark(good, x, y, r, u) {
    if (u <= 0) return; var k = u < .15 ? 1.6 - u * 4 : 1; g.save(); g.translate(x, y); g.scale(k, k); dot(0, 0, r + 11, '#fff'); dot(0, 0, r + 5, INK); dot(0, 0, r, good ? GREEN : RED); g.strokeStyle = '#fff'; g.lineWidth = r * .32; g.lineCap = g.lineJoin = 'round';
    if (good) line([-r * .48, r * .02, -r * .12, r * .4, r * .52, -r * .38]); else { line([-r * .4, -r * .4, r * .4, r * .4]); line([r * .4, -r * .4, -r * .4, r * .4]); } g.restore();
  }
  function mouse(x, y, k, down) {   // the left button lights up while it is pressed
    g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 6; g.strokeStyle = INK; box(-24, -34, 48, 70, 24); g.fillStyle = '#fff'; g.fill(); if (down) { g.save(); g.clip(); g.fillStyle = YOU; g.fillRect(-24, -34, 24, 30); g.restore(); } box(-24, -34, 48, 70, 24); g.stroke(); line([-24, -4, 24, -4]); line([0, -34, 0, -4]);
    if (down) { g.lineCap = 'round'; g.strokeStyle = YOU; g.lineWidth = 7; [[-34, -40, -46, -52], [-40, -22, -56, -24], [-16, -48, -20, -64]].forEach(line); } g.restore();
  }
  function wall(x, y, w) { box(x, y, w, GROUND - y + 6, 10); g.lineWidth = 15; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#3d6694'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 5; for (var i = y + 44; i < GROUND - 10; i += 44) line([x + 12, i, x + w - 12, i]); }
  function bang(x, y, u) { if (u <= 0 || u > .4) return; var k = u / .4, i, a; g.globalAlpha = 1 - k; g.lineCap = 'round'; for (i = 0; i < 10; i++) { a = i * TAU / 10; g.strokeStyle = i % 2 ? RED : YOU; g.lineWidth = 9; line([x + Math.cos(a) * (34 + k * 40), y + Math.sin(a) * (34 + k * 40), x + Math.cos(a) * (52 + k * 80), y + Math.sin(a) * (52 + k * 80)]); } g.globalAlpha = 1; }
  // A target that is hit flies up and away.
  function figure(x, y, kind, v, gone) { if (gone > .5) return; if (gone > 0) { g.save(); g.globalAlpha = 1 - gone * 2; g.translate(x, y - gone * 160); g.rotate(gone * 2); kit.figure(0, 0, kind, true, GROUND - y, v, null); g.restore(); } else kit.figure(x, y, kind, true, GROUND, v, null); }
  function wait(u, time) {
    var hx = 316, hy = 236, a = soft((u - .5) / .9), out = soft((u - 2.7) / .25), shot = u - 3.25, x = mix(420, hx, a), y = mix(440, hy, a), bob = Math.sin(time * 9) * 5;
    figure(mix(180, hx, out), hy, 'peek', 0, shot); wall(66, 160, 186);
    if (u < 2.8) { dot(158, 300, 40, '#fff'); dot(158, 300, 34, RED); g.fillStyle = '#fff'; g.font = '900 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 158, 303); g.beginPath(); g.moveTo(236 + bob, 300); g.lineTo(208 + bob, 278); g.lineTo(208 + bob, 322); g.closePath(); g.fillStyle = RED; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); }
    if (u < 2.7) { g.save(); g.translate(hx, hy); g.rotate(time * .9); g.setLineDash([16, 12]); g.lineWidth = 14; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke(); g.lineWidth = 7; g.strokeStyle = YOU; g.stroke(); g.restore(); }
    bang(hx, hy, shot); kit.cross(x, y); mouse(400, 420, 1.45, shot > 0 && shot < .35); mark(true, 400, 84, 48, u - 3.6);
  }
  function who(u) {
    var a = [135, 220], b = [355, 220], k = soft((u - 2.4) / .7), s1 = u - 1.3, s2 = u - 3.6, x = u < 1 ? mix(245, a[0], soft((u - .2) / .7)) : mix(a[0], b[0], k), y = u < 1 ? mix(420, a[1], soft((u - .2) / .7)) : 220;
    figure(a[0], a[1], 'peek', 3, s1); kit.figure(b[0], b[1], 'friendly', true, GROUND, 0, null); wall(60, 400, 150); wall(280, 400, 150); bang(a[0], a[1], s1); bang(b[0], b[1], s2);
    mark(true, 135, 84, 48, s1 - .35); mark(false, 355, 84, 48, s2 - .3); kit.cross(x, y); mouse(245, 470, 1.35, (s1 > 0 && s1 < .35) || (s2 > 0 && s2 < .35));
  }
  // Three targets: you are first, the ghost is first, you are first. The bars are the points.
  var RACE = [[.9, .35, .75, 200, 100], [2.7, .8, .4, 100, 200], [4.5, .35, .8, 200, 100]];
  function race(u, time) {
    var me = 0, it = 0, i, r, v, x = 245, y = 380, out = 0, mine = -1, its = -1, end = u - 6.1; for (i = 0; i < 3; i++) { r = RACE[i]; v = u - r[0]; me += r[3] * cl((v - r[1]) / .3); it += r[4] * cl((v - r[2]) / .3); if (v > -.6 && v < 1.2) { out = v < 0 ? 0 : soft(v / .2); mine = v - r[1]; its = v - r[2]; if (Math.min(mine, its) > .45) out = 0; } }
    Art.hero(g, 78, 92, .72, { t: time, mood: end > 0 ? 'cheer' : 'calm', look: LOOK, gx: 1 }); Art.ghost(g, 412, 92, .82, { t: time, mood: end > 0 ? 'cry' : 'smug', look: Art.look(''), gx: -1 });
    [[142, me, YOU], [252, it, GHOST]].forEach(function (b, n) { g.fillStyle = '#fff'; box(b[0], 42, 96, 96, 16); g.fill(); g.lineWidth = 5; g.strokeStyle = b[2]; g.stroke(); g.fillStyle = b[2]; g.font = '900 42px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(b[1] / 10) * 10), b[0] + 48, 93, 86); });
    g.save(); g.beginPath(); g.rect(0, 0, W, GROUND); g.clip(); if (out > 0) figure(x, mix(470, y - 60, out), 'peek', 1, Math.min(mine, its) > 0 && Math.min(mine, its) < .5 ? Math.min(mine, its) : 0); g.restore(); wall(130, 420, 230); bang(x, y - 60, mine); if (its > 0 && its < .4 && its < mine) bang(x, y - 60, its);
    i = its > mine ? 60 : its > 0 ? 4 : 34; g.strokeStyle = '#fff'; g.lineWidth = 12; g.setLineDash([13, 9]); g.beginPath(); g.arc(x + i, y - 60 - i * .4, 27, 0, TAU); g.stroke(); g.lineWidth = 6; g.strokeStyle = GHOST; g.stroke(); g.setLineDash([]); dot(x + i, y - 60 - i * .4, 5, GHOST);
    i = u > 2.4 && mine < 0 && u < 3.5 ? 90 * (1 - cl((u - 2.9) / .5)) : 0; kit.cross(x - i, y - 60 + i * .5); mouse(66, 480, 1.35, mine > 0 && mine < .3); mark(true, 245, 270, 56, end);
  }
  HTA.How = { draw: function (ctx, t, time, lent) {
    g = ctx; kit = lent; g.fillStyle = 'rgba(29,39,69,.72)'; g.fillRect(0, 0, 1600, 900); var all = LONG[0] + LONG[1] + LONG[2] + .8, u = t % all, first = t < all, at = 0;
    [wait, who, race].forEach(function (film, i) {
      var v = u - at, on = v >= 0 && v < LONG[i], now = v < 0 ? (first ? 0 : LONG[i]) : Math.min(v, LONG[i]); at += LONG[i]; g.save(); g.translate(X[i], Y); g.fillStyle = INK; box(-9, -9, W + 18, H + 18, 34); g.fill(); g.save(); box(0, 0, W, H, 26); g.clip();
      g.fillStyle = '#cfe6fb'; g.fillRect(0, 0, W, H); g.fillStyle = '#e9d9b8'; g.fillRect(0, GROUND, W, H); g.fillStyle = INK; g.fillRect(0, GROUND, W, 5); film(now, time);
      if (!on) { g.fillStyle = 'rgba(29,39,69,' + (v < 0 && first ? .6 : .3) + ')'; g.fillRect(0, 0, W, H); } g.restore(); if (on) { g.lineWidth = 9; g.strokeStyle = '#ffcf3f'; box(-4, -4, W + 8, H + 8, 30); g.stroke(); }
      dot(8, 4, 36, INK); dot(8, 4, 29, on ? '#ffcf3f' : '#dbe6f2'); g.fillStyle = INK; g.font = '900 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 8, 6); g.restore();
    });
  } };
})(window);
