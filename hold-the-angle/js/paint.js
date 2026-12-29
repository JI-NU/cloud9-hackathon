// Canvas painter: targets, crosshairs, the ghost and the effects, on top of the stage sets of
// scenery.js. Draws from the duel's state; never changes it. Effects live in fixed-size pools.
(function (root) {
  var HTA = root.HTA = root.HTA || {};
  var Site = HTA.Site, Art = HTA.GhostArt, W = Site.W, H = Site.H, FLOOR = Site.FLOOR, R = Site.HEAD_R, TAU = Math.PI * 2;
  var C = { ink: '#1d2745', ink2: '#2b4a73', you: '#ff7a00', ghost: '#2a7de1', enemy: '#e8503a', enemyDark: '#a93325', mate: '#12a184', paper: '#ffffff', grey: '#7d8ca3' };

  function pool(n) { var a = []; for (var i = 0; i < n; i++) a.push({ on: false }); a.next = 0; return a; }
  function take(p) { var o = p[p.next]; p.next = (p.next + 1) % p.length; o.on = true; o.age = 0; return o; }

  function create(canvas) {
    var g = canvas.getContext('2d'), scale = 1, scenery = HTA.Scenery.create();
    var pops = pool(14), bits = pool(150), rings = pool(16), folds = pool(6), trail = [], trailN = 10;
    for (var i = 0; i < trailN; i++) trail.push({ x: 800, y: 450 });
    var flash = 0, flashCol = '#fff', shake = 0, punch = { x: 0, y: 0, k: 0 }, call = { on: false, age: 0, text: '', col: C.you };
    var buddy = { x: 800, y: 300, tx: 800, ty: 300, alpha: 1, side: 1 };

    var P = {};
    P.resize = function (cssScale) {
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      scale = Math.max(0.25, cssScale * dpr);
      var w = Math.round(W * scale), h = Math.round(H * scale);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      scenery.resize(scale);
    };
    P.clear = function () { [pops, bits, rings, folds].forEach(function (p) { for (var i = 0; i < p.length; i++) p[i].on = false; }); flash = 0; shake = 0; punch.k = 0; call.on = false; };
    P.setStage = function (i, now) { scenery.set(i, now); };

    // ---- effects (ages are in ticks; P.tick() advances them) ----
    P.pop = function (text, x, y, col, big) {   // stays on the screen as a whole; how wide a word is depends on the fonts of the computer
      var o = take(pops), size = o.size = big ? 56 : 34; g.font = '900 ' + size + 'px Arial'; var half = (g.measureText(text).width / 2 + size * 0.15 + 4) * 1.2 + 14;
      o.text = text; o.x = Math.max(half, Math.min(W - half, x)); o.y = y; o.col = col;
    };
    P.burst = function (x, y, col, n) {
      for (var i = 0; i < n; i++) { var o = take(bits), a = (i / n) * TAU + (i % 3) * 0.7, v = 4 + (i * 37 % 9); o.x = x; o.y = y; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v - 4; o.col = i % 3 === 0 ? '#fff' : i % 3 === 1 ? col : '#ffb199'; o.rot = a; o.spin = 0.12 + (i % 5) * 0.06; o.size = 8 + (i % 5) * 3; }
    };
    P.ring = function (x, y, col, kind) { var o = take(rings); o.x = x; o.y = y; o.col = col; o.kind = kind || 'ring'; };
    P.fold = function (x, y, kind, v) { var o = take(folds); o.x = x; o.y = y; o.kind = kind; o.v = v || 0; };
    P.flash = function (col, amount) { flash = amount; flashCol = col; };
    P.shake = function (n) { shake = n; };
    P.punch = function (x, y) { punch.x = x; punch.y = y; punch.k = 1; };
    P.callout = function (text, col) { call.on = true; call.age = 0; call.text = text; call.col = col; };
    P.tick = function () {
      var i, o;
      for (i = 0; i < pops.length; i++) { o = pops[i]; if (o.on && ++o.age > 48) o.on = false; }
      for (i = 0; i < bits.length; i++) { o = bits[i]; if (o.on) { o.age++; o.vx *= 0.965; o.vy = Math.min(5.5, o.vy + 0.42); o.x += o.vx + Math.sin(o.age * 0.22 + i) * 0.9; o.y += o.vy; o.rot += o.spin; if (o.age > 62) o.on = false; } }
      for (i = 0; i < rings.length; i++) { o = rings[i]; if (o.on && ++o.age > (o.kind === 'held' ? 30 : 22)) o.on = false; }
      for (i = 0; i < folds.length; i++) { o = folds[i]; if (o.on && ++o.age > 34) o.on = false; }
      if (call.on && ++call.age > 78) call.on = false;
      if (punch.k > 0) punch.k = Math.max(0, punch.k - 0.09);
      if (flash > 0) flash = Math.max(0, flash - 0.06);
      if (shake > 0) shake--;
      scenery.tick();
    };
    // Once per duel tick: the trail of the ghost's crosshair, and where the ghost itself floats.
    // It stands on the cover side of the target, so it never hides what has to be shot.
    P.follow = function (d) {
      var gh = d.ghost, c = d.cur;
      trail.push(trail.shift()); trail[trailN - 1].x = gh.x; trail[trailN - 1].y = gh.y;
      if (d.phase === 'banner' || !c) { if (d.phase === 'banner') { buddy.tx = 800; buddy.ty = 292; buddy.side = 1; } }
      else {
        var sp = Site.spots[c.slot.spot], dir = sp.dir;
        if (sp.id === 'window') { buddy.tx = 1318; buddy.ty = 330; buddy.side = -1; }
        else if (sp.id === 'crate') { buddy.tx = 1246; buddy.ty = 560; buddy.side = 1; }
        else if (c.slot.kind === 'swing') { buddy.tx = gh.x - dir * 60; buddy.ty = 304; buddy.side = -dir; }
        else { buddy.tx = sp.x - dir * 126; buddy.ty = sp.y + 12; buddy.side = -dir; }
      }
      buddy.x += (buddy.tx - buddy.x) * 0.13; buddy.y += (buddy.ty - buddy.y) * 0.13;
    };
    P.placeBuddy = function (x, y) { buddy.x = buddy.tx = x; buddy.y = buddy.ty = y; };

    // ---- figures: original paper cut-outs with a white rim ----
    function rim(path, fill, line, lw, dash) {
      g.lineJoin = 'round'; path(); g.strokeStyle = '#fff'; g.lineWidth = lw + 9; g.stroke(); g.fillStyle = fill; g.fill();
      g.strokeStyle = line; g.lineWidth = lw; if (dash) g.setLineDash([15, 9]); g.stroke(); g.setLineDash([]);
    }
    function figure(x, y, kind, withBody, foot, v, gaze, stride) {   // stride: how far the legs of a runner have come, one step is PI, below 0 he runs to the left
      var mate = kind === 'friendly', f;
      function bodyPath() { g.beginPath(); g.moveTo(x - 36, foot); g.lineTo(x - 36, y + R + 26); g.quadraticCurveTo(x - 36, y + R - 4, x, y + R - 4); g.quadraticCurveTo(x + 36, y + R - 4, x + 36, y + R + 26); g.lineTo(x + 36, foot); g.closePath(); }
      if (withBody && !mate) {
        var belt = Math.min(foot - 6, y + R + 82);
        if (foot - belt > 14) for (var l = -1; l < 2; l += 2) {
          var a = stride == null ? 0 : stride + (l < 0 ? Math.PI : 0), lx = x + (stride == null ? 0 : Math.sin(a) * 12), ly = foot - (stride == null ? 0 : Math.max(0, Math.cos(a)) * 20);
          rim(function () { g.beginPath(); g.moveTo(x + l * 3, belt - 8); g.lineTo(x + l * 33, belt - 8); g.lineTo(lx + l * 32, ly); g.lineTo(lx + l * 5, ly); g.closePath(); }, l < 0 ? '#4b4470' : '#393359', C.ink, 5);
          if (foot - belt > 40) { g.fillStyle = '#20263f'; g.beginPath(); g.moveTo(lx + l * 5, ly - 22); g.lineTo(lx + l * 32, ly - 22); g.lineTo(lx + l * 34, ly); g.lineTo(lx + l * 5, ly); g.closePath(); g.fill(); }
        }
        f = g.createLinearGradient(x - 36, 0, x + 36, 0); f.addColorStop(0, '#e0583f'); f.addColorStop(0.5, '#cb4531'); f.addColorStop(0.51, '#b13828'); f.addColorStop(1, '#962c20');
        rim(function () { g.beginPath(); g.moveTo(x - 35, belt); g.lineTo(x - 37, y + R + 24); g.quadraticCurveTo(x - 36, y + R - 6, x, y + R - 6); g.quadraticCurveTo(x + 36, y + R - 6, x + 37, y + R + 24); g.lineTo(x + 35, belt); g.closePath(); }, f, C.ink, 5);
        for (l = -1; l < 2; l += 2) { g.strokeStyle = 'rgba(29,39,69,.7)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + l * 21, y + R + 24); g.lineTo(x + l * 21, Math.min(belt - 14, y + R + 58)); g.stroke(); if (belt - y - R > 60) { g.beginPath(); g.arc(x + l * 28, belt - 12, 9, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); } }
        g.fillStyle = '#ffd25e'; g.beginPath(); g.moveTo(x, y + R + 12); g.lineTo(x + 11, y + R + 26); g.lineTo(x, y + R + 40); g.lineTo(x - 11, y + R + 26); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke();
        g.fillStyle = C.ink; g.fillRect(x - 35, belt - 5, 70, 9); g.fillStyle = '#ffd25e'; g.fillRect(x - 8, belt - 8, 16, 14);
      }
      if (withBody && mate) {
        rim(bodyPath, 'rgba(226,252,243,.94)', C.mate, 7, true);
        g.strokeStyle = C.mate; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 17, y + R + 52); g.lineTo(x - 4, y + R + 66); g.lineTo(x + 19, y + R + 36); g.stroke();
      }
      function head() { g.beginPath(); g.arc(x, y, R - 1, 0, TAU); }
      if (mate) {
        rim(head, 'rgba(226,252,243,.96)', C.mate, 7, true);
        g.fillStyle = C.mate; g.beginPath(); g.arc(x - 11, y - 5, 4.5, 0, TAU); g.arc(x + 11, y - 5, 4.5, 0, TAU); g.fill();
        g.strokeStyle = C.mate; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + 2, 13, 0.35, Math.PI - 0.35); g.stroke();
        return;
      }
      // crest: one of four, behind the head
      g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = 5; g.fillStyle = v === 1 ? '#ffd25e' : '#c23f2e';
      if (v === 1) { g.beginPath(); g.moveTo(x, y - R); g.lineTo(x + 3, y - R - 15); g.stroke(); g.beginPath(); g.arc(x + 4, y - R - 19, 7, 0, TAU); g.fill(); g.stroke(); }
      else if (v === 2) { for (var s = -1; s < 2; s += 2) { g.beginPath(); g.moveTo(x + s * 13, y - R + 5); g.quadraticCurveTo(x + s * 20, y - R - 19, x + s * 33, y - R - 12); g.quadraticCurveTo(x + s * 32, y - R + 6, x + s * 25, y - R + 14); g.closePath(); g.fill(); g.stroke(); } }
      else if (v === 3) { g.beginPath(); g.moveTo(x - 21, y - R + 9); g.lineTo(x - 17, y - R - 11); g.lineTo(x - 7, y - R); g.lineTo(x, y - R - 18); g.lineTo(x + 7, y - R); g.lineTo(x + 17, y - R - 11); g.lineTo(x + 21, y - R + 9); g.closePath(); g.fill(); g.stroke(); }
      else { g.beginPath(); g.moveTo(x - 11, y - R + 5); g.lineTo(x, y - R - 18); g.lineTo(x + 11, y - R + 5); g.closePath(); g.fill(); g.stroke(); }
      f = g.createRadialGradient(x - 12, y - 14, 4, x, y, R + 4); f.addColorStop(0, '#ff9a80'); f.addColorStop(0.45, '#ee5a42'); f.addColorStop(1, '#b93a29'); rim(head, f, C.ink, 5);
      g.save(); head(); g.clip(); g.fillStyle = '#20263f'; g.beginPath(); g.moveTo(x - R, y - 12); g.quadraticCurveTo(x, y - 5, x + R, y - 12); g.lineTo(x + R, y + 9); g.quadraticCurveTo(x, y + 15, x - R, y + 9); g.closePath(); g.fill(); g.restore();
      var ex = gaze ? gaze[0] * 5 : 0, ey = gaze ? gaze[1] * 3 : 0;
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 20 + ex, y - 5 + ey); g.lineTo(x - 5 + ex, y + ey); g.lineTo(x - 7 + ex, y + 6 + ey); g.lineTo(x - 18 + ex, y + 5 + ey); g.closePath(); g.moveTo(x + 20 + ex, y - 5 + ey); g.lineTo(x + 5 + ex, y + ey); g.lineTo(x + 7 + ex, y + 6 + ey); g.lineTo(x + 18 + ex, y + 5 + ey); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, R - 9, Math.PI * 1.14, Math.PI * 1.42); g.stroke();
    }
    function target(v, st) {
      var s = v.slot, sp = Site.spots[s.spot], h = v.head, demo = st.demo;
      if (v.ta < 0 || v.ta >= s.expose) return;
      if (s.kind !== 'friendly' && (v.hit || (demo && v.ghostHit && v.ghostHit !== 'wild'))) return;
      if (s.kind === 'swing') { g.lineCap = 'round'; for (var i = 0; i < 4; i++) { var lx = h.x - sp.dir * (62 + (i % 2) * 14), ly = h.y - 14 + i * 46; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx - sp.dir * (38 + (i * 17) % 30), ly); g.stroke(); } }
      var aim = st.cursor ? [Math.max(-1, Math.min(1, (st.cursor.x - h.x) / 160)), Math.max(-1, Math.min(1, (st.cursor.y - h.y) / 160))] : null;
      if (s.kind === 'swing') figure(h.x, h.y, s.kind, true, FLOOR - 5, s.index % 4, aim, Math.PI * sp.dir * v.ta / Site.stepEvery(s));   // in step with the footsteps one has heard; his feet stay hidden behind the crate
      else figure(h.x, h.y, s.kind, sp.body, FLOOR + 5, s.index % 4, aim);
      if (s.kind === 'friendly' && v.hit) { g.strokeStyle = '#fff'; g.lineWidth = 20; g.lineCap = 'round'; for (var k = 0; k < 2; k++) { g.beginPath(); g.moveTo(h.x - 26, h.y - 26); g.lineTo(h.x + 26, h.y + 26); g.moveTo(h.x + 26, h.y - 26); g.lineTo(h.x - 26, h.y + 26); g.stroke(); g.strokeStyle = C.enemy; g.lineWidth = 12; } }
    }
    // A hit target tears in two along a ragged line.
    function foldFx() {
      for (var i = 0; i < folds.length; i++) {
        var o = folds[i]; if (!o.on) continue;
        var k = o.age / 34;
        for (var side = -1; side < 2; side += 2) {
          g.save(); g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; g.translate(o.x + side * (10 + k * 96), o.y - 60 * k + 250 * k * k); g.rotate(side * k * 1.5);
          g.beginPath(); g.moveTo(side * 70, -80); for (var y = -80, z = 0; y <= 150; y += 16, z++) g.lineTo(z % 2 ? 7 : -7, y); g.lineTo(side * 70, 150); g.closePath(); g.clip();
          figure(0, 0, o.kind, true, 128, o.v, null); g.restore();
        }
      }
    }

    // ---- cue: footsteps behind the cover ----
    function cue(v, time) {
      var s = v.slot, sp = Site.spots[s.spot];
      if (v.ta >= 0) return;
      var every = Site.stepEvery(s), ph = (-v.ta % every) / every, x = Site.stepX(s, -Math.ceil(-v.ta / every) * every), y = sp.id === 'window' ? 392 : sp.id === 'crate' ? 650 : FLOOR;
      g.lineCap = 'round';
      for (var i = 0; i < 2; i++) {
        var k = (1 - ph + i * 0.5) % 1;
        for (var q = 0; q < 2; q++) { g.strokeStyle = q ? 'rgba(232,80,58,' + (1 - k) + ')' : 'rgba(255,255,255,' + (0.9 * (1 - k)) + ')'; g.lineWidth = (q ? 7 : 13) - 4 * k; g.beginPath(); g.ellipse(x, y, 26 + k * 70, 8 + k * 20, 0, Math.PI, 2 * Math.PI); g.stroke(); }
      }
      // A "!" badge on the cover with an arrow to the side they will come from. Its height is
      // fixed: the cue tells where, never how high.
      var up = sp.dir === 0, bx = up ? sp.x : sp.edge - sp.dir * 30, by = (sp.id === 'window' ? 440 : sp.id === 'crate' ? 705 : 400);
      var bob = Math.sin(time * 9) * 4, ax = up ? 0 : sp.dir, ay = up ? -1 : 0;
      var tx = bx + ax * (42 + bob), ty = by + ay * (42 + bob);
      function badge() { g.beginPath(); g.arc(bx, by, 22, 0, TAU); }
      function arrow() { g.beginPath(); g.moveTo(tx + ax * 18, ty + ay * 18); g.lineTo(tx - ay * 15 - ax * 4, ty - ax * 15 - ay * 4); g.lineTo(tx + ay * 15 - ax * 4, ty + ax * 15 - ay * 4); g.closePath(); }
      if (s.kind === 'swing') { tx += ax * 19; rim(arrow, C.enemy, C.ink, 4); tx -= ax * 19; }   // two arrows: he will run
      rim(arrow, C.enemy, C.ink, 4); rim(badge, C.enemy, C.ink, 4);
      g.fillStyle = '#fff'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', bx, by + 2);
    }
    function label(text, x, y, size, col, extra) {
      g.font = '900 ' + size + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.strokeStyle = C.ink; g.lineWidth = size * 0.3 + 7 + (extra || 0); g.strokeText(text, x, y); g.strokeStyle = '#fff'; g.lineWidth = size * 0.3; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y);
    }
    // Where to wait on the first targets. CLICK! takes the place of WAIT HERE, and once a runner is past the ring it
    // stays above him for as long as he is out.
    function waitHere(v, time) {
      var s = v.slot, sp = Site.spots[s.spot], runs = s.kind === 'swing', x = Site.ringX(s), past = runs ? (v.head.x - x) * sp.dir : 0, click = Site.sayClick(s, v.ta);
      if (!s.teach || v.hit || v.ta >= s.expose || click && !v.head.live && past > 0) return;
      if (click) label('CLICK!', past > 0 ? v.head.x : x, sp.y - R - 42, 34, C.you);
      if (v.ta >= 0 && (!runs || past > R)) return;
      for (var i = 0; i < 2; i++) { g.save(); g.translate(x, sp.y); g.rotate(time * 0.9); g.strokeStyle = i ? C.you : '#fff'; g.lineWidth = i ? 7 : 14; g.setLineDash([16, 12]); g.lineCap = i ? 'butt' : 'round'; g.beginPath(); g.arc(0, 0, Site.RING_R, 0, TAU); g.stroke(); g.restore(); }
      if (!click) label('WAIT HERE', x, sp.y - R - 42, 28, C.you);
    }
    // The way the first runner takes, behind everything.
    function path(v, time) {
      var s = v.slot, sp = Site.spots[s.spot], from = sp.edge, to = sp.swingTo + sp.dir * 45, dir = sp.dir, x;
      if (!s.teach || s.kind !== 'swing' || v.hit || v.ta >= s.expose) return;
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      for (var i = 0; i < 2; i++) {
        g.strokeStyle = i ? C.enemy : '#fff'; g.lineWidth = i ? 6 : 13; g.setLineDash([14, 16]); g.lineDashOffset = -time * 60;
        g.beginPath(); g.moveTo(from, sp.y); g.lineTo(to, sp.y); g.stroke(); g.setLineDash([]);
        for (var k = 1; k < 4; k++) { x = from + (to - from) * [0, 0.3, 0.72, 0.9][k]; g.beginPath(); g.moveTo(x - dir * 9, sp.y - 15); g.lineTo(x + dir * 9, sp.y); g.lineTo(x - dir * 9, sp.y + 15); g.stroke(); }
      }
      g.restore();
    }

    // ---- crosshairs ----
    function crossYou(x, y, locked) {
      g.save(); g.translate(x, y); g.lineCap = 'round';
      for (var pass = 0; pass < 3; pass++) {
        g.strokeStyle = pass === 0 ? C.ink : pass === 1 ? '#fff' : locked ? C.grey : C.you; g.lineWidth = [15, 11, 6][pass];
        g.beginPath(); g.moveTo(-35, 0); g.lineTo(-13, 0); g.moveTo(13, 0); g.lineTo(35, 0); g.moveTo(0, -35); g.lineTo(0, -13); g.moveTo(0, 13); g.lineTo(0, 35); g.stroke();
      }
      g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 5.8, 0, TAU); g.fill();
      g.fillStyle = locked ? C.grey : C.you; g.beginPath(); g.arc(0, 0, 3.5, 0, TAU); g.fill();
      g.restore();
    }
    function crossGhost(x, y, time) {
      var i;
      for (i = 0; i < trailN - 1; i++) { g.fillStyle = 'rgba(42,125,225,' + (0.06 + 0.035 * i) + ')'; g.beginPath(); g.arc(trail[i].x, trail[i].y, 4 + i, 0, TAU); g.fill(); }
      g.save(); g.translate(x, y);
      g.fillStyle = 'rgba(42,125,225,0.14)'; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill();
      g.rotate(time * 1.2); g.strokeStyle = '#fff'; g.lineWidth = 10; g.setLineDash([13, 9]); g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.stroke();
      g.strokeStyle = C.ghost; g.lineWidth = 5.5; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.stroke(); g.setLineDash([]);
      g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fill(); g.fillStyle = C.ghost; g.beginPath(); g.arc(x, y, 4.2, 0, TAU); g.fill();
    }
    // The ghost holds its crosshair on a string.
    function rival(st, d) {
      var r = st.rival, gh = d.ghost, cur = st.cursor, dx = cur ? cur.x - buddy.x : 999, dy = cur ? cur.y - buddy.y : 999;
      buddy.alpha += ((dx * dx + dy * dy < 80 * 80 ? 0.32 : 1) - buddy.alpha) * 0.18;
      var gx = Math.max(-1, Math.min(1, (gh.x - buddy.x) / 90)), gy = Math.max(-1, Math.min(1, (gh.y - buddy.y) / 90));
      if (d.phase !== 'banner') { g.save(); g.setLineDash([3, 10]); g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(42,125,225,.75)'; g.beginPath(); g.moveTo(buddy.x + (gx < 0 ? -50 : 50), buddy.y + 18); g.quadraticCurveTo((buddy.x + gh.x) / 2, Math.max(buddy.y, gh.y) + 44, gh.x, gh.y + 26); g.stroke(); g.restore(); }
      Art.ghost(g, buddy.x, buddy.y, 0.94, { t: st.time, mood: r.mood, look: st.look, tea: r.tea, gx: gx, gy: gy, alpha: buddy.alpha });
      var v = d.view();   // a word never hangs over the lane while there is something to shoot
      if (r.line && !(v && v.ta > -14 && v.ta < v.slot.expose)) Art.bubble(g, buddy.x + buddy.side * 40, buddy.y - 46, 54, r.line, 25, Math.min(1, r.lineAge / 11), buddy.side);
    }

    function fx(banner) {
      var i, o, k;
      for (i = 0; i < rings.length; i++) {
        o = rings[i]; if (!o.on) continue;
        if (o.kind === 'held') {
          k = o.age / 30;
          g.strokeStyle = o.col; g.globalAlpha = 1 - k; g.lineWidth = 16 * (1 - k) + 2;
          g.beginPath(); g.arc(o.x, o.y, R + k * 150, 0, TAU); g.stroke();
          g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(o.x, o.y, R + k * 260, 0, TAU); g.stroke();
          for (var q = 0; q < 2; q++) { g.strokeStyle = q ? o.col : '#fff'; g.lineWidth = q ? 7 : 14; g.lineCap = 'round'; for (var a = 0; a < 12; a++) { var an = a * TAU / 12, r0 = R + 24 + k * 130, r1 = r0 + 58 * (1 - k); g.beginPath(); g.moveTo(o.x + Math.cos(an) * r0, o.y + Math.sin(an) * r0); g.lineTo(o.x + Math.cos(an) * r1, o.y + Math.sin(an) * r1); g.stroke(); } }
        } else {
          k = o.age / 22;
          g.strokeStyle = o.col; g.globalAlpha = 1 - k; g.lineWidth = 9 * (1 - k) + 1;
          g.beginPath(); g.arc(o.x, o.y, 14 + k * (o.kind === 'small' ? 34 : 78), 0, TAU); g.stroke();
        }
        g.globalAlpha = 1;
      }
      for (i = 0; i < bits.length; i++) {
        o = bits[i]; if (!o.on) continue;
        g.save(); g.translate(o.x, o.y); g.rotate(o.rot); g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(o.age * 0.17 + i))); g.globalAlpha = o.age > 44 ? (62 - o.age) / 18 : 1; g.fillStyle = o.col;
        g.beginPath(); g.moveTo(-o.size / 2, -o.size / 2); g.lineTo(o.size / 2, -o.size / 3); g.lineTo(o.size / 3, o.size / 2); g.lineTo(-o.size / 2.4, o.size / 2.6); g.closePath(); g.fill(); g.restore();
      }
      for (i = 0; i < pops.length; i++) {
        o = pops[i]; if (!o.on) continue;
        k = o.age / 48; var sc = o.age < 6 ? 0.6 + o.age / 6 * 0.6 : 1.2 - Math.min(0.2, (o.age - 6) / 20);
        g.save(); g.translate(o.x, o.y - 62 - k * 46); g.scale(sc, sc); g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; label(o.text, 0, 0, o.size, o.col); g.restore();
      }
      if (call.on) {
        var e = Math.min(1, call.age / 14), z = e >= 1 ? 1 + Math.sin(call.age * 0.3) * 0.015 : 1 - Math.pow(1 - e, 3) * Math.cos(e * 8);
        g.save(); g.translate(800, banner ? 664 : 216); g.rotate(-0.045); g.scale(Math.max(0.01, z), Math.max(0.01, z)); g.globalAlpha = call.age > 64 ? (78 - call.age) / 14 : 1; label(call.text, 0, 0, 84, call.col, 8); g.restore();
      }
    }

    // state: { duel, time, demo, cursor: {x, y} | null, locked, rival, look, dim, poster }
    P.draw = function (st) {
      g.setTransform(scale, 0, 0, scale, 0, 0); g.globalAlpha = 1;
      if (st.how >= 0) { scenery.backdrop(g, st.time); HTA.How.draw(g, st.how, st.time, { figure: figure, cross: crossYou }); return; }
      if (shake > 0) g.translate((shake % 2 ? 1 : -1) * shake * 1.2, 0);
      if (punch.k > 0) { var z = 1 + 0.055 * punch.k * punch.k; g.translate(punch.x, punch.y); g.scale(z, z); g.translate(-punch.x, -punch.y); }
      var d = st.duel, v = d ? d.view() : null, w = Site.cover[3].window;
      var winTarget = v && Site.spots[v.slot.spot].id === 'window';
      scenery.backdrop(g, st.time);
      if (v && !st.demo) path(v, st.time);
      if (v && !winTarget) target(v, st);
      scenery.covers(g);
      if (v && winTarget && !scenery.moving()) { scenery.hole(g); g.save(); g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip(); target(v, st); g.restore(); scenery.frame(g); }
      scenery.weather(g, st.time);
      foldFx();
      if (v) { cue(v, st.time); if (!st.demo) waitHere(v, st.time); }
      if (d && st.rival) rival(st, d);
      fx(d && d.phase === 'banner');
      if (d) crossGhost(d.ghost.x, d.ghost.y, st.time);
      g.setTransform(scale, 0, 0, scale, 0, 0);
      if (st.cursor) crossYou(st.cursor.x, st.cursor.y, st.locked);
      if (st.dim) { g.fillStyle = 'rgba(247,251,255,' + st.dim + ')'; g.fillRect(0, 0, W, H); }
      if (st.poster) {
        var p = st.poster; Art.ghost(g, 168, 560, 2.25, { t: st.time, mood: p.mood, look: st.look, gx: 0.8, gy: 0.1 });
        Art.bubble(g, 268, 452, 66, p.line, 32, Math.min(1, p.age / 0.2), 1);
      }
      if (flash > 0) { g.globalAlpha = flash; g.fillStyle = flashCol; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    };

    // ---- the two characters beside the result; the player becomes the next ghost ----
    // st: { t, win, draw, me, ghost (looks), takes, at (seconds when the change happens) }
    P.faces = function (cv, st) {
      var w = Math.round(W * scale), h = Math.round(H * scale), c, k = st.takes ? Math.max(0, Math.min(1, (st.t - st.at) / 1.1)) : 0;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      c = cv.getContext('2d'); c.setTransform(scale, 0, 0, scale, 0, 0); c.clearRect(0, 0, W, H);
      var x = 134, y = 430, s = 1.8, gone = k * k;
      Art.ghost(c, 1476, y - gone * 700, s, { t: st.t, mood: k > 0 ? 'calm' : st.win ? 'cry' : st.draw ? 'worried' : 'laugh', look: st.ghost, gx: -0.8, gy: 0.2, alpha: 1 - gone });
      if (st.t > 0.7 && k === 0) Art.bubble(c, 1470, y - s * Art.top(st.ghost) - 8, 46, st.win ? 'NOOOO!' : st.draw ? 'AGAIN. NOW.' : 'NICE TRY!', 32, Math.min(1, (st.t - 0.7) / 0.2), 0);
      if (k < 0.5) Art.hero(c, x + (k > 0 ? Math.sin(st.t * 70) * 7 : 0), y, s, { t: st.t, mood: k > 0 ? 'shock' : st.win ? 'cheer' : st.draw ? 'calm' : 'sad', look: st.me, gx: 0.8, gy: 0.2 });
      if (k >= 0.5) { Art.ghost(c, x, y - (k - 0.5) * 50, s, { t: st.t, mood: k < 1 ? 'shock' : 'smug', look: st.me, gx: 0.8, gy: 0.1 }); if (k >= 1) Art.bubble(c, x + 6, y - 25 - s * Art.top(st.me) - 8, 46, 'NOW BEAT ME.', 32, Math.min(1, (st.t - st.at - 1.1) / 0.2), 0); }
      if (k > 0.3 && k < 0.75) { var f = 1 - Math.abs(k - 0.5) / 0.25; if (f > 0) { var q = c.createRadialGradient(x, y, 10, x, y, 250); q.addColorStop(0, 'rgba(255,255,255,' + f + ')'); q.addColorStop(0.5, 'rgba(190,220,255,' + f * 0.9 + ')'); q.addColorStop(1, 'rgba(190,220,255,0)'); c.fillStyle = q; c.fillRect(x - 250, y - 250, 500, 500); } }
    };

    // ---- the grouping card on the debrief screen (its own small canvas) ----
    // marks: [[ax, ay] | null, ...] offsets from the head at the appear tick. n = how many to show.
    P.grouping = function (cv, you, ghost, n) {
      var c = cv.getContext('2d'), S = cv.width, m = S / 2, RAD = S * 0.46, MAXD = 420;
      function rr(dist) { return RAD * Math.sqrt(Math.min(dist, MAXD) / MAXD); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S);
      c.fillStyle = '#fff'; c.fillRect(0, 0, S, S);
      var bands = [[MAXD, '#eef4fa'], [200, '#e1ecf7'], [90, '#cfe0f1'], [R * 1.2, '#ffe1c2']];
      for (var b = 0; b < bands.length; b++) { c.fillStyle = bands[b][1]; c.beginPath(); c.arc(m, m, rr(bands[b][0]), 0, 6.283); c.fill(); c.strokeStyle = C.ink; c.lineWidth = b === 3 ? 5 : 2; c.stroke(); }
      c.strokeStyle = 'rgba(29,53,87,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(m, m - RAD); c.lineTo(m, m + RAD); c.moveTo(m - RAD, m); c.lineTo(m + RAD, m); c.stroke();
      c.fillStyle = C.ink; c.font = '800 ' + Math.round(S * 0.03) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('HEAD', m, m - rr(R * 1.2) - S * 0.024); c.fillText('CLOSE', m, m - rr(90) - S * 0.022); c.fillText('FLICK', m, m - rr(200) - S * 0.022);
      function dot(mk, col, fresh, dashed) {
        if (!mk) return;
        var dist = Math.sqrt(mk[0] * mk[0] + mk[1] * mk[1]), r = rr(dist), a = Math.atan2(mk[1], mk[0]);
        var x = m + Math.cos(a) * r, y = m + Math.sin(a) * r, rad = S * (fresh ? 0.03 : 0.017);
        c.beginPath(); c.arc(x, y, rad, 0, 6.283);
        if (dashed) { c.fillStyle = 'rgba(42,125,225,0.25)'; c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); }
        else { c.fillStyle = col; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
      }
      var i;
      for (i = 0; i < Math.min(n, ghost.length); i++) dot(ghost[i], C.ghost, false, true);
      for (i = 0; i < Math.min(n, you.length); i++) dot(you[i], C.you, i === n - 1, false);
    };
    return P;
  }
  HTA.Paint = { create: create, colors: C };
})(window);
