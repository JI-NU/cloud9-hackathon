// Five stage sets for the five rounds. The cover rectangles never move (the rules and every
// recorded ghost depend on them); only what they look like changes. Each set is painted once
// into two cached layers (backdrop, cover) and then only copied.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var Site = HTA.Site, W = Site.W, H = Site.H, FLOOR = Site.FLOOR, COVER = Site.cover, TAU = Math.PI * 2, INK = '#1d2745';

  function rnd(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function grad(g, x0, y0, x1, y1, stops) { var r = g.createLinearGradient(x0, y0, x1, y1); for (var i = 0; i < stops.length; i += 2) r.addColorStop(stops[i], stops[i + 1]); return r; }
  function rect(g, x, y, w, h, f) { g.fillStyle = f; g.fillRect(x, y, w, h); }
  function poly(g, p, f, s, lw) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 3; g.lineJoin = 'round'; g.stroke(); } }
  function path(g, p, s, lw) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = s; g.lineWidth = lw; g.stroke(); }
  function disc(g, x, y, r, f, ry) { g.beginPath(); g.ellipse(x, y, r, ry || r, 0, 0, TAU); g.fillStyle = f; g.fill(); }
  function glow(g, x, y, r, col) { var a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, col); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function clip(g, x, y, w, h, fn) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); }
  function sagging(g, x0, y0, x1, y1, sag, n, each, col) {
    g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); g.stroke();
    for (var i = 1; i < n; i++) { var k = i / n, y = (1 - k) * (1 - k) * y0 + 2 * k * (1 - k) * ((y0 + y1) / 2 + sag * 2) + k * k * y1; each(x0 + (x1 - x0) * k, y, i); }
  }
  // Floor lines that meet at a vanishing point.
  function perspective(g, col, lw, step) { g.strokeStyle = col; g.lineWidth = lw; for (var k = -9; k < 10; k++) { g.beginPath(); g.moveTo(800 + k * step, FLOOR + 6); g.lineTo(800 + k * step * 2.1, H); g.stroke(); } }
  function coverShadows(g, col) { COVER.forEach(function (c) { poly(g, [c.x, FLOOR, c.x + c.w, FLOOR, c.x + c.w + 86, H - 58, c.x + 74, H - 58], col); }); }
  // Light from the upper left, shade on the right, dirt at the foot, ink around it.
  function finish(g, c, light) {
    g.fillStyle = grad(g, c.x, 0, c.x + c.w, 0, [0, 'rgba(255,255,255,' + light + ')', 0.12, 'rgba(255,255,255,0)', 0.62, 'rgba(20,20,50,0)', 1, 'rgba(20,20,50,.38)']); g.fillRect(c.x, c.y, c.w, c.h);
    g.fillStyle = grad(g, 0, c.y + c.h - 110, 0, c.y + c.h, [0, 'rgba(20,20,50,0)', 1, 'rgba(20,20,50,.42)']); g.fillRect(c.x, c.y + c.h - 110, c.w, 110);
    g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeRect(c.x, c.y, c.w, c.h + 1);
  }

  // The window is painted into the cover, and again around a target that looks out of it.
  function hole(g, w, set) { rect(g, w.x, w.y, w.w, w.h, grad(g, 0, w.y, 0, w.y + w.h, set.dark ? [0, '#0b0722', 1, '#3d1c5c'] : [0, '#101a33', 1, '#33497a'])); poly(g, [w.x, w.y, w.x + 58, w.y, w.x, w.y + 74], 'rgba(255,255,255,.07)'); }
  function frame(g, w, set) {
    g.lineJoin = 'miter'; g.strokeStyle = INK; g.lineWidth = 17; g.strokeRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8); g.strokeStyle = set.frame; g.lineWidth = 10; g.strokeRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8);
    rect(g, w.x - 9, w.y - 9, w.w + 18, 3, set.frameLight); rect(g, w.x - 9, w.y - 9, 3, w.h + 18, set.frameLight);
    rect(g, w.x - 23, w.y + w.h + 6, w.w + 46, 17, INK); rect(g, w.x - 19, w.y + w.h + 9, w.w + 38, 10, set.frame); rect(g, w.x - 19, w.y + w.h + 9, w.w + 38, 3, set.frameLight);
  }

  // ---------------------------------------------------------------- 1: training yard
  var yard = {
    name: 'yard', frame: '#7b4f2b', frameLight: '#d9a566', cloud: '#ffffff', weather: 'leaves',
    back: function (g) {
      rect(g, 0, 0, W, FLOOR, grad(g, 0, 0, 0, FLOOR, [0, '#5fb4f0', 0.55, '#c9e8ff', 1, '#fff6dc']));
      glow(g, 1120, 180, 430, 'rgba(255,240,170,.95)'); disc(g, 1120, 180, 62, '#fff6cf');
      poly(g, [0, 560, 130, 430, 250, 520, 430, 380, 610, 540, 740, 450, 900, 560, 1090, 400, 1260, 530, 1400, 450, 1600, 560, 1600, 760, 0, 760], '#a8cbea');
      poly(g, [430, 380, 380, 422, 420, 432, 446, 416, 480, 430], '#eef7ff'); poly(g, [1090, 400, 1044, 438, 1084, 446, 1110, 432, 1146, 442], '#eef7ff');
      function hill(y, a, col, f) { g.beginPath(); g.moveTo(0, FLOOR); for (var x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x / 210 + f) * a + Math.sin(x / 90 + f * 2) * a * 0.3); g.lineTo(W, FLOOR); g.closePath(); g.fillStyle = col; g.fill(); }
      hill(590, 34, '#a9d694', 1); hill(650, 22, '#8cc777', 3.4);
      for (var i = 0; i < 17; i++) { var x = 330 + i * 62 + rnd(i) * 30, y = 654 + rnd(i + 9) * 24, r = 22 + rnd(i + 4) * 16; rect(g, x - 4, y, 8, 44, '#8d6a48'); disc(g, x, y - r * 0.5, r, '#6fb163'); disc(g, x - r * 0.3, y - r * 0.8, r * 0.55, '#93cc7f'); }
      // fence
      for (i = 0; i < 27; i++) { rect(g, i * 62 + 8, 700, 13, 62, '#e8c792'); rect(g, i * 62 + 17, 700, 4, 62, '#c39a62'); } rect(g, 0, 712, W, 9, '#f0d5a5'); rect(g, 0, 738, W, 9, '#d8b57e');
      // bunting
      var cols = ['#ffffff', '#ffd25e', '#7fd0c3', '#8fb6ff'];
      function flag(px, py, k) { poly(g, [px - 13, py, px + 13, py, px, py + 27], cols[k % 4], 'rgba(29,39,69,.45)', 2.5); }
      sagging(g, 300, 282, 700, 330, 34, 13, flag, 'rgba(29,39,69,.55)'); sagging(g, 820, 330, 1340, 232, 38, 17, flag, 'rgba(29,39,69,.55)');
      rect(g, 0, FLOOR, W, H - FLOOR, grad(g, 0, FLOOR, 0, H, [0, '#a5d46c', 1, '#6aa845']));
      for (i = -9; i < 10; i += 2) poly(g, [800 + i * 90, FLOOR, 800 + (i + 1) * 90, FLOOR, 800 + (i + 1) * 190, H, 800 + i * 190, H], 'rgba(255,255,255,.13)');
      poly(g, [560, FLOOR, 1000, FLOOR, 1230, H, 330, H], '#ecd9a4'); poly(g, [560, FLOOR, 1000, FLOOR, 1008, FLOOR + 12, 552, FLOOR + 12], 'rgba(120,90,40,.25)');
      for (i = 0; i < 70; i++) { var fx = rnd(i + 30) * W, fy = 780 + rnd(i + 80) * 112; if (fx > 330 && fx < 1240) { disc(g, fx, fy, 3 + rnd(i) * 3, 'rgba(150,115,60,.35)', 2); continue; } path(g, [fx - 5, fy - 9, fx, fy, fx + 5, fy - 10], '#4e8c35', 3); if (i % 4 === 0) disc(g, fx, fy - 12, 4.5, i % 8 ? '#fff' : '#ffd25e'); }
      coverShadows(g, 'rgba(30,50,30,.22)');
    },
    cover: function (g, c) {
      var n = Math.max(2, Math.round(c.w / 38)), pw = c.w / n, i;
      for (i = 0; i < n; i++) {
        var x = c.x + i * pw; rect(g, x, c.y, pw, c.h, ['#b98a58', '#ad7d4c', '#c49666', '#a87647'][(i * 7 + c.x) % 4]); rect(g, x, c.y, 3, c.h, 'rgba(60,35,15,.5)');
        for (var k = 0; k < c.h / 70; k++) { g.strokeStyle = 'rgba(90,55,25,.28)'; g.lineWidth = 2; g.beginPath(); var gy = c.y + 30 + k * 70 + rnd(i * 9 + k) * 30, gx = x + pw * (0.3 + rnd(i + k * 5) * 0.4); g.ellipse(gx, gy, 4 + rnd(k) * 3, 12, 0, 0, TAU); g.stroke(); }
      }
      if (c.id === 'crate') { g.strokeStyle = '#7b4f2b'; g.lineWidth = 15; g.strokeRect(c.x + 9, c.y + 9, c.w - 18, c.h - 18); path(g, [c.x + 16, c.y + 16, c.x + c.w - 16, c.y + c.h - 16], '#7b4f2b', 15); }
      else {
        [c.y + 76, c.y + c.h - 96].forEach(function (y) { rect(g, c.x, y, c.w, 24, '#8a5c34'); rect(g, c.x, y, c.w, 5, 'rgba(255,230,180,.35)'); for (var b = 0; b < n; b++) disc(g, c.x + pw * (b + 0.5), y + 12, 4, '#4d3018'); });
        clip(g, c.x, c.y, c.w, 34, function () { rect(g, c.x, c.y, c.w, 34, '#fff'); for (var s = -1; s < c.w / 34; s++) poly(g, [c.x + s * 48, c.y + 34, c.x + s * 48 + 24, c.y + 34, c.x + s * 48 + 58, c.y, c.x + s * 48 + 34, c.y], '#3f7fc4'); }); rect(g, c.x, c.y + 32, c.w, 4, INK);
      }
      if (c.id === 'left') [[74, '#fff'], [56, '#3f7fc4'], [38, '#fff'], [20, '#3f7fc4']].forEach(function (r) { disc(g, 128, 520, r[0], r[1]); });
      if (c.id === 'right') { g.fillStyle = 'rgba(255,255,255,.88)'; g.font = '900 104px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('01', 1486, 532); }
    }
  };

  // ---------------------------------------------------------------- 2: old town
  var town = {
    name: 'town', frame: '#2f7f8d', frameLight: '#8fdcd8', cloud: '#fffaf0', weather: 'dust',
    back: function (g) {
      rect(g, 0, 0, W, FLOOR, grad(g, 0, 0, 0, FLOOR, [0, '#2fa9e0', 0.5, '#a9e3f2', 1, '#ffeec9']));
      glow(g, 470, 150, 460, 'rgba(255,238,170,.95)'); disc(g, 470, 150, 66, '#fff8da');
      var i;
      function houses(y, col, dark, win, f, w0) {
        for (var x = -40, k = 0; x < W; k++) {
          var w = w0 + rnd(k + f) * 70, h = 60 + rnd(k + f + 40) * 110, t = y - h; rect(g, x, t, w, FLOOR - t, col); rect(g, x + w - 12, t, 12, FLOOR - t, dark); rect(g, x - 4, t, w + 8, 9, dark);
          if (k % 4 === 1) { g.beginPath(); g.arc(x + w / 2, t, w * 0.3, Math.PI, TAU); g.fillStyle = win === '#c08a4e' ? '#6cc0bd' : '#a5d8d2'; g.fill(); rect(g, x + w / 2 - 2, t - w * 0.3 - 16, 4, 18, dark); }
          for (var a = 0; a < Math.floor(w / 42); a++) for (var b = 0; b < 3; b++) { var wx = x + 14 + a * 40, wy = t + 24 + b * 48; if (wy > FLOOR - 40) continue; g.beginPath(); g.moveTo(wx, wy + 22); g.lineTo(wx, wy + 7); g.arc(wx + 7, wy + 7, 7, Math.PI, TAU); g.lineTo(wx + 14, wy + 22); g.closePath(); g.fillStyle = win; g.fill(); }
          x += w + 3;
        }
      }
      houses(560, '#f7e3c2', '#ecd0a4', '#e2c08e', 3, 76); houses(660, '#efcf9d', '#dcb37a', '#c08a4e', 17, 96);
      function palm(x, y, h) { g.strokeStyle = '#a9794a'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y - h * 0.5, x - 6, y - h); g.stroke(); for (var a = 0; a < 7; a++) { var an = -Math.PI + a * 0.52; g.beginPath(); g.moveTo(x - 6, y - h); g.quadraticCurveTo(x - 6 + Math.cos(an) * 66, y - h + Math.sin(an) * 64 - 18, x - 6 + Math.cos(an) * 98, y - h + Math.sin(an) * 40 + 28); g.quadraticCurveTo(x - 6 + Math.cos(an) * 48, y - h + Math.sin(an) * 34 + 2, x - 6, y - h); g.fillStyle = a % 2 ? '#58a86a' : '#77c17c'; g.fill(); } g.lineCap = 'butt'; }
      palm(505, 764, 250); palm(1010, 764, 212);
      var wash = ['#ffffff', '#9fd4ef', '#ffe08a', '#ffffff', '#b9e3c9'];
      function cloth(px, py, k) { if (k % 2) { poly(g, [px - 23, py, px + 23, py, px + 20, py + 46, px - 21, py + 44], wash[k % 5], 'rgba(29,39,69,.35)', 2.5); } else { poly(g, [px - 26, py + 3, px - 12, py, px + 12, py, px + 26, py + 3, px + 22, py + 18, px + 13, py + 14, px + 13, py + 46, px - 13, py + 46, px - 13, py + 14, px - 22, py + 18], wash[(k + 1) % 5], 'rgba(29,39,69,.35)', 2.5); } }
      sagging(g, 300, 318, 700, 350, 18, 7, cloth, 'rgba(80,60,40,.7)'); sagging(g, 820, 352, 1340, 300, 22, 8, cloth, 'rgba(80,60,40,.7)');
      rect(g, 0, FLOOR, W, H - FLOOR, grad(g, 0, FLOOR, 0, H, [0, '#e9c896', 1, '#bd9160']));
      for (var row = 0, y = FLOOR + 6, h = 13; y < H; row++, y += h, h *= 1.28) { var n = 30 - row * 3, sw = W / n; for (i = -1; i <= n; i++) { var sx = (i + (row % 2) * 0.5) * sw; g.fillStyle = ['#ddb880', '#e8c896', '#cfa671'][(i * 5 + row * 3 + 9) % 3]; g.beginPath(); g.ellipse(sx + sw / 2, y + h / 2, sw * 0.47, h * 0.44, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(110,70,30,.35)'; g.lineWidth = 2; g.stroke(); } }
      coverShadows(g, 'rgba(90,50,20,.26)');
    },
    cover: function (g, c) {
      var i;
      rect(g, c.x, c.y, c.w, c.h, grad(g, 0, c.y, 0, c.y + c.h, [0, '#f3d3a0', 1, '#d9a56c']));
      function bricks(bx, by, bw, bh) { clip(g, Math.max(bx, c.x), by, Math.min(bw, c.x + c.w - Math.max(bx, c.x)), bh, function () { rect(g, bx, by, bw, bh, '#c69a68'); for (var r = 0; r < bh / 18; r++) for (var k = -1; k < bw / 38; k++) if (rnd(r * 7 + k + bx) > 0.12) rect(g, bx + k * 38 + (r % 2) * 19 + 2, by + r * 18 + 2, 34, 14, ['#b97f55', '#c98f62', '#ad7449'][(r + k + 9) % 3]); }); }
      if (c.id === 'crate') { rect(g, c.x, c.y, c.w, c.h, '#c08d52'); for (i = 0; i < 4; i++) { rect(g, c.x, c.y + i * 28, c.w, 25, i % 2 ? '#c9985d' : '#b98449'); rect(g, c.x, c.y + i * 28 + 25, c.w, 3, '#7a5128'); } rect(g, c.x + 8, c.y, 16, c.h, '#9c6b38'); rect(g, c.x + c.w - 24, c.y, 16, c.h, '#9c6b38'); disc(g, c.x + c.w / 2, c.y + 56, 25, '#fff3d6'); disc(g, c.x + c.w / 2, c.y + 58, 14, '#f5a63a'); path(g, [c.x + c.w / 2, c.y + 45, c.x + c.w / 2 + 8, c.y + 38], '#4e9a55', 4); return; }
      if (c.id === 'pillar') { for (i = 0; i < 10; i++) { rect(g, c.x, c.y + 40 + i * 44, c.w, 41, i % 2 ? '#e8c28c' : '#f0cf9e'); rect(g, c.x, c.y + 81 + i * 44, c.w, 3, 'rgba(120,75,35,.45)'); rect(g, c.x + (i % 2 ? 44 : 76), c.y + 40 + i * 44, 3, 41, 'rgba(120,75,35,.4)'); } rect(g, c.x, c.y, c.w, 40, '#3f9a9c'); }
      else {
        bricks(c.x + (c.id === 'left' ? 0 : 150), c.y + 330, 130, 92); bricks(c.x + (c.id === 'left' ? 176 : 10), c.y + (c.id === 'left' ? 120 : 420), 124, 72);
        if (c.id === 'left') { g.beginPath(); g.moveTo(70, FLOOR); g.lineTo(70, 610); g.arc(130, 610, 60, Math.PI, TAU); g.lineTo(190, FLOOR); g.closePath(); g.fillStyle = '#2f7f8d'; g.fill(); g.strokeStyle = '#f9e6c3'; g.lineWidth = 12; g.stroke(); g.strokeStyle = 'rgba(29,39,69,.5)'; g.lineWidth = 3; g.stroke(); path(g, [130, 552, 130, FLOOR], 'rgba(15,60,70,.6)', 4); disc(g, 144, 670, 5, '#ffd25e'); }
        else { var w = c.window; rect(g, w.x - 42, w.y - 2, 33, w.h + 4, '#3f9a9c'); rect(g, w.x + w.w + 9, w.y - 2, 33, w.h + 4, '#3f9a9c'); for (i = 0; i < 8; i++) { rect(g, w.x - 38, w.y + 5 + i * 13, 25, 4, 'rgba(255,255,255,.35)'); rect(g, w.x + w.w + 13, w.y + 5 + i * 13, 25, 4, 'rgba(255,255,255,.35)'); }
          g.beginPath(); g.moveTo(1400, FLOOR); g.lineTo(1400, 600); g.arc(1470, 600, 70, Math.PI, TAU); g.lineTo(1540, FLOOR); g.closePath(); g.fillStyle = '#8d5a37'; g.fill(); g.strokeStyle = '#f9e6c3'; g.lineWidth = 12; g.stroke(); for (i = 1; i < 5; i++) path(g, [1400 + i * 28, 548, 1400 + i * 28, FLOOR], 'rgba(60,30,10,.4)', 3); }
      }
      // tiled edge
      for (i = 0; i < Math.ceil(c.w / 30); i++) clip(g, c.x, c.y, c.w, 60, function () { g.beginPath(); g.moveTo(c.x + i * 30, c.y); g.lineTo(c.x + i * 30 + 30, c.y); g.lineTo(c.x + i * 30 + 30, c.y + 24); g.arc(c.x + i * 30 + 15, c.y + 24, 15, 0, Math.PI); g.closePath(); g.fillStyle = i % 2 ? '#2f8790' : '#48a8a8'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); });
    }
  };

  // ---------------------------------------------------------------- 3: docks
  function ribs(g, x, y, w, h, base, light, dark) { rect(g, x, y, w, h, base); for (var i = 0; i < w / 22; i++) { rect(g, x + i * 22, y, 9, h, dark); rect(g, x + i * 22 + 9, y, 4, h, light); } g.strokeStyle = dark; g.lineWidth = 14; g.strokeRect(x + 7, y + 7, w - 14, h - 14); g.strokeStyle = light; g.lineWidth = 3; g.strokeRect(x + 14, y + 14, w - 28, h - 28); }
  function hazard(g, x, y, w, h) { clip(g, x, y, w, h, function () { rect(g, x, y, w, h, '#ffc62e'); for (var s = -2; s < w / 30 + 1; s++) poly(g, [x + s * 40, y + h, x + s * 40 + 20, y + h, x + s * 40 + 20 + h, y, x + s * 40 + h, y], '#2a2a35'); }); }
  var docks = {
    name: 'docks', frame: '#2a3f66', frameLight: '#bcd3ff', cloud: '#fff6ea', weather: 'gulls',
    back: function (g) {
      var i;
      rect(g, 0, 0, W, FLOOR, grad(g, 0, 0, 0, FLOOR, [0, '#58b3c4', 0.5, '#bfe9e4', 0.8, '#fff0c8', 1, '#ffe3ae']));
      glow(g, 560, 430, 480, 'rgba(255,226,150,.95)'); disc(g, 560, 430, 58, '#fff4cf');
      poly(g, [0, 600, 180, 566, 330, 590, 520, 574, 700, 600, 900, 580, 1100, 598, 1300, 570, 1600, 600], '#9cc9cc');
      rect(g, 0, 594, W, FLOOR - 594, grad(g, 0, 594, 0, FLOOR, [0, '#8fd3d0', 0.4, '#55aebb', 1, '#3c8ea6']));
      for (i = 0; i < 120; i++) { var y = 600 + Math.pow(rnd(i), 1.6) * 156, w = 14 + (y - 594) * 0.35; rect(g, rnd(i + 200) * W, y, w, 3, 'rgba(255,255,255,' + (0.2 + rnd(i + 5) * 0.4) + ')'); }
      rect(g, 540, 596, 44, 150, 'rgba(255,240,190,.35)');
      // ship
      poly(g, [880, 610, 1290, 610, 1262, 652, 912, 652], '#5d8599'); rect(g, 1206, 560, 54, 50, '#e6f0f0'); rect(g, 1216, 570, 34, 9, '#5d8599'); for (i = 0; i < 7; i++) for (var j = 0; j < 2 + (i % 2); j++) rect(g, 906 + i * 41, 592 - j * 18, 38, 16, ['#7fb6b0', '#d8b873', '#8aa3cf', '#b5c7c9'][(i + j * 3) % 4]);
      // harbour cranes
      function crane(x, s) { g.save(); g.translate(x, 612); g.scale(s, s); path(g, [-40, 0, -28, -190], '#6e9fae', 9); path(g, [44, 0, 32, -190], '#6e9fae', 9); path(g, [-34, -90, 38, -90], '#6e9fae', 6); path(g, [-36, -60, 40, -130], '#6e9fae', 4); path(g, [-150, -196, 120, -196], '#6e9fae', 12); path(g, [0, -196, 0, -262, -140, -198], '#6e9fae', 5); path(g, [0, -262, 110, -198], '#6e9fae', 5); path(g, [-100, -190, -100, -110], '#6e9fae', 3); rect(g, -124, -110, 48, 24, '#d8b873'); g.restore(); }
      crane(430, 1.05); crane(1010, 0.78);
      rect(g, 0, FLOOR - 26, W, 26, '#7f8c93'); rect(g, 0, FLOOR - 26, W, 6, '#aab7bb'); for (i = 0; i < 9; i++) { rect(g, 330 + i * 116, FLOOR - 54, 22, 30, '#4b565e'); disc(g, 341 + i * 116, FLOOR - 54, 15, '#5d6a72', 6); }
      rect(g, 0, FLOOR, W, H - FLOOR, grad(g, 0, FLOOR, 0, H, [0, '#bcc6c7', 1, '#87949a'])); perspective(g, 'rgba(60,75,85,.3)', 3, 150); rect(g, 0, FLOOR + 52, W, 3, 'rgba(60,75,85,.3)'); hazard(g, 0, FLOOR, W, 15);
      [[520, 852, 120, 15], [1130, 836, 150, 13], [820, 884, 90, 9]].forEach(function (p) { disc(g, p[0], p[1], p[2], '#9fd0d6', p[3]); disc(g, p[0] - 12, p[1] - 2, p[2] * 0.7, '#d6f1ef', p[3] * 0.5); });
      coverShadows(g, 'rgba(30,45,60,.26)');
    },
    cover: function (g, c) {
      var i;
      if (c.id === 'left') { ribs(g, 0, 250, 300, 255, '#2fa198', '#6fd1c6', '#1f7d78'); ribs(g, 0, 505, 300, 255, '#e8b23c', '#ffdc86', '#b98320'); rect(g, 0, 502, 300, 7, INK); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '900 62px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B7-03', 150, 378); rect(g, 60, 600, 180, 74, 'rgba(255,255,255,.88)'); for (i = 0; i < 12; i++) rect(g, 76 + i * 12, 612, 3 + (i % 3) * 2, 50, INK); }
      else if (c.id === 'pillar') { rect(g, 700, 300, 120, 460, '#f2b52a'); rect(g, 722, 322, 76, 340, '#4a5a68'); for (i = 0; i < 4; i++) { path(g, [724, 326 + i * 84, 796, 404 + i * 84], '#f2b52a', 13); path(g, [796, 326 + i * 84, 724, 404 + i * 84], '#d99a14', 13); } hazard(g, 700, 662, 120, 98); }
      else if (c.id === 'crate') { rect(g, c.x, c.y, c.w, c.h, '#7d8f9c'); rect(g, c.x + 12, c.y + 14, c.w - 24, 42, '#93a7b4'); hazard(g, c.x, c.y + 68, c.w, 24); for (i = 0; i < 5; i++) disc(g, c.x + 22 + i * 29, c.y + 100, 4, '#4b5a66'); }
      else { ribs(g, 1340, 200, 260, 270, '#3f63ad', '#7f9fe0', '#2a478a'); ribs(g, 1340, 470, 260, 290, '#5b7f94', '#8fb2c4', '#40616f'); rect(g, 1340, 467, 260, 7, INK); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '900 78px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('03', 1470, 602); }
    }
  };

  // ---------------------------------------------------------------- 4: snow
  var snow = {
    name: 'snow', frame: '#8a5a34', frameLight: '#ffd98a', cloud: '#ffffff', weather: 'snow',
    back: function (g) {
      var i;
      rect(g, 0, 0, W, FLOOR, grad(g, 0, 0, 0, FLOOR, [0, '#6f9ddb', 0.5, '#c2dbf8', 1, '#fff1ee']));
      glow(g, 980, 210, 420, 'rgba(255,248,225,.95)'); disc(g, 980, 210, 54, '#fffaf0'); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 6; g.beginPath(); g.arc(980, 210, 128, 0, TAU); g.stroke();
      function mount(x, y, w, col, cap) { poly(g, [x - w, 700, x, y, x + w, 700], col); poly(g, [x, y, x + w, 700, x + w * 0.35, 700], 'rgba(40,70,130,.16)'); var d = (700 - y) * 0.3, k = d / (700 - y) * w; poly(g, [x, y, x + k, y + d, x + k * 0.5, y + d * 0.8, x + k * 0.1, y + d * 1.15, x - k * 0.4, y + d * 0.82, x - k, y + d], cap); }
      mount(180, 390, 300, '#a9c3e8', '#fff'); mount(1480, 370, 330, '#a9c3e8', '#fff'); mount(620, 350, 360, '#94b3df', '#fff'); mount(1080, 420, 300, '#9dbbe4', '#fff');
      function pine(x, y, s, col) { rect(g, x - 4 * s, y - 10 * s, 8 * s, 16 * s, '#6d5648'); for (var k = 0; k < 3; k++) { var w = (30 - k * 7) * s, t = y - (12 + k * 22) * s; poly(g, [x - w, t, x, t - 34 * s, x + w, t], col); poly(g, [x - w * 0.55, t - 15 * s, x, t - 34 * s, x + w * 0.55, t - 15 * s, x + w * 0.2, t - 19 * s, x - w * 0.15, t - 13 * s], '#fff'); } }
      for (i = 0; i < 40; i++) pine(i * 42 + rnd(i) * 22, 694 + rnd(i + 7) * 10, 0.9 + rnd(i + 3) * 0.4, '#7fa4c4');
      g.beginPath(); g.moveTo(0, FLOOR); for (var x = 0; x <= W; x += 20) g.lineTo(x, 708 + Math.sin(x / 170) * 12); g.lineTo(W, FLOOR); g.closePath(); g.fillStyle = '#e8f1fd'; g.fill();
      for (i = 0; i < 15; i++) pine(320 + i * 74 + rnd(i + 60) * 30, 742 + rnd(i + 70) * 14, 1.25 + rnd(i + 80) * 0.4, '#55809f');
      var bulbs = ['#ffd25e', '#7fe0c8', '#ff9fc0', '#8fb6ff'];
      function bulb(px, py, k) { glow(g, px, py + 9, 26, 'rgba(255,240,190,.7)'); disc(g, px, py + 9, 7.5, bulbs[k % 4]); }
      sagging(g, 300, 300, 700, 338, 26, 12, bulb, '#4c6285'); sagging(g, 820, 338, 1340, 262, 30, 15, bulb, '#4c6285');
      rect(g, 0, FLOOR, W, H - FLOOR, grad(g, 0, FLOOR, 0, H, [0, '#ffffff', 1, '#c6d8f1']));
      for (i = 0; i < 16; i++) disc(g, rnd(i + 11) * W, 784 + rnd(i + 21) * 110, 90 + rnd(i + 31) * 90, 'rgba(150,182,226,.24)', 9 + rnd(i) * 6);
      for (i = 0; i < 22; i++) disc(g, 380 + i * 46 + (i % 2) * 8, 826 + Math.sin(i / 3) * 18 + (i % 2) * 15, 11, 'rgba(110,145,200,.45)', 5);
      coverShadows(g, 'rgba(70,110,180,.28)');
    },
    cover: function (g, c) {
      var i, n;
      if (c.id === 'pillar') { for (i = 0; i < 10; i++) for (n = 0; n < 2; n++) { rect(g, c.x + n * 60 - (i % 2) * 20, c.y + i * 46, 62, 46, ['#8a97b0', '#9ba8c0', '#7d8aa5'][(i + n * 2) % 3]); g.strokeStyle = 'rgba(40,50,85,.55)'; g.lineWidth = 4; g.strokeRect(c.x + n * 60 - (i % 2) * 20, c.y + i * 46, 62, 46); } rect(g, c.x + 100, c.y, 20, c.h, '#7d8aa5'); clip(g, c.x, c.y, c.w, c.h, function () { for (i = 0; i < 10; i++) path(g, [c.x + 100, c.y + i * 46, c.x + 120, c.y + i * 46], 'rgba(40,50,85,.55)', 4); }); }
      else if (c.id === 'crate') { rect(g, c.x, c.y, c.w, c.h, '#a5764c'); for (i = 0; i < 4; i++) { rect(g, c.x, c.y + i * 28, c.w, 25, i % 2 ? '#b28356' : '#996a42'); rect(g, c.x, c.y + i * 28 + 25, c.w, 3, '#5f3f24'); } path(g, [c.x + 8, c.y + 16, c.x + c.w - 8, c.y + c.h - 8], '#7b5233', 15); g.strokeStyle = '#7b5233'; g.lineWidth = 14; g.strokeRect(c.x + 7, c.y + 7, c.w - 14, c.h - 14); }
      else {
        n = Math.ceil(c.h / 42);
        for (i = 0; i < n; i++) { var y = c.y + i * 42; rect(g, c.x, y, c.w, 42, grad(g, 0, y, 0, y + 42, [0, '#a8764b', 0.35, '#94633c', 1, '#6c452a'])); rect(g, c.x, y + 39, c.w, 4, '#4a2e1b'); for (var k = 0; k < 4; k++) rect(g, c.x + rnd(i * 5 + k) * c.w * 0.8, y + 10 + rnd(k + i) * 18, 34 + rnd(k) * 40, 2.5, 'rgba(60,35,18,.4)'); if (c.id === 'right' || i % 2) { disc(g, c.id === 'left' ? 284 : 1356, y + 20, 17, '#d2a06d'); disc(g, c.id === 'left' ? 284 : 1356, y + 20, 10, '#b98450'); disc(g, c.id === 'left' ? 284 : 1356, y + 20, 4, '#8c5f38'); } }
        if (c.id === 'left') { rect(g, 84, 396, 112, 104, '#6c452a'); rect(g, 93, 405, 94, 86, '#ffd98a'); glow(g, 140, 448, 120, 'rgba(255,215,130,.55)'); rect(g, 136, 405, 8, 86, '#6c452a'); rect(g, 93, 444, 94, 8, '#6c452a'); }
        else { rect(g, 1420, 566, 104, 194, '#5b3a23'); rect(g, 1429, 575, 86, 185, '#7f5433'); disc(g, 1500, 670, 6, '#ffd98a'); disc(g, 1472, 628, 24, '#4f8f5d'); disc(g, 1472, 628, 13, '#7f5433'); disc(g, 1472, 650, 6, '#ff9fc0'); }
      }
    },
    // Snow on top, icicles under it: outside the cover's own box, so it is drawn last.
    top: function (g, c) {
      var i, low = c.id === 'crate' ? 3 : 17;
      g.beginPath(); g.moveTo(c.x - 9, c.y + 20); for (i = 0; i <= Math.ceil(c.w / 26); i++) { var sx = Math.min(c.x + i * 26, c.x + c.w); g.quadraticCurveTo(sx - 13, c.y + 34 + (i % 3) * 8, sx, c.y + 18); } g.lineTo(c.x + c.w + 9, c.y + 10); g.quadraticCurveTo(c.x + c.w + 6, c.y - low, c.x + c.w - 16, c.y - low); g.lineTo(c.x + 16, c.y - low); g.quadraticCurveTo(c.x - 10, c.y - low, c.x - 9, c.y + 20); g.closePath();
      g.fillStyle = grad(g, 0, c.y - 17, 0, c.y + 40, [0, '#ffffff', 0.6, '#eef5ff', 1, '#b9cfee']); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
      if (c.id !== 'crate') for (i = 0; i < c.w / 44; i++) { var ix = c.x + 20 + i * 44, il = 18 + rnd(i + c.x) * 26; poly(g, [ix - 6, c.y + 28, ix + 6, c.y + 28, ix, c.y + 28 + il], '#d5e8ff', 'rgba(29,39,69,.4)', 2); }
    }
  };

  // ---------------------------------------------------------------- 5: clutch, at night
  function neon(g, col, w, fn) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = 34; g.strokeStyle = col; g.lineWidth = w; fn(); g.stroke(); g.stroke(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = w * 0.4; fn(); g.stroke(); g.restore(); }
  var night = {
    name: 'night', frame: '#ff4fa3', frameLight: '#ffc3df', cloud: '#7a3f8f', weather: 'embers', dark: true,
    back: function (g) {
      var i;
      rect(g, 0, 0, W, FLOOR, grad(g, 0, 0, 0, FLOOR, [0, '#140b38', 0.4, '#43206f', 0.72, '#c13d80', 1, '#ff9a62']));
      for (i = 0; i < 90; i++) disc(g, rnd(i) * W, rnd(i + 100) * 360, 1 + rnd(i + 50) * 1.8, 'rgba(255,255,255,' + (0.35 + rnd(i + 9) * 0.6) + ')');
      glow(g, 1090, 230, 330, 'rgba(255,205,190,.75)'); disc(g, 1090, 230, 96, '#ffe7cd'); disc(g, 1060, 208, 17, '#f3cfb4'); disc(g, 1118, 262, 24, '#f3cfb4'); disc(g, 1122, 196, 10, '#f3cfb4');
      function city(y, col, f, w0, lit) { for (var x = -20, k = 0; x < W; k++) { var w = w0 + rnd(k + f) * 60, h = 70 + rnd(k + f + 20) * 190, t = y - h; rect(g, x, t, w, FLOOR - t, col); if (k % 3 === 0) rect(g, x + w / 2 - 2, t - 34, 4, 34, col); if (lit) for (var a = 0; a < Math.floor(w / 17) - 1; a++) for (var b = 0; b < (FLOOR - t) / 22 - 1; b++) if (rnd(a * 13 + b * 7 + k * 31) > 0.62) rect(g, x + 10 + a * 17, t + 12 + b * 22, 8, 11, ['#ffd98a', '#ff9fc8', '#8fe9ff', '#ffd98a'][(a + b + k) % 4]); x += w + 2; } }
      city(690, '#7d2f7c', 2, 60, false); city(730, '#4c2168', 9, 70, true); g.fillStyle = grad(g, 0, 560, 0, FLOOR, [0, 'rgba(255,120,120,0)', 1, 'rgba(255,140,110,.5)']); g.fillRect(0, 560, W, FLOOR - 560);
      rect(g, 0, FLOOR, W, H - FLOOR, grad(g, 0, FLOOR, 0, H, [0, '#3a1f58', 1, '#150c2e']));
      ['#ff4fa3', '#38e0ff', '#ffd25e', '#ff4fa3', '#38e0ff', '#ff8a5c', '#38e0ff', '#ff4fa3'].forEach(function (c, k) { var x = 330 + k * 128 + rnd(k) * 40; g.fillStyle = grad(g, 0, FLOOR, 0, H, [0, c, 1, 'rgba(20,10,50,0)']); g.globalAlpha = 0.34; g.fillRect(x, FLOOR, 24 + rnd(k + 3) * 34, H - FLOOR); g.globalAlpha = 1; });
      perspective(g, 'rgba(255,120,200,.35)', 3, 150); [FLOOR + 22, FLOOR + 58, FLOOR + 108].forEach(function (y) { rect(g, 0, y, W, 2.5, 'rgba(255,120,200,.3)'); }); rect(g, 0, FLOOR, W, 5, '#ff7fbf');
      coverShadows(g, 'rgba(8,4,24,.42)');
    },
    cover: function (g, c) {
      var col = c.id === 'left' || c.id === 'crate' ? '#38e0ff' : c.id === 'pillar' ? '#ffd25e' : '#ff4fa3', i;
      rect(g, c.x, c.y, c.w, c.h, grad(g, c.x, c.y, c.x + c.w, c.y + c.h, [0, '#352a6b', 1, '#1a1240']));
      for (i = 0; i < c.h / 76; i++) { rect(g, c.x, c.y + i * 76, c.w, 3, 'rgba(255,255,255,.1)'); for (var k = 0; k < c.w / 74; k++) { rect(g, c.x + k * 74 + (i % 2) * 37, c.y + i * 76, 3, 76, 'rgba(255,255,255,.07)'); disc(g, c.x + k * 74 + (i % 2) * 37 + 12, c.y + i * 76 + 13, 3, 'rgba(255,255,255,.2)'); } }
      clip(g, c.x, c.y, c.w, c.h, function () {
        neon(g, col, 8, function () { g.beginPath(); if (c.id === 'left') { g.moveTo(-10, 276); g.lineTo(274, 276); g.lineTo(274, 740); g.lineTo(-10, 740); } else if (c.id === 'right') { g.moveTo(1610, 226); g.lineTo(1366, 226); g.lineTo(1366, 740); g.lineTo(1610, 740); } else g.rect(c.x + 18, c.y + 18, c.w - 36, c.h - 36); });
        if (c.id === 'left') neon(g, '#ff4fa3', 13, function () { g.beginPath(); g.moveTo(66, 470); g.lineTo(122, 556); g.moveTo(122, 470); g.lineTo(66, 556); g.moveTo(152, 462); g.quadraticCurveTo(160, 428, 190, 430); g.quadraticCurveTo(222, 434, 214, 470); g.quadraticCurveTo(206, 502, 152, 556); g.lineTo(224, 556); });
        if (c.id === 'pillar') for (i = 0; i < 4; i++) neon(g, i % 2 ? '#ff4fa3' : '#ffd25e', 9, function () { g.beginPath(); g.moveTo(732, 430 + i * 78); g.lineTo(760, 402 + i * 78); g.lineTo(788, 430 + i * 78); });
        if (c.id === 'crate') neon(g, '#ff4fa3', 7, function () { g.beginPath(); g.moveTo(c.x + 44, c.y + 40); g.lineTo(c.x + c.w - 44, c.y + c.h - 36); g.moveTo(c.x + c.w - 44, c.y + 40); g.lineTo(c.x + 44, c.y + c.h - 36); });
        if (c.id === 'right') neon(g, '#38e0ff', 11, function () { g.beginPath(); g.moveTo(1442, 520); g.lineTo(1500, 520); g.lineTo(1462, 586); g.lineTo(1512, 586); g.lineTo(1430, 690); g.lineTo(1452, 612); g.lineTo(1412, 612); g.closePath(); });
      });
    }
  };

  var SETS = [yard, town, docks, snow, night], LIGHT = [0.3, 0.34, 0.26, 0.24, 0.1];

  function create() {
    var scale = 1, cache = {}, grain = null, cur = 0, prev = 0, tt = 1, order = [];

    function makeGrain() {
      var c = document.createElement('canvas'); c.width = c.height = 160; var g = c.getContext('2d'), im = g.createImageData(160, 160), s = 7;
      for (var i = 0; i < im.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; var v = s % 256; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); return c;
    }
    function layer(fn, onlyInk) {
      var c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
      var g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); fn(g);
      // paper grain
      if (!grain) grain = makeGrain();
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = onlyInk ? 'source-atop' : 'source-over'; g.globalAlpha = 0.045; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, c.width, c.height);
      return c;
    }
    function get(i) {
      if (!cache[i]) {
        var set = SETS[i];
        cache[i] = {
          back: layer(function (g) { set.back(g); }),
          cover: layer(function (g) {
            COVER.forEach(function (c) {
              clip(g, c.x, c.y, c.w, c.h, function () { set.cover(g, c); });
              finish(g, c, LIGHT[i]);
              if (c.window) { hole(g, c.window, set); frame(g, c.window, set); }
              if (set.top) set.top(g, c);
            });
          }, true)
        };
        order.push(i);
        while (order.length > 3) { var old = order.shift(); if (old !== i && old !== cur && old !== prev) delete cache[old]; else order.push(old); }
      }
      return cache[i];
    }

    var clouds = [{ x: 180, y: 128, s: 1.0 }, { x: 620, y: 176, s: 0.7 }, { x: 1010, y: 96, s: 1.15 }, { x: 1420, y: 150, s: 0.8 }];
    function drawClouds(g, set, time) {
      for (var i = 0; i < clouds.length; i++) {
        var c = clouds[i], s = c.s, x = (c.x + time * 9 * s) % (W + 400) - 200;
        [[0, 0, 82, 30], [-54, 12, 54, 21], [58, 11, 60, 22], [14, -20, 46, 26]].forEach(function (e) { disc(g, x + e[0] * s, c.y + e[1] * s + 7, e[2] * s, set.dark ? 'rgba(60,25,90,.5)' : 'rgba(120,150,190,.28)', e[3] * s); });
        [[0, 0, 82, 30], [-54, 12, 54, 21], [58, 11, 60, 22], [14, -20, 46, 26]].forEach(function (e) { disc(g, x + e[0] * s, c.y + e[1] * s, e[2] * s, set.cloud, e[3] * s); });
      }
    }
    // Everything here is a function of the time: nothing to store, nothing that can pile up.
    function weather(g, set, time) {
      var i, k, x, y;
      if (set.weather === 'snow') for (i = 0; i < 80; i++) { k = (time * (0.05 + rnd(i) * 0.05) + rnd(i + 40)) % 1; disc(g, (rnd(i + 80) * W + Math.sin(time * 0.8 + i) * 34 + W) % W, k * (H + 20) - 10, 2.5 + rnd(i + 3) * 4, 'rgba(255,255,255,.9)'); }
      else if (set.weather === 'embers') {
        for (i = 0; i < 2; i++) { var a = -Math.PI / 2 + Math.sin(time * 0.5 + i * 2.2) * 0.5, bx = i ? 1240 : 470; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = grad(g, bx, FLOOR, bx + Math.cos(a) * 820, FLOOR + Math.sin(a) * 820, [0, 'rgba(120,200,255,.2)', 1, 'rgba(120,200,255,0)']); g.beginPath(); g.moveTo(bx - 8, FLOOR); g.lineTo(bx + Math.cos(a - 0.09) * 900, FLOOR + Math.sin(a - 0.09) * 900); g.lineTo(bx + Math.cos(a + 0.09) * 900, FLOOR + Math.sin(a + 0.09) * 900); g.lineTo(bx + 8, FLOOR); g.fill(); g.restore(); }
        for (i = 0; i < 34; i++) { k = (time * (0.08 + rnd(i) * 0.08) + rnd(i + 40)) % 1; disc(g, rnd(i + 80) * W + Math.sin(time * 1.3 + i) * 26, H - k * 760, 2 + rnd(i) * 2.6, i % 2 ? 'rgba(255,200,110,' + (1 - k) + ')' : 'rgba(255,120,190,' + (1 - k) + ')'); }
      } else if (set.weather === 'gulls') for (i = 0; i < 4; i++) { x = (rnd(i) * W + time * (26 + i * 7)) % (W + 160) - 80; y = 250 + i * 46 + Math.sin(time * 0.7 + i * 2) * 26; k = Math.sin(time * 6 + i) * 9; g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 22, y - k); g.quadraticCurveTo(x - 9, y - 9, x, y + 3); g.quadraticCurveTo(x + 9, y - 9, x + 22, y - k); g.stroke(); }
      else for (i = 0; i < 16; i++) { k = (time * (0.03 + rnd(i) * 0.03) + rnd(i + 40)) % 1; x = k * (W + 80) - 40; y = 260 + rnd(i + 80) * 440 + Math.sin(time * 1.1 + i * 1.7) * 38; if (set.weather === 'leaves') { g.save(); g.translate(x, y); g.rotate(time * 1.6 + i); disc(g, 0, 0, 8, i % 3 ? '#8fce6e' : '#ffd25e', 3.6 * Math.abs(Math.cos(time * 2 + i)) + 1); g.restore(); } else disc(g, x, y, 2 + rnd(i) * 2, 'rgba(255,240,200,.8)'); }
    }
    // A cover rises out of the floor, overshoots a little and settles.
    function rise(k) { return k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 7); }

    return {
      resize: function (s) { if (Math.abs(s - scale) > 0.001) { scale = s; cache = {}; order = []; } },
      set: function (i, now) { i = ((i % SETS.length) + SETS.length) % SETS.length; if (i === cur && !now) return; prev = now ? i : cur; cur = i; tt = now ? 1 : 0; },
      tick: function () { if (tt < 1) tt = Math.min(1, tt + 1 / 62); },
      current: function () { return SETS[cur]; },
      backdrop: function (g, time) {
        g.drawImage(get(tt < 1 ? prev : cur).back, 0, 0, W, H); drawClouds(g, SETS[tt < 1 ? prev : cur], time);
        if (tt < 1) {   // the next set is pulled across like a painted cloth with a torn edge
          var k = Math.min(1, tt / 0.6), e = k * k * (3 - 2 * k), x = -120 + (W + 240) * e, i;
          g.save(); g.beginPath(); g.moveTo(-10, -10); for (i = 0; i <= 18; i++) g.lineTo(x + (i % 2 ? 26 : -12) + rnd(i) * 22 - i * 5, i * 52 - 10); g.lineTo(-10, H + 10); g.closePath();
          g.strokeStyle = '#fff'; g.lineWidth = 26; g.lineJoin = 'round'; if (k < 1) g.stroke(); g.clip(); g.drawImage(get(cur).back, 0, 0, W, H); drawClouds(g, SETS[cur], time); g.restore();
        }
      },
      covers: function (g) {
        if (tt >= 1) { g.drawImage(get(cur).cover, 0, 0, W, H); return; }
        for (var i = 0; i < COVER.length; i++) {
          var c = COVER[i], k = tt * 1.5 - i * 0.12, down = k < 0.35, r = down ? 1 - Math.pow(Math.max(0, k) / 0.35, 2) : rise((k - 0.35) / 0.65), img = get(down ? prev : cur).cover;
          var pad = 14, sy = c.y - 24, h = FLOOR + 3 - sy, vis = Math.max(0, Math.min(h * 1.04, h * r)); if (vis < 2) continue;
          var hh = Math.min(h, vis), lift = vis - hh;
          g.drawImage(img, Math.max(0, c.x - pad) * scale, sy * scale, (Math.min(W, c.x + c.w + pad) - Math.max(0, c.x - pad)) * scale, hh * scale, Math.max(0, c.x - pad), FLOOR + 3 - hh - lift, Math.min(W, c.x + c.w + pad) - Math.max(0, c.x - pad), hh);
        }
      },
      moving: function () { return tt < 1; },
      hole: function (g) { hole(g, COVER[3].window, SETS[cur]); },
      frame: function (g) { frame(g, COVER[3].window, SETS[cur]); },
      weather: function (g, time) { if (tt > 0.6) weather(g, SETS[cur], time); }
    };
  }

  HTA.Scenery = { create: create, SETS: SETS };
})(window);
