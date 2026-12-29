// The ghost as a character: a sheet ghost wearing the headgear of the player it comes from, and
// that player's own figure, which turns into the ghost at the end. Drawing only; every pose is a
// function of the time that is passed in.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var INK = '#1d2745', BLUE = '#2a7de1', TAU = Math.PI * 2;
  var HATS = ['headset', 'cap', 'beanie', 'propeller', 'bandana', 'cowboy', 'party', 'cat', 'crown'];
  var ACCENTS = ['#ffcf3f', '#ff5d8f', '#35c98f', '#9b6bff', '#ff8a3d', '#2ec4d6', '#f25f5c'];

  // The same player number always gives the same look; neighbours in the queue look different.
  function look(name) {
    var m = /(\d+)/.exec(name || ''), n = m ? parseInt(m[1], 10) : 0;
    if (!n) return { hat: 'tophat', col: '#d9364f', no: 0 };
    return { hat: HATS[n % HATS.length], col: ACCENTS[n % ACCENTS.length], no: n };
  }

  function line(g, pts, col, w) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
  }
  function oval(g, x, y, rx, ry, fill, stroke, w, rot) {
    g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 3; g.stroke(); }
  }
  function box(g, x, y, w, h, r, fill, stroke, lw) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 3; g.stroke(); }
  }

  // ---- faces ----
  // Centre between the eyes is about (0, -10). `skin` paints the eyelids.
  function eye(g, x, rx, ry, pr, gx, gy) {
    oval(g, x, -10, rx, ry, '#fff', INK, 3);
    oval(g, x + gx * (rx - pr) * 0.8, -10 + gy * (ry - pr) * 0.8, pr, pr, INK);
    oval(g, x + gx * (rx - pr) * 0.8 - 2, -12 + gy * (ry - pr) * 0.8, pr * 0.34, pr * 0.34, '#fff');
  }
  function lid(g, x, cut, tilt, skin) {
    g.save(); g.beginPath(); g.ellipse(x, -10, 12, 15, 0, 0, TAU); g.clip();
    g.fillStyle = skin; g.beginPath(); g.moveTo(x - 14, -30); g.lineTo(x + 14, -30); g.lineTo(x + 14, cut + tilt); g.lineTo(x - 14, cut - tilt); g.closePath(); g.fill(); g.restore();
    line(g, [x - 11, cut - tilt * 0.8, x + 11, cut + tilt * 0.8], INK, 3.5);
  }
  function mouthOpen(g, w, h, y) {
    function lips() { g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + 3, w, y); g.quadraticCurveTo(w * 0.9, y + h, 0, y + h); g.quadraticCurveTo(-w * 0.9, y + h, -w, y); g.closePath(); }
    lips(); g.fillStyle = '#7a1c39'; g.fill(); g.save(); g.clip(); oval(g, 0, y + h, w * 0.62, h * 0.46, '#ff7d92'); g.restore();
    lips(); g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
  }
  function face(g, mood, t, gx, gy, skin) {
    var blink = (t * 0.31) % 1 > 0.965, i;
    if (mood === 'laugh' || mood === 'cheer') {
      for (i = -1; i < 2; i += 2) line(g, [i * 17 - 9, -5, i * 17, -16, i * 17 + 9, -5], INK, 4.5);
      mouthOpen(g, 17, 19 + Math.sin(t * 26) * 3, 7);
      return;
    }
    if (mood === 'cry') {
      for (i = -1; i < 2; i += 2) {
        g.strokeStyle = INK; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.arc(i * 17, -14, 9, 0.35, Math.PI - 0.35); g.stroke();
        g.fillStyle = 'rgba(80,170,255,.9)'; g.beginPath(); g.moveTo(i * 17 - 5, -4); g.lineTo(i * 17 + 5, -4); g.lineTo(i * 22 + 6, 40); g.lineTo(i * 22 - 6, 40); g.closePath(); g.fill();
        oval(g, i * 21, 12 + ((t * 60 + (i > 0 ? 20 : 0)) % 40), 3.4, 5, '#fff');
      }
      mouthOpen(g, 13, 15 + Math.sin(t * 18) * 2, 11);
      return;
    }
    if (mood === 'shock') {
      eye(g, -18, 12.5, 16.5, 3.6, gx * 0.3, gy * 0.3); eye(g, 18, 12.5, 16.5, 3.6, gx * 0.3, gy * 0.3);
      oval(g, 0, 23, 7.5, 11, '#7a1c39', INK, 3);
      line(g, [-25, -36, -12, -40], INK, 4); line(g, [25, -36, 12, -40], INK, 4);
      return;
    }
    if (mood === 'oops') { gx = -1; gy = -0.7; }
    if (blink) { line(g, [-26, -9, -8, -9], INK, 4); line(g, [8, -9, 26, -9], INK, 4); }
    else { eye(g, -17, 10.5, 13.5, 6, gx, gy); eye(g, 17, 10.5, 13.5, 6, gx, gy); }
    if (mood === 'smug') {
      if (!blink) { lid(g, -17, -13, 0, skin); lid(g, 17, -13, 0, skin); }
      line(g, [8, -33, 27, -37], INK, 4);
      g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-9, 15); g.quadraticCurveTo(6, 22, 17, 8); g.stroke();
    } else if (mood === 'angry') {
      if (!blink) { lid(g, -17, -16, 5, skin); lid(g, 17, -16, -5, skin); }
      line(g, [-30, -33, -8, -23], INK, 6); line(g, [30, -33, 8, -23], INK, 6);
      box(g, -14, 10, 28, 12, 4, '#fff', INK, 3); line(g, [-14, 16, 14, 16], INK, 2); for (i = -1; i < 2; i++) line(g, [i * 7, 10, i * 7, 22], INK, 2);
    } else if (mood === 'worried' || mood === 'sad') {
      line(g, [-29, -27, -11, -34], INK, 4); line(g, [29, -27, 11, -34], INK, 4);
      g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, 18);
      if (mood === 'sad') g.quadraticCurveTo(0, 8, 13, 18); else { g.quadraticCurveTo(-7, 11, 0, 17); g.quadraticCurveTo(7, 23, 13, 15); }
      g.stroke();
      var d = (t * 0.9) % 1; g.globalAlpha *= 1 - d * 0.6; g.fillStyle = '#5bb8ff'; g.beginPath(); g.moveTo(38, -36 + d * 26); g.quadraticCurveTo(46, -22 + d * 26, 38, -18 + d * 26); g.quadraticCurveTo(30, -22 + d * 26, 38, -36 + d * 26); g.fill(); g.globalAlpha /= 1 - d * 0.6;
    } else if (mood === 'oops') {
      oval(g, -30, 6, 8, 5, 'rgba(255,110,130,.5)'); oval(g, 30, 6, 8, 5, 'rgba(255,110,130,.5)'); oval(g, -6, 16, 4.5, 5, '#7a1c39', INK, 3);
    } else {
      g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, 12); g.quadraticCurveTo(0, 21, 10, 12); g.stroke();
    }
  }

  // ---- headgear: sits on a head whose top is at y = -54 and which is about 88 wide ----
  function dome(g, col, y, rx, ry) { g.beginPath(); g.ellipse(0, y, rx, ry, 0, Math.PI, TAU); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); }
  function headset(g, col) {
    g.strokeStyle = INK; g.lineWidth = 13; g.lineCap = 'butt'; g.beginPath(); g.arc(0, -10, 49, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.arc(0, -10, 49, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    box(g, -58, -24, 17, 32, 7, col, INK, 4); box(g, 41, -24, 17, 32, 7, col, INK, 4);
    line(g, [-50, 8, -42, 26, -24, 29], INK, 4); oval(g, -22, 29, 5, 4, col, INK, 3);
  }
  function hat(g, k, t) {
    var c = k.col, i, w;
    switch (k.hat) {
      case 'headset': headset(g, c); break;
      case 'cat':
        for (i = -1; i < 2; i += 2) { g.beginPath(); g.moveTo(i * 40, -38); g.lineTo(i * 36, -78); g.lineTo(i * 12, -54); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); }
        headset(g, c); break;
      case 'cap':
        dome(g, c, -31, 45, 30); g.beginPath(); g.ellipse(48, -31, 30, 7, 0.06, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); line(g, [0, -61, 0, -34], 'rgba(255,255,255,.6)', 3); oval(g, 0, -61, 5, 4, '#fff', INK, 3); break;
      case 'beanie':
        dome(g, c, -33, 45, 34); box(g, -49, -40, 98, 15, 7, '#fff', INK, 4); for (i = -4; i < 5; i++) line(g, [i * 10, -37, i * 10, -29], 'rgba(29,39,69,.25)', 2.5); oval(g, 0, -71, 12, 12, '#fff', INK, 4); break;
      case 'propeller':
        dome(g, c, -31, 43, 28); g.beginPath(); g.moveTo(0, -31); g.lineTo(-19, -31); g.quadraticCurveTo(-16, -52, 0, -59); g.closePath(); g.fillStyle = '#fff'; g.fill(); line(g, [0, -60, 0, -72], INK, 5);
        w = Math.cos(t * 14); oval(g, 17 * w, -74, Math.abs(17 * w) + 2, 5, '#ff5d8f', INK, 3); oval(g, -17 * w, -74, Math.abs(17 * w) + 2, 5, '#2ec4d6', INK, 3); break;
      case 'bandana':
        g.beginPath(); g.moveTo(-46, -25); g.quadraticCurveTo(0, -38, 46, -25); g.lineTo(43, -40); g.quadraticCurveTo(0, -56, -43, -40); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
        for (i = 0; i < 2; i++) { g.beginPath(); g.moveTo(45, -33); g.quadraticCurveTo(66, -44 + i * 20 + Math.sin(t * 7 + i) * 4, 80, -36 + i * 22 + Math.sin(t * 7 + i) * 7); g.lineTo(74, -24 + i * 20); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); }
        for (i = -1; i < 2; i++) oval(g, i * 21, -38 + Math.abs(i) * 4, 3.4, 3.4, '#fff'); break;
      case 'cowboy':
        g.beginPath(); g.moveTo(-68, -44); g.quadraticCurveTo(0, -18, 68, -44); g.quadraticCurveTo(38, -40, 32, -46); g.quadraticCurveTo(30, -86, 12, -80); g.quadraticCurveTo(0, -72, -12, -80); g.quadraticCurveTo(-30, -86, -32, -46); g.quadraticCurveTo(-38, -40, -68, -44); g.closePath();
        g.fillStyle = '#b5793f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); line(g, [-30, -47, 0, -40, 30, -47], c, 7); break;
      case 'party':
        for (i = 0; i < 2; i++) {
          g.beginPath(); g.moveTo(-28, -42); g.lineTo(5, -104); g.lineTo(30, -40); g.quadraticCurveTo(0, -32, -28, -42); g.closePath();
          if (i === 0) { g.fillStyle = c; g.fill(); g.save(); g.clip(); for (w = 0; w < 4; w++) line(g, [-40, -52 - w * 17, 40, -40 - w * 17], '#fff', 5); g.restore(); }
        }
        g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); oval(g, 5, -105, 8, 8, '#fff', INK, 3); break;
      case 'crown':
        g.beginPath(); g.moveTo(-34, -38); g.lineTo(-40, -74); g.lineTo(-18, -56); g.lineTo(0, -82); g.lineTo(18, -56); g.lineTo(40, -74); g.lineTo(34, -38); g.quadraticCurveTo(0, -30, -34, -38); g.closePath(); g.fillStyle = '#ffcf3f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); oval(g, 0, -47, 5, 6, c, INK, 2.5); oval(g, -20, -46, 4, 4, c, INK, 2.5); oval(g, 20, -46, 4, 4, c, INK, 2.5); break;
      default: // top hat of THE HOUSE
        box(g, -29, -102, 58, 60, 5, '#2b2f4a', INK, 4); box(g, -29, -60, 58, 12, 2, c, INK, 3); g.beginPath(); g.ellipse(0, -43, 50, 9, 0, 0, TAU); g.fillStyle = '#2b2f4a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); line(g, [-19, -96, -19, -66], 'rgba(255,255,255,.35)', 5);
    }
  }

  // How far the headgear reaches above the centre of the head (for placing a speech bubble).
  var TOPS = { headset: 66, cap: 68, beanie: 86, propeller: 82, bandana: 60, cowboy: 86, party: 116, cat: 82, crown: 86, tophat: 106 };
  function top(k) { return (k && TOPS[k.hat]) || 60; }

  // ---- the ghost ----
  // A cup of tea in the left hand; every few seconds it goes to the mouth.
  function teaCup(g, t) {
    var sip = Math.pow(Math.max(0, Math.sin(t * 1.3)), 6), x = -70 + 58 * sip, y = 6 + 10 * sip, i;
    line(g, [-41, 24, x + 4, y + 16], BLUE, 18); line(g, [-41, 24, x + 4, y + 16], '#e6f3ff', 9);
    for (i = 0; i < 3; i++) { var p = (t * 0.7 + i / 3) % 1; g.globalAlpha *= 1; oval(g, x + (i - 1) * 8 + Math.sin(t * 4 + i) * 3, y - 12 - p * 26, 3 + p * 4, 5 + p * 5, 'rgba(255,255,255,' + (0.8 * (1 - p)).toFixed(2) + ')'); }
    oval(g, x - 19, y + 6, 8, 7, null, INK, 4);
    g.beginPath(); g.moveTo(x - 18, y - 6); g.lineTo(x + 18, y - 6); g.quadraticCurveTo(x + 17, y + 17, x, y + 17); g.quadraticCurveTo(x - 17, y + 17, x - 18, y - 6); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
    oval(g, x, y - 6, 17, 4.5, '#a8642c', INK, 3); g.fillStyle = '#e8503a'; g.fillRect(x - 12, y + 3, 24, 4);
  }

  // o: { t, mood, look, gx, gy (gaze -1..1), alpha, tea }
  function ghost(g, x, y, s, o) {
    var t = o.t || 0, mood = o.mood || 'calm', gx = o.gx || 0, gy = o.gy || 0, i;
    var shake = mood === 'laugh' ? Math.sin(t * 34) * 2.5 : mood === 'angry' ? Math.sin(t * 60) * 1.6 : 0;
    var sy = mood === 'shock' ? 1.12 : mood === 'laugh' ? 1 + Math.sin(t * 17) * 0.04 : 1 + Math.sin(t * 3) * 0.02;
    g.save(); g.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    g.translate(x + shake * s, y + Math.sin(t * 2.6) * 5 * s); g.scale(s, s); g.rotate(Math.sin(t * 1.9) * 0.05 + (mood === 'smug' ? -0.07 : 0)); g.scale(2 - sy, sy);
    var body = g.createLinearGradient(-40, -50, 40, 60);
    if (mood === 'angry') { body.addColorStop(0, '#ffe9ee'); body.addColorStop(0.55, '#ffc3cf'); body.addColorStop(1, 'rgba(214,130,190,.75)'); }
    else { body.addColorStop(0, '#ffffff'); body.addColorStop(0.5, '#d8ecff'); body.addColorStop(1, 'rgba(120,180,255,.72)'); }
    g.beginPath(); g.moveTo(-43, 58); g.bezierCurveTo(-54, 0, -46, -54, 0, -54); g.bezierCurveTo(46, -54, 54, 0, 43, 58);
    for (i = 0; i < 4; i++) { var x1 = 43 - (i + 1) * 21.5; g.quadraticCurveTo(x1 + 10.75, 58 + 20 + Math.sin(t * 6 + i * 1.6) * 7, x1, 58 + (i < 3 ? Math.sin(t * 6 + i) * 3 : 0)); }
    g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 13; g.stroke();
    g.fillStyle = body; g.fill(); g.strokeStyle = BLUE; g.lineWidth = 5; g.stroke();
    oval(g, -25, -32, 7, 12, 'rgba(255,255,255,.85)', null, 0, 0.5);
    // stubby arms
    for (i = -1; i < 2; i += 2) {
      var up = mood === 'laugh' || mood === 'shock' || mood === 'cry' ? -20 - Math.sin(t * 20 + i) * 4 : mood === 'smug' ? 6 : Math.sin(t * 3 + i) * 3;
      g.beginPath(); g.moveTo(i * 45, 12); g.quadraticCurveTo(i * 66, 12 + up, i * 62, 22 + up); g.quadraticCurveTo(i * 55, 30 + up * 0.4, i * 45, 30); g.closePath();
      g.fillStyle = mood === 'angry' ? '#ffd5de' : '#e6f3ff'; g.fill(); g.strokeStyle = BLUE; g.lineWidth = 4.5; g.stroke();
    }
    var skin = mood === 'angry' ? '#ffd9e1' : '#e9f4ff';
    face(g, mood, t, gx, gy, skin);
    if (o.look && o.look.no) { g.fillStyle = BLUE; g.font = '900 17px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(('00' + o.look.no).slice(-3), 0, 45); }
    else if (o.look) { g.beginPath(); g.moveTo(0, 42); g.lineTo(-15, 34); g.lineTo(-15, 50); g.closePath(); g.moveTo(0, 42); g.lineTo(15, 34); g.lineTo(15, 50); g.closePath(); g.fillStyle = o.look.col; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
    if (o.look) hat(g, o.look, t);
    if (mood === 'angry') for (i = -1; i < 2; i += 2) { var p = (t * 1.6 + (i > 0 ? 0.5 : 0)) % 1; oval(g, i * (54 + p * 26), -34 - p * 22, 5 + p * 7, 5 + p * 6, 'rgba(255,255,255,' + (0.95 * (1 - p)) + ')'); }
    if (o.tea) teaCup(g, t);
    if (mood === 'shock') for (i = 0; i < 5; i++) { var a = -Math.PI * (0.18 + i * 0.16); line(g, [Math.cos(a) * 78, Math.sin(a) * 84 - 4, Math.cos(a) * 94, Math.sin(a) * 102 - 4], '#fff', 6); line(g, [Math.cos(a) * 78, Math.sin(a) * 84 - 4, Math.cos(a) * 94, Math.sin(a) * 102 - 4], BLUE, 3); }
    g.restore();
  }

  // ---- the player ----
  function hero(g, x, y, s, o) {
    var t = o.t || 0, mood = o.mood || 'calm', up = mood === 'cheer', i, hop = up ? -Math.abs(Math.sin(t * 7)) * 14 : 0;
    g.save(); g.globalAlpha = o.alpha === undefined ? 1 : o.alpha; g.translate(x, y + hop * s); g.scale(s, s); g.rotate(up ? Math.sin(t * 7) * 0.05 : mood === 'sad' ? 0.06 : 0);
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (i = -1; i < 2; i += 2) {
      var hx = up ? i * 62 : i * 54, hy = up ? -44 - Math.sin(t * 14 + i) * 6 : 84;
      line(g, [i * 34, 52, i * 56, up ? 14 : 66, hx, hy], '#fff', 26); line(g, [i * 34, 52, i * 56, up ? 14 : 66, hx, hy], INK, 20); line(g, [i * 34, 52, i * 56, up ? 14 : 66, hx, hy], '#ff7a00', 13); oval(g, hx, hy, 9, 9, '#ffdcb8', INK, 4);
    }
    g.beginPath(); g.moveTo(-40, 96); g.lineTo(-38, 52); g.quadraticCurveTo(-36, 34, 0, 34); g.quadraticCurveTo(36, 34, 38, 52); g.lineTo(40, 96); g.closePath();
    g.strokeStyle = '#fff'; g.lineWidth = 13; g.stroke(); g.fillStyle = '#ff7a00'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#fff'; g.font = '900 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.look && o.look.no ? ('00' + o.look.no).slice(-3) : 'YOU', 0, 72);
    oval(g, 0, -8, 45, 46, null, '#fff', 13); oval(g, 0, -8, 45, 46, '#ffdcb8', INK, 5); oval(g, -28, 8, 7, 5, 'rgba(255,120,110,.45)'); oval(g, 28, 8, 7, 5, 'rgba(255,120,110,.45)');
    face(g, mood, t, o.gx || 0, o.gy || 0, '#ffdcb8');
    if (o.look) hat(g, o.look, t);
    g.restore();
  }

  // ---- speech bubble ----
  // (x, y) = where the tail points, `up` = the bubble's centre is this far above, k = 0..1 pop-in,
  // side = -1 | 1: the bubble grows to that side, so that it stays clear of the headgear.
  function bubble(g, x, y, up, text, size, k, side, W) {
    if (!text) return;
    var f = '900 ' + size + 'px Arial', e = k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 9);
    g.save(); g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
    var w = g.measureText(text).width + size * 1.5, h = size * 1.95, cx = Math.max(w / 2 + 14, Math.min((W || 1600) - w / 2 - 14, x + (side || 0) * (w / 2 - size))), cy = y - up;
    g.translate(x, y); g.scale(Math.max(0.01, e), Math.max(0.01, e)); g.translate(-x, -y);
    var tx = Math.max(cx - w / 2 + 26, Math.min(cx + w / 2 - 26, x));
    g.lineJoin = 'round';
    function shape() {
      box(g, cx - w / 2, cy - h / 2, w, h, h * 0.42);
      g.moveTo(tx - 12, cy + h / 2 - 3); g.lineTo(x, y); g.lineTo(tx + 12, cy + h / 2 - 3);
    }
    shape(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); shape(); g.fillStyle = '#fff'; g.fill();
    g.fillStyle = INK; g.fillText(text, cx, cy + size * 0.06); g.restore();
  }

  HTA.GhostArt = { look: look, top: top, ghost: ghost, hero: hero, bubble: bubble, HATS: HATS };
  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.GhostArt;
})(typeof window !== 'undefined' ? window : globalThis);
