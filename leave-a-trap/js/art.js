// Drawing only: thieves, hats, traps, the trophy room, posters. No game state in here.
(function () {
  'use strict';
  var T = window.LT, INK = '#1a1030', PAPER = '#ffeccf', PINK = '#ff4f8b', YE = '#ffd447', TEAL = '#38e0c6', RED = '#ff4b3e', STEEL = '#e8edf8', SELF = '#b9c4ff';   // SELF: a trap that goes off by itself
  var SKIN = ['#ff9d5c', '#7fe0c8', '#ffd23f', '#c9a2ff', '#ff8fb8', '#9bdc5a', '#6cb8ff', '#f2e3c6', '#d8deee', '#3a3148'];   // 8 = the staff, 9 = burnt
  var FONT = '"Arial Black","Segoe UI Black",Impact,"DejaVu Sans",sans-serif', TAU = Math.PI * 2, CAT = 14;   // CAT: see names.js

  function text(c, s, x, y, size, col, o) {   // o: al(ign), out(line), max (shrinks to fit)
    o = o || {}; c.font = '900 ' + size + 'px ' + FONT;
    if (o.max) { var w = c.measureText(s).width; if (w > o.max) { size *= o.max / w; c.font = '900 ' + size + 'px ' + FONT; } }
    c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; if (o.out) { c.lineJoin = 'round'; c.lineWidth = o.out; c.strokeStyle = INK; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y);
  }
  function width(c, s, size) { c.font = '900 ' + size + 'px ' + FONT; return c.measureText(s).width; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function fs(c, col) { c.fillStyle = col; c.fill(); c.stroke(); }
  function line(c, p) { c.beginPath(); for (var i = 0; i < p.length; i += 2) { if (i) c.lineTo(p[i], p[i + 1]); else c.moveTo(p[i], p[i + 1]); } c.stroke(); }
  function dot(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
  function ring(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 7); fs(c, col); }
  function star(c, x, y, r, col, rot, thin) { c.beginPath(); var n = thin ? 4 : 5; for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n - 1.57 + (rot || 0), q = i % 2 ? r * (thin ? .22 : .45) : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); }

  // ---------- hats. (0, y) is the top of the head, hw half the head's width
  function hat(c, id, hw, y, t) {
    var i, k = hw / 27; c.save(); c.translate(0, y); c.scale(k, k); c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK;
    if (id === 0) { c.beginPath(); c.moveTo(-28, 14); c.bezierCurveTo(-28, -20, 28, -20, 28, 14); c.closePath(); fs(c, '#4f74e6'); rr(c, -31, 7, 62, 12, 6); fs(c, '#fff'); ring(c, 0, -14, 8, '#fff'); }
    if (id === 1 || id === 13) { rr(c, -20, -34, 40, 40, 4); fs(c, '#39325c'); c.fillStyle = RED; c.fillRect(-18, -7, 36, 8); rr(c, -34, 3, 68, 9, 4); fs(c, '#39325c'); if (id === 13) { c.lineWidth = 4; ring(c, 12, 23, 12, 'rgba(255,255,255,.35)'); line(c, [24, 26, 29, 44]); } }
    if (id === 2) { c.beginPath(); c.moveTo(-24, 11); c.lineTo(-28, -17); c.lineTo(-12, -4); c.lineTo(0, -24); c.lineTo(12, -4); c.lineTo(28, -17); c.lineTo(24, 11); c.closePath(); fs(c, YE); dot(c, 0, 3, 4, RED); dot(c, -14, 4, 3, TEAL); dot(c, 14, 4, 3, TEAL); }
    if (id === 3) { c.beginPath(); c.moveTo(-28, 13); c.bezierCurveTo(-26, -18, 26, -18, 28, 13); c.closePath(); fs(c, RED); c.beginPath(); c.moveTo(-10, 12); c.bezierCurveTo(-9, -10, 9, -10, 10, 12); c.closePath(); fs(c, YE); line(c, [0, -10, 0, -20]); var b = Math.cos(t * 20) * 26; c.lineWidth = 9; line(c, [-b, -22, b, -22]); c.lineWidth = 4; c.strokeStyle = TEAL; line(c, [-b, -22, b, -22]); }
    if (id === 4) { c.beginPath(); c.arc(0, 18, 32, 3.4, 6.02); c.lineWidth = 15; c.stroke(); c.lineWidth = 6; c.strokeStyle = PINK; c.stroke(); c.strokeStyle = INK; c.lineWidth = 6; line(c, [-32, 34, -26, 43, -14, 44]); c.lineWidth = 5; rr(c, -40, 11, 14, 26, 7); fs(c, TEAL); rr(c, 26, 11, 14, 26, 7); fs(c, TEAL); }   // a gamer
    if (id === 5) { c.beginPath(); c.moveTo(-20, 8); c.lineTo(-6, -36); c.lineTo(6, -36); c.lineTo(20, 8); c.closePath(); fs(c, '#ff7a2f'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-13, -13); c.lineTo(-9, -24); c.lineTo(9, -24); c.lineTo(13, -13); c.fill(); rr(c, -31, 5, 62, 9, 4); fs(c, '#ff7a2f'); }
    if (id === 6) { var h = Math.abs(Math.sin(t * 5)) * 3; c.translate(0, -h); c.beginPath(); c.moveTo(-24, -20); c.bezierCurveTo(-24, 12, 20, 14, 20, -12); c.bezierCurveTo(19, -30, 2, -30, 3, -14); c.bezierCurveTo(-6, -8, -14, -12, -24, -20); c.closePath(); fs(c, '#fff'); c.beginPath(); c.moveTo(6, -27); c.lineTo(9, -36); c.lineTo(13, -29); c.lineTo(19, -34); c.lineTo(18, -24); fs(c, RED); c.lineWidth = 4; c.beginPath(); c.moveTo(20, -19); c.lineTo(30, -15); c.lineTo(20, -11); c.closePath(); fs(c, YE); dot(c, 13, -18, 3, INK); }
    if (id === 7) { c.beginPath(); c.moveTo(-19, 9); c.lineTo(2, -36); c.lineTo(20, 9); c.closePath(); fs(c, TEAL); c.save(); c.clip(); c.strokeStyle = '#fff'; c.lineWidth = 6; line(c, [-24, -2, 24, -14]); line(c, [-24, 14, 24, 2]); c.restore(); ring(c, 2, -37, 7, PINK); }
    if (id === 8) { c.beginPath(); c.moveTo(-37, 9); c.bezierCurveTo(-37, -32, 37, -32, 37, 9); c.closePath(); fs(c, RED); [[-19, -4, 6], [3, -13, 7], [21, -1, 5]].forEach(function (p) { dot(c, p[0], p[1], p[2], '#fff'); }); }
    if (id === 9) { [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 22, 0); c.quadraticCurveTo(s * 44, -2, s * 39, -28); c.quadraticCurveTo(s * 29, -10, s * 17, -11); c.closePath(); fs(c, '#fff'); }); c.beginPath(); c.moveTo(-28, 13); c.bezierCurveTo(-28, -21, 28, -21, 28, 13); c.closePath(); fs(c, '#a9b4cc'); c.fillStyle = '#d18b3c'; c.fillRect(-4, -11, 8, 21); rr(c, -31, 7, 62, 10, 4); fs(c, '#d18b3c'); }
    if (id === 10) { ring(c, 0, -13, 13, '#cfd3dd'); c.beginPath(); c.moveTo(-29, 21); c.bezierCurveTo(-31, -15, 31, -15, 29, 21); c.quadraticCurveTo(16, 3, 0, 5); c.quadraticCurveTo(-16, 3, -29, 21); fs(c, '#cfd3dd'); c.lineWidth = 4; [-12, 12].forEach(function (x) { c.beginPath(); c.arc(x, 23, 13, 0, 7); c.stroke(); }); }
    if (id === 11) { c.beginPath(); c.moveTo(-28, 12); c.bezierCurveTo(-28, -17, 28, -17, 28, 12); c.closePath(); fs(c, '#3d7dd8'); rr(c, -4, 6, 46, 9, 5); fs(c, '#2c5ea6'); }
    if (id === 12) { [-14, -4, 7, 17].forEach(function (x, n) { line(c, [x * .8, 4, x + (n % 2 ? 5 : -4), -17]); }); c.beginPath(); c.arc(0, 14, 31, 3.3, 6.1); c.stroke(); rr(c, -36, 10, 11, 20, 5); fs(c, PINK); rr(c, 25, 10, 11, 20, 5); fs(c, PINK); }
    if (id === CAT) { c.lineWidth = 11; c.beginPath(); c.arc(0, 18, 31, 3.5, 5.92); c.stroke(); [-1, 1].forEach(function (s) { c.lineWidth = 5; c.beginPath(); c.moveTo(s * 3, -9); c.lineTo(s * 22, -36); c.lineTo(s * 31, 6); c.closePath(); fs(c, '#39325c'); c.fillStyle = PINK; c.beginPath(); c.moveTo(s * 13, -9); c.lineTo(s * 21, -23); c.lineTo(s * 25, -4); c.fill(); }); }   // cat ears on a band: the disguise of the copycat
    c.restore();
  }
  // The rest of the disguise. A tail behind him, whiskers and a nose in his face.
  function tail(c, col, t) { var w = Math.sin(t * 5) * 9; [[INK, 17], [col, 7]].forEach(function (p) { c.strokeStyle = p[0]; c.lineWidth = p[1]; c.beginPath(); c.moveTo(-14, 24); c.bezierCurveTo(-58, 38, -62 + w, -4, -46 + w, -30); c.stroke(); }); c.strokeStyle = INK; }
  function whiskers(c) { [[INK, 7], ['#fff', 3]].forEach(function (p) { c.strokeStyle = p[0]; c.lineWidth = p[1]; [-1, 1].forEach(function (s) { line(c, [s * 17, -3, s * 43, -9]); line(c, [s * 17, 2, s * 42, 6]); }); }); c.strokeStyle = INK; c.fillStyle = PINK; c.beginPath(); c.moveTo(-6, -10); c.lineTo(6, -10); c.lineTo(0, -3); c.fill(); }

  // ---------- thieves. Around (0,0), feet at y = 41.  s: { face, ph, mv, t, lx, ly: where to look (-1..1), undies,
  // loll: he lies in a deck chair, hold: loot id, under the arm, over the head when he is happy or frightened, rope: a hand at the rope, 0..1 how far it has pulled }
  function thief(c, k, s) {
    var f = s.face || 'ok', a = s.mv ? Math.sin(s.ph) * 14 : 0, w = Math.sin(s.t * 26) * 9, col = SKIN[k.col], over = s.hold && (f === 'happy' || f === 'panic'), lx = (s.lx || 0) * 4.5, ly = (s.ly || 0) * 3, bare = s.undies;
    var cat = k.hat === CAT && !s.nohat; c.save(); c.lineCap = c.lineJoin = 'round'; if (cat) tail(c, col, s.t); c.strokeStyle = INK; c.lineWidth = 7; if (s.loll) { line(c, [-9, 22, -1, 52, 8, 53]); line(c, [10, 22, 18, 50, 27, 48]); } else { line(c, [-11, 22, -11 + a, 41]); line(c, [11, 22, 11 - a, 41]); }
    c.lineWidth = 7;
    if (s.loll) line(c, [-24, -2, -50, -16, -30, -38]); else if (s.rope !== undefined) line(c, [-24, 4, HAND.x, HAND.y + s.rope * TUG]); else if (over) line(c, [-24, 2, -44, -34, -22, -80]);
    if (s.hold) { if (over) line(c, [24, 2, 46, -34, 24, -80]); }
    else if (s.loll) line(c, [24, 0, 38, 4]); else if (f === 'happy' || f === 'panic') { line(c, [-24, 2, -44 + (f === 'panic' ? w : 0), -28]); line(c, [24, 2, 44 + (f === 'panic' ? w : 0), -28]); } else if (f === 'shy') { line(c, [-24, 4, -30, 16, -8, 22]); line(c, [24, 4, 30, 16, 8, 22]); } else { line(c, [-24, 4, -38, 15 + a]); line(c, [24, 4, 38, 15 - a]); }
    c.lineWidth = 6; rr(c, -28, -44, 56, 74, 27); fs(c, col); c.save(); rr(c, -25, -41, 50, 68, 24); c.clip();
    if (bare) { c.fillStyle = '#fff'; c.fillRect(-30, 12, 60, 30); [[-13, 19], [3, 17], [16, 21], [-3, 25]].forEach(function (p) { heart(c, p[0], p[1], 5); }); } else { c.fillStyle = '#fff'; c.fillRect(-30, 8, 60, 40); c.fillStyle = INK; c.fillRect(-30, 12, 60, 5); c.fillRect(-30, 21, 60, 5); }
    c.fillStyle = INK; c.fillRect(-30, -29, 60, 17); c.restore(); if (f === 'shy') { dot(c, -18, -4, 5, '#ff6f7f'); dot(c, 18, -4, 5, '#ff6f7f'); }
    face(c, f, 12, -20, 9.5, lx, ly, s.t); mouth(c, f, -7, s.t); if (cat) whiskers(c); if (k.hat >= 0 && !s.nohat) hat(c, k.hat, 28, -41, s.t);
    if (s.hold) { c.save(); if (over) { c.translate(1, -104 + (f === 'panic' ? Math.abs(w) * .4 : 0)); c.rotate(f === 'panic' ? w * .012 : Math.sin(s.t * 7) * .1); } else { c.translate(30, 2); c.rotate(.16); c.scale(.8, .8); } loot(c, s.hold, s.t); c.restore(); if (!over) { c.lineWidth = 8; c.strokeStyle = INK; line(c, [25, -4, 52, 14, 24, 20]); } } c.restore();
  }
  var HAND = { x: -46, y: -34 }, TUG = 34;   // the hand at the rope, seen from the thief, and how far down it pulls
  function heart(c, x, y, r) { c.fillStyle = PINK; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 2, y - r * .4, x - r * .6, y - r * 1.4, x, y - r * .3); c.bezierCurveTo(x + r * .6, y - r * 1.4, x + r * 2, y - r * .4, x, y + r); c.fill(); }
  function face(c, f, g, y, r, lx, ly, t) {
    var two = [-g, g]; c.lineWidth = 4; c.strokeStyle = INK;
    if (f === 'dizzy') { c.strokeStyle = '#fff'; c.lineWidth = 5; two.forEach(function (x) { line(c, [x - 6, y - 6, x + 6, y + 6]); line(c, [x + 6, y - 6, x - 6, y + 6]); }); c.strokeStyle = INK; return; }
    if (f === 'happy' || f === 'laugh') { c.strokeStyle = '#fff'; c.lineWidth = 5; two.forEach(function (x) { c.beginPath(); c.arc(x, y + 4, 7, 3.5, 5.9); c.stroke(); }); c.strokeStyle = INK; return; }
    if (f === 'want') { two.forEach(function (x) { ring(c, x, y, r + 2, INK); star(c, x + lx * .4, y, r + .5, YE, Math.sin(t * 5) * .25); }); return; }   // stars in the eyes
    if (f === 'cool') { two.forEach(function (x) { c.lineWidth = 4; rr(c, x - 12, y - 9, 24, 19, 8); fs(c, YE); c.fillStyle = '#39325c'; rr(c, x - 8, y - 5, 16, 12, 5); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; line(c, [x - 3, y + 3, x + 2, y - 2]); c.strokeStyle = INK; }); return; }   // sunglasses
    if (f === 'panic') { r += 3; ly = 0; } if (f === 'shy') { lx = 5; ly = 2; } if (f === 'wait') { lx = Math.sin(t * 2.2) > 0 ? 4.5 : -4.5; ly = 0; }
    two.forEach(function (x) { ring(c, x, y, r, '#fff'); dot(c, x + lx, y + ly, f === 'panic' ? 3 : 4.5, INK); });
    if (f === 'smug') two.forEach(function (x) { c.beginPath(); c.arc(x, y, r + 1, Math.PI, TAU); c.closePath(); c.fillStyle = INK; c.fill(); });
  }
  function mouth(c, f, y, t) {
    c.lineWidth = 4; c.strokeStyle = INK; c.beginPath();
    if (f === 'panic') { c.ellipse(0, y + 6, 9, 9, 0, 0, 7); fs(c, '#7a1f2b'); } else if (f === 'happy' || f === 'laugh') { c.moveTo(-13, y); c.quadraticCurveTo(0, y + 22 + (f === 'laugh' ? Math.sin(t * 24) * 4 : 0), 13, y); c.closePath(); fs(c, '#7a1f2b'); } else if (f === 'want') { c.moveTo(-9, y + 2); c.quadraticCurveTo(0, y + 16, 9, y + 2); c.closePath(); fs(c, '#7a1f2b'); } else if (f === 'cool') { c.moveTo(-11, y + 4); c.quadraticCurveTo(0, y + 17, 12, y + 3); c.stroke(); } else if (f === 'smug') { c.moveTo(-9, y + 6); c.quadraticCurveTo(4, y + 11, 12, y + 1); c.stroke(); } else if (f === 'sad' || f === 'shy' || f === 'dizzy') { c.arc(0, y + 11, 7, 3.6, 5.8); c.stroke(); } else { c.moveTo(-7, y + 5); c.lineTo(7, y + 5); c.stroke(); }
  }
  // Head and shoulders for posters and cards, about 90 x 90 at scale 1.
  function bust(c, k, s) { c.save(); c.beginPath(); c.rect(-60, -90, 120, 108); c.clip(); thief(c, k, s); c.restore(); }

  // ---------- loot
  function loot(c, id, t) {
    c.save(); c.lineWidth = 6; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK;
    if (id === 'cup') { [-1, 1].forEach(function (s) { c.beginPath(); c.ellipse(s * 21, -14, 12, 11, 0, 0, 7); c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = YE; c.stroke(); }); c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(-23, -32); c.lineTo(23, -32); c.bezierCurveTo(23, -2, 14, 8, 6, 11); c.lineTo(6, 19); c.lineTo(17, 30); c.lineTo(-17, 30); c.lineTo(-6, 19); c.lineTo(-6, 11); c.bezierCurveTo(-14, 8, -23, -2, -23, -32); c.closePath(); fs(c, YE); star(c, 0, -14, 11, '#fff'); }
    if (id === 'mouse') { c.beginPath(); c.moveTo(0, -26); c.bezierCurveTo(-2, -46, 26, -28, 30, -44); c.lineWidth = 10; c.stroke(); c.lineWidth = 4; c.strokeStyle = TEAL; c.stroke(); c.lineWidth = 6; c.strokeStyle = INK; rr(c, -22, -28, 44, 60, 21); fs(c, YE); c.lineWidth = 4; line(c, [0, -26, 0, -3]); c.beginPath(); c.moveTo(-21, -3); c.quadraticCurveTo(0, 5, 21, -3); c.stroke(); rr(c, -5, -21, 10, 15, 5); fs(c, TEAL); star(c, 0, 16, 8, '#fff'); }
    if (id === 'donut') { c.lineWidth = 30; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.stroke(); c.lineWidth = 20; c.strokeStyle = '#e9a35b'; c.stroke(); c.lineWidth = 14; c.strokeStyle = PINK; c.beginPath(); c.arc(0, -3, 20, 0, 7); c.stroke(); c.lineWidth = 4; for (var i = 0; i < 9; i++) { var a = i * .7; c.strokeStyle = ['#fff', YE, TEAL][i % 3]; line(c, [Math.cos(a) * 17, -3 + Math.sin(a) * 17, Math.cos(a) * 23, -3 + Math.sin(a) * 23]); } }
    c.restore();
  }

  // What everybody at the door is thinking of. x, y: middle of the bubble, tail: whose thought it is
  function bubble(c, x, y, r, id, t, tail) {
    function puffs(more, col) { [.3, .62].forEach(function (u, i) { dot(c, tail.x + (x - tail.x) * u, tail.y + (y + r * .4 - tail.y) * u, 6 + i * 5 + more, col); }); for (var i = 0; i < 9; i++) { var a = i / 9 * TAU + Math.sin(t * 1.4) * .06; dot(c, x + Math.cos(a) * r * .66, y + Math.sin(a) * r * .5, r * .42 + more, col); } dot(c, x, y, r * .7 + more, col); }
    puffs(6, INK); puffs(0, '#fff'); c.save(); c.translate(x, y + Math.sin(t * 5) * 3); c.scale(r / 62, r / 62); loot(c, id, t); c.restore();
  }
  function coin(c, x, y, r) { c.lineWidth = 5; c.strokeStyle = INK; ring(c, x, y, r, YE); text(c, '$', x, y + 1, r * 1.35, '#8a5a00'); }
  // A tick or a cross that pops up. u: seconds since then
  function mark(c, good, x, y, r, u) {
    if (u <= 0) return; var k = u < .15 ? 1.6 - u * 4 : 1; c.save(); c.translate(x, y); c.scale(k, k); dot(c, 0, 0, r * 1.18, INK); dot(c, 0, 0, r, good ? '#2fc46b' : RED); c.strokeStyle = '#fff'; c.lineWidth = r * .32; c.lineCap = c.lineJoin = 'round';
    if (good) line(c, [-r * .48, r * .02, -r * .12, r * .4, r * .52, -r * .38]); else { line(c, [-r * .4, -r * .4, r * .4, r * .4]); line(c, [r * .4, -r * .4, -r * .4, r * .4]); } c.restore();
  }
  // x, y: foot of the trunk. 200 high at scale 1
  function palm(c, x, y, k, t) {
    c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; var top = [34 + Math.sin(t * 1.1) * 3, -168], i;
    [[INK, 20 + Math.min(14, 32 / k)], ['#a8713f', 21]].forEach(function (p) { c.strokeStyle = p[0]; c.lineWidth = p[1]; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-6, -92, top[0], top[1]); c.stroke(); }); c.strokeStyle = 'rgba(26,16,48,.4)'; c.lineWidth = 5; for (i = 1; i < 8; i++) { var u = i / 8, px = 2 * u * (1 - u) * -6 + u * u * top[0], py = 2 * u * (1 - u) * -92 + u * u * top[1]; line(c, [px - 9, py - 2, px + 9, py + 3]); }
    c.strokeStyle = INK; [[-2.75, 118, .3], [-.3, 122, .5], [-2.05, 112, .15], [-1.05, 110, .3], [2.6, 92, .5], [.45, 88, .7]].forEach(function (f, n) {
      var a = f[0] + Math.sin(t * 1.3 + n) * .05, l = f[1], dx = Math.cos(a) * l, dy = Math.sin(a) * l * .62 + l * .34; c.beginPath(); c.moveTo(top[0], top[1]); c.quadraticCurveTo(top[0] + dx * .45, top[1] + dy - l * .62, top[0] + dx, top[1] + dy); c.quadraticCurveTo(top[0] + dx * .5, top[1] + dy - l * .2, top[0], top[1]); c.closePath(); c.lineWidth = Math.min(8, 16 / k); fs(c, n % 2 ? '#2f9e58' : '#43c274');
    }); c.lineWidth = Math.min(6, 15 / k); [[-9, 8], [9, 11]].forEach(function (p) { ring(c, top[0] + p[0], top[1] + p[1], 10, '#7a4a26'); }); c.restore();
  }
  // The way through the whole game as one picture: a treasure for every night, and the island where it ends. The same row everywhere, so that it is recognised.
  // x, y: its middle, k: size, 910 x 190 at scale 1. o: { t: clock, now: the station that is lit (0..2 the nights, 3 the island, -1 none), got: for every night that is over: true stolen, false too late,
  // names: words under it, price: what tonight's treasure is worth, bar: for the top bar, large and simple, away: a treasure that is not in its place yet, u: seconds since the latest one was ticked }
  function plan(c, x, y, k, o) {
    c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = 'round';
    T.NIGHTS.concat([null]).forEach(function (night, i) {
      var on = o.now === i, over = o.got && o.got[i] !== undefined && i < 3, got = over && o.got[i], w = night ? 170 : 250, m = night ? i * 220 - 370 : 330, col = on ? YE : got ? TEAL : over ? '#ff9b9b' : '#8f80c0', g, bob = on ? Math.sin(o.t * 4) * 5 : 0;
      c.save(); c.translate(m, 0); if (i) { c.fillStyle = o.got && o.got.length >= i ? TEAL : '#8f80c0'; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(-w / 2 - 38, -20); c.lineTo(-w / 2 - 14, 0); c.lineTo(-w / 2 - 38, 20); c.closePath(); c.stroke(); c.fill(); }
      if (on) { c.save(); c.globalAlpha = .55 + Math.sin(o.t * 4) * .15; c.strokeStyle = YE; c.lineWidth = 34; rr(c, -w / 2, -95, w, 190, night ? [80, 80, 14, 14] : 34); c.globalAlpha *= .5; c.stroke(); c.restore(); }
      rr(c, -w / 2, -95, w, 190, night ? [80, 80, 14, 14] : 34); c.lineWidth = o.bar ? 34 : 22; c.strokeStyle = INK; c.stroke(); c.save(); c.clip();
      if (night) {
        g = c.createRadialGradient(0, 0, 8, 0, 0, 120); g.addColorStop(0, on ? '#ffe9a0' : got ? '#3f6f86' : '#43346f'); g.addColorStop(1, on ? '#b9791f' : got ? '#1f3a5a' : '#231749'); c.fillStyle = g; c.fillRect(-90, -100, 180, 200); if (!o.bar) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-90, 60, 180, 40); c.strokeStyle = INK; c.lineWidth = 6; rr(c, -50, 58, 100, 60, 8); fs(c, '#cfc6ea'); }
        if (o.away !== i) { c.save(); c.translate(0, (o.bar ? 4 : 8) + bob); c.scale(o.bar ? 2.35 : 1.75, o.bar ? 2.35 : 1.75); if (over && !got) c.globalAlpha = .3; loot(c, night.loot, o.t); c.restore(); }
      } else isle(c, o.t);
      if (!on && !got) { c.fillStyle = 'rgba(16,8,38,' + (night ? .34 : .3) + ')'; c.fillRect(-130, -100, 260, 200); } c.restore(); rr(c, -w / 2, -95, w, 190, night ? [80, 80, 14, 14] : 34); c.lineWidth = o.bar ? 16 : 9; c.strokeStyle = col; c.stroke();
      if (over && o.away !== i) mark(c, got, w / 2 - (o.bar ? 24 : 20), 72, o.bar ? 50 : 30, o.u !== undefined && i === o.got.length - 1 ? o.u : 9); if (on && o.price !== undefined && night) { c.lineWidth = 6; c.strokeStyle = INK; rr(c, -70, 60, 140, 46, 12); fs(c, PAPER); text(c, cash(o.price), 0, 85, 34, '#c8301b', { max: 126 }); }
      if (o.names) text(c, night ? 'NIGHT ' + (i + 1) : 'THE END', 0, 130, 32, on ? YE : got ? TEAL : over ? '#ff9b9b' : '#cbbef0', { out: 11 }); c.restore();
    }); c.restore();
  }
  function isle(c, t) {   // 250 x 190: sea, sun, a palm
    var g = c.createLinearGradient(0, -95, 0, 20); g.addColorStop(0, '#59c8f0'); g.addColorStop(1, '#ffe7b0'); c.fillStyle = g; c.fillRect(-130, -100, 260, 140); dot(c, 66, -36, 30, '#fff3c4'); c.fillStyle = '#1f9fb8'; c.fillRect(-130, 22, 260, 90); c.fillStyle = '#6fdbe6'; for (var i = 0; i < 6; i++) { rr(c, -118 + i * 46 + Math.sin(t * 1.4 + i) * 9, 40 + i % 3 * 16, 30, 6, 3); c.fill(); }
    c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.moveTo(-104, 66); c.bezierCurveTo(-60, 10, 26, 10, 74, 66); c.closePath(); fs(c, '#ffe2a0'); palm(c, -34, 40, .62, t);
  }
  // From the hand of the thief over two pulleys on the rail down to the trap. pull: 0..1, px: where the first pulley hangs, dim: not the one that a click would pull, self: it goes off by itself, so it has another colour
  function rope(c, hand, p, pull, t, top, px, dim, self) {
    px = px || hand.x; function way() { c.beginPath(); c.moveTo(hand.x, hand.y); c.lineTo(px, top); c.quadraticCurveTo((px + p.x) / 2, top + (pull ? Math.sin(t * 90) * 7 : 26), p.x, top); c.lineTo(p.x, p.y); c.stroke(); }
    c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 11; way(); c.strokeStyle = self ? SELF : dim ? '#b39f78' : '#ffe9b0'; c.lineWidth = 5; way(); c.strokeStyle = INK;
    [px, p.x].forEach(function (x) { c.lineWidth = 6; ring(c, x, top, 16, '#cfc6ea'); c.save(); c.translate(x, top); c.rotate(pull * 5); c.lineWidth = 4; line(c, [-9, 0, 9, 0]); line(c, [0, -9, 0, 9]); c.restore(); }); c.restore();
  }

  // ---------- traps. They wear the colour and the hat of whoever left them.
  // o: { t: clock, k: look, lx, ly: thief direction, pity, sleep, ghost, near: the thief stands behind it, rim: this is the one that a click pulls, u: only for a trap on a rope: ticks since the pull, -1 while it waits }
  function zzz(c, x, y, t) { for (var i = 0; i < 3; i++) { var u = (t * .45 + i / 3) % 1; c.save(); c.globalAlpha *= Math.min(1, (1 - u) * 2); text(c, 'Z', x + 8 + u * 26 + Math.sin(u * 9) * 5, y - 6 - u * 46, 14 + u * 14, '#cfe6ff', { out: 7 }); c.restore(); } }
  function eyes(c, x, y, g, r, o, mad) {
    if (o.sleep) { c.lineWidth = 5; c.strokeStyle = INK; [-1, 1].forEach(function (s) { c.beginPath(); c.arc(x + s * g, y - r * .3, r * .9, .35, 2.8); c.stroke(); }); zzz(c, x + g + r, y - r * 2, o.t); return; }
    var lx = (o.lx || 0) * r * .45, ly = (o.ly || 0) * r * .45; c.lineWidth = 4; c.strokeStyle = INK; [-1, 1].forEach(function (s) { ring(c, x + s * g, y, r, '#fff'); dot(c, x + s * g + lx, y + ly + (o.pity ? r * .2 : 0), r * .45, INK); });
    c.lineWidth = 6; [-1, 1].forEach(function (s) { if (o.pity) line(c, [x + s * (g + r + 1), y - r - 1, x + s * (g - r * .5), y - r - 9]); else if (mad) line(c, [x + s * (g + r + 2), y - r - 8, x + s * (g - r * .5), y - r + 1]); });
    if (o.pity) { var d = (o.t * .9) % 1; c.fillStyle = '#7fd0ff'; c.globalAlpha *= 1 - d * .6; c.beginPath(); c.arc(x + g + r * .7, y + r + d * 22, 5, 0, 7); c.fill(); }
  }
  var WAITS = { saw: 0, spinner: 100, cannon: 60, crusher: 90, laser: 125 };   // how a trap on a rope looks while nobody pulls
  function onString(p, u) { var s = T.PULL[p.k]; return u >= 0 && u < s[0] ? T.tick(p, u) : T.tick(p, 0) - s[2] + (p.k === 'crusher' && u >= 0 ? Math.min(90, T.DOWN + u - s[0]) : WAITS[p.k]); }
  function ball(c, x, y, r) { var k = r / 18; c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(4, 20, 18, 7, 0, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = INK; ring(c, 0, 0, 18, '#fff3d6'); dot(c, -8, -3, 4.5, INK); dot(c, 4, -3, 4.5, INK); c.lineWidth = 3; c.beginPath(); c.arc(-2, 4, 5, .3, 2.8); c.stroke(); c.restore(); }
  function beam(c, x, y0, y1, on, t) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt'; c.strokeStyle = on ? 'rgba(255,60,130,.38)' : 'rgba(255,60,130,.12)'; c.lineWidth = on ? 38 + Math.sin(t * 40) * 6 : 14; line(c, [x, y0, x, y1]); c.restore(); c.strokeStyle = on ? '#fff' : 'rgba(255,120,170,.8)'; c.lineWidth = on ? 11 : 3; if (!on) c.setLineDash([10, 12]); line(c, [x, y0, x, y1]); c.setLineDash([]); c.strokeStyle = INK; }
  function trap(c, p, tk, o) {
    var col = SKIN[o.k.col], i, str = o.u !== undefined; if (str) tk = onString(p, o.u); c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; if (o.ghost) c.globalAlpha = .8;
    function floorOnly() { if (o.floor) { c.beginPath(); c.rect(-40, T.TOP - 2, 1680, T.BOT - T.TOP + 4); c.clip(); } }   // blades, arms and beams vanish into the wall
    if (p.k === 'saw') {
      floorOnly(); var y = T.sawY(p, tk); c.lineWidth = 18; line(c, [p.x, p.y - T.SAW, p.x, p.y + T.SAW]); c.lineWidth = 7; c.strokeStyle = '#8f7fc0'; line(c, [p.x, p.y - T.SAW, p.x, p.y + T.SAW]); c.strokeStyle = INK; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(p.x + 5, y + 10, 46, 44, 0, 0, 7); c.fill();
      c.translate(p.x, y); if (o.rim) dot(c, 0, 0, 59, o.rim); c.save(); c.rotate(o.t * 13); c.lineWidth = 6; c.beginPath(); for (i = 0; i < 22; i++) { var r = i % 2 ? 35 : 47, a = i / 22 * TAU + (i % 2 ? .1 : 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fs(c, STEEL); c.strokeStyle = 'rgba(26,16,48,.25)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 30, .3, 1.3); c.stroke(); c.beginPath(); c.arc(0, 0, 30, 3.4, 4.4); c.stroke(); c.restore();
      c.lineWidth = 5; ring(c, 0, 0, 24, col); eyes(c, 0, -2, 9, 7.5, o, true); c.lineWidth = 4; c.beginPath(); c.arc(0, o.pity ? 16 : 7, 7, o.pity ? 3.6 : .4, o.pity ? 5.8 : 2.7); c.stroke(); hat(c, o.k.hat, 21, -20, o.t);
    }
    if (p.k === 'spinner') {
      c.save(); floorOnly(); var A = T.angle(p, tk), dx = Math.cos(A) * T.ARM, dy = Math.sin(A) * T.ARM; c.fillStyle = 'rgba(10,4,30,.17)'; if (!o.icon) { c.beginPath(); c.arc(p.x, p.y, T.ARM + 14, 0, 7); c.fill(); } c.strokeStyle = 'rgba(10,4,30,.3)'; c.lineWidth = 9; line(c, [p.x + 6, p.y + 12, p.x + dx + 6, p.y + dy + 12]);
      if (!o.sleep) { c.save(); c.lineCap = 'butt'; c.lineWidth = 20; for (i = 0; i < 4; i++) { c.strokeStyle = 'rgba(255,255,255,' + (.2 - i * .045) + ')'; [.92, .66, .4].forEach(function (z) { c.beginPath(); c.arc(p.x, p.y, T.ARM * z, A - .22 * (i + 1), A - .22 * i); c.stroke(); }); } c.restore(); }   // the swoosh shows which side is safe
      c.strokeStyle = INK; c.lineWidth = 38; line(c, [p.x, p.y, p.x + dx, p.y + dy]); c.strokeStyle = STEEL; c.lineWidth = 26; line(c, [p.x, p.y, p.x + dx, p.y + dy]); c.strokeStyle = PINK; c.lineCap = 'butt'; c.setLineDash([18, 22]); c.lineDashOffset = -8; line(c, [p.x, p.y, p.x + dx, p.y + dy]); c.lineDashOffset = 0; c.setLineDash([]); c.restore();
      c.translate(p.x, p.y); if (o.rim) dot(c, 0, 0, 44, o.rim); c.lineWidth = 6; ring(c, 0, 0, 29, col); eyes(c, 0, -3, 11, 8.5, o, true); c.beginPath(); c.lineWidth = 4; c.arc(0, o.pity ? 19 : 9, 8, o.pity ? 3.6 : .4, o.pity ? 5.8 : 2.7); c.stroke(); hat(c, o.k.hat, 26, -24, o.t);
    }
    if (p.k === 'cannon') {
      if (!o.sleep) { c.strokeStyle = 'rgba(255,255,255,.34)'; c.setLineDash([4, 18]); c.lineWidth = 4; c.beginPath(); for (i = p.x - 60; i > (str ? T.shot(p, T.PULL.cannon[0]) : 215); i -= 14) c.lineTo(i, T.ballY(p, i)); c.stroke(); c.setLineDash([]); c.strokeStyle = INK;
      (str ? (o.u >= 0 && o.u < T.PULL.cannon[0] ? [T.shot(p, o.u)] : []) : T.balls(p, tk)).forEach(function (x) { ball(c, x, T.ballY(p, x), str ? T.BIG : 18); }); }
      var u = o.sleep || (str && !(o.u >= 0 && o.u < 50)) ? 50 : T.clock(p, tk), kick = u < 12 ? (12 - u) * 1.1 : 0; c.translate(p.x + kick, p.y); if (o.rim) { rr(c, -78, -37, 60, 74, 14); c.fillStyle = o.rim; c.fill(); dot(c, 2, 0, 48, o.rim); } c.lineWidth = 6; rr(c, -58, -22, 56, 44, 9); fs(c, '#5b4f8f'); rr(c, -66, -26, 15, 52, 6); fs(c, '#5b4f8f'); if (u < 9) { star(c, -84, 0, 34, YE, u); star(c, -84, 0, 18, '#fff', u); }
      ring(c, 2, 0, 33, col); eyes(c, 0, -5, 12, 9, o, true); c.lineWidth = 4; c.beginPath(); c.arc(0, o.pity ? 21 : 9, 9, o.pity ? 3.6 : .4, o.pity ? 5.8 : 2.7); c.stroke(); hat(c, o.k.hat, 29, -28, o.t);
    }
    if (p.k === 'laser') {
      var q = o.sleep ? 80 : T.clock(p, tk), on = q < T.BEAM_ON, charge = q > 118, e = on ? 1 : charge ? .35 : 0, y0 = p.y - T.BEAM, y1 = p.y + T.BEAM; if (o.floor) { y0 = Math.max(T.TOP + 8, y0); y1 = Math.min(T.BOT - 8, y1); } [y0 - 4, y1 + 4].forEach(function (y) { c.lineWidth = 6; rr(c, p.x - 15, y - 9, 30, 18, 7); fs(c, on || charge ? PINK : '#6c5fa3'); });
      if (on || charge) beam(c, p.x, y0, y1, on, o.t);
      c.translate(p.x, p.y); if (o.rim) dot(c, 0, 0, 42, o.rim); c.lineWidth = 6; ring(c, 0, 0, 27, col); ring(c, 0, 0, 17, '#fff'); if (e > 0) dot(c, (o.lx || 0) * 6, (o.ly || 0) * 6, 8, on ? RED : INK); c.fillStyle = col; if (e < 1) { c.save(); c.beginPath(); c.arc(0, 0, 17, 0, 7); c.clip(); c.fillRect(-20, -20, 40, 40 * (1 - e)); c.lineWidth = 5; line(c, [-20, -20 + 40 * (1 - e), 20, -20 + 40 * (1 - e)]); c.restore(); c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.stroke(); }
      if (o.pity) { var d = (o.t * .9) % 1; c.fillStyle = '#7fd0ff'; c.beginPath(); c.arc(14, 18 + d * 20, 5, 0, 7); c.fill(); } hat(c, o.k.hat, 24, -22, o.t); if (o.sleep) zzz(c, 26, -20, o.t);
    }
    if (p.k === 'crusher') {
      var z = o.sleep ? T.DOWN + 18 : T.clock(p, tk), up = z < T.DOWN ? 0 : z < T.DOWN + 18 ? (z - T.DOWN) / 18 : 1, warn = z > 104, wob = warn ? Math.sin(z * 1.3) * 5 : 0; c.fillStyle = warn ? 'rgba(255,79,139,.55)' : 'rgba(10,4,30,' + (.45 - up * .14) + ')'; rr(c, p.x - 62, p.y - 62, 124, 124, 16); c.fill(); if (warn || up === 0) { c.lineWidth = 6; c.strokeStyle = PINK; c.stroke(); c.strokeStyle = INK; }
      if (z < 10) { c.strokeStyle = 'rgba(255,255,255,' + (1 - z / 10) + ')'; c.lineWidth = 8; rr(c, p.x - 66 - z * 4, p.y - 66 - z * 4, 132 + z * 8, 132 + z * 8, 24); c.stroke(); c.strokeStyle = INK; }
      c.translate(p.x + wob, p.y - up * 58); c.lineWidth = 7; c.globalAlpha *= up > .9 ? (o.near ? .4 : .86) : 1; if (o.rim) { rr(c, -78, -78, 156, 158, 26); c.fillStyle = o.rim; c.fill(); } rr(c, -62, 40, 124, 24, 8); fs(c, '#5b4f8f'); rr(c, -62, -62, 124, 110, 14); fs(c, col); c.strokeStyle = 'rgba(26,16,48,.25)'; c.lineWidth = 5; line(c, [-48, -46, -48, 32]); line(c, [48, -46, 48, 32]); c.strokeStyle = INK; eyes(c, 0, -14, 19, 13, o, true); c.lineWidth = 6; c.beginPath(); if (o.pity) { c.arc(0, 34, 13, 3.7, 5.7); c.stroke(); } else { rr(c, -24, 12, 48, 17, 5); fs(c, '#fff'); c.lineWidth = 4; [-12, 0, 12].forEach(function (x) { line(c, [x, 12, x, 29]); }); } hat(c, o.k.hat, 38, -60, o.t);
    }
    c.restore();
  }
  // The third night: the lights are out. holes: { x, y, r } where it is bright. a: how dark it is, 0 to 1. The moon still shines through the windows, and the clock and the loot can be seen.
  var shade = document.createElement('canvas');
  function dark(c, a, holes) {
    var b = shade.getContext('2d'); if (shade.width !== 800) { shade.width = 800; shade.height = 450; } b.setTransform(.5, 0, 0, .5, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, 1600, 900); b.fillStyle = 'rgba(7,3,20,' + a + ')'; b.fillRect(0, 366, 1600, 534); b.fillStyle = 'rgba(7,3,20,' + a * .5 + ')'; b.fillRect(0, 0, 1600, 366);   // half the size: soft edges do not need more
    b.globalCompositeOperation = 'destination-out'; b.fillStyle = 'rgba(0,0,0,.3)'; moonlight(b); holes.concat([{ x: 150, y: 190, r: 200 }, { x: 1420, y: 192, r: 160 }, { x: T.GOAL.x, y: T.GOAL.y - 20, r: 190 }]).forEach(function (h) { var g = b.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.62, 'rgba(0,0,0,.94)'); g.addColorStop(.82, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(h.x - h.r, h.y - h.r, h.r * 2, h.r * 2); });
    c.drawImage(shade, 0, 0, 1600, 900);
  }
  function moonlight(c) { [[60, 420, 330], [1230, 1520, 1180]].forEach(function (b) { c.beginPath(); c.moveTo(b[0], 366); c.lineTo(b[1] - 60, 366); c.lineTo(b[1] + 120, 900); c.lineTo(b[2] - 40, 900); c.fill(); }); }   // two windows
  // What can be seen of a trap in the dark: its eyes, and whatever glows by itself. The eyes of saw and crusher tell where they are.
  function shine(c, p, tk, o) {
    var z = T.clock(p, tk), on = z < T.BEAM_ON; c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK;
    if (p.k === 'laser') { if (on || z > 118) beam(c, p.x, Math.max(T.TOP + 8, p.y - T.BEAM), Math.min(T.BOT - 8, p.y + T.BEAM), on, o.t); c.lineWidth = 5; ring(c, p.x, p.y, 15, on ? RED : '#fff'); dot(c, p.x + (o.lx || 0) * 6, p.y + (o.ly || 0) * 6, 8, on ? '#fff' : INK); }
    if (p.k === 'cannon') { c.save(); c.globalAlpha *= .75; T.balls(p, tk).forEach(function (x) { ball(c, x, T.ballY(p, x), 18); }); c.restore(); eyes(c, p.x, p.y - 5, 12, 9, o, true); }
    if (p.k === 'saw') eyes(c, p.x, T.sawY(p, tk) - 2, 9, 7.5, o, true); if (p.k === 'spinner') eyes(c, p.x, p.y - 3, 11, 8.5, o, true); if (p.k === 'crusher') eyes(c, p.x, p.y - 14 - Math.max(0, Math.min(1, (z - T.DOWN) / 18)) * 58, 19, 13, o, true); c.restore();
  }
  // What one strike of a trap can reach, marked on the floor. calm: not the one that it is about
  function reach(c, p, t, calm) {
    var r = T.BLADE + 6, x; c.save(); c.beginPath(); c.rect(T.L - 20, T.TOP + 4, T.R - T.L + 40, T.BOT - T.TOP - 6); c.clip();
    if (p.k === 'saw') rr(c, p.x - r, p.y - T.SAW - r, r * 2, (T.SAW + r) * 2, r); else if (p.k === 'crusher') rr(c, p.x - T.PLATE - 4, p.y - T.PLATE - 4, T.PLATE * 2 + 8, T.PLATE * 2 + 8, 18); else if (p.k === 'laser') rr(c, p.x - 22, p.y - T.BEAM - 4, 44, T.BEAM * 2 + 8, 10);
    else { c.beginPath(); if (p.k === 'spinner') c.arc(p.x, p.y, T.ARM + 15, 0, 7); else { var n = T.PULL.cannon[0] - 1, side = function (u, s) { var x = T.shot(p, u), y = T.ballY(p, x), a = Math.atan2(T.ballY(p, x - 1) - y, -1) + s; c.lineTo(x + Math.cos(a) * T.BIG, y + Math.sin(a) * T.BIG); }; for (x = 0; x <= n; x++) side(x, 1.571); for (x = 1.4; x > -1.5; x -= .2) side(n, x); for (x = n; x >= 0; x--) side(x, -1.571); for (x = -1.7; x > -4.6; x -= .2) side(0, x); c.closePath(); } }
    c.fillStyle = calm ? 'rgba(255,212,71,.1)' : 'rgba(255,212,71,' + (.2 + Math.sin(t * 7) * .06) + ')'; c.fill(); c.lineWidth = calm ? 3 : 5; c.strokeStyle = calm ? 'rgba(255,226,140,.55)' : YE; c.setLineDash([16, 11]); c.lineDashOffset = -t * 46; c.stroke(); c.restore();
  }
  function cash(n) { return '$' + String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  // A label at a trap: whose it is and how many real thieves it has caught.
  function tag(c, q) {
    var z = q.z; c.save(); c.translate(q.x, q.y); c.fillStyle = q.big ? YE : 'rgba(26,16,48,.86)'; rr(c, -q.w / 2, -z * .82, q.w, z * 1.64, 8); c.fill();
    text(c, q.name, -q.w / 2 + z * .5, 1, z, q.big ? INK : '#fff', { al: 'left', max: q.a }); text(c, q.more ? '+' + q.more : '', q.w / 2 - z * .5, 1, z * 1.1, q.big ? '#c8301b' : YE, { al: 'right', max: z * 2 }); c.restore();
  }
  // Where the labels go: under the trap, or over it, or a little aside, so that no two of them overlap. own: the trap that gets the big one
  function tags(c, traps, name, own) {
    var done = [], WAYS = [[0, 1], [0, -1], [.45, 1], [-.45, 1], [.45, -1], [-.45, -1], [0, 1.55], [0, -1.55], [.9, .2], [-.9, .2]];
    traps.slice().sort(function (p, o) { return (o === own) - (p === own) || o.kills - p.kills; }).forEach(function (p) {
      var big = p === own, z = big ? 21 : 17, n = name(p.n), a = Math.min(big ? 190 : 124, width(c, n, z)), more = p.kills, w = a + z * (more > 9 ? 3.7 : more ? 3 : 1.1), best = null;
      WAYS.forEach(function (v, i) {
        var q = { p: p, more: more, big: big, z: z, name: n, a: a, w: w, x: Math.max(w / 2 + 8, Math.min(1592 - w / 2, p.x + v[0] * w)), y: Math.max(T.TOP + 26, Math.min(T.BOT - 16, p.y + v[1] * (p.k === 'crusher' && v[1] < 0 ? 122 : big ? 70 : 58))) }, bad = i * .01;
        done.forEach(function (d) { var ox = (d.w + w) / 2 + 6 - Math.abs(d.x - q.x), oy = (d.z + z) * .82 + 4 - Math.abs(d.y - q.y); if (ox > 0 && oy > 0) bad += 1 + ox * oy / 400; });
        traps.forEach(function (o) { if (o !== p && Math.abs(o.x - q.x) < w / 2 + 18 && Math.abs(o.y - q.y) < 34) bad += .3; }); if (!best || bad < best.bad) { best = q; best.bad = bad; }
      }); done.push(best);
    }); return done;
  }
  // ---------- the numbers of the ropes. Every one is a bubble that points at its own trap. A crusher that hangs up high counts where it is seen.
  var FAT = { saw: 52, spinner: 40, cannon: 56, crusher: 74, laser: 36 };
  function seen(p) { return { x: p.x, y: p.y - (p.k === 'crusher' ? 58 : 0), r: FAT[p.k] }; }
  // Where they stand: beside the trap, on the side of the loot if there is room. Never closer to another trap than to the own one, not on a trap, not on another number and not on the thief who holds the ropes.
  // All of them are looked for together: up to three traps, fifteen places for each, the set that is least in the way.
  function seats(own) {
    var all = own.map(seen), best = null; function over(s, x, y, r) { var dx = Math.max(s.x - 50 - x, 0, x - s.x - 100), dy = Math.max(s.y - 48 - y, 0, y - s.y - 48); return Math.max(0, r - Math.hypot(dx, dy)); }   // how deep a circle lies under the bubble
    var may = own.map(function (p, i) {
      var m = all[i], f = m.r + (p.k === 'spinner' ? 34 : 0); return [[f + 58, 0], [f + 50, -74], [f + 50, 74], [-24, -f - 58], [-24, f + 58], [f + 96, -118], [f + 96, 118], [-f - 104, -74], [-f - 104, 74], [f + 118, 0], [-f - 112, 0], [30, -f - 100], [30, f + 100], [-24, -f - 140], [-24, f + 140]].map(function (d, n) {
        var s = { x: m.x + d[0], y: m.y + d[1], to: m, bad: n * .6 }, near = Math.hypot(d[0], d[1]); s.bad += near / 60 + Math.max(0, 322 - s.y) + Math.max(0, T.TOP + 46 - s.y) / 12 + Math.max(0, s.y - T.BOT + 50) + (s.x > 1290 && Math.abs(s.y - T.MID) < 190 ? 40 : 0) + Math.max(0, 200 - s.x);
        all.forEach(function (o, j) { s.bad += over(s, o.x, o.y, o.r) / (j === i ? 3 : 1.5); if (j === i) return; var d = Math.hypot(o.x - s.x, o.y - s.y); s.bad += Math.max(0, near + 24 - d) + (d < near + 4 ? 80 : 0); }); return s;
      });
    });
    (function go(i, list, bad) {
      if (best && bad >= best.bad) return; if (i === own.length) { best = { bad: bad, list: list }; return; }
      may[i].forEach(function (s) { go(i + 1, list.concat([s]), list.reduce(function (sum, o) { var x = 158 - Math.abs(o.x - s.x), y = 100 - Math.abs(o.y - s.y); return x > 0 && y > 0 ? sum + 20 + Math.min(x, y) : sum; }, bad + s.bad)); });
    })(0, [], 0); return best ? best.list : [];
  }
  // n: the number, on: the bright one with the little mouse, the one that a click pulls. wait: 0..1, it is being set again
  function count(c, s, n, on, t, wait) {
    var a = Math.atan2(s.to.y - s.y, s.to.x - s.x), l = Math.hypot(s.to.x - s.x, s.to.y - s.y) - s.to.r + (on ? 2 : -4), w = on ? 25 : 15; function tail(more) { c.beginPath(); c.moveTo(Math.cos(a + 1.57) * (w + more), Math.sin(a + 1.57) * (w + more)); c.lineTo(Math.cos(a) * (l + more * 1.6), Math.sin(a) * (l + more * 1.6)); c.lineTo(Math.cos(a - 1.57) * (w + more), Math.sin(a - 1.57) * (w + more)); c.closePath(); c.fill(); }
    c.save(); c.translate(s.x, s.y); c.lineJoin = 'round'; if (on) { var k = 1 + Math.abs(Math.sin(t * 9)) * .06; c.scale(k, k); } c.fillStyle = INK; tail(7); if (on) { rr(c, -50, -48, 154, 96, 48); c.fill(); c.fillStyle = YE; tail(0); rr(c, -42, -40, 138, 80, 40); c.fill(); text(c, String(n), 2, 3, 62, INK); c.restore(); return; }
    dot(c, 0, 0, 33, INK); c.fillStyle = n ? '#fff' : '#6c5fa3'; tail(0); dot(c, 0, 0, 28, n ? '#fff' : '#6c5fa3'); dot(c, 0, 0, 23, INK); if (n !== null) text(c, String(n), 0, 2, 34, n ? '#fff' : '#a294d0'); else { c.lineWidth = 5; c.strokeStyle = '#a294d0'; c.beginPath(); c.arc(0, 0, 14, -1.57, -1.57 + 6.28 * wait); c.stroke(); } c.restore();
  }
  // Footprints: where the last thieves really went. steps: one entry per print, x, y is where the thief was.
  function steps(way) {
    var out = [], left = 1, run = 0, i, a, b, d; for (i = 1; i < way.length; i++) { a = way[i - 1]; b = way[i]; d = Math.hypot(b.x - a.x, b.y - a.y); run += d; if (run < 34 || d < 1) continue; run = 0; left = -left; out.push({ x: b.x, y: b.y, a: Math.atan2(b.y - a.y, b.x - a.x), s: left }); } return out;
  }
  function prints(c, list, col, k, paw) {   // k: size, paw: the copycat
    c.fillStyle = col; list.forEach(function (q) { c.save(); c.translate(q.x, Math.min(T.BOT - 14, q.y + 26)); c.rotate(q.a); if (k) c.scale(k, k); if (paw) { dot(c, -3, q.s * 7, 6, col); [-6.5, 0, 6.5].forEach(function (d) { dot(c, 6 - Math.abs(d) * .3, q.s * 7 + d, 2.9, col); }); c.restore(); return; } c.beginPath(); c.ellipse(3, q.s * 7, 7, 4.2, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(-7, q.s * 7, 3.4, 3, 0, 0, 7); c.fill(); c.restore(); });
  }
  // One of the eight thieves of a finale. how: '' still running, 'hit', 'free'. was: only for a copycat, the treasure of the night whose way he runs
  function suspect(c, k, name, how, t, u, was) {
    var s = how === 'hit' ? 1 + Math.max(0, .3 - u) * 1.6 : 1; c.save(); c.scale(s, s); c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -45, -66, 98, 144, 14); c.fill(); c.lineWidth = 5; c.strokeStyle = how === 'hit' ? RED : how === 'free' ? TEAL : INK; rr(c, -49, -70, 98, 144, 14); fs(c, how === 'hit' ? '#5d2233' : how === 'free' ? '#24544f' : '#6a55ad');
    c.save(); rr(c, -41, -62, 82, 90, 9); c.clip(); c.translate(0, 8); thief(c, k, { t: t, face: how === 'hit' ? 'dizzy' : how === 'free' ? 'smug' : 'ok' }); c.restore(); text(c, name.split(' ').pop(), 0, 52, 17, how === 'hit' ? '#ff9b9b' : '#fff', { max: 84 }); if (was) { dot(c, 34, -56, 24, INK); dot(c, 34, -56, 20, '#3f6f86'); c.save(); c.translate(34, -55); c.scale(.5, .5); loot(c, was, t); c.restore(); }
    if (how === 'hit') { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 20; line(c, [-26, -46, 26, 12]); line(c, [26, -46, -26, 12]); c.strokeStyle = RED; c.lineWidth = 11; line(c, [-26, -46, 26, 12]); line(c, [26, -46, -26, 12]); } c.restore();
  }
  // Draws a figure with a white rim, so the player is never lost in the crowd. draw gets a context centred on the figure.
  var figure = document.createElement('canvas'), shape = document.createElement('canvas');
  function rimmed(c, scale, w, rim, draw) {
    var s = Math.ceil(w * scale), a = figure.getContext('2d'), b = shape.getContext('2d'), i;
    if (figure.width !== s) figure.width = figure.height = shape.width = shape.height = s;
    a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, s, s); a.setTransform(scale, 0, 0, scale, s / 2, s / 2); draw(a);
    b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, s, s); b.drawImage(figure, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#fff'; b.fillRect(0, 0, s, s);
    for (i = 0; i < 12; i++) c.drawImage(shape, -w / 2 + Math.cos(i * .5236) * rim, -w / 2 + Math.sin(i * .5236) * rim, w, w); c.drawImage(figure, -w / 2, -w / 2, w, w);
  }

  // ---------- the trophy room on each of the three nights (drawn once per size and night, then reused)
  var ROOM = [{ wall: ['#2f2360', '#4b3a86'], rail: ['#5c2f58', '#7b4270'], floor: ['#3c2c6c', '#46347c'], rug: '#8f2648', light: '150,190,255,.075' }, { wall: ['#122c5e', '#22558f'], rail: ['#1c4a66', '#2a6a86'], floor: ['#1c3a72', '#234686'], rug: '#5b2d86', light: '170,215,255,.11' }, { wall: ['#3a0d2b', '#752041'], rail: ['#3c1436', '#5d2150'], floor: ['#4a1533', '#5a1b3d'], rug: '#2a1a56', light: '255,196,150,.12' }];
  function museum(c, night) {
    var R = ROOM[night || 0], x, y, g = c.createLinearGradient(0, 60, 0, 366); g.addColorStop(0, R.wall[0]); g.addColorStop(1, R.wall[1]); c.fillStyle = g; c.fillRect(-40, 0, 1680, 372); c.fillStyle = 'rgba(255,255,255,.028)'; for (x = -20; x < 1640; x += 80) c.fillRect(x, 60, 40, 270);
    c.fillStyle = R.rail[0]; c.fillRect(-40, 326, 1680, 40); c.fillStyle = R.rail[1]; c.fillRect(-40, 326, 1680, 8); for (x = 40; x < 1600; x += 80) { c.save(); c.globalAlpha = .38; c.translate(x, 349); c.scale(.36, .36); loot(c, 'cup', 0); c.restore(); }
    c.save(); c.translate(1556, 92); c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(-31, 0); c.lineTo(31, 0); c.lineTo(31, 150); c.lineTo(0, 182); c.lineTo(-31, 150); c.closePath(); fs(c, R.rug); c.lineWidth = 8; line(c, [-38, 0, 38, 0]); text(c, 'GG', 0, 44, 34, '#fff'); c.translate(0, 112); c.scale(.72, .72); loot(c, 'cup', 0); c.restore(); c.fillStyle = INK; c.fillRect(-40, 362, 1680, 8);
    for (y = 0; y < 5; y++) for (x = -1; x < 14; x++) { c.fillStyle = R.floor[(x + y) % 2 ? 0 : 1]; c.fillRect(x * 124, 368 + y * 124, 124, 124); }
    c.fillStyle = '#c99232'; c.fillRect(-40, T.MID - 66, 1680, 132); c.fillStyle = R.rug; c.fillRect(-40, T.MID - 58, 1680, 116); for (x = 0; x < 28; x++) star(c, 20 + x * 60, T.MID, 13, 'rgba(255,190,120,.13)', 0, true);
    c.fillStyle = 'rgba(' + R.light + ')'; moonlight(c);
    c.save(); c.translate(150, 196); c.lineWidth = 10; c.strokeStyle = INK; rr(c, -84, -104, 168, 214, [84, 84, 8, 8]); fs(c, '#132250'); c.save(); c.clip(); [[-50, -40], [-36, 30], [50, 40], [-10, 66], [40, 84], [-58, 80]].forEach(function (p, i) { star(c, p[0], p[1], 5 + i % 3 * 2, '#cfe0ff', 0, true); }); moon(c, night || 0); c.restore(); c.lineWidth = 7; line(c, [0, -100, 0, 106]); line(c, [-80, 10, 80, 10]); c.restore();
    c.fillStyle = INK; c.fillRect(-40, 0, 1680, 60); c.fillRect(-40, 886, 1680, 40);
    c.lineWidth = 8; c.strokeStyle = INK; rr(c, T.START.x - 56, T.MID - 62, 112, 124, 14); c.setLineDash([18, 14]); c.strokeStyle = TEAL; c.lineWidth = 6; c.stroke(); c.setLineDash([]);
  }
  function moon(c, night) {   // it grows from night to night: thin, half, full
    if (!night) { dot(c, 24, -34, 36, '#fff3c4'); dot(c, 10, -42, 31, '#132250'); return; } if (night === 1) { c.save(); c.translate(16, -34); c.rotate(.35); c.beginPath(); c.arc(0, 0, 42, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fillStyle = '#fff3c4'; c.fill(); dot(c, 17, -10, 6, '#ecd79a'); dot(c, 12, 16, 8, '#ecd79a'); c.restore(); return; }
    var g = c.createRadialGradient(4, -18, 40, 4, -18, 124); g.addColorStop(0, 'rgba(255,214,150,.75)'); g.addColorStop(1, 'rgba(255,170,120,0)'); c.fillStyle = g; c.fillRect(-90, -110, 180, 220); dot(c, 4, -18, 60, '#ffe3a8'); [[-18, -34, 13], [22, -4, 17], [-12, 12, 8], [26, -46, 8]].forEach(function (p) { dot(c, p[0], p[1], p[2], '#efc587'); });
  }
  function pedestal(c, id, t, gone, price) {   // price: what the treasure is still worth tonight
    var x = T.GOAL.x, y = T.GOAL.y; c.save(); var g = c.createRadialGradient(x, y, 10, x, y, 150); g.addColorStop(0, 'rgba(255,220,120,.5)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(x - 150, y - 150, 300, 300);
    c.lineWidth = 6; c.strokeStyle = INK; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + 44, 56, 18, 0, 0, 7); c.fill(); rr(c, x - 46, y + 8, 92, 40, 8); fs(c, '#cfc6ea'); rr(c, x - 54, y - 4, 108, 20, 8); fs(c, '#fff'); text(c, price === undefined ? '1' : cash(price), x, y + 33, price === undefined ? 27 : 23, '#8f2648', { max: 82 });
    if (!gone) { c.translate(x, y - 32 + Math.sin(t * 3) * 5); c.scale(1.05, 1.05); loot(c, id, t); star(c, 24, -26, 12 + Math.sin(t * 6) * 6, '#fff', t, true); } c.restore();
  }

  // ---------- a WANTED poster, 176 x 236 at scale 1. d: { look, name, k: trap kind, got: '5 OF 8', face }
  var ICON = { saw: [.46, 0, 0], spinner: [.44, -19, 9], cannon: [.5, 9, 0], crusher: [.36, 0, 2], laser: [.6, 0, 0] };
  function poster(c, d, t) {
    c.save(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-82, -110, 176, 236); c.fillStyle = '#f4e3bb'; c.fillRect(-88, -118, 176, 236); c.lineWidth = 4; c.strokeStyle = '#7a5a2c'; c.strokeRect(-81, -111, 162, 222); text(c, 'WANTED', 0, -91, 30, '#5a2c1c', { max: 150 });
    c.save(); c.beginPath(); c.rect(-68, -74, 136, 112); c.clip(); c.fillStyle = '#d9bf8a'; c.fillRect(-68, -74, 136, 112); c.translate(0, 13); c.scale(1.04, 1.04); thief(c, d.look, { face: d.face || 'smug', t: t }); c.restore(); c.strokeStyle = '#7a5a2c'; c.lineWidth = 4; c.strokeRect(-68, -74, 136, 112);
    text(c, d.name, 0, 53, 21, INK, { max: 146 }); if (d.k) { icon(c, d.k, d.look, d.got ? -48 : 0, 88, t); if (d.got) text(c, d.got, 29, 90, 34, '#c8301b', { max: 88 }); }
    dot(c, 0, -112, 7, RED); c.restore();
  }
  function icon(c, k, look, x, y, t) { var I = ICON[k]; c.save(); c.beginPath(); c.rect(x - 36, y - 25, 72, 50); c.clip(); c.translate(x + I[1], y + I[2]); c.scale(I[0], I[0]); trap(c, { k: k, x: 0, y: 0 }, k === 'saw' ? 0 : k === 'laser' ? 20 : k === 'crusher' ? 20 : k === 'spinner' ? 184 : 60, { t: t, k: { col: look.col, hat: -1 }, icon: true }); c.restore(); }
  window.ART = { INK: INK, PINK: PINK, YE: YE, TEAL: TEAL, RED: RED, SKIN: SKIN, text: text, width: width, rr: rr, line: line, dot: dot, ring: ring, star: star, hat: hat, thief: thief, HAND: HAND, TUG: TUG, bust: bust, loot: loot, bubble: bubble, coin: coin, mark: mark, palm: palm, plan: plan, rope: rope, trap: trap, dark: dark, shine: shine, SELF: SELF, seats: seats, count: count, reach: reach, ball: ball, cash: cash, tag: tag, tags: tags, steps: steps, prints: prints, suspect: suspect, rimmed: rimmed, museum: museum, pedestal: pedestal, poster: poster, icon: icon };
})();
