// TIMEOUT! rules: deterministic, fixed 60 Hz, no DOM.
// Alone they do what they want and get caught. With a buddy they do as told, and a pair knocks guards out.
// Three or more in one bunch are pins for the bowler: hit one, and those beside him fall too. In between he
// bowls down his own lane, where only the angry one is safe: he kicks the ball back. In the last round a dog
// sits where you ran before, and the hungry one, sent to his donut, gets big and stays big: nobody stops him,
// and the dog hides from him. Once a round the coach may stop the time, see what is going to happen, and draw again.
(function (root) {
  'use strict';
  var W = 1600, H = 900, TOP = 205, BOT = 800, START_X = 170, GOAL_X = 1440, LIMIT = 840, SPEED = 3.3;
  var KINDS = {   // rule: what each of them does when nobody holds them back
    showoff: { name: 'SHOW-OFF', rule: 'stops to emote' }, scared: { name: 'SCARED', rule: 'runs from guards' }, angry: { name: 'ANGRY', rule: 'charges at guards' },
    sleepy: { name: 'SLEEPY', rule: 'goes AFK' }, hungry: { name: 'HUNGRY', rule: 'eats a donut, gets BIG' }
  };
  // The squad grows by one each round, so a new coach meets three characters first.
  var ROSTER = [['showoff', 'scared', 'angry'], ['showoff', 'scared', 'angry', 'sleepy'], ['showoff', 'scared', 'angry', 'sleepy', 'hungry']];
  var GUARDS = [3, 4, 4], BOWLERS = [0, 1, 1], DOGS = [0, 0, 1];
  var BUDDY = 125, HOLD = 150, TOUCH = 48, BALL_R = 38, BALL_V = 11, SIGHT = 215, POSE_SIGHT = 430, BOWL_SIGHT = 640, FEAR = 90, DOG_R = 135, FIRST = 40, EVERY = 150, ONTO = 60, HIDE = 150, LISTEN = 150, STUN = 40, LEAD = 150;   // HOLD: buddies let go only beyond this. FIRST, EVERY: when he bowls down his lane. ONTO: so close to the donut a line has to pass. HIDE: how long the dog is afraid of the big one.
  // LISTEN: for so long after the whistle nobody follows a habit. STUN: so long the others stand there and stare. LEAD: so long before somebody is lost he calls for help
  var ALLEY = BALL_R + 24;   // half as wide as the lane in which the ball hits

  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  var LANE = (BOT - TOP) / 3;
  function laneOf(y) { return y < TOP + LANE ? 0 : y < TOP + LANE * 2 ? 1 : 2; }
  function startY(i, n) { var gap = n === 5 ? 136 : n === 4 ? 160 : 185; return (TOP + BOT) / 2 + (i - (n - 1) / 2) * gap; }

  // Is there room for two pairs side by side, clear of the ball's lane and the dog's circle?
  function safeY(y, bowler, dog) { return (!bowler || Math.abs(y - bowler.y) > ALLEY + 26) && (!dog || Math.abs(y - dog.y) > DOG_R + 28); }
  function wayFor2(bowler, dog) { var a = 0, b = 0, y; for (y = TOP + 30; y <= BOT - 30; y += 5) if (safeY(y, bowler, dog)) { a = a || y; b = y; } return b - a >= 200; }
  // last: [top, middle, bottom] = how many ran there in the round before. The dog waits in the favourite lane.
  function setup(seed, round, last) {
    var r = rng(seed * 31 + round * 977 + 5), kinds = ROSTER[round].slice(), i, j, t;
    for (i = kinds.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    var h = last || [0, 0, 0], most = Math.max(h[0], h[1], h[2]), fav = [0, 1, 2].filter(function (n) { return h[n] === most; });
    var dog = DOGS[round] ? { x: 860 + r() * 140, y: TOP + (fav[Math.floor(r() * fav.length)] + .5) * LANE } : null, rivals = [], total = GUARDS[round] + BOWLERS[round], tries = 0;
    while (rivals.length < total && tries++ < 6000) {
      var bowler = rivals.length < BOWLERS[round], n = rivals.length - BOWLERS[round], lane = n < 3 && tries < 3000 ? n : Math.floor(r() * 3);   // every lane has a guard, or the ball: nobody slips through alone
      if (!bowler && BOWLERS[round] && lane === n && laneOf(rivals[0].y) === n) lane = Math.floor(r() * 3);
      var side = bowler ? Math.floor(r() * 3) : 0;   // his lane runs along the upper edge, through the middle or along the lower edge: no way is free on every field
      var p = { kind: bowler ? 'bowler' : 'guard', x: bowler ? 1180 + r() * 130 : 660 + r() * 560, y: bowler ? (side === 1 ? TOP + 170 + r() * (BOT - TOP - 340) : side ? BOT - 58 - r() * 40 : TOP + 58 + r() * 40) : TOP + (lane + .1 + r() * .8) * LANE };
      if (bowler && !wayFor2(p, dog)) continue;
      if ((!dog || dist(dog, p) > DOG_R + 25) && rivals.every(function (o) { return dist(o, p) > 150 && (o.kind !== 'bowler' || Math.abs(o.y - p.y) > ALLEY + 14); })) rivals.push(p);
    }
    // The donut lies where one player alone can fetch it: out of the guards' sight and off the ball's lane.
    var donuts = [], d = null; if (kinds.indexOf('hungry') >= 0) { for (tries = 0; tries < 400 && !donuts.length; tries++) { d = { x: 450 + r() * 170, y: TOP + 40 + r() * (BOT - TOP - 80) }; if (safeY(d.y, rivals[0], null) && rivals.every(function (o) { return o.kind === 'bowler' || dist(o, d) > SIGHT + 25; })) donuts.push(d); } if (!donuts.length) donuts.push(d); }
    return { seed: seed, round: round, rivals: rivals, donuts: donuts, dog: dog, runners: kinds.map(function (k, n) { return { kind: k, x: START_X, y: startY(n, kinds.length) }; }) };
  }

  function create(s, plans) {
    var g = { tick: 0, listen: 0, unheard: false, done: false, late: false, last: 0, home: 0, bonks: 0, ran: [0, 0, 0], balls: [], links: [], pins: s.rivals.some(function (v) { return v.kind === 'bowler'; }),
      donuts: s.donuts.map(function (d) { return { x: d.x, y: d.y, eaten: false }; }),
      dog: s.dog ? { x: s.dog.x, y: s.dog.y, hx: s.dog.x, hy: s.dog.y, st: 'sit', wait: 0, hide: 0 } : null,
      runners: s.runners.map(function (r, i) {
        return { id: i, kind: r.kind, x: r.x, y: r.y, vx: 0, vy: 0, st: !plans || (plans[i] && plans[i].length) ? 'run' : 'stay', wait: 0, used: false, told: false, n: 1, power: false, kick: r.kind === 'angry', fear: FEAR, drag: 0, off: false,
          path: ((plans && plans[i]) || []).map(function (p) { return { x: p[0], y: p[1] }; }), k: 0 };
      }),
      rivals: s.rivals.map(function (r, i) { return { id: i, kind: r.kind || 'guard', x: r.x, y: r.y, hx: r.x, hy: r.y, vx: 0, vy: 0, st: 'guard', wait: 0, ax: -1, ay: 0, next: FIRST, pins: false }; }) };
    g.runners.forEach(function (r) { r.sent = toDonut(g, r); }); return g;
  }
  // Sent to the donut: his line leads over it. Then he goes there, whoever comes past, and holds nobody's hand until he has eaten.
  function toDonut(g, r) {
    if (r.kind !== 'hungry' || r.used) return false; var p = [{ x: r.x, y: r.y }].concat(r.path.slice(r.k));
    return g.donuts.some(function (d) { return !d.eaten && p.some(function (b, i) { if (!i) return false; var a = p[i - 1], dx = b.x - a.x, dy = b.y - a.y, u = Math.max(0, Math.min(1, ((d.x - a.x) * dx + (d.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + dx * u - d.x, a.y + dy * u - d.y) < ONTO; }); });
  }
  function awake(r) { return r.st === 'run' || r.st === 'pose' || r.st === 'eat'; }   // stay: nobody drew a line, so nobody runs
  function nearest(list, p, max) { var b = null, bd = max; list.forEach(function (o) { var d = dist(o, p); if (d < bd) { bd = d; b = o; } }); return b; }
  function move(o, tx, ty, sp) {
    var dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (d < 1e-6) { o.vx = o.vy = 0; return; }
    var m = Math.min(sp, d); o.vx = dx / d * m; o.vy = dy / d * m; o.x += o.vx; o.y += o.vy;
    if (o.y < TOP) o.y = TOP; if (o.y > BOT) o.y = BOT; if (o.x < 60) o.x = 60;
  }

  // Who runs with whom. Everybody who is linked, directly or through others, is one bunch; r.n is its size.
  // The big one is too big to hold hands.
  function relink(g, ev) {
    var all = g.runners.filter(function (r) { return awake(r) && !r.power && !r.sent; }), was = {}, now = [], of = {};
    g.links.forEach(function (l) { was[l[0] * 9 + l[1]] = true; }); all.forEach(function (r) { of[r.id] = r.id; });
    all.forEach(function (a, i) { all.slice(i + 1).forEach(function (b) {
      var key = a.id * 9 + b.id; if (dist(a, b) >= (was[key] ? HOLD : BUDDY)) return; now.push([a.id, b.id]); if (!was[key]) ev.push({ t: 'link', r: a.id, by: b.id }); if (a.x > 420) a.mate = b.mate = true;
      var x = of[a.id], y = of[b.id]; if (x !== y) all.forEach(function (o) { if (of[o.id] === y) of[o.id] = x; });
    }); });
    g.links = now; g.runners.forEach(function (r) { r.n = awake(r) && !r.power && !r.sent ? all.filter(function (o) { return of[o.id] === of[r.id]; }).length : 1; r.b = of[r.id]; });
  }
  // The biggest bunch of three or more that a bowler can see, or null.
  function crowd(g, v) {
    var best = null; g.runners.forEach(function (r) {
      if (!awake(r) || r.n < 3 || r.x < 420 || dist(r, v) > BOWL_SIGHT || (best && best.n >= r.n)) return;
      var m = g.runners.filter(function (o) { return awake(o) && o.b === r.b; }), avg = function (k) { return m.reduce(function (a, o) { return a + o[k]; }, 0) / m.length; };
      best = { n: r.n, x: avg('x'), y: avg('y'), vx: avg('vx'), vy: avg('vy') };
    });
    return best;
  }

  // After a habit he goes on from where he is, beside the line and never backwards.
  function rejoin(r) {
    var b = 1e9, i, d; r.off = false; for (i = r.k; i < r.path.length; i++) { d = dist(r, r.path[i]) + (r.path[i].x < r.x - 10 ? 500 : 0); if (d < b) { b = d; r.k = i; } }
    if (b >= 500) r.k = r.path.length; else { d = r.y - r.path[r.k].y; r.path = r.path.map(function (p) { return { x: p.x, y: Math.max(TOP, Math.min(BOT, p.y + d)) }; }); }
  }
  function stepRunner(g, r, up, ev) {
    var ear = g.listen > 0, held = r.n > 1 || ear, near;   // ear: right after the whistle they listen
    function gag() { if (!r.told && r.n > 1) { r.told = true; ev.push({ t: 'held', r: r.id }); } }   // the buddy says no
    if (r.st === 'sleep') { if (nearest(g.runners.filter(awake), r, BUDDY)) { r.st = 'run'; ev.push({ t: 'wake', r: r.id }); } return; }
    if (r.st === 'pose' || r.st === 'eat') {
      r.vx = r.vy = 0; if (r.st === 'pose' && held) { r.st = 'run'; gag(); return; } if (--r.wait > 0) return;
      if (r.st === 'eat') { r.power = true; r.sent = false; ev.push({ t: 'big', r: r.id }); } r.st = 'run'; return;
    }
    if (r.st !== 'run') return; r.flee = r.charge = false; if (r.drag && (!held || --r.drag <= 0)) r.drag = 0;
    if (r.kind === 'showoff' && !r.used && r.x >= 760) { r.used = true; if (held) gag(); else { r.st = 'pose'; r.wait = 90; ev.push({ t: 'pose', r: r.id }); return; } }
    if (r.kind === 'sleepy' && !r.used && r.x >= 560) { r.used = true; if (held) { gag(); if (r.n > 1) r.drag = 170; } else { r.st = 'sleep'; r.vx = r.vy = 0; ev.push({ t: 'sleep', r: r.id }); return; } }
    if (r.kind === 'hungry' && !r.used && (near = nearest(g.donuts.filter(function (o) { return !o.eaten; }), r, 330))) {
      if (r.n > 1) gag(); else if (!ear || r.sent) {
        if (!r.smell) { r.smell = true; ev.push({ t: 'smell', r: r.id }); } r.off = true; move(r, near.x, near.y, SPEED);
        if (dist(r, near) < 8) { near.eaten = true; r.used = true; r.st = 'eat'; r.wait = 30; ev.push({ t: 'eat', r: r.id }); } return;
      }
    }
    var close = r.x > GOAL_X - 170;   // with the goal in front of them nobody turns round
    if (r.kind === 'angry' && !close && (near = nearest(up, r, 270))) {
      if (held) gag(); else { r.charge = r.off = true; if (!r.used) { r.used = true; ev.push({ t: 'charge', r: r.id }); } move(r, near.x, near.y, SPEED + .5); return; }
    }
    if (r.kind === 'scared' && !close && (near = nearest(up.filter(function (v) { return v.st !== 'gawk'; }), r, 200))) {
      if (held) gag(); else if (r.fear > 0) {
        r.flee = r.off = true; if (!r.used) { r.used = true; ev.push({ t: 'flee', r: r.id }); } if (!--r.fear) ev.push({ t: 'brave', r: r.id });
        move(r, r.x + (r.x - near.x) * 3, r.y + (r.y - near.y) * 3 + 1, SPEED); return;
      }
    }
    if (r.off) rejoin(r);
    while (r.k < r.path.length && dist(r, r.path[r.k]) < 10) r.k++;
    if (r.k < r.path.length) move(r, r.path[r.k].x, r.path[r.k].y, SPEED); else move(r, GOAL_X + 80, r.y, SPEED);
    if (r.x >= 800 && !r.passed) { r.passed = true; g.ran[laneOf(r.y)]++; }
    if (r.x >= GOAL_X) { r.st = 'home'; g.home++; g.last = g.tick; ev.push({ t: 'home', r: r.id }); }
  }
  function stepGuard(g, v, ev) {
    var seen = g.runners.filter(awake), star = nearest(seen.filter(function (r) { return r.st === 'pose'; }), v, POSE_SIGHT);
    if (star && dist(star, v) < 135) { if (v.st !== 'gawk') ev.push({ t: 'gawk', v: v.id, r: star.id }); v.st = 'gawk'; v.wait = 32; v.vx = v.vy = 0; return; }
    if (v.st === 'gawk' && --v.wait > 0) return; v.huh = false;
    var t = star || nearest(seen, v, SIGHT);
    if (t) { if (v.st !== 'chase') ev.push({ t: 'spot', v: v.id }); v.st = 'chase'; move(v, t.x + t.vx * 12, t.y + t.vy * 12, 2.7); }
    else { v.st = 'guard'; move(v, v.hx, v.hy, 1.6); }
  }
  function stepBowler(g, v, ev) {
    v.vx = v.vy = 0; if (v.st === 'reload') { if (--v.wait <= 0) { v.st = 'guard'; v.huh = false; } return; }
    var c = crowd(g, v);
    if (v.st === 'guard') { if (!c && g.tick < v.next) return; v.st = 'aim'; v.pins = false; v.wait = c ? 52 : 34; v.ax = -1; v.ay = 0; if (!c) ev.push({ t: 'wind', v: v.id }); }
    if (c && !v.pins && v.wait > 16) { v.pins = true; v.wait = Math.max(v.wait, 44); ev.push({ t: 'aim', v: v.id }); }
    if (c && v.wait > 16) { var lead = (dist(c, v) / BALL_V + v.wait) * .8, dx = c.x + c.vx * lead - v.x, dy = c.y + c.vy * lead - v.y, d = Math.hypot(dx, dy) || 1; v.ax = dx / d; v.ay = dy / d; }
    if (--v.wait <= 0) { v.st = 'reload'; v.wait = 90; v.next = g.tick + EVERY; g.balls.push({ x: v.x + v.ax * 40, y: v.y + v.ay * 40, vx: v.ax * BALL_V, vy: v.ay * BALL_V, by: v.id, hits: 0, ours: false }); ev.push({ t: 'bowl', v: v.id, pins: v.pins }); }
  }
  // Who sends the ball back: the one it reaches, or the buddy at his side. In a crowd there is no room to kick.
  function kicker(g, r) { return r.st === 'sleep' || r.n > 2 ? null : r.power || r.kick ? r : r.n < 2 ? null : g.runners.filter(function (o) { return o !== r && awake(o) && o.b === r.b && (o.power || o.kick); })[0] || null; }
  function stepBalls(g, ev) {
    g.balls = g.balls.filter(function (b) {
      b.x += b.vx; b.y += b.vy;
      if (!b.ours) g.runners.forEach(function (r) {
        if (b.ours || !(awake(r) || r.st === 'sleep') || dist(b, r) > BALL_R + 24) return;
        var k = kicker(g, r); if (k) { if (!k.power) k.kick = false; b.ours = true; b.vx = -b.vx; b.vy = -b.vy; ev.push({ t: 'return', r: k.id }); return; }   // sent straight back
        (r.n > 2 ? g.runners.filter(function (o) { return o === r || (awake(o) && o.b === r.b && dist(o, r) < BUDDY); }) : [r]).forEach(function (o) { o.st = 'out'; b.hits++; ev.push({ t: 'bowled', r: o.id, n: b.hits, vx: b.vx, vy: b.vy, crowd: o.n > 2 }); });   // pins fall together
      });
      g.rivals.forEach(function (v) {
        if (v.st === 'out' || (v.id === b.by && !b.ours) || dist(b, v) > BALL_R + 24) return;
        v.st = 'out'; g.bonks++; ev.push({ t: b.ours ? 'payback' : 'friendly', v: v.id, vx: b.vx, vy: b.vy });
      });
      var live = b.x > -60 && b.x < W + 60 && b.y > TOP - 60 && b.y < BOT + 60; if (!live && !b.ours) ev.push({ t: 'ballend', n: b.hits }); return live;
    });
  }
  // The dog is on a leash: only the circle is dangerous. While he is busy with one, others can pass.
  function stepDog(g, ev) {
    var o = g.dog, t, home = { x: o.hx, y: o.hy }, big = g.runners.filter(function (r) { return r.power && awake(r) && dist(r, home) < DOG_R + 60; })[0];
    if (big) { if (!o.hide) ev.push({ t: 'cower', r: big.id }); o.hide = HIDE; } if (o.hide) { o.hide--; o.st = 'hide'; move(o, home.x, home.y, 5); return; }   // the big one: he makes himself small, and the others can pass
    if (o.wait > 0) { o.wait--; o.st = 'back'; move(o, home.x, home.y, 5); return; }
    t = nearest(g.runners.filter(function (r) { return awake(r) && dist(r, home) < DOG_R; }), o, 999);
    if (!t) { o.st = dist(o, home) > 4 ? 'back' : 'sit'; move(o, home.x, home.y, 4); return; }
    if (o.st !== 'go') { o.st = 'go'; ev.push({ t: 'bark' }); } move(o, t.x, t.y, 6.5); if (dist(o, t) < 34) { t.st = 'out'; o.wait = 75; ev.push({ t: 'bite', r: t.id }); }
  }
  function step(g) {
    var ev = []; if (g.done) return ev; g.tick++; g.unheard = false; if (g.listen) g.listen--; relink(g, ev);
    var up = g.rivals.filter(function (v) { return v.st !== 'out'; });
    g.runners.forEach(function (r) { stepRunner(g, r, up, ev); });
    g.rivals.forEach(function (v) { if (v.st === 'out') return; if (v.kind === 'bowler') stepBowler(g, v, ev); else stepGuard(g, v, ev); });
    stepBalls(g, ev); if (g.dog) stepDog(g, ev);
    g.rivals.forEach(function (v) {
      g.runners.forEach(function (r) {
        if (v.st === 'out' || !awake(r) || dist(v, r) >= TOUCH) return;
        if (r.n > 1 || r.power) { v.st = 'out'; g.bonks++; ev.push({ t: 'bonk', v: v.id, r: r.id, how: r.n > 1 ? 'buddy' : 'big' }); }
        else if (r.charge) { v.st = r.st = 'out'; g.bonks++; ev.push({ t: 'trade', v: v.id, r: r.id }); }   // the angry one takes a guard with him
        else if (v.st !== 'gawk') { r.st = 'out'; ev.push({ t: 'caught', v: v.id, r: r.id }); }
      });
    });
    if (!g.runners.some(awake) && !g.balls.length) g.done = true; else if (g.tick >= LIMIT) g.done = g.late = true;
    if (g.done) { g.links = []; ev.push({ t: 'end' }); } return ev;
  }
  function run(s, plans) { var g = create(s, plans); while (!g.done) step(g); return g; }

  // While planning: the squad on an empty field. Where everybody will be, who will be together, and who will stop on the way.
  function preview(s, plans, every) { return ahead(create({ rivals: [], donuts: s.donuts, dog: null, runners: s.runners }, plans), every); }
  // In the middle of a run: what is really going to happen from here on, with everybody else on the field, and who will be lost where.
  var LOSS = { caught: 1, bowled: 1, bite: 1, trade: 1 };
  function ahead(now, every) {
    var g = JSON.parse(JSON.stringify(now)), walks = g.runners.map(function () { return []; }), links = [], stops = [], lost = []; g.done = !g.runners.some(awake);
    while (!g.done) {
      step(g).forEach(function (e) {
        var r = g.runners[e.r]; if (e.t === 'pose' || e.t === 'sleep' || e.t === 'smell') stops.push({ t: e.t, r: e.r, x: r.x, y: r.y }); if (e.t === 'big') stops.forEach(function (o) { if (o.r === e.r && o.t === 'smell') o.big = true; });
        if ((LOSS[e.t] || e.t === 'sleep') && !lost.some(function (o) { return o.r === e.r; })) lost.push({ r: e.r, tick: g.tick, x: r.x, y: r.y, why: e.t === 'bowled' ? e.crowd ? 'crowd' : 'lane' : e.t }); if (e.t === 'wake') lost = lost.filter(function (o) { return o.r !== e.r; });
      });
      if (g.tick % (every || 20)) continue; g.runners.forEach(function (r) { if (r.st === 'run') walks[r.id].push([r.x, r.y, r.n, !!kicker(g, r), r.power]); });
      g.links.forEach(function (l) { var a = g.runners[l[0]], b = g.runners[l[1]]; links.push([a.x, a.y, b.x, b.y, a.n, l[0], l[1], !!kicker(g, a)]); });
    }
    g.runners.forEach(function (r) { if (awake(r) || (r.st === 'sleep' && !lost.some(function (o) { return o.r === r.id; }))) lost.push({ r: r.id, tick: g.tick, x: r.x, y: r.y, why: r.st === 'sleep' ? 'sleep' : 'late' }); });
    return { walks: walks, links: links, stops: stops, lost: lost, home: g.home };
  }
  // The whistle: sleepers wake up, posers stop, for a moment nobody follows a habit, and the others stand there with their mouths open.
  function blow(g) {
    g.listen = LISTEN; g.runners.forEach(function (r) { if (r.st === 'sleep' || r.st === 'pose') { r.st = 'run'; r.vx = r.vy = 0; } r.flee = r.charge = false; r.drag = 0; });
    g.rivals.forEach(function (v) { if (v.st === 'out') return; v.huh = true; v.vx = v.vy = 0; if (v.kind !== 'bowler') { v.st = 'gawk'; v.wait = STUN; } else if (v.st !== 'reload') { v.st = 'reload'; v.wait = STUN + 20; } });
  }
  // A habit can save a skin. So when the whistle alone would cost somebody, it takes hold only with the first new line.
  function listen(g) {
    var heard = JSON.parse(JSON.stringify(g)); blow(heard);
    g.unheard = ahead(heard).home < ahead(g).home; if (!g.unheard) blow(g); return g;
  }
  // The timeout. rest: what is left of everybody's line, from where they are (null: he is out or home). redraw: a new line for one of them.
  function onField(r) { return awake(r) || r.st === 'sleep' || r.st === 'stay'; }
  function rest(g) { return g.runners.map(function (r) { if (!onField(r)) return null; if (r.off) { r = JSON.parse(JSON.stringify(r)); rejoin(r); } var p = r.path.slice(r.k).map(function (o) { return [o.x, o.y]; }); return r.st === 'stay' ? [] : p.length ? p : [[Math.min(GOAL_X, r.x + 40), r.y]]; }); }
  function redraw(g, i, line) { var r = g.runners[i]; if (!onField(r)) return; if (g.unheard) { g.unheard = false; blow(g); } r.path = line.map(function (p) { return { x: p[0], y: p[1] }; }); r.k = 0; r.off = false; if (r.st === 'stay' && line.length) r.st = 'run'; r.sent = toDonut(g, r); }
  function field(g) { return { rivals: g.rivals.filter(function (v) { return v.st !== 'out'; }), dog: g.dog && { x: g.dog.hx, y: g.dog.hy } }; }   // what is still dangerous

  // Why a point of a run is dangerous: 'dog', 'crowd' (pins), 'lane' (the ball comes by here), or ''. Used for the red beads.
  function danger(s, x, y, n, kick, big) {
    var b = s.rivals.filter(function (v) { return v.kind === 'bowler'; })[0]; if (big) return ''; if (s.dog && dist(s.dog, { x: x, y: y }) < DOG_R + 6) return 'dog';
    return !b ? '' : n > 2 ? 'crowd' : !kick && x < b.x && Math.abs(y - b.y) < ALLEY ? 'lane' : '';
  }

  // 100 per runner home. Rivals knocked out: 20 for the first, 40 for the second, 60 for the third ... For a full squad 200 plus one point per 1/15 s left
  // when the last one got home: the run may go on until the last ball is gone, and that is not the squad's time.
  function score(g) { var all = g.home === g.runners.length; return g.home * 100 + g.bonks * (g.bonks + 1) * 10 + (all ? 200 + Math.round((LIMIT - (g.last || g.tick)) / 4) : 0); }
  // A coach that tries `tries` plans of two or three groups in its head and keeps the best one.
  function botPlan(s, tries, seed) {
    var r = rng(seed || 1), best = null, bs = -1, bh = 0, span = BOT - TOP;
    for (var k = 0; k < tries; k++) {
      var a = [0, 1, 2].map(function () { return TOP + 20 + r() * (span - 40); }), b = a.map(function (y) { return r() < .5 ? y : TOP + 20 + r() * (span - 40); }), late = r();
      var p = s.runners.map(function (u, i) {
        var q = Math.floor(r() * 3), o = (i - 2) * 9, pts = [[430 + r() * 70, a[q] + o]];
        if (r() < late * .5) pts.unshift([250 + r() * 100, u.y], [150, u.y + (r() - .5) * 60]);   // a detour = a late start
        pts.push([1000, b[q] + o]); return pts.map(function (c) { return [c[0], Math.max(TOP, Math.min(BOT, c[1]))]; });
      });
      var g = run(s, p), v = g.home * 1000 + score(g); if (v > bs) { bs = v; best = p; bh = g.home; }
    }
    return { plans: best, home: bh };
  }
  root.TO = { W: W, H: H, TOP: TOP, BOT: BOT, LANE: LANE, START_X: START_X, GOAL_X: GOAL_X, LIMIT: LIMIT, SPEED: SPEED, BUDDY: BUDDY, BALL_R: BALL_R, ALLEY: ALLEY, DOG_R: DOG_R, LEAD: LEAD, KINDS: KINDS, ROSTER: ROSTER, GUARDS: GUARDS, BOWLERS: BOWLERS,
    rng: rng, setup: setup, create: create, step: step, run: run, preview: preview, danger: danger, score: score, ahead: ahead, onField: onField, listen: listen, rest: rest, redraw: redraw, field: field, laneOf: laneOf, safeY: safeY, awake: awake, botPlan: botPlan };
  if (typeof module !== 'undefined') module.exports = root.TO;
})(typeof window !== 'undefined' ? window : globalThis);
