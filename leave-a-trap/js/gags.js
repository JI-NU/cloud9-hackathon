// The ways to get caught. Every trap has its own. Drawing only.
// g: { k: trap kind, x, y: where, t: seconds since the hit }, k: look of the thief. Answers true at the moment something hits the screen.
(function () {
  'use strict';
  var A = window.ART, INK = A.INK, YE = A.YE;
  function ease(u) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); }
  function draw(c, g, k, clock) {
    var u = g.t, s = { t: clock, face: 'dizzy' }, thud = false, a; c.save();
    if (g.k === 'saw') {   // spun like a top, comes out without clothes
      if (u < .6) { c.translate(g.x, g.y - Math.sin(u / .6 * Math.PI) * 120); c.scale(Math.cos(u * 38), 1); s.face = 'panic'; A.thief(c, k, s); c.restore(); c.save(); for (a = 0; a < 6; a++) { var z = u * 9 + a; c.fillStyle = a % 2 ? INK : '#fff'; c.fillRect(g.x + Math.cos(z) * (30 + u * 190), g.y - 20 + Math.sin(z) * 26 - u * 60, 16, 8); } }
      else { c.translate(g.x, g.y); s.face = 'shy'; s.undies = true; s.nohat = true; A.thief(c, k, s); c.translate(60, 30 - Math.abs(Math.cos((u - .6) * 9)) * 30 * Math.max(0, 1.1 - u)); c.rotate(.5); A.hat(c, k.hat, 28, 0, clock); }
    } else if (g.k === 'spinner') {   // batted into the screen, slides down the glass
      var hitAt = .34, x1 = Math.max(330, Math.min(1270, g.x)), v = Math.min(1, u / hitAt), e = v * v, n = 1 + e * 5.6, dn = Math.max(0, u - hitAt - .28); if (u >= hitAt && !g.done) { g.done = true; thud = true; }
      c.translate(g.x + (x1 - g.x) * e, g.y + (470 - g.y) * e + dn * dn * 520); if (v < 1) { c.rotate(u * 24); c.scale(n, n); s.face = 'panic'; } else { c.rotate(-.12); c.scale(n * 1.16, n * (.92 + Math.max(0, .5 - (u - hitAt)) * .1)); } A.thief(c, k, s);
      if (v === 1) { c.restore(); c.save(); c.strokeStyle = 'rgba(255,255,255,' + Math.max(0, .75 - dn * .7) + ')'; c.lineWidth = 7; for (a = 0; a < 9; a++) { var r = a * .7 + .2; A.line(c, [x1 + Math.cos(r) * 215, 470 + Math.sin(r) * 215, x1 + Math.cos(r + .06) * (270 + a % 3 * 46), 470 + Math.sin(r + .06) * (270 + a % 3 * 46)]); } }
    } else if (g.k === 'cannon') {   // blasted into the night sky, one last twinkle
      var w = Math.max(0, Math.min(1, (u - .1) / .72)), p = ease(w); if (w < 1) { c.translate(g.x + (172 - g.x) * p, g.y + (146 - g.y) * p - Math.sin(w * Math.PI) * 90); c.rotate(-u * 15); var m = 1 - p * .93; c.scale(m, m); s.face = 'panic'; A.thief(c, k, s); } else { var y = Math.sin(Math.min(1, (u - .82) / .4) * Math.PI); A.star(c, 172, 146, 8 + y * 74, '#fff', u * 2, true); A.star(c, 172, 146, 4 + y * 34, YE, .78, true); }
    } else if (g.k === 'crusher') {   // flat as paper: slips out from under the plate and flutters away
      if (u < .4) { c.translate(g.x, g.y + 34); c.scale(1.75, .2); A.thief(c, k, s); } else { var f = (u - .4) / .95, q = g.x < 800 ? 1 : -1; c.translate(g.x + q * (30 + 150 * ease(f * 1.5)) + Math.sin(f * 8) * 18, g.y + 34 - 86 * Math.sin(Math.min(1, f * 1.35) * Math.PI)); c.rotate(q * Math.sin(f * 8 + .8) * .45); c.scale(1.55, .2 + .5 * ease(f * 5) + Math.sin(f * 16) * .13); A.thief(c, k, s); }
    } else {   // burnt to a pile of ash that still looks around
      c.translate(g.x, g.y); if (u < .72) { s.face = Math.sin(u * 30) > .75 ? 'sad' : 'wait'; if (u < .16) { c.translate(Math.sin(u * 150) * 5, 0); s.face = 'panic'; } A.thief(c, u < .16 && Math.sin(u * 90) > 0 ? k : { col: 9, hat: -1 }, s); } else { var h = Math.min(1, (u - .72) * 6); c.fillStyle = '#2b2436'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-40, 40); c.quadraticCurveTo(-18, 38 - 34 * h, 0, 34 - 40 * h); c.quadraticCurveTo(20, 36 - 32 * h, 40, 40); c.closePath(); c.stroke(); c.fill(); [-11, 11].forEach(function (x) { A.dot(c, x, 16, 9, '#fff'); A.dot(c, x + (Math.sin(u * 14) > 0 ? 4 : -4), 16, 4, INK); }); }
      for (a = 0; a < 4; a++) { var sm = (u * 1.3 + a / 4) % 1; c.globalAlpha = .4 * (1 - sm); A.dot(c, Math.sin(a * 3 + u * 4) * 14, -20 - sm * 90, 8 + sm * 16, '#bdb4d0'); } c.globalAlpha = 1;
    }
    c.restore(); return thud;
  }
  // The batted, the fired and the flattened ones are in front of everything else.
  window.GAGS = { draw: draw, front: function (g) { return g.k === 'spinner' || g.k === 'cannon' || (g.k === 'crusher' && g.t > .4); } };
})();
