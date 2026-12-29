// The press photographer. Notes who is on a photo and where, so that a phone can draw the same photo again from a few letters
// (js/ticket.js), and puts the code to scan next to the front page (js/qr.js). take.html is the page the phone opens.
(function () {
  'use strict';
  var A = window.ART, T = window.TO, N = window.NEWS, STORE = window.STORE, W = 560, H = 350, MOST = 10, TURN = 2 * Math.PI;   // W, H: the photo. MOST: figures that are noted, more would make the code too fine to scan
  var KIND = ['hungry', 'sleepy', 'showoff', 'angry', 'scared', 'guard', 'bowler', 'coach', 'dog', 'ball', 'donut', 'star', 'bond'];   // the order is what a printed code says: only ever add at the end
  var FACE = ['ok', 'happy', 'joy', 'pose', 'dizzy', 'sleep', 'gawk', 'flee', 'yell', 'aim', 'charge', 'eat', 'palm', 'empty'], DOG = ['sit', 'go', 'back', 'hide'];
  var BALL = 30, STAR = 13, BOND = 60;   // what counts as size one

  // ---------- on the big screen: runs `draw` and notes everybody who is painted on c meanwhile
  function watch(c, draw) {
    var cast = [], old = {}, hooks = {
      guy: function (c, kind, s) { put(kind, kind === 'bowler' && s.empty ? 13 : FACE.indexOf(s.face || 'ok'), 0, 0, { run: s.mv, ph: (s.ph || 0) / TURN }); },
      dog: function (c, x, y, s) { put('dog', DOG.indexOf(s.st) + (s.cloth ? 4 : 0), x, y, { back: s.dir === -1, run: s.st === 'go', ph: s.t * 22 / TURN }); },
      ball: function (c, x, y, r, rot) { put('ball', 0, x, y, { size: r / BALL, rot: rot || 0 }); },
      donut: function (c, x, y, k) { put('donut', 0, x, y, { size: k }); },
      star: function (c, x, y, r) { if (r > 4) put('star', 0, x, y, { size: r / STAR }); },
      bond: function (c, x1, y1, x2, y2) { put('bond', 0, (x1 + x2) / 2, (y1 + y2) / 2, { size: Math.hypot(x2 - x1, y2 - y1) / BOND, rot: Math.atan2(y2 - y1, x2 - x1) }); }
    };
    function put(kind, face, x, y, o) {
      var m = c.getTransform(), k = KIND.indexOf(kind), mirror = m.a * m.d - m.b * m.c < 0, px = m.a * x + m.c * y + m.e, py = m.b * x + m.d * y + m.f; if (k < 0 || c.globalAlpha < .4 || px < -50 || px > W + 50 || py < -60 || py > H + 60) return;
      cast.push({ k: k, f: Math.max(0, face), x: px, y: py, rot: (mirror ? Math.atan2(-m.b, -m.a) : Math.atan2(m.b, m.a)) + (o.rot || 0), size: Math.hypot(m.a, m.b) * (o.size || 1), flip: mirror !== !!o.back, run: !!o.run, ph: Math.max(0, (o.ph || 0) % 1) });
    }
    Object.keys(hooks).forEach(function (n) { old[n] = A[n]; A[n] = function () { hooks[n].apply(null, arguments); return old[n].apply(A, arguments); }; });
    try { draw(); } finally { Object.keys(old).forEach(function (n) { A[n] = old[n]; }); }
    // Too many: the ones in the middle stay, bands and sparks go first. Whoever is painted first is still painted first.
    function far(o) { return Math.hypot(o.x - W / 2, o.y - H / 2) + (KIND[o.k] === 'star' ? 600 : KIND[o.k] === 'bond' ? 250 : 0); }
    var stay = cast.slice().sort(function (a, b) { return far(a) - far(b); }).slice(0, MOST); return cast.filter(function (o) { return stay.indexOf(o) >= 0; });
  }
  // d: the front page as ART.paper() wants it, story: its entry in NEWS.STORIES, note: what was noted when the photo was taken
  function ticket(d, story, note, now) {
    var t = now || new Date(); note = note || { view: { x: 0, y: 120, z: 1 }, cast: [] };
    return window.TICKET.pack({ date: { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }, who: STORE.code(d.n), score: d.score, home: d.home, total: d.total, story: N.STORIES.indexOf(story), rank: d.rank, of: d.of, top: d.top.slice(0, 5).map(function (r) { return { who: STORE.code(r.n), score: r.s }; }), view: note.view, lane: note.lane || null, leash: note.leash || null, cast: note.cast });
  }

  // ---------- on the phone
  function figure(c, o, z) {
    var kind = KIND[o.k], up = Math.cos(o.rot) > .9, face = FACE[o.f] || 'ok', k = o.size; if (!kind) return; c.save(); c.translate(o.x, o.y);
    if (kind === 'ball') A.ball(c, 0, 0, k * BALL, o.rot); else if (kind === 'donut') A.donut(c, 0, 0, k); else if (kind === 'star') A.star(c, 0, 0, k * STAR, A.YELLOW, o.rot);
    else if (kind === 'bond') { c.rotate(o.rot); c.scale(z, z); k *= BOND / z / 2; A.bond(c, -k, 0, k, 0, A.GREEN, 9); }
    else {
      if (up) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 41 * k, 30 * k, 9 * k, 0, 0, 7); c.fill(); }
      if (kind === 'dog') { c.scale(k, k); A.dog(c, 0, 0, { st: DOG[o.f % 4], dir: o.flip ? -1 : 1, t: o.ph * TURN / 22, cloth: o.f > 3 }); }
      else { c.rotate(o.rot); c.scale(o.flip ? -k : k, k); A.guy(c, kind, { face: face === 'empty' ? 'ok' : face, empty: face === 'empty', mv: o.run, ph: o.ph * TURN, t: .4, look: o.k < 5 ? 4 : -4 }); if (face === 'dizzy') A.dizzyStars(c, .4, -58); }
    }
    c.restore();
  }
  // The same photo again, twice as sharp.
  function shoot(d) {
    if (!d.cast.length) return null; var p = document.createElement('canvas'), z = d.view.z, dog = d.cast.filter(function (o) { return KIND[o.k] === 'dog'; })[0], c; p.width = W * 2; p.height = H * 2; c = p.getContext('2d'); c.scale(2, 2);
    c.save(); c.scale(z, z); c.translate(-d.view.x, -d.view.y); A.field(c, 1); if (d.lane) A.alley(c, d.lane.x, d.lane.y, T.ALLEY, 1); A.crowd(c, 1, 1); if (d.leash) A.leash(c, d.leash.x, d.leash.y, d.leash.r, 0, dog ? { x: d.view.x + dog.x / z, y: d.view.y + dog.y / z } : d.leash); c.restore();
    d.cast.forEach(function (o) { figure(c, o, z); }); return p;
  }
  var MONTHS = 'JANUARY FEBRUARY MARCH APRIL MAY JUNE JULY AUGUST SEPTEMBER OCTOBER NOVEMBER DECEMBER'.split(' ');
  // The front page behind such a text, or null if it is none.
  function page(s) {
    var d = window.TICKET.unpack(s), story = d && N.STORIES[d.story]; if (!story || !d.total) return null;
    return { n: d.who, name: STORE.called(d.who), called: STORE.called, date: d.date.d + ' ' + MONTHS[d.date.m - 1] + ' ' + d.date.y, score: d.score, home: d.home, total: d.total, head: story.head, cap: story.cap, quote: N.quote(d.home, d.total), stars: N.stars(d.score), photo: shoot(d), rank: d.rank, of: d.of,
      top: d.top.map(function (r) { return { n: r.who, s: r.score }; }), me: d.top.findIndex(function (r) { return r.who === d.who && r.score === d.score; }) };
  }

  // ---------- the code
  // Where a phone finds take.html. On a machine that only opens the files there is no such place, then there is no code either:
  // <meta name="site"> can name the public address for a booth without a server. ?site= is for trying it out at home.
  function site() {
    var l = window.location, home = l.protocol === 'file:' || /^(localhost|127\.|\[::1\])/.test(l.host || ''), m = document.querySelector && document.querySelector('meta[name="site"]'), s = home && new URLSearchParams(l.search).get('site') || m && m.content || (!home && /^https?:$/.test(l.protocol || '') ? l.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') : '');
    return /^https?:\/\//.test(s) ? s.replace(/\/*$/, '/') : '';
  }
  // Painted once per text and size, in the middle of the square x, y, size. Every module is a whole number of pixels, or phones have a
  // hard time with it. Whoever calls it leaves white around it: at least 0.075 x size on every side, that is four modules.
  var kept = {};
  function code(c, text, x, y, size, K) {
    var key = text + '|' + size + '|' + K, o = kept[key], q, n, m, i, g; if (!o) {
      q = window.QR.encode(text, { level: 'M' }); n = q.size; m = Math.max(1, Math.floor(size * K / n)); o = document.createElement('canvas'); o.width = o.height = n * m; g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n * m, n * m); g.fillStyle = '#000';
      for (i = 0; i < q.modules.length; i++) if (q.modules[i]) g.fillRect(i % n * m, Math.floor(i / n) * m, m, m); kept = {}; kept[key] = o;
    }
    m = o.width / K; c.drawImage(o, Math.round((x + (size - m) / 2) * K) / K, Math.round((y + (size - m) / 2) * K) / K, m, m);
  }
  window.PRESS = { W: W, H: H, watch: watch, ticket: ticket, page: page, site: site, code: code };
})();
