// Drawing only: characters, field, crowd, rule cards, front page. No game state in here.
(function () {
  'use strict';
  var INK = '#14241f', CREAM = '#fff6df', ORANGE = '#ff7a2f', YELLOW = '#ffd23f', GREEN = '#3fd07a', RED = '#ff4b3e', PRINT = '#221c14';
  var COL = { scared: '#c9a2ff', showoff: '#ffd23f', hungry: '#ff9d5c', sleepy: '#7fe0c8', angry: '#ff5a4f', guard: '#4a86ff', bowler: '#2f5bd0', coach: '#f6e6c4' };
  var SHAPE = { showoff: [58, 66], scared: [48, 76], angry: [66, 60], sleepy: [62, 62], hungry: [80, 64], guard: [62, 64], bowler: [88, 76], coach: [66, 66] };   // width, height
  var FONT = '"Arial Black","Segoe UI Black",Impact,"DejaVu Sans",sans-serif', SERIF = 'Georgia,"Times New Roman","DejaVu Serif",serif';

  function font(c, size, o) { c.font = (o.italic ? 'italic ' : '') + (o.serif ? (o.light ? '400 ' : '700 ') : '900 ') + size + 'px ' + (o.serif ? SERIF : FONT); }
  // o: al(ign), out(line width), max (shrinks to fit), serif, italic, light
  function text(c, s, x, y, size, col, o) {
    o = o || {}; font(c, size, o);
    if (o.max) { var w = c.measureText(s).width; if (w > o.max) { size *= o.max / w; font(c, size, o); } }
    c.textAlign = o.al || 'center'; c.textBaseline = 'middle';
    if (o.out) { c.lineJoin = 'round'; c.lineWidth = o.out; c.strokeStyle = INK; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function width(c, s, size) { font(c, size, {}); return c.measureText(s).width; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function fs(c, col) { c.fillStyle = col; c.fill(); c.stroke(); }
  function line(c, p) { c.beginPath(); for (var i = 0; i < p.length; i += 2) { if (i) c.lineTo(p[i], p[i + 1]); else c.moveTo(p[i], p[i + 1]); } c.stroke(); }
  function dot(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
  function star(c, x, y, r, col, rot) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - 1.57 + (rot || 0), q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); }

  // ---------- characters. s: { face, ph: run phase, mv: moving, t: clock, look, empty: ball thrown }
  function limbs(c, s, hw) {
    var a = s.mv ? Math.sin(s.ph) * 14 : 0, f = s.face, w = Math.sin(s.t * 26) * 9;
    c.lineWidth = 7; line(c, [-11, 22, -11 + a, 41]); line(c, [11, 22, 11 - a, 41]);
    if (f === 'pose' || f === 'happy') { line(c, [-hw + 3, 2, -hw - 17, -27]); line(c, [hw - 3, 2, hw + 17, -27]); }
    else if (f === 'flee') { line(c, [-hw + 3, 0, -hw - 15 + w, -30]); line(c, [hw - 3, 0, hw + 15 + w, -30]); }
    else if (f === 'yell') { line(c, [-hw + 3, 2, -hw - 12, 16]); line(c, [hw - 3, 2, hw + 18, -14 + w * .5]); }
    else if (f !== 'palm') { line(c, [-hw + 2, 4, -hw - 12, 15 + a]); line(c, [hw - 2, 4, hw + 12, 15 - a]); }
  }
  function clothes(c, kind, hw, top, h) {
    c.save(); rr(c, -hw + 3, top + 3, hw * 2 - 6, h - 6, Math.min(25, hw - 3)); c.clip();
    if (kind === 'guard') { c.fillStyle = '#fff'; c.fillRect(-hw, 9, hw * 2, 8); }
    else if (kind === 'bowler') { c.fillStyle = '#fff'; c.fillRect(-hw, 2, hw * 2, 40); c.fillStyle = COL.bowler; for (var x = -hw + 4; x < hw; x += 18) c.fillRect(x, 2, 9, 40); }
    else if (kind === 'coach') { c.fillStyle = ORANGE; c.fillRect(-hw, 8, hw * 2, 40); c.fillStyle = '#fff'; c.fillRect(-3, 8, 6, 30); }
    else { c.fillStyle = ORANGE; c.fillRect(-hw, 10, hw * 2, 10); }
    c.restore();
    if (kind === 'hungry') { c.lineWidth = 4; rr(c, -17, 3, 34, 23, 8); fs(c, '#fff'); c.lineWidth = 3; c.strokeStyle = RED; line(c, [0, 8, 0, 21]); line(c, [-5, 8, -5, 13, 5, 13, 5, 8]); c.strokeStyle = INK; }
  }
  function hat(c, kind, hw, top, s) {
    var i; c.lineWidth = 5;
    if (kind === 'showoff') { c.beginPath(); c.moveTo(-hw + 2, top + 16); c.bezierCurveTo(-hw - 8, top - 16, -4, top - 30, hw + 8, top - 24); c.bezierCurveTo(hw + 24, top - 18, hw + 14, top + 2, hw - 2, top + 14); c.bezierCurveTo(8, top + 2, -10, top + 4, -hw + 2, top + 16); fs(c, '#a4501c'); c.strokeStyle = '#d98242'; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, top - 9); c.quadraticCurveTo(8, top - 20, hw + 4, top - 14); c.stroke(); c.strokeStyle = INK; }
    if (kind === 'scared') { var q = Math.sin(s.t * 30) * 1.5; line(c, [-9 + q, top + 2, -13 + q, top - 16]); line(c, [0, top, q, top - 21]); line(c, [9 + q, top + 2, 13 + q, top - 16]); }
    if (kind === 'angry') { c.beginPath(); c.moveTo(-hw + 7, top + 11); [[-27, -13], [-15, 0], [-9, -23], [0, -5], [9, -27], [15, 0], [27, -13]].forEach(function (p, n) { c.lineTo(p[0], top + p[1] + (n % 2 ? 0 : Math.sin(s.t * 14 + n) * 3)); }); c.lineTo(hw - 7, top + 11); c.quadraticCurveTo(0, top + 1, -hw + 7, top + 11); fs(c, '#ffb52e'); }
    if (kind === 'sleepy') { c.beginPath(); c.moveTo(-hw + 3, top + 15); c.bezierCurveTo(-16, top - 24, 12, top - 34, hw + 15, top + 3); c.bezierCurveTo(hw + 2, top - 4, hw - 4, top + 2, hw - 3, top + 15); c.closePath(); fs(c, '#4f74e6'); rr(c, -hw - 2, top + 9, hw * 2 + 4, 11, 6); fs(c, '#fff'); c.beginPath(); c.arc(hw + 17, top + 7, 8, 0, 7); fs(c, '#fff'); }
    if (kind === 'hungry') { c.beginPath(); c.arc(2, top - 8, 8, 2.2, 7.6); c.stroke(); }
    if (kind === 'guard') { c.beginPath(); c.moveTo(-hw - 3, top + 19); c.bezierCurveTo(-hw - 3, top - 17, hw + 3, top - 17, hw + 3, top + 19); c.closePath(); fs(c, '#1b2f66'); c.fillStyle = '#fff'; c.fillRect(-4, top - 6, 8, 22); }
    if (kind === 'bowler') { rr(c, -hw - 2, top + 9, hw * 2 + 4, 12, 5); fs(c, '#fff'); c.fillStyle = RED; c.fillRect(-hw, top + 13, hw * 2, 4); }
    if (kind === 'coach') { c.beginPath(); c.moveTo(-hw - 2, top + 17); c.bezierCurveTo(-hw - 2, top - 16, hw + 2, top - 16, hw + 2, top + 17); c.closePath(); fs(c, ORANGE); rr(c, -4, top + 10, hw + 28, 10, 5); fs(c, '#d95b14'); for (i = 0; i < 1; i++) dot(c, 0, top - 7, 4, INK); }
  }
  function eyes(c, kind, s, y) {
    var f = s.face, g = kind === 'scared' ? 10 : kind === 'hungry' || kind === 'bowler' ? 14 : 12, look = Math.max(-4, Math.min(4, s.look || 0)), two = [-g, g]; c.lineWidth = 4;
    if (f === 'dizzy') { c.lineWidth = 5; two.forEach(function (x) { line(c, [x - 6, y - 6, x + 6, y + 6]); line(c, [x + 6, y - 6, x - 6, y + 6]); }); return; }
    if (f === 'sleep') { two.forEach(function (x) { c.beginPath(); c.arc(x, y - 2, 7, .3, 2.84); c.stroke(); }); return; }
    if (kind === 'showoff') { c.fillStyle = INK; c.fillRect(-27, y - 9, 54, 6); two.forEach(function (x) { rr(c, x - 12, y - 8, 23, 17, 6); c.fill(); }); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(-18, y + 4); c.lineTo(-10, y - 5); c.lineTo(-6, y - 5); c.lineTo(-14, y + 4); c.fill(); if (f === 'pose') star(c, 21, y - 9, 11 + Math.sin(s.t * 12) * 3, '#fff', s.t * 2); return; }
    if (f === 'happy' || f === 'joy') { two.forEach(function (x) { c.beginPath(); c.arc(x, y + 4, 8, 3.5, 5.9); c.stroke(); }); return; }
    if (f === 'gawk') { two.forEach(function (x) { star(c, x, y, 13, INK); star(c, x, y, 9, YELLOW); }); return; }
    var R = f === 'flee' ? 13 : kind === 'scared' ? 11 : 10;
    two.forEach(function (x) { c.beginPath(); c.arc(x, y, R, 0, 7); fs(c, '#fff'); dot(c, x + look, y + 1, f === 'flee' ? 3 : kind === 'scared' ? 4 : 5, INK); });
    if (kind === 'sleepy') two.forEach(function (x) { c.beginPath(); c.arc(x, y, R, 3.14, 6.28); c.closePath(); fs(c, COL.sleepy); });
    c.lineWidth = 6; if (kind === 'angry' || kind === 'guard' || f === 'yell' || f === 'aim') { line(c, [-g - 12, y - 16, -g + 9, y - 8]); line(c, [g + 12, y - 16, g - 9, y - 8]); }
    if (kind === 'scared' && f !== 'flee') { c.lineWidth = 4; line(c, [-g - 7, y - 13, -g + 6, y - 18]); line(c, [g + 7, y - 13, g - 6, y - 18]); }
  }
  function mouth(c, kind, s, y) {
    var f = s.face; c.lineWidth = 4; c.beginPath();
    if (kind === 'bowler') { [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(0, y - 9); c.bezierCurveTo(k * 14, y - 16, k * 26, y - 4, k * 34, y - 10); c.bezierCurveTo(k * 30, y + 8, k * 10, y + 8, 0, y - 1); c.closePath(); fs(c, '#5c3417'); }); return; }
    if (f === 'dizzy') { c.moveTo(-12, y); c.quadraticCurveTo(-6, y - 7, 0, y); c.quadraticCurveTo(6, y + 7, 12, y); c.stroke(); return; }
    if (f === 'flee' || f === 'yell') { c.ellipse(0, y + 1, 10, 11, 0, 0, 7); fs(c, '#7a1f2b'); return; }
    if (f === 'eat') { c.ellipse(0, y, 11, 4 + Math.abs(Math.sin(s.t * 18)) * 7, 0, 0, 7); fs(c, '#7a1f2b'); return; }
    if (f === 'sleep' || f === 'gawk') { c.ellipse(0, y, 5, 6, 0, 0, 7); fs(c, '#7a1f2b'); return; }
    if (f === 'charge') { rr(c, -15, y - 6, 30, 13, 5); fs(c, '#fff'); c.lineWidth = 3; [-7, 0, 7].forEach(function (x) { line(c, [x, y - 6, x, y + 7]); }); return; }
    if (f === 'happy' || f === 'pose' || f === 'joy' || kind === 'hungry') { c.moveTo(-13, y - 5); c.quadraticCurveTo(0, y + 20, 13, y - 5); c.closePath(); fs(c, kind === 'hungry' ? '#7a1f2b' : '#fff'); if (kind === 'hungry') { c.beginPath(); c.ellipse(5, y + 5, 6, 5, .3, 0, 7); c.fillStyle = '#ff8fa3'; c.fill(); } return; }
    if (f === 'palm' || kind === 'scared') { c.arc(0, y + 7, 8, 3.6, 5.8); c.stroke(); return; }
    if (kind === 'showoff' || kind === 'coach') { c.moveTo(-8, y); c.quadraticCurveTo(3, y + 8, 12, y - 3); c.stroke(); return; }
    c.moveTo(-9, y + 1); c.lineTo(9, y + 1); c.stroke();
  }
  function ball(c, x, y, r, rot) { c.save(); c.translate(x, y); c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, r, 0, 7); fs(c, '#2a2d63'); c.rotate(rot || 0); [[-.1, -.5], [.28, -.35], [.05, -.12]].forEach(function (p) { dot(c, p[0] * r, p[1] * r, r * .13, '#0c0e26'); }); c.rotate(-(rot || 0)); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, r * .68, 3.5, 4.5); c.stroke(); c.restore(); }
  function held(c, kind, s, hw) {
    var f = s.face;
    if (f === 'gawk') { c.lineWidth = 5; line(c, [-hw + 4, 6, -12, 14]); line(c, [hw - 4, 6, 12, 14]); rr(c, -17, 3, 34, 23, 6); fs(c, '#39414f'); c.beginPath(); c.arc(0, 15, 8, 0, 7); fs(c, '#9fd4ff'); if (Math.sin(s.t * 17 + (s.id || 0) * 2) > .55) { star(c, 9, 0, 34, 'rgba(255,255,255,.95)', s.t); star(c, 9, 0, 17, YELLOW, -s.t); } }
    if (kind === 'bowler' && !s.empty && f !== 'dizzy') { if (f === 'aim') ball(c, hw + 16, -12, 21, s.t * 3); else ball(c, -hw - 4, 15, 21, 0); }
    if (f === 'palm') { c.lineWidth = 7; line(c, [hw - 2, 14, hw + 9, 2, 22, -8]); c.lineWidth = 4; rr(c, -27, -23, 50, 23, 11); fs(c, COL.coach); line(c, [-13, -21, -13, -11]); line(c, [-1, -21, -1, -10]); line(c, [11, -21, 11, -11]); }
    if (kind === 'scared' && f !== 'sleep' && f !== 'dizzy') { c.fillStyle = '#6cc4ff'; var d = (s.t * 1.4) % 1; c.beginPath(); c.arc(hw + 5, -30 + d * 26, 4.5, 0, 7); c.fill(); }
    if (f === 'charge') { c.fillStyle = 'rgba(255,255,255,.9)'; [-1, 1].forEach(function (k) { var p = (s.t * 2.2 + (k > 0 ? .5 : 0)) % 1; c.beginPath(); c.arc(k * (hw + 6 + p * 16), -22 - p * 16, 5 + p * 5, 0, 7); c.fill(); }); }
  }
  // One character around (0,0), feet at y = 40.
  function guy(c, kind, s) {
    var w = SHAPE[kind][0], h = SHAPE[kind][1], hw = w / 2, top = 28 - h; s.face = s.face || 'ok';
    c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; limbs(c, s, hw);
    c.lineWidth = 6; rr(c, -hw, top, w, h, Math.min(28, hw)); fs(c, COL[kind]); clothes(c, kind, hw, top, h); hat(c, kind, hw, top, s); eyes(c, kind, s, top + h * .39); mouth(c, kind, s, top + h * .66); held(c, kind, s, hw);
    c.restore();
  }
  function dizzyStars(c, t, y) { for (var i = 0; i < 3; i++) { var a = t * 5 + i * 2.1; star(c, Math.cos(a) * 30, y + Math.sin(a) * 8, 8, YELLOW, a); } }
  function donut(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.lineWidth = 21; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.stroke(); c.lineWidth = 14; c.strokeStyle = '#e9a35b'; c.stroke(); c.lineWidth = 9; c.strokeStyle = '#ff8fc3'; c.beginPath(); c.arc(0, -2, 20, 0, 7); c.stroke(); c.lineWidth = 3; for (var i = 0; i < 9; i++) { var a = i * .7; c.strokeStyle = ['#fff', YELLOW, '#5ad0ff'][i % 3]; line(c, [Math.cos(a) * 18, -2 + Math.sin(a) * 18, Math.cos(a) * 23, -2 + Math.sin(a) * 23]); } c.restore(); }

  // The dog. Faces left; dir -1 turns him round. st: sit, go, back. cloth: he has a piece of somebody's shorts.
  function dog(c, x, y, s) {
    var hide = s.st === 'hide', go = s.st !== 'sit' && !hide, ph = s.t * (go ? 22 : 0), a = go ? Math.sin(ph) * 13 : 0, wag = Math.sin(s.t * (go ? 26 : 9)) * 9, BR = '#d9985a', DK = '#8a5230';
    c.save(); c.translate(x, y - (go ? Math.abs(Math.sin(ph)) * 7 : 0)); if (hide) c.translate(Math.sin(s.t * 60) * 2.5, 12); c.scale(1.25 * (s.dir || 1), hide ? 1.02 : 1.25); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 8;
    line(c, hide ? [28, 8, 38, 26] : [28, 2, 44, -10 + wag]); line(c, [-14, 18, -14 - a, 33]); line(c, [22, 18, 22 + a, 33]); line(c, [-4, 18, -4 + a, 33]); line(c, [12, 18, 12 - a, 33]);
    c.lineWidth = 6; rr(c, -24, -12, 56, 34, 16); fs(c, BR); c.fillStyle = DK; c.beginPath(); c.ellipse(14, -2, 11, 8, .3, 0, 7); c.fill();
    c.translate(-24, hide ? -2 : -14); if (s.st === 'go') c.rotate(-.12); rr(c, -26, -22, 46, 40, 17); fs(c, BR); c.beginPath(); c.moveTo(4, -20); c.quadraticCurveTo(26, -26, 24, 2); c.quadraticCurveTo(12, 4, 6, -8); c.closePath(); fs(c, DK);
    rr(c, -40, -6, 32, 24, 11); fs(c, '#ffe9cc'); dot(c, -36, -2, 6, INK); c.beginPath(); c.arc(-4, -7, 8, 0, 7); fs(c, '#fff'); dot(c, -7, -6, 4, INK); c.lineWidth = 5; line(c, [-14, -18, 2, -14]);
    if (hide) { c.lineWidth = 5; rr(c, -34, -14, 15, 22, 7); fs(c, BR); rr(c, -14, -14, 15, 22, 7); fs(c, BR); c.fillStyle = '#9fdcff'; c.beginPath(); c.ellipse(22, -26, 5, 8, .5, 0, 7); c.fill(); }   // paws over the eyes
    else if (s.cloth) { c.save(); c.translate(-36, 16); c.rotate(Math.sin(s.t * 20) * .3); c.lineWidth = 4; rr(c, -12, -2, 24, 20, 4); fs(c, ORANGE); c.fillStyle = '#fff'; c.fillRect(-12, 5, 24, 5); c.restore(); } else if (s.st === 'go') { c.lineWidth = 4; c.beginPath(); c.moveTo(-36, 12); c.lineTo(-14, 12); c.lineTo(-20, 24); c.closePath(); fs(c, '#7a1f2b'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-34, 12); c.lineTo(-28, 12); c.lineTo(-31, 18); c.fill(); } else { c.fillStyle = '#ff8fa3'; rr(c, -30, 14, 10, 13 + Math.sin(s.t * 9) * 2, 5); c.fill(); }
    c.lineWidth = 4; rr(c, 2, 12, 22, 9, 4); fs(c, ORANGE); c.restore();
  }
  // How far his leash reaches.
  function leash(c, x, y, r, t, o) {
    c.save(); c.fillStyle = 'rgba(255,75,62,.13)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = RED; c.lineWidth = 6; c.setLineDash([20, 15]); c.lineDashOffset = -t * 16; c.stroke(); c.setLineDash([]);
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + o.x) / 2, (y + o.y) / 2 + 24, o.x, o.y + 8); c.stroke(); c.fillStyle = '#5c4632'; c.lineWidth = 4; rr(c, x - 7, y - 16, 14, 34, 4); c.fill(); c.stroke(); c.restore();
  }
  // The band between two who run together. Green = a pair, red = too many.
  function bond(c, x1, y1, x2, y2, col, w) { c.save(); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = w + 7; line(c, [x1, y1, x2, y2]); c.strokeStyle = col; c.lineWidth = w; line(c, [x1, y1, x2, y2]); c.restore(); }

  // ---------- place
  var FANS = []; (function () { var r = window.TO.rng(99), S = ['#ffc99b', '#e8a878', '#b97a4c', '#8a5836'], J = [ORANGE, '#fff', YELLOW, '#ff9d5c', '#ffe9b0']; for (var row = 0; row < 2; row++) for (var x = -8; x < 1620; x += 31) FANS.push({ row: row, x: x + r() * 12, skin: S[Math.floor(r() * 4)], shirt: J[Math.floor(r() * 5)], p: r() * 6.28, k: .85 + r() * .3 }); })();
  function crowd(c, t, hype) {
    c.fillStyle = '#1b3a30'; c.fillRect(-40, 96, 1680, 72); c.fillRect(-40, 846, 1680, 90); c.lineCap = 'round';
    FANS.forEach(function (f) { var y = (f.row ? 890 : 152) - Math.max(0, Math.sin(t * (4 + hype * 10) + f.p)) * (2 + hype * 17) * f.k; c.fillStyle = f.shirt; rr(c, f.x - 13, y + 5, 26, 30, 10); c.fill(); if (hype > .4) { c.strokeStyle = f.skin; c.lineWidth = 6; line(c, [f.x - 11, y + 9, f.x - 16, y - 13]); line(c, [f.x + 11, y + 9, f.x + 16, y - 13]); } dot(c, f.x, y, 11, f.skin); });
    c.fillStyle = INK; c.fillRect(-40, 164, 1680, 6); c.fillRect(-40, 846, 1680, 6);
  }
  function field(c, t) {
    for (var i = -1; i < 11; i++) { c.fillStyle = i % 2 ? '#3fae63' : '#4abd70'; c.fillRect(i * 160, 168, 160, 680); }
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6; line(c, [800, 172, 800, 844]); c.beginPath(); c.arc(800, 508, 105, 0, 7); c.stroke(); line(c, [100, 172, 100, 844]);
    c.fillStyle = ORANGE; c.fillRect(1480, 170, 160, 676);
    for (var y = 0; y < 26; y++) for (var x = 0; x < 2; x++) { c.fillStyle = (x + y) % 2 ? INK : '#fff'; c.fillRect(1440 + x * 20, 170 + y * 26, 20, 26); }
    c.save(); c.translate(1550, 508); c.rotate(-1.5708); text(c, 'H O M E', 0, 4, 78, 'rgba(255,255,255,.92)', { max: 560 }); c.restore();
  }
  // Rule card: what happens to one, two or three runners. fresh: new in this round.
  // lit: the rule has just fired. count: how often in this run.
  function rule(c, x, y, n, t, fresh, lit, count) {
    var R = [['ALONE =', lit ? 'CAUGHT!' : 'RISKY!', '#ff9b8f'], ['A PAIR =', 'BONK!', '#7df0a8'], ['3 OR MORE', 'BOWLED!', '#ff9b8f']][n - 1], kinds = ['scared', 'angry', 'sleepy'], k = n === 3 ? .54 : .62, gap = n === 3 ? 25 : 31, x0 = x + (n === 1 ? 50 : n === 2 ? 34 : 27), i;
    c.fillStyle = lit ? '#fff' : '#26483d'; c.strokeStyle = lit ? (n === 2 ? GREEN : RED) : R[2]; c.lineWidth = lit ? 9 : 4; rr(c, x, y, 290, 92, 18); c.fill(); c.stroke();
    if (n > 1) bond(c, x0, y + 62, x0 + gap * (n - 1), y + 62, n === 2 ? GREEN : RED, 7);
    for (i = 0; i < n; i++) { c.save(); c.translate(x0 + i * gap, y + 50 + (i % 2) * 4); c.scale(k, k); guy(c, kinds[i], { t: t, face: n === 2 ? 'happy' : n === 3 ? 'flee' : 'ok' }); c.restore(); }
    var tx = x + (n === 3 ? 166 : 150); text(c, R[0], tx, y + 28, 20, lit ? INK : '#fff', { max: n === 3 ? 108 : 100 }); text(c, R[1], tx, y + 60, 28, lit ? (n === 2 ? '#0f8f4a' : '#d6301c') : R[2], { max: 108 });
    c.save(); c.translate(x + 254, y + 48); c.scale(.62, .62); if (n === 3) ball(c, 0, 4, 34, -t * 6); else { if (n === 2) { c.translate(4, -8); c.rotate(.6 + Math.sin(t * 5) * .1); } guy(c, 'guard', { t: t, face: n === 2 ? 'dizzy' : 'ok' }); } c.restore();
    if (fresh) { i = 1 + Math.sin(t * 8) * .06; c.save(); c.translate(x + 252, y + 82); c.rotate(.08); c.scale(i, i); c.lineWidth = 4; c.strokeStyle = INK; rr(c, -34, -14, 68, 28, 9); fs(c, YELLOW); text(c, 'NEW!', 0, 1, 19, INK); c.restore(); }
    if (count > 1) { c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); c.arc(x + 278, y + 14, 19, 0, 7); fs(c, n === 2 ? '#8dffb8' : '#ff9b8f'); text(c, 'x' + count, x + 278, y + 16, 20, INK); }
  }
  // His bowling lane, painted on the grass from the bowler to the left edge. The arrows move with the ball.
  function alley(c, x, y, h, t) {
    var x0 = 60, w = x - 40 - x0, i, a; c.save(); c.globalAlpha = .62; c.fillStyle = '#c98f4e'; c.fillRect(x0, y - h, w, h * 2); c.fillStyle = '#d9a262'; for (i = 0; i < 4; i += 2) c.fillRect(x0, y - h + i * h / 2, w, h / 2);
    c.globalAlpha = .75; c.fillStyle = '#5a3a1c'; c.fillRect(x0, y - h - 5, w, 7); c.fillRect(x0, y + h - 2, w, 7); c.globalAlpha = .55; c.strokeStyle = '#5a3a1c'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.rect(x0, y - h, w, h * 2); c.clip();
    for (i = 0; i < 9; i++) { a = x - 60 - ((t * 170 + i * 150) % 1350); line(c, [a + 20, y - 20, a, y, a + 20, y + 20]); } c.restore();
  }

  // ---------- the front page. d: { n, score, home, total, head, cap, quote, stars, photo, top: [{n, s}], me: index in top or -1, rank, of }
  // Printed once on a sheet of its own; after that the sheet is only moved. k: pixels per unit on the screen.
  var sheet = null, printed = '';
  function paper(c, d, k) {
    var key = [d.n, d.name, d.score, d.head, d.quote, d.rank, d.me, d.top.map(function (r) { return r.n + ':' + r.s; }).join(), d.photo ? d.photo.width : 0, k].join('|');
    if (key !== printed) { printed = key; sheet = document.createElement('canvas'); sheet.width = Math.ceil(1080 * k); sheet.height = Math.ceil(820 * k); var o = sheet.getContext('2d'); o.scale(k, k); o.translate(12, 4); print(o, d); }
    c.drawImage(sheet, -12, -4, sheet.width / k, sheet.height / k);
  }
  function print(c, d) {
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(14, 18, 1040, 780); c.fillStyle = '#e4d9c0'; c.fillRect(-7, 7, 1040, 780); c.fillStyle = '#f7f0df'; c.fillRect(0, 0, 1040, 780); c.strokeStyle = PRINT; c.lineWidth = 3; c.strokeRect(0, 0, 1040, 780);
    text(c, 'The Daily Whistle', 520, 56, 76, PRINT, { serif: true, max: 900 });
    c.lineWidth = 4; line(c, [30, 100, 1010, 100]); c.lineWidth = 2; line(c, [30, 134, 1010, 134]);
    text(c, 'COACH ' + d.name + ' EDITION', 36, 118, 18, PRINT, { al: 'left', max: 320 }); text(c, d.date || 'LATE SPORTS', 520, 118, 18, PRINT); text(c, 'PRICE: ONE DONUT', 1004, 118, 18, PRINT, { al: 'right', max: 320 });
    text(c, d.head, 520, 192, 74, PRINT, { max: 970 });
    c.save(); c.beginPath(); c.rect(34, 248, 560, 350); c.clip(); c.fillStyle = '#8b8577'; c.fillRect(34, 248, 560, 350);
    if (d.photo) c.drawImage(d.photo, 34, 248, 560, 350); else { c.save(); c.translate(314, 440); c.scale(4, 4); guy(c, 'coach', { t: 0, face: 'palm' }); c.restore(); }
    c.globalCompositeOperation = 'saturation'; c.fillStyle = 'hsl(0,0%,50%)'; c.fillRect(34, 248, 560, 350); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#efe3c6'; c.fillRect(34, 248, 560, 350); c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(20,16,8,.13)'; for (var y = 248; y < 600; y += 6) for (var x = 34 + (y / 6 % 2) * 3; x < 596; x += 6) c.fillRect(x, y, 2.4, 2.4);
    c.restore(); c.lineWidth = 4; c.strokeRect(34, 248, 560, 350);
    text(c, d.cap, 34, 624, 23, PRINT, { serif: true, italic: true, light: true, al: 'left', max: 560 });
    c.lineWidth = 2; line(c, [34, 648, 594, 648]); text(c, '“' + d.quote + '”', 314, 686, 32, PRINT, { serif: true, italic: true, max: 550 }); text(c, 'COACH ' + d.name, 314, 726, 19, '#7a6f5c', {});
    line(c, [620, 248, 620, 744]);
    text(c, 'FINAL SCORE', 818, 268, 24, '#7a6f5c'); text(c, String(d.score), 818, 332, 100, '#c8401b', { max: 340 }); for (var i = 0; i < 5; i++) star(c, 738 + i * 40, 404, 18, i < d.stars ? '#e8a21c' : '#d8ccb2'); text(c, d.home + ' OF ' + d.total + ' MADE IT HOME', 818, 446, 23, PRINT, { max: 360 });
    c.lineWidth = 3; line(c, [645, 474, 1004, 474]); text(c, "TODAY'S COACHES", 818, 500, 25, PRINT, { max: 350 });
    if (!d.top.length) text(c, 'NO COACH YET. YOU?', 818, 560, 24, '#7a6f5c', { max: 350 });
    if (d.top.length < 3) { c.lineWidth = 2; c.strokeRect(648, 640, 352, 100); text(c, 'FOR SALE', 824, 664, 21, PRINT); text(c, 'One whistle. Loud.', 824, 692, 22, PRINT, { serif: true, light: true, max: 330 }); text(c, 'Nobody ever listened to it.', 824, 718, 22, PRINT, { serif: true, light: true, max: 330 }); }
    function row(yy, no, n, score, me) { if (me) { c.fillStyle = '#ffd98a'; c.fillRect(640, yy - 18, 370, 36); } text(c, no + '.', 654, yy, 25, PRINT, { al: 'left', max: 46 }); text(c, (d.called || window.STORE.name)(n), 706, yy, 25, PRINT, { al: 'left', max: 180 }); text(c, String(score), 1000, yy, 27, me ? '#c8401b' : PRINT, { al: 'right' }); }
    d.top.slice(0, 5).forEach(function (r, k) { row(536 + k * 37, k + 1, r.n, r.s, k === d.me); }); if (d.rank > 5) { c.lineWidth = 2; c.setLineDash([5, 6]); line(c, [648, 709, 1002, 709]); c.setLineDash([]); row(732, d.rank, +d.n, d.score, true); }
  }
  window.ART = { INK: INK, CREAM: CREAM, ORANGE: ORANGE, YELLOW: YELLOW, GREEN: GREEN, RED: RED, COL: COL, text: text, width: width, rr: rr, line: line, dot: dot, star: star, guy: guy, ball: ball, dog: dog, leash: leash, bond: bond, dizzyStars: dizzyStars, donut: donut, crowd: crowd, field: field, rule: rule, alley: alley, paper: paper };
})();
