// Second screen: the most wanted, every trap left today with its catch, the best falls from the security camera, and the latest ones.
// Reads the same browser storage as the game. Needs a second window on the same machine, no network.
(function () {
  'use strict';
  var A = window.ART, S = window.STORE, T = window.LT, WHO = window.WHO, CCTV = window.CCTV, TV = window.TV, cv = document.getElementById('c'), c = cv.getContext('2d'), K = 1, W = 1600, H = 900, INK = A.INK, YE = A.YE, TEAL = A.TEAL, text = A.text;
  var s = S.load(), raw = '', hot = {}, t0 = performance.now(), ROWS = 8, PAGE = 6;   // PAGE: seconds per page of the list
  var side = { clip: null, at: 0, turn: 0, shown: [], hurry: false };   // the right half: pages of the list, and a clip after every second one
  function fit() { var d = document.documentElement, k = Math.min(d.clientWidth / W, d.clientHeight / H); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; K = Math.max(1, Math.min(2, k * (devicePixelRatio || 1))); cv.width = W * K; cv.height = H * K; }
  addEventListener('resize', fit); fit(); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function newest(d) { return d.clips.length ? d.clips[0].id : 0; }
  function read() {
    var n = S.load(), r = JSON.stringify(n), old = {}; if (r === raw) return; if (n.day !== s.day) side.shown = []; else if (raw && newest(n) > newest(s)) side.hurry = true; S.all(s).forEach(function (p) { old[p.n] = p.kills; });
    if (raw && n.day === s.day) S.all(n).forEach(function (p) { if (p.kills > (old[p.n] || 0)) hot[p.n] = performance.now(); }); raw = r; s = n;
  }
  addEventListener('storage', read); setInterval(read, 1000); read();
  function flash(p, now) { return p && hot[p.n] ? Math.max(0, 1 - (now - hot[p.n]) / 1600) : 0; }
  function look(n) { return WHO.look(n, S.dayNumber(s)); }
  function name(n) { return WHO.name(n, S.dayNumber(s)); }
  function head(n, x, y, k, face, t) { c.save(); c.beginPath(); c.rect(x - 34 * k, y - 62 * k, 68 * k, 74 * k); c.clip(); c.translate(x, y + 12 * k); c.scale(k, k); A.thief(c, look(n), { face: face, t: t }); c.restore(); }

  function wanted(now, t) {
    var d = S.wanted(s, 5), at = [[222, 398, 1.94], [510, 268, 1.02], [722, 268, 1.02], [510, 530, 1.02], [722, 530, 1.02]];
    at.forEach(function (a, i) {
      var p = d[i], b = flash(p, now); c.save(); c.translate(a[0], a[1]); c.rotate(i % 2 ? .02 : -.024); c.scale(a[2] * (1 + b * .12), a[2] * (1 + b * .12));
      if (p) A.poster(c, { look: look(p.n), name: name(p.n), k: p.k, got: A.cash(T.reward(p)), face: b > 0 || !i ? 'laugh' : 'smug' }, t);
      else { c.fillStyle = 'rgba(20,10,50,.3)'; c.fillRect(-88, -118, 176, 236); c.lineWidth = 3; c.setLineDash([10, 9]); c.strokeStyle = 'rgba(255,255,255,.26)'; c.strokeRect(-88, -118, 176, 236); c.setLineDash([]); text(c, 'YOU?', 0, 4, 48, 'rgba(255,255,255,.3)'); }
      c.restore(); if (p) { A.dot(c, a[0] - 88 * a[2] - 4, a[1] - 118 * a[2] - 4, i ? 24 : 38, INK); text(c, String(i + 1), a[0] - 88 * a[2] - 4, a[1] - 118 * a[2] - 2, i ? 28 : 44, YE); }
    });
  }
  // The busiest traps first: all that still stand, and the best of those that are gone. Never more than three pages, so whoever comes back sees their own soon.
  function list(now, t, turn) {
    function busy(p, o) { return o.kills - p.kills || o.n - p.n; } var here = s.room.filter(function (p) { return p.n > 0; }), a = here.concat(s.gone.slice().sort(busy).slice(0, ROWS * 3 - here.length)).sort(busy), pages = Math.max(1, Math.ceil(a.length / ROWS)), page = turn % pages, out = T.makeRoom(s.room).leaving, x = 852, y = 192;
    c.fillStyle = 'rgba(16,8,40,.5)'; A.rr(c, 836, 124, 740, 658, 22); c.fill(); text(c, 'HOW MANY DID YOURS CATCH?', 862, 150, 30, YE, { al: 'left', max: 560 }); if (pages > 1) text(c, (page + 1) + ' / ' + pages, 1552, 150, 24, '#cbbef0', { al: 'right' }); if (a.length) [['WANTED', 360], ['REWARD', 494], ['REAL THIEVES', 632]].forEach(function (h) { text(c, h[0], x + h[1], 177, 17, '#a294d0'); });
    if (!a.length) {   // an early morning: the staff walks by, so the screen is never a still picture
      text(c, 'NO TRAPS YET.', 1206, 330, 52, '#fff'); text(c, 'BE THE FIRST TO LEAVE ONE.', 1206, 394, 32, '#cbbef0'); var g = 1 + Math.floor(t / 6) % 8, u = t % 6 / 6, gx = 800 + u * 820; c.save(); c.beginPath(); c.rect(840, 420, 732, 330); c.clip();
      A.trap(c, { k: 'spinner', x: 1206, y: 590 }, t * 60, { t: t, k: look(-1 - g % 8), lx: Math.sign(gx - 1206), ly: 0 }); c.translate(gx, 690 - Math.abs(Math.sin(t * 11)) * 12); c.rotate(Math.sin(t * 11) * .07); A.thief(c, look(-g), { face: Math.abs(gx - 1206) < 130 ? 'panic' : 'ok', mv: true, ph: t * 17, t: t, lx: 1, ly: 0 }); c.restore();
    }
    a.slice(page * ROWS, page * ROWS + ROWS).forEach(function (p, i) {
      var rank = S.rank(s, p.n)[0], more = p.kills, yy = y + i * 73, b = flash(p, now), in_ = here.indexOf(p) >= 0, next = in_ && out && out.n === p.n; c.fillStyle = b > 0 ? 'rgba(255,212,71,' + (.15 + b * .5) + ')' : i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.09)'; A.rr(c, x, yy, 708, 66, 14); c.fill();
      c.globalAlpha = in_ ? 1 : .62; head(p.n, x + 38, yy + 46, .86, b > 0 ? 'laugh' : in_ ? 'smug' : 'sad', t); text(c, name(p.n), x + 78, yy + 24, 26, '#fff', { al: 'left', max: 222 });
      text(c, T.KINDS[p.k].name + (next ? ', NEXT TO GO' : in_ ? ', STILL THERE' : ', GONE'), x + 78, yy + 49, 18, next ? '#ff9b9b' : in_ ? TEAL : '#a294d0', { al: 'left', max: 224 });
      text(c, rank ? 'NO. ' + rank : 'NO LOOT', x + 360, yy + 35, rank ? 26 : 20, rank === 1 ? YE : rank ? '#fff' : '#ff9b9b', { max: 104 }); text(c, rank ? A.cash(T.reward(p)) : '-', x + 494, yy + 35, 30, rank ? YE : '#8f80c0', { max: 128 }); text(c, more ? '+' + more : in_ ? 'NOT YET' : '0', x + 632, yy + 35, more ? 38 : 20, more ? TEAL : '#8f80c0', { max: 130 }); c.globalAlpha = 1;
    });
  }
  // What the security camera saw: the fall, who it was, whose trap it was, and one dry line.
  function camera(t) {
    var p = side.clip, b = { x: 852, y: 182, w: 708, h: 398 }, z; c.fillStyle = 'rgba(16,8,40,.5)'; A.rr(c, 836, 124, 740, 658, 22); c.fill();
    text(c, 'CAUGHT ON CAMERA', 862, 152, 30, YE, { al: 'left', max: 420 }); text(c, "TODAY'S BEST FALLS", 1552, 152, 22, '#cbbef0', { al: 'right', max: 280 });
    z = TV.draw(c, p, t - side.at, b, { look: look, name: name }, t, K); head(p.v, 898, 668, 1.1, z.fell ? 'dizzy' : 'ok', t); text(c, name(p.v), 950, 622, 34, '#fff', { al: 'left', max: 600 });
    if (z.fell) text(c, TV.DID[p.traps[0].k] + ' ' + TV.whose(p, name), 950, 660, 23, TEAL, { al: 'left', max: 600 }); c.save(); c.globalAlpha = z.line; text(c, CCTV.caption(p), 1206, 732, 46, YE, { max: 690 }); c.restore();
  }
  function right(now, t) {
    if (side.clip && t - side.at > TV.length(side.clip)) { side.clip = null; side.at = t; }
    if (!side.clip && s.clips.length && (side.hurry || t - side.at > PAGE && side.turn % 2)) { side.clip = CCTV.next(s.clips, side.shown); side.shown = side.shown.filter(function (id) { return id !== side.clip.id; }).concat([side.clip.id]).slice(-40); if (!side.hurry) side.turn++; side.at = t; side.hurry = false; }
    if (side.clip) return camera(t); if (t - side.at > PAGE) { side.turn++; side.at = t; } list(now, t, side.turn);
  }
  function justNow(t) {
    text(c, 'THIEVES ' + s.plays + '     FALLS ' + s.falls, 420, 766, 26, '#cbbef0', { max: 760 }); if (!s.last) return; var z = s.last, got = z.w.some(Boolean), mine = T.NIGHTS.filter(function (n, i) { return z.w[i]; }).map(function (n) { return n.loot; });
    c.save(); c.translate(88, 706); c.scale(.8, .8); A.thief(c, look(z.n), { face: got ? 'smug' : 'sad', t: t, hold: mine[Math.floor(t / 2) % 3 % Math.max(1, mine.length)] || null }); c.restore();
    text(c, 'JUST NOW: ' + name(z.n), 148, 690, 28, '#fff', { al: 'left', max: 640 }); text(c, 'STOLE ' + mine.length + ' OF 3, CAUGHT ' + z.t + ', ' + z.s + (z.s === 1 ? ' STAR' : ' STARS') + (z.rank && z.rank[0] ? ', ' + A.cash(z.cash) + ', NO. ' + z.rank[0] + ' OF ' + z.rank[1] : ''), 148, 726, 28, got ? TEAL : '#ff9b9b', { al: 'left', max: 640 });
  }
  function ticker(t) {
    c.fillStyle = INK; c.fillRect(0, 800, W, 100); var f = s.feed.slice().reverse(), m = f.length ? f[Math.floor(t / 4) % f.length] : null;
    if (!m) { text(c, 'NOBODY HAS FALLEN YET. GO ON, TRY IT.', 800, 852, 38, '#fff', { max: 1500 }); return; }
    head(m.v, 76, 872, .95, 'dizzy', t); text(c, name(m.v) + '  ' + TV.DID[m.k] + '  ' + name(m.n), 140, 852, 38, '#fff', { al: 'left', max: 1420 });
  }
  function frame(now) {
    var t = (now - t0) / 1000, i, g; c.setTransform(K, 0, 0, K, 0, 0); g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1e57'); g.addColorStop(1, '#54418f'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.028)'; for (i = 0; i < 20; i++) c.fillRect(i * 80, 0, 40, 800);
    c.save(); c.translate(S.demo ? 560 : 800, 62); c.rotate(-.01); text(c, 'MOST WANTED TODAY', 0, 0, 80, YE, { out: 24, max: 1000 }); c.restore(); if (S.demo) text(c, 'SAMPLE DAY, SIMULATED VISITORS', 1560, 62, 24, '#ff9b9b', { al: 'right', max: 470 });
    wanted(now, t); right(now, t); justNow(t); ticker(t); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
